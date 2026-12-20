import type { ProviderMeta, SearchContext, SearchProvider, SearchResponse, SearchResult } from "./types.ts";

const PROVIDER = "openai-codex";
const MODEL = "gpt-6.1-sol";
const BASE_URL = "https://chatgpt.com/backend-api";
const LOGIN_ERROR =
	"ChatGPT search needs Pi's built-in openai-codex subscription login. Run /login openai-codex in Pi.";
const SEARCH_ERROR = "ChatGPT search did not complete with verified web citations.";

export const OPENAI_CODEX_PROVIDER_META: ProviderMeta = {
	name: PROVIDER,
	label: "ChatGPT (Codex)",
	roles: ["search"],
	usesPiLogin: true,
};

type Registry = NonNullable<SearchContext["modelRegistry"]>;

// A models.json entry for a different Codex model can rebuild the entire
// catalog on each lookup. Compare the effective route, not object identity.
function isSearchModel(model: NonNullable<ReturnType<Registry["find"]>>) {
	return (
		model.provider === PROVIDER &&
		model.id === MODEL &&
		model.type === "chat" &&
		model.api === "openai-codex-responses" &&
		model.baseUrl === BASE_URL &&
		model.headers === undefined
	);
}

function subscriptionModel(registry: Registry) {
	const model = registry.find(PROVIDER, MODEL);
	const provider = registry.getProvider(PROVIDER);
	const status = registry.getProviderAuthStatus(PROVIDER);
	if (
		registry.getError() ||
		registry.getRegisteredProviderIds().includes(PROVIDER) ||
		provider?.id !== PROVIDER ||
		provider.baseUrl !== BASE_URL ||
		provider.headers !== undefined ||
		provider.auth.apiKey !== undefined ||
		provider.auth.oauth?.isSubscription !== true ||
		!model ||
		!isSearchModel(model) ||
		!registry.getAvailable().some(isSearchModel) ||
		status.source !== "stored" ||
		status.configured !== true ||
		registry.isUsingOAuth(model) !== true
	)
		return undefined;
	return model;
}

function record(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function citedResults(content: unknown): SearchResult[] {
	const results = new Map<string, SearchResult>();
	if (!Array.isArray(content)) return [];
	for (const part of content) {
		if (!record(part) || part.type !== "output_text") return [];
		if (!Array.isArray(part.annotations)) continue;
		for (const annotation of part.annotations) {
			if (!record(annotation) || annotation.type !== "url_citation") continue;
			const { url, title } = annotation;
			if (typeof url !== "string" || !/^https?:\/\/[^/]/i.test(url) || /[\s\\]/.test(url)) continue;
			const parsed = URL.parse(url);
			if (!parsed?.hostname || parsed.username || parsed.password || results.has(parsed.href)) continue;
			results.set(parsed.href, {
				url,
				title: typeof title === "string" && title.trim() ? title.trim() : url,
				snippet: "",
			});
		}
	}
	return [...results.values()];
}

function validTerminalItem(entry: unknown): boolean {
	if (!record(entry)) return false;
	if (entry.type === "reasoning") return true;
	if (entry.status !== "completed") return false;
	if (entry.type === "web_search_call") return true;
	return (
		entry.type === "message" &&
		Array.isArray(entry.content) &&
		entry.content.every((part) => record(part) && part.type === "output_text")
	);
}

// The Codex stream can end with response.output = []. The authoritative
// search action and annotated final message arrived as output_item.done.
// Never combine evidence across responses or infer citations from prose.
function captureSearch() {
	let responseId: string | undefined;
	let searched = false;
	let results: SearchResult[] | undefined;
	let completed = false;
	let failed = false;

	function onEvent(event: unknown) {
		if (!record(event) || completed || failed) {
			failed = true;
			return;
		}
		const { type, response, item } = event;
		switch (type) {
			case "response.created":
				if (responseId || !record(response) || typeof response.id !== "string" || !response.id) failed = true;
				else responseId = response.id;
				break;
			case "response.output_item.done":
				if (!responseId || !record(item) || results) {
					failed = true;
				} else if (item.type === "web_search_call") {
					if (item.status !== "completed") failed = true;
					else if (record(item.action) && item.action.type === "search") searched = true;
				} else if (item.type === "message") {
					if (item.status !== "completed" || item.role !== "assistant") failed = true;
					else if (item.phase === "final_answer" && searched) results = citedResults(item.content);
					else if (item.phase !== "commentary") failed = true;
				} else if (item.type !== "reasoning") failed = true;
				break;
			case "response.completed":
				completed =
					!!responseId &&
					record(response) &&
					response.id === responseId &&
					response.status === "completed" &&
					!response.error &&
					!response.incomplete_details &&
					Array.isArray(response.output) &&
					response.output.every(validTerminalItem);
				failed = !completed;
				break;
			case "error":
			case "response.failed":
			case "response.incomplete":
			case "response.cancelled":
			case "response.refusal.delta":
			case "response.refusal.done":
			case "response.web_search_call.failed":
				failed = true;
		}
	}
	return { onEvent, results: () => (completed && !failed ? results : undefined) };
}

function abortError() {
	const error = new Error("ChatGPT search aborted");
	error.name = "AbortError";
	return error;
}

export class OpenAICodexProvider implements SearchProvider {
	readonly name = PROVIDER;
	readonly label = OPENAI_CODEX_PROVIDER_META.label;

	async search(
		query: string,
		maxResults: number,
		signal?: AbortSignal,
		context?: SearchContext,
	): Promise<SearchResponse> {
		let failure = LOGIN_ERROR;
		try {
			if (signal?.aborted) throw abortError();
			const registry = context?.modelRegistry;
			const model = registry && subscriptionModel(registry);
			if (!registry || !model) throw new Error(failure);

			failure = SEARCH_ERROR;
			const capture = captureSearch();
			let headersChecked = false;
			let prepared = false;
			const prompt = `Use web_search to answer the query below. Give a short answer based only on search results, with inline web search citations to up to ${maxResults} distinct sources.\n\nQuery: ${query}`;
			const stream = registry.streamSimple(
				model,
				{
					messages: [{ role: "user", content: [{ type: "text", text: prompt }], timestamp: Date.now() }],
				},
				{
					signal,
					transport: "sse",
					maxRetries: 0,
					cacheRetention: "none",
					// Pi merges provider and model header overrides only at dispatch.
					// The built-in Codex adapter adds its own auth after this hook.
					transformHeaders(headers) {
						if (Object.keys(headers).length) throw new Error(SEARCH_ERROR);
						headersChecked = true;
						return headers;
					},
					onPayload(payload, actual) {
						if (
							prepared ||
							!headersChecked ||
							!isSearchModel(actual) ||
							!subscriptionModel(registry) ||
							!record(payload) ||
							payload.model !== MODEL ||
							payload.store !== false ||
							payload.stream !== true
						)
							throw new Error(SEARCH_ERROR);
						prepared = true;
						return { ...payload, tools: [{ type: "web_search" }] };
					},
					onProviderStreamEvent: capture.onEvent,
				},
			);
			const message = await stream.result();
			if (signal?.aborted || message.stopReason === "aborted") throw abortError();
			const results = capture.results();
			if (!prepared || message.stopReason !== "stop" || message.errorMessage || !results?.length)
				throw new Error(failure);
			return { query, results: results.slice(0, maxResults) };
		} catch (error) {
			// The orchestrator includes thrown messages in public fallback notes.
			if (signal?.aborted || (error instanceof Error && error.name === "AbortError")) throw abortError();
			throw new Error(failure);
		}
	}
}
