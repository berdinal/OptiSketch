import { useRef, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import type { AiConnection } from '../services/aiRequest';

type Props = {
  connection?: AiConnection;
  onChange: (connection?: AiConnection) => void;
  disabled: boolean;
};

const defaultModel = 'gpt-5-mini';

export function AiSettings({connection, onChange, disabled}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const close = () => dialog.current?.close();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const apiKey = String(data.get('apiKey') ?? '').trim();
    const model = String(data.get('model') ?? '').trim();
    if (!apiKey || !model || !globalThis.isSecureContext) return;

    onChange({ apiKey, model });
    close();
  }

  return <>
    <button type="button" className="tool" aria-label="AI settings" title="AI settings"
      disabled={disabled} onClick={() => dialog.current?.showModal()}>
      <KeyRound/><span>AI settings</span>
    </button>
    <dialog ref={dialog} onClose={() => form.current?.reset()} aria-labelledby="ai-settings-title"
      className="m-auto rounded-xl p-6 w-[440px] max-w-[calc(100%-2rem)] backdrop:bg-slate-950/50">
      <form ref={form} onSubmit={save} className="space-y-4" autoComplete="off">
        <h2 id="ai-settings-title" className="text-lg font-semibold">AI settings</h2>
        <p>Use your own OpenAI key for Generate and Edit with AI. Requests go directly to OpenAI and use your project’s quota. Your key clears when you reload or close this tab.</p>
        {connection && <p role="status">A key is active for this tab.</p>}
        {!globalThis.isSecureContext && <p role="status">Open OptiSketch over HTTPS or localhost to use your key.</p>}
        <label className="block">
          <span>OpenAI API key</span>
          <input name="apiKey" type="password" autoComplete="off" required
            className="block w-full border rounded-lg p-2"/>
        </label>
        <label className="block">
          <span>Model</span>
          <input name="model" defaultValue={connection?.model ?? defaultModel} required
            className="block w-full border rounded-lg p-2"/>
        </label>
        <div className="flex flex-wrap gap-2 justify-end">
          {connection && <button type="button" className="tool" onClick={() => { onChange(undefined); close(); }}>Remove key</button>}
          <button type="button" className="tool" onClick={close}>Close</button>
          <button type="submit" className="primary" disabled={!globalThis.isSecureContext}>Use key</button>
        </div>
      </form>
    </dialog>
  </>;
}
