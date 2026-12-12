import { API_ENDPOINTS } from "./endpoints";

export interface SyncGithubPayload {
  projectId: string;
  repoUrl: string;
  branch?: string;
  token?: string;
}

/**
 * Fetches saved GitHub tracking integration details for a project.
 */
export async function getGithubTracking(projectId: string): Promise<Response> {
  return fetch(`${API_ENDPOINTS.GITHUB_TRACK}?projectId=${encodeURIComponent(projectId)}`);
}

/**
 * Syncs a GitHub repository to the project and runs repository analysis.
 */
export async function syncGithubRepository(payload: SyncGithubPayload): Promise<any> {
  const res = await fetch(API_ENDPOINTS.GITHUB_TRACK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      projectId: payload.projectId,
      repoUrl: payload.repoUrl,
      branch: payload.branch || "main",
      token: payload.token || undefined,
    }),
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.error || "Failed to fetch GitHub repository details");
  }

  return result;
}

/**
 * Disconnects the GitHub repository from the project.
 */
export async function disconnectGithubRepository(projectId: string): Promise<Response> {
  return fetch(`${API_ENDPOINTS.GITHUB_TRACK}?projectId=${encodeURIComponent(projectId)}`, {
    method: "DELETE",
  });
}

