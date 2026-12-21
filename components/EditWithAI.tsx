import React, { useRef, useState } from 'react';
import { Loader2, PencilLine, X } from 'lucide-react';
import { OpticalElement } from '../types';
import { COMPONENT_CONFIG } from '../constants';
import { requestAi, type AiConnection } from '../services/aiRequest';
import { FigurePreview } from './FigureExport';

type Props = {
  elements: OpticalElement[];
  ids: string[];
  enabled: boolean | null;
  connection?: AiConnection;
  busy: boolean;
  apply: (next: OpticalElement[]) => void;
};

const name = (part: OpticalElement) => part.label || COMPONENT_CONFIG[part.type].name;

// Describe what actually changed, including implicit removal of incoming links.
function changes(before: OpticalElement[], after: OpticalElement[]) {
  const prior = new Map(before.map(e=>[e.id,e]));
  const lines: string[] = [];
  for (const part of after) {
    const old = prior.get(part.id);
    if (!old) {
      lines.push('Added '+name(part)+' ('+COMPONENT_CONFIG[part.type].name+') at '+part.x+', '+part.y+' mm');
      continue;
    }
    prior.delete(part.id);
    const keys = new Set([...Object.keys(old),...Object.keys(part)] as (keyof OpticalElement)[]);
    const fields = [...keys].filter(k=>JSON.stringify(old[k])!==JSON.stringify(part[k]));
    if (fields.length) {
      const describe = (e:OpticalElement,k:keyof OpticalElement,items:OpticalElement[])=>{
        const value=e[k];
        if (k==='links' || k==='storedLinks') return e[k]?.map(l=>{
          const dest=items.find(item=>item.id===l.to);
          return l.role+(l.color ? ' ('+l.color+')' : '')+' to '+(dest ? name(dest) : '?');
        }).join(', ') || 'none';
        if (k==='labelOffset' && e.labelOffset) return e.labelOffset.x+', '+e.labelOffset.y;
        if (value==null || value==='') return 'default';
        const unit = ['x','y','length','waist','focalLength','stopDiameter'].includes(k) ? ' mm' :
          ['rotation','axis','coneAngle','scatterAngle'].includes(k) ? '°' :
          ['cutoff','wavelength'].includes(k) ? ' nm' : '';
        return String(value)+unit;
      };
      const labels = fields.map(k=>{
        const field=k==='links' ? 'beams' : k.replace(/([A-Z])/g,' $1').toLowerCase();
        return field+' '+describe(old,k,before)+' → '+describe(part,k,after);
      });
      lines.push(name(old)+' · '+labels.join(', '));
    }
  }
  for (const part of prior.values()) lines.push('Removed '+name(part));
  return lines;
}

export function EditWithAI(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open,setOpen] = useState(false);
  return <>
    <button className="tool" title="Edit with AI" aria-label="Edit with AI"
      disabled={!props.elements.length || props.busy}
      onClick={()=>{setOpen(true);dialog.current?.showModal()}}>
      <PencilLine/><span>Edit with AI</span>
    </button>
    <dialog ref={dialog} onClose={()=>setOpen(false)} aria-label="Edit with AI"
      className="edit-ai m-auto rounded-xl w-[720px] shadow-xl backdrop:bg-slate-950/50">
      {open && <EditForm {...props} close={()=>dialog.current?.close()}/>}
    </dialog>
  </>;
}

function EditForm({elements,ids,enabled,connection,apply,close}:Props & {close:()=>void}) {
  const [prompt,setPrompt]=useState('');
  const [selectionOnly,setSelectionOnly]=useState(ids.length>0);
  const [draft,setDraft]=useState<OpticalElement[]>();
  const [original,showOriginal]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  const request=useRef<AbortController|null>(null);
  React.useEffect(()=>()=>request.current?.abort(),[]);
  const current=draft??elements;
  const selection=current.filter(e=>ids.includes(e.id));
  const summary=draft ? changes(elements,draft) : [];

  async function propose(event:React.FormEvent) {
    event.preventDefault();
    if (!prompt.trim() || pending) return;
    setError('');
    setPending(true);
    const controller=new AbortController();
    request.current=controller;
    try {
      const result = await requestAi({
        description: prompt.trim(),
        edit: {
          elements: current.map(({notes, storedLinks, ...part}) => part),
          selected: selection.map(e => e.id),
          selectionOnly: selectionOnly && !!selection.length,
        },
      }, connection, controller.signal);
      const next = result.map(e => {
        const old=current.find(item=>item.id===e.id);
        return {...e,notes:old?.notes,storedLinks:old?.storedLinks?.filter(link=>
          result.some(target=>target.id===link.to))};
      });
      if (!changes(current,next).length) {
        setError('No changes proposed. Check locks and selection or describe the edit differently.');
        return;
      }
      setDraft(next);
      showOriginal(false);
      setPrompt('');
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error instanceof Error ? error.message : 'Editing failed. Please try again.');
      }
    } finally {setPending(false)}
  }

  return <form className="p-5 space-y-3" onSubmit={propose}>
    <div className="flex items-center justify-between">
      <h2 className="font-semibold text-lg">Edit with AI</h2>
      <button type="button" className="tool" onClick={close} aria-label="Close AI editor"><X/></button>
    </div>
    {draft && <div className="flex gap-2">
      <button type="button" className="tool" aria-pressed={original} onClick={()=>showOriginal(true)}>Original</button>
      <button type="button" className="tool" aria-pressed={!original} onClick={()=>showOriginal(false)}>Proposed</button>
    </div>}
    <FigurePreview elements={original ? elements : current}/>
    {draft && <ul aria-label="Proposed changes" className="max-h-24 overflow-auto space-y-1">
      {summary.map((line,i)=><li key={i}>{line}</li>)}
    </ul>}
    {!!selection.length && <label className="block">
      <input type="checkbox" checked={selectionOnly} disabled={pending}
        onChange={e=>setSelectionOnly(e.target.checked)}/> Only edit selection ({selection.map(name).join(', ')})
    </label>}
    <textarea autoFocus aria-label="Describe edit" maxLength={4000} rows={2}
      className="w-full p-3 border rounded-lg text-sm" disabled={pending}
      placeholder={draft ? 'Refine the proposal, e.g. move the filter closer to M1…' :
        selectionOnly ? 'Move the selection 20 mm to the right…' : 'Add a neutral density filter in the reference arm…'}
      value={prompt} onChange={e=>setPrompt(e.target.value)}/>
    <p className="text-xs">{enabled===null ? 'Checking server…' : enabled ?
      'OpenAI receives the current diagram and request. Notes stay local. Locked components are protected.' :
      'Open AI settings to enter your OpenAI API key.'}</p>
    {error && <p role="alert" className="text-red-600">{error}</p>}
    <div className="flex flex-wrap gap-2 justify-end items-center">
      <button type="button" className="tool" onClick={close}>{draft?'Discard':'Cancel'}</button>
      <button type="submit" className={draft?'tool border':'primary'} disabled={!enabled||!prompt.trim()||pending}>
        {pending ? <><Loader2 size={16} className="animate-spin"/>Preparing…</> : draft?'Refine':'Preview edit'}
      </button>
      {draft && <button type="button" className="primary" disabled={pending||!summary.length}
        onClick={()=>{apply(draft);close()}}>Apply changes</button>}
    </div>
  </form>;
}
