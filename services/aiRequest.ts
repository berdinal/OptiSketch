import type { OpticalElement } from '../types';

export type AiConnection = { apiKey: string; model: string };

export type AiRequest = {
  description: string;
  edit?: {
    elements: OpticalElement[];
    selected: string[];
    selectionOnly: boolean;
  };
};

export async function requestAi(payload: AiRequest, connection?: AiConnection, signal?: AbortSignal) {
  if (connection) {
    const { requestWithBrowserKey } = await import('./browserAi');
    return requestWithBrowserKey(payload, connection, signal);
  }

  let response: Response;
  let result: { elements?: OpticalElement[]; error?: string };
  try {
    response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    result = await response.json();
  } catch {
    throw new Error('Cannot reach the OptiSketch generation server. Check your connection.');
  }
  if (!response.ok || !result.elements?.length) {
    throw new Error(result.error || 'OpenAI did not return a setup. Try a more specific description.');
  }
  return result.elements;
}
