export type AiProvider = "ollama" | "google" | "xai" | "grok-account";
export type AiModel = OllamaModel | GeminiModel | GrokModel | GrokAccountModel;

export type GrokModel = `grok-${string}`;

/** Grok through a signed-in Grok account (Grok CLI), stored as `grok-account:<model>`. */
export type GrokAccountModel = `grok-account:${string}`;
export const GROK_ACCOUNT_PREFIX = "grok-account:";

export function isGrokAccountModel(model: string): model is GrokAccountModel {
  return model.startsWith(GROK_ACCOUNT_PREFIX);
}

/** Reasoning effort, passed as the AI SDK's portable `reasoning` call option. Grok models only for now. */
export type AiEffort = "low" | "medium" | "high" | "xhigh";

export const AI_EFFORTS: AiEffort[] = ["low", "medium", "high", "xhigh"];

export const EFFORT_LABELS: Record<AiEffort, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
};

export function isAiEffort(value: unknown): value is AiEffort {
  return typeof value === "string" && (AI_EFFORTS as string[]).includes(value);
}

/** Any Grok model, through the API or a signed-in account. Both take a reasoning effort. */
export function isGrokModel(model: string): model is GrokModel {
  return model.startsWith("grok-");
}

export type OllamaModel = "llama3.2:3b" | "mistral:7b" | "llama2:13b" | "qwen2.5:7b";

export type GeminiModel =
  | "gemini-1.5-flash"
  | "gemini-1.5-flash-latest"
  | "gemini-1.5-flash-001"
  | "gemini-1.5-flash-002"
  | "gemini-1.5-flash-8b"
  | "gemini-1.5-flash-8b-latest"
  | "gemini-1.5-flash-8b-001"
  | "gemini-1.5-pro"
  | "gemini-1.5-pro-latest"
  | "gemini-1.5-pro-001"
  | "gemini-1.5-pro-002"
  | "gemini-2.0-flash"
  | "gemini-2.0-flash-001"
  | "gemini-2.0-flash-live-001"
  | "gemini-2.0-flash-lite"
  | "gemini-2.0-pro-exp-02-05"
  | "gemini-2.0-flash-thinking-exp-01-21"
  | "gemini-2.0-flash-exp"
  | "gemini-2.5-pro"
  | "gemini-2.5-flash"
  | "gemini-2.5-flash-lite"
  | "gemini-2.5-flash-image-preview"
  | "gemini-2.5-pro-exp-03-25"
  | "gemini-2.5-flash-preview-04-17"
  | "gemini-exp-1206"
  | "gemma-3-12b-it"
  | "gemma-3-27b-it";
