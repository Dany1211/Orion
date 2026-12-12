import { API_ENDPOINTS } from "./endpoints";

export interface ChatMessageItem {
  role: string;
  content: string;
}

export interface SendChatMessagePayload {
  projectId: string;
  messages: ChatMessageItem[];
  clientContext?: any;
}

/**
 * Sends a chat message payload to the assistant API.
 * Validates the HTTP status and returns the Response object.
 */
export async function sendChatMessage(payload: SendChatMessagePayload): Promise<Response> {
  const res = await fetch(API_ENDPOINTS.CHAT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Server responded with ${res.status}`);
  }

  return res;
}

/**
 * Streams a chat assistant response chunk-by-chunk via callback.
 */
export async function streamChatMessage(
  payload: SendChatMessagePayload,
  onChunk: (chunk: string, accumulatedText: string) => void
): Promise<string> {
  const res = await sendChatMessage(payload);

  if (!res.body) {
    throw new Error("No response body");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let streamedText = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    streamedText += chunk;
    onChunk(chunk, streamedText);
  }

  return streamedText;
}

export const sendChatMessageApi = sendChatMessage;

