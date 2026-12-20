import { AnthropicProvider, type AnthropicSearchSettings } from "./anthropic.ts";
import { BraveProvider } from "./brave.ts";
import { ExaProvider } from "./exa.ts";
import { FirecrawlProvider } from "./firecrawl.ts";
import { JinaProvider } from "./jina.ts";
import { OllamaProvider } from "./ollama.ts";
import { OpenAICodexProvider } from "./openai-codex.ts";
import { PerplexityProvider } from "./perplexity.ts";
import { SearxngProvider } from "./searxng.ts";
import { SerperProvider } from "./serper.ts";
import { TavilyProvider } from "./tavily.ts";
import type { FullProvider, SearchProvider } from "./types.ts";
import { YouComProvider } from "./youcom.ts";

export interface ProviderCredentials {
	apiKey?: string;
	baseUrl?: string;
}

// Non-credential, provider-specific settings read from config.json. Only
// Anthropic has any today (search model and max searches per call).
export interface ProviderSettings {
	anthropic?: AnthropicSearchSettings;
}

// The return union mirrors the role split: Brave/Serper/SearXNG/Perplexity/
// Anthropic/Codex are search-only; the other six expose native fetch endpoints too
// (FullProvider). Consumers narrow with `"fetch" in provider` when they need
// to dispatch on capability.
export function createSearchProvider(
	name: string,
	creds: ProviderCredentials,
	settings: ProviderSettings = {},
): SearchProvider | FullProvider {
	if (name === "openai-codex") return new OpenAICodexProvider();
	const apiKey = creds.apiKey ?? "";
	switch (name) {
		case "brave":
			return new BraveProvider(apiKey);
		case "tavily":
			return new TavilyProvider(apiKey);
		case "serper":
			return new SerperProvider(apiKey);
		case "exa":
			return new ExaProvider(apiKey);
		case "youcom":
			return new YouComProvider(apiKey);
		case "jina":
			return new JinaProvider(apiKey);
		case "firecrawl":
			return new FirecrawlProvider({ apiKey: creds.apiKey, baseUrl: creds.baseUrl ?? "" });
		case "perplexity":
			return new PerplexityProvider(apiKey);
		case "searxng":
			return new SearxngProvider({ apiKey: creds.apiKey, baseUrl: creds.baseUrl ?? "" });
		case "ollama":
			return new OllamaProvider({ apiKey: creds.apiKey, baseUrl: creds.baseUrl ?? "" });
		case "anthropic":
			return new AnthropicProvider({ ...settings.anthropic, apiKey: creds.apiKey });
		default:
			throw new Error(`Unknown search provider: "${name}"`);
	}
}
