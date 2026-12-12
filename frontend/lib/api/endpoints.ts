/**
 * Application API Endpoints
 * Centralizes all internal API routes and external API endpoints.
 */

export const API_ENDPOINTS = {
  EXTRACT_TEXT: "/api/extract-text",
  ANALYZE: "/api/analyze",
  GITHUB_TRACK: "/api/github/track",
  CHAT: "/api/chat",
  RISKS_VALIDATE_ISO: "/api/risks/validate-iso",
  METRICS_EVALUATE: "/api/metrics/evaluate",
} as const;

export const EXTERNAL_APIS = {
  GITHUB_BASE: "https://api.github.com",
  GROQ_CHAT_COMPLETIONS: "https://api.groq.com/openai/v1/chat/completions",
} as const;

export type ApiEndpoint = (typeof API_ENDPOINTS)[keyof typeof API_ENDPOINTS];

