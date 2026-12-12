import { API_ENDPOINTS } from "./endpoints";

export interface ExtractTextResponse {
  text?: string;
  pages?: number;
  method?: string;
  error?: string;
}

/**
 * Uploads a document file to the server text extraction endpoint
 * and returns the extracted raw text content.
 */
export async function extractTextViaServer(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(API_ENDPOINTS.EXTRACT_TEXT, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Text extraction failed");
  }

  const data: ExtractTextResponse = await res.json();
  return data.text || "";
}

export const extractTextApi = extractTextViaServer;

