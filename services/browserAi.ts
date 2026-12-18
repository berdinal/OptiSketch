import OpenAI from 'openai';
import type { AiConnection, AiRequest } from './aiRequest';
import { editDesign, editInput, EditError } from './edit';
import { design } from './openai';

export async function requestWithBrowserKey(
  { description, edit }: AiRequest,
  { apiKey, model }: AiConnection,
  signal?: AbortSignal,
) {
  if (!globalThis.isSecureContext) {
    throw new Error('Using your API key requires HTTPS or localhost.');
  }

  const client = new OpenAI({
    apiKey,
    baseURL: 'https://api.openai.com/v1',
    dangerouslyAllowBrowser: true,
    timeout: 90000,
    maxRetries: 0,
    logLevel: 'off',
  });

  try {
    return edit
      ? await editDesign(client, model, description, editInput.parse(edit), signal)
      : await design(client, model, description, signal);
  } catch (error) {
    if (error instanceof EditError) throw error;
    if (error instanceof OpenAI.APIError) {
      switch (error.status) {
        case 401: throw new Error('OpenAI rejected your API key. Check it in AI settings.');
        case 403:
        case 404: throw new Error('Check the model name and your OpenAI project permissions.');
        case 429: throw new Error('OpenAI rate limit or quota reached. Check your usage or try again later.');
      }
    }
    throw new Error('OpenAI could not return a valid result. Check your connection or try a simpler request.');
  }
}
