import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	createAssistantMessageEventStream,
	fauxAssistantMessage,
	InMemoryCredentialStore,
} from "@earendil-works/pi-ai";
import { ModelRegistry, ModelRuntime } from "@earendil-works/pi-coding-agent";
import { createMockCtx, createMockPi, stubFetch } from "@juicesharp/rpiv-test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import registerWebTools, { createSearchProvider } from "./index.ts";
import { readConfig, writeConfig } from "./providers/config.ts";
import type { SearchContext } from "./providers/types.ts";

const codex = "openai-codex";
const model = {
	provider: codex,
	id: "gpt-6.1-sol",
	type: "chat",
	api: "openai-codex-responses",
	baseUrl: "https://chatgpt.com/backend-api",
};
const provider = { id: codex, baseUrl: model.baseUrl, auth: { oauth: { isSubscription: true } } };
const payload = { model: model.id, store: false, stream: true, input: ["query"], tool_choice: "auto" };
const secret = "private-diagnostic-must-not-escape";
const official = "https://nodejs.org/en/blog/release/example";
const citation = { type: "url_citation", title: "Release", url: official, start_index: 0, end_index: 8 };
const created = { type: "response.created", response: { id: "test" } };
const completed = { type: "response.completed", response: { id: "test", status: "completed", output: [] } };
const done = (item: unknown) => ({ type: "response.output_item.done", item });
const search = done({ type: "web_search_call", status: "completed", action: { type: "search", query: "node" } });
const message = (annotations: unknown = [citation], overrides = {}) =>
	done({
		type: "message",
		status: "completed",
		role: "assistant",
		phase: "final_answer",
		content: [{ type: "output_text", text: "[not evidence](https://ignored.example)", annotations }],
		...overrides,
	});
const success = [
	created,
	search,
	done({ type: "reasoning" }),
	{ type: "response.output_text.annotation.added", annotation: citation },
	message(),
	completed,
];
const routing = {
	provider: codex,
	fallbackProvider: "firecrawl",
	fetchProvider: "firecrawl",
	baseUrls: { firecrawl: "http://firecrawl.local/v2" },
};

beforeEach(() => {
	for (const name of ["FIRECRAWL_API_KEY", "FIRECRAWL_API_URL", "ANTHROPIC_API_KEY", "BRAVE_SEARCH_API_KEY"])
		delete process.env[name];
	expect(writeConfig(routing)).toBe(true);
});

type Hooks = {
	transformHeaders(headers: Record<string, string>): unknown;
	onPayload(payload: unknown, actual: unknown): unknown;
	onProviderStreamEvent(event: unknown): void;
};
function fixture(events: unknown[] = success, stopReason = "stop") {
	const sent = vi.fn();
	const readKey = vi.fn(() => {
		throw new Error(secret);
	});
	const registry = {
		find: vi.fn(() => model),
		getAvailable: () => [model],
		getError: () => undefined,
		getRegisteredProviderIds: () => [],
		getProvider: () => provider,
		getProviderAuthStatus: () => ({ source: "stored", configured: true }),
		isUsingOAuth: () => true,
		getApiKeyAndHeaders: readKey,
		getProviderAuth: readKey,
		getApiKeyForProvider: readKey,
		streamSimple: vi.fn((actual: unknown, _context: unknown, options: Hooks) => ({
			result: async () => {
				options.transformHeaders({});
				sent(options.onPayload(payload, actual));
				for (const event of events) options.onProviderStreamEvent(event);
				return { stopReason, ...(stopReason === "error" && { errorMessage: secret }) };
			},
		})),
	};
	const context = { modelRegistry: registry } as unknown as SearchContext;
	const client = createSearchProvider(codex, {
		get apiKey(): string {
			return readKey();
		},
	});
	return {
		registry,
		sent,
		readKey,
		context,
		run: (signal?: AbortSignal) => client.search("node", 2, signal, context),
	};
}

describe("openai-codex subscription provider", () => {
	it("uses one isolated Pi request, only hosted search, no key resolution or provider fetch", async () => {
		const stub = stubFetch([]);
		const { registry, run, sent, readKey } = fixture();
		const signal = new AbortController().signal;
		expect(await run(signal)).toEqual({ query: "node", results: [{ url: official, title: "Release", snippet: "" }] });
		expect(registry.find).toHaveBeenCalledWith(codex, model.id);
		expect(registry.streamSimple).toHaveBeenCalledTimes(1);
		const [selected, context, options] = registry.streamSimple.mock.calls[0];
		expect(selected).toBe(model);
		expect(context).toEqual({
			messages: [
				{
					role: "user",
					content: [{ type: "text", text: expect.stringContaining("Query: node") }],
					timestamp: expect.any(Number),
				},
			],
		});
		expect(options).toEqual({
			signal,
			transport: "sse",
			maxRetries: 0,
			cacheRetention: "none",
			transformHeaders: expect.any(Function),
			onPayload: expect.any(Function),
			onProviderStreamEvent: expect.any(Function),
		});
		expect(sent).toHaveBeenCalledWith({ ...payload, tools: [{ type: "web_search" }] });
		expect(readKey).not.toHaveBeenCalled();
		expect(stub.calls).toEqual([]);
	});

	it("deduplicates in citation order and caps valid results, using URL for missing title", async () => {
		const second = "http://b.example";
		const { run } = fixture([
			created,
			search,
			message([
				null,
				{ ...citation, url: "file:///etc" },
				citation,
				{ ...citation, title: "Duplicate" },
				{ ...citation, url: second, title: " " },
				{ ...citation, url: "https://c.example" },
			]),
			completed,
		]);
		expect((await run()).results).toEqual([
			{ title: "Release", url: official, snippet: "" },
			{ title: second, url: second, snippet: "" },
		]);
	});

	// Keep Pi's real models.json composition, auth checks and request preparation.
	// Stub only the provider transport, after Pi has applied any configured headers.
	it.each([
		["unrelated model override", { modelOverrides: { "gpt-6-sol": { contextWindow: 64000 } } }, true],
		["provider headers", { headers: { "X-Extra": secret } }, false],
		["search model headers", { modelOverrides: { [model.id]: { headers: { Authorization: secret } } } }, false],
	] as const)("checks the effective Codex route with models.json: %s", async (_label, config, allowed) => {
		const dir = mkdtempSync(join(tmpdir(), "rpiv-codex-"));
		try {
			const modelsPath = join(dir, "models.json");
			writeFileSync(modelsPath, JSON.stringify({ providers: { [codex]: config } }));
			const credentials = new InMemoryCredentialStore();
			await credentials.modify(codex, async () => ({
				type: "oauth",
				access: secret,
				refresh: secret,
				expires: Date.now() + 3600000,
			}));
			const runtime = await ModelRuntime.create({ credentials, modelsPath, allowModelNetwork: false });
			const modelRegistry = new ModelRegistry(runtime);
			expect(modelRegistry.getError()).toBeUndefined();
			const dispatch = vi
				.spyOn(modelRegistry.getProvider(codex)!, "streamSimple")
				.mockImplementation((actual, _, hooks) => {
					hooks?.onPayload?.(payload, actual);
					for (const event of success) hooks?.onProviderStreamEvent?.(event, actual);
					const stream = createAssistantMessageEventStream();
					stream.push({ type: "done", reason: "stop", message: fauxAssistantMessage("done") });
					return stream;
				});
			const result = createSearchProvider(codex, {}).search("node", 2, undefined, { modelRegistry });
			if (allowed) {
				await expect(result).resolves.toMatchObject({ results: [{ url: official }] });
				expect(dispatch).toHaveBeenCalledTimes(1);
			} else {
				await expect(result).rejects.toThrow(/ChatGPT search/);
				expect(dispatch).not.toHaveBeenCalled();
			}
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("rejects a missing registry", async () => {
		await expect(createSearchProvider(codex, {}).search("node", 2)).rejects.toThrow(/login openai-codex/);
	});
	it.each([
		["unknown model", { find: () => undefined }],
		["unavailable model", { getAvailable: () => [] }],
		["different available endpoint", { getAvailable: () => [{ ...model, baseUrl: "https://wrong.example" }] }],
		["wrong provider", { getProvider: () => ({ ...provider, id: "openai" }) }],
		["non-subscription", { getProvider: () => ({ ...provider, auth: { oauth: { isSubscription: false } } }) }],
		["API-key capable override", { getProvider: () => ({ ...provider, auth: { ...provider.auth, apiKey: {} } }) }],
		["API key", { isUsingOAuth: () => false }],
		["runtime override", { getProviderAuthStatus: () => ({ source: "runtime", configured: true }) }],
		["unconfigured login", { getProviderAuthStatus: () => ({ source: "stored", configured: false }) }],
		["extension override", { getRegisteredProviderIds: () => [codex] }],
		["registry error", { getError: () => secret }],
		[
			"throwing registry",
			{
				getProvider: () => {
					throw new Error(secret);
				},
			},
		],
	] as const)("rejects %s before streaming", async (_label, overrides) => {
		const { registry, run, readKey } = fixture();
		Object.assign(registry, overrides);
		await expect(run()).rejects.toThrow(/^ChatGPT search needs .*Run \/login openai-codex in Pi\.$/);
		expect(registry.streamSimple).not.toHaveBeenCalled();
		expect(readKey).not.toHaveBeenCalled();
	});
	it.each([
		{ api: "openai-responses" },
		{ baseUrl: "https://api.openai.com" },
		{ provider: "openai" },
		{ id: "unknown" },
		{ headers: { Authorization: secret } },
	])("rejects an overridden model %j", async (override) => {
		const { registry, run } = fixture();
		const replacement = { ...model, ...override };
		registry.find.mockReturnValue(replacement);
		registry.getAvailable = () => [replacement];
		await expect(run()).rejects.toThrow(/login openai-codex/);
		expect(registry.streamSimple).not.toHaveBeenCalled();
	});
	it("rejects dispatch if Pi skips the resolved header check", async () => {
		const { registry, run, sent } = fixture();
		const original = registry.streamSimple.getMockImplementation()!;
		registry.streamSimple.mockImplementation((actual, context, hooks) =>
			original(actual, context, { ...hooks, transformHeaders: () => ({}) }),
		);
		await expect(run()).rejects.toThrow(/verified web citations/);
		expect(sent).not.toHaveBeenCalled();
	});
	it("rechecks the actual request route in onPayload", async () => {
		const { registry, run, sent } = fixture();
		const original = registry.streamSimple.getMockImplementation()!;
		registry.streamSimple.mockImplementation((_actual, context, hooks) =>
			original({ ...model, baseUrl: "https://wrong.example" }, context, hooks),
		);
		await expect(run()).rejects.toThrow(/verified web citations/);
		expect(sent).not.toHaveBeenCalled();
	});

	it.each([
		["prose only", [created, message([]), completed]],
		["citations without search", [created, message(), completed]],
		["progress only", [created, { type: "response.web_search_call.completed" }, message(), completed]],
		[
			"consulted sources only",
			[
				created,
				done({
					type: "web_search_call",
					status: "completed",
					action: { type: "search", sources: [{ url: official }] },
				}),
				message([]),
				completed,
			],
		],
		["annotation event only", [created, search, success[3], message(null), completed]],
		[
			"malformed citations",
			[
				created,
				search,
				message([
					{},
					null,
					{ url: official },
					...[
						"ftp://example.com",
						"/relative",
						"https:///host",
						"https://x:y@host",
						"https://x y",
						"https://[",
						3,
					].map((url) => ({ ...citation, url })),
				]),
				completed,
			],
		],
		["commentary", [created, search, message([citation], { phase: "commentary" }), completed]],
		["refusal", [created, search, message([citation], { content: [{ type: "refusal" }] }), completed]],
		[
			"failed action",
			[
				created,
				done({ type: "web_search_call", status: "failed", action: { type: "search" } }),
				message(),
				completed,
			],
		],
		[
			"terminal refusal",
			[
				created,
				search,
				message(),
				{
					...completed,
					response: {
						...completed.response,
						output: [{ type: "message", status: "completed", content: [{ type: "refusal" }] }],
					},
				},
			],
		],
		[
			"terminal error",
			[created, search, message(), { ...completed, response: { ...completed.response, error: secret } }],
		],
		["missing terminal", [created, search, message()]],
		["failed terminal", [created, search, message(), { type: "response.failed", error: secret }]],
		["incomplete terminal", [created, search, message(), { type: "response.incomplete" }]],
		[
			"incomplete status",
			[created, search, message(), { ...completed, response: { ...completed.response, status: "incomplete" } }],
		],
		[
			"wrong response",
			[created, search, message(), { ...completed, response: { ...completed.response, id: "other" } }],
		],
		["second response", [created, search, created, message(), completed]],
	] as const)("fails closed on %s", async (_label, events) => {
		await expect(fixture([...events]).run()).rejects.toThrow(
			/^ChatGPT search did not complete with verified web citations\.$/,
		);
	});
	it("discards complete citations on Pi error and never exposes raw registry failures", async () => {
		const { registry, run } = fixture(success, "error");
		await expect(run()).rejects.toThrow(/^ChatGPT search did not complete with verified web citations\.$/);
		registry.streamSimple.mockImplementation(() => {
			throw new Error(secret);
		});
		await expect(run()).rejects.toThrow(/^ChatGPT search did not complete with verified web citations\.$/);
	});
	it("does not carry evidence into another search on the same provider", async () => {
		const events = [...success];
		const { run } = fixture(events);
		expect((await run()).results).toHaveLength(1);
		events.splice(1, 1);
		await expect(run()).rejects.toThrow(/verified web citations/);
	});
	it("does not start an already cancelled request", async () => {
		const { run, registry } = fixture();
		await expect(run(AbortSignal.abort())).rejects.toMatchObject({ name: "AbortError" });
		expect(registry.streamSimple).not.toHaveBeenCalled();
	});
});

function register() {
	const { pi, captured } = createMockPi();
	registerWebTools(pi);
	return captured;
}
function schema(captured: ReturnType<typeof register>) {
	const params = captured.tools.get("web_search")?.parameters as unknown as {
		properties: { provider: { anyOf: Array<{ const: string }> } };
	};
	return params.properties.provider.anyOf.map((p) => p.const);
}
async function execute(context: SearchContext, override?: string, signal?: AbortSignal) {
	const ctx = { ...createMockCtx(), model: { provider: "anthropic" }, ...context };
	return (await register()
		.tools.get("web_search")
		?.execute?.(
			"tc",
			{ query: "node", provider: override } as never,
			signal as never,
			undefined as never,
			ctx as never,
		)) as unknown as { content: Array<{ text: string }>; details: Record<string, unknown> };
}
const firecrawl = {
	match: (url: string) => url === "http://firecrawl.local/v2/search",
	response: () =>
		Response.json({ success: true, data: { web: [{ title: "Firecrawl hit", url: "https://fc.example/" }] } }),
};

describe("registered Codex routing", () => {
	it("searches from another chat model, honors overrides and never calls Firecrawl on Codex success", async () => {
		const stub = stubFetch([firecrawl]);
		const { context, registry } = fixture();
		expect((await execute(context)).details).toEqual({
			query: "node",
			backend: codex,
			resultCount: 1,
			results: [{ title: "Release", url: official, snippet: "" }],
		});
		expect(stub.calls).toEqual([]);
		expect((await execute(context, "firecrawl")).details.backend).toBe("firecrawl");
		expect(registry.streamSimple).toHaveBeenCalledTimes(1);
		expect(stub.calls).toHaveLength(1);
	});
	it("uses one visible Firecrawl fallback with safe diagnostics", async () => {
		const stub = stubFetch([firecrawl]);
		const { context } = fixture(success, "error");
		const result = await execute(context);
		expect(result.details).toMatchObject({ backend: "firecrawl", fallbackFrom: codex, resultCount: 1 });
		expect(result.content[0].text).toMatch(
			/^Note: openai-codex search failed .*results are from fallback provider firecrawl\./,
		);
		expect(result.content[0].text).not.toContain(secret);
		expect(stub.calls.map((c) => c.url)).toEqual(["http://firecrawl.local/v2/search"]);
	});
	it("reports both failures", async () => {
		const stub = stubFetch([{ ...firecrawl, response: () => new Response("unavailable", { status: 503 }) }]);
		await expect(execute(fixture([]).context)).rejects.toThrow(
			/^openai-codex search failed: ChatGPT .*; fallback firecrawl also failed: Firecrawl Search API error \(503\)/,
		);
		expect(stub.calls).toHaveLength(1);
	});
	it("never falls back on explicit failure or cancellation, even when Pi alone reports the abort", async () => {
		const stub = stubFetch([firecrawl]);
		await expect(execute(fixture([]).context, codex)).rejects.toThrow(/verified web citations/);
		await expect(execute(fixture(success, "aborted").context)).rejects.toMatchObject({ name: "AbortError" });
		await expect(execute(fixture().context, undefined, AbortSignal.abort())).rejects.toMatchObject({
			name: "AbortError",
		});
		expect(stub.calls).toEqual([]);
	});
	it("keeps independent Firecrawl native fetch", async () => {
		const stub = stubFetch([
			{
				match: (url) => url === "http://firecrawl.local/v2/scrape",
				response: () => Response.json({ success: true, data: { markdown: "page" } }),
			},
		]);
		await register()
			.tools.get("web_fetch")
			?.execute?.(
				"tc",
				{ url: "https://example.com/page" } as never,
				undefined as never,
				undefined as never,
				createMockCtx(),
			);
		expect(stub.calls.map((c) => c.url)).toEqual(["http://firecrawl.local/v2/scrape"]);
	});
	it("exposes login-capable fallback, ignores stray keys and refreshes the schema without prompts", async () => {
		writeConfig({ ...routing, provider: "firecrawl", fallbackProvider: codex });
		expect(schema(register())).toEqual(["firecrawl", codex]);
		const config = { ...routing, provider: "firecrawl", apiKeys: { [codex]: "ignored-key" }, apiKey: "legacy" };
		writeConfig(config);
		const captured = register();
		expect(schema(captured)).not.toContain(codex);
		const ctx = createMockCtx({ hasUI: true });
		const command = captured.commands.get("web-tools")!;
		(ctx.ui.select as ReturnType<typeof vi.fn>).mockResolvedValueOnce("ChatGPT (Codex) (Pi login required)");
		await command.handler("", ctx as never);
		expect(ctx.ui.input).not.toHaveBeenCalled();
		expect(readConfig()).toEqual({ ...config, provider: codex });
		expect(schema(captured)[0]).toBe(codex);
		await command.handler("--show", ctx as never);
		const show = (ctx.ui.notify as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0];
		expect(show).toContain("openai-codex: Pi login required (/login openai-codex; not checked)");
		expect(show).not.toContain("igno");
	});
});
