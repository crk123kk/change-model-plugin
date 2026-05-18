/**
 * A switchable CC profile — mirrors what cc-switch stores per entry.
 * When activated, the non-empty fields overwrite the corresponding
 * env vars inside ~/.claude/settings.json.
 */
export interface CcProfile {
  /** Unique ID shown in the picker (e.g. "qianfan-glm5") */
  id: string;
  /** Human-readable name shown in the status bar */
  label: string;
  /** ANTHROPIC_MODEL — required */
  model: string;
  /** ANTHROPIC_AUTH_TOKEN — leave empty to keep the current token */
  apiKey?: string;
  /** ANTHROPIC_BASE_URL — leave empty to keep the current base URL */
  baseUrl?: string;
}

/** Env keys we read/write inside ~/.claude/settings.json */
export const MODEL_ENV_KEYS = [
  'ANTHROPIC_MODEL',
  'ANTHROPIC_DEFAULT_SONNET_MODEL',
  'ANTHROPIC_DEFAULT_OPUS_MODEL',
  'ANTHROPIC_DEFAULT_HAIKU_MODEL',
  'ANTHROPIC_REASONING_MODEL',
] as const;

export const AUTH_TOKEN_KEY = 'ANTHROPIC_AUTH_TOKEN';
export const BASE_URL_KEY   = 'ANTHROPIC_BASE_URL';

/** Minimal shape of ~/.claude/settings.json */
export interface ClaudeSettings {
  env?: Record<string, string>;
  [key: string]: unknown;
}
