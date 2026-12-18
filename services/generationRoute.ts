import { editDesign, editInput, EditError } from './edit';
import OpenAI from 'openai';
import type { Connect } from 'vite';
import { design } from './openai';

export function generationRoute(client: OpenAI | null, model = 'gpt-6-luna'): Connect.NextHandleFunction {
  return async (req, res) => {
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','no-store');
    const send = (code: number, body: object) => {
      res.statusCode = code;
      res.end(JSON.stringify(body));
    };
    if (req.method === 'GET') return send(200,{enabled: !!client});
    if (req.method !== 'POST') return send(405,{error:'Use POST.'});
    if (!client) return send(503,{error:'Configure OPENAI_API_KEY and restart OptiSketch.'});
    if (req.headers.origin && !['http://','https://'].some(s=>req.headers.origin===s+req.headers.host)) {
      return send(403,{error:'Use the local OptiSketch app.'});
    }
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      return send(415,{error:'Expected JSON.'});
    }
    let input: string;
    let edit: ReturnType<typeof editInput.parse> | undefined;
    try {
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 256000) return send(413,{error:'Request too long.'});
      }
      const payload = JSON.parse(body);
      input = payload?.description;
      if (payload?.edit !== undefined) {
        const parsed=editInput.safeParse(payload.edit);
        if (!parsed.success) return send(400,{error:'Invalid setup or selection.'});
        edit=parsed.data;
      }
      if (typeof input !== 'string' || !input.trim() || input.length>4000) throw new Error();
    } catch {
      return send(400,{error:'Enter a description between 1 and 4,000 characters.'});
    }
    try {
      const elements = edit ? await editDesign(client,model,input.trim(),edit)
        : await design(client,model,input.trim());
      send(200,{elements});
    } catch (error) {
      if (error instanceof EditError) return send(422,{error:error.message});
      const status = error instanceof OpenAI.APIError ? error.status : undefined;
      if (status===401) return send(502,{error:'OpenAI rejected the configured API key.'});
      if (status===429) return send(429,{error:'OpenAI rate limit or quota reached. Check usage or retry later.'});
      if (status===404 || status===403) return send(502,{error:'Check OPENAI_MODEL and your OpenAI project permissions.'});
      send(502,{error:'OpenAI could not produce a valid setup. Retry or simplify the description.'});
    }
  };
}
