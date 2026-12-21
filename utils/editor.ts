import { toggleSelection } from './selection';
import { useEffect, useRef, useState } from 'react';
import { OpticalElement as Element } from '../types';

type Setup = {sequence:boolean; name:string; elements:Element[]};

export function useEditor(initial: Element[] = [], name = 'Untitled setup') {
  const [history, setHistory] = useState({past: [] as Setup[], current: {name,elements:initial,sequence:initial.some(e=>e.links)}, future: [] as Setup[]});
  const [ids, select] = useState<string[]>([]);
  const {elements} = history.current;
  const selectedId = ids.at(-1) ?? null;
  const selected = elements.filter(el => ids.includes(el.id));
  const locked = selected.some(el => el.locked);
  const pointer = useRef(false);
  const merged = useRef(false);

  function setElements(change: Element[] | ((items: Element[]) => Element[]), nextName?:string, sequence?:boolean) {
    const merge = pointer.current && merged.current;
    merged.current = true;
    setHistory(h => ({
      past: merge ? h.past : [...h.past.slice(-99), h.current],
      current: {
        sequence: sequence ?? h.current.sequence,
        name: nextName ?? h.current.name,
        elements: typeof change === 'function' ? change(h.current.elements) : change
      },
      future: []
    }));
  }

  function travel(back: boolean) {
    select([]);
    setHistory(h => {
      const from = back ? h.past : h.future;
      if (!from.length) return h;
      return {
        current: from.at(-1)!,
        past: back ? from.slice(0,-1) : [...h.past,h.current],
        future: back ? [...h.future,h.current] : from.slice(0,-1)
      };
    });
  }

  useEffect(() => {
    const start = () => { pointer.current = true; merged.current = false; };
    const stop = () => { pointer.current = false; };
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || (e.target as HTMLElement).closest('input,textarea,select')) return;
      if ((e.metaKey || e.ctrlKey) && ['y','z'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        travel(!e.shiftKey && e.key.toLowerCase() === 'z');
      }
    };
    window.addEventListener('pointerdown', start, true);
    window.addEventListener('pointerup', stop, true);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', start, true);
      window.removeEventListener('pointerup', stop, true);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('keydown', key);
    };
  }, []);

  function setSelectedId(id: string | null, toggle = false) {
    if (!id) return select([]);
    if (!toggle && ids.includes(id)) select([...ids.filter(i=>i!==id),id]);
    else select(toggleSelection(elements,toggle ? ids : [],id));
  }

  function patch(data: Partial<Element>) {
    setElements(items => items.map(el => ids.includes(el.id) ? {...el,...data} : el));
  }

  function handleUpdateElement(id: string, data: Partial<Element>, moving=ids) {
    const target = elements.find(el => el.id === id);
    if (!target || target.locked || elements.some(el=>el.locked && moving.includes(el.id))) return;
    const dx = (data.x ?? target.x) - target.x, dy = (data.y ?? target.y) - target.y;
    setElements(items => items.map(el => el.id === id ? {...el,...data} :
      moving.includes(el.id) && (dx || dy) ? {...el,x:el.x+dx,y:el.y+dy} : el));
  }

  function handleDuplicateElement() {
    const groups = new Map<string,string>();
    const copyIds = new Map(selected.map(el=>[el.id,crypto.randomUUID()]));
    const copyLinks = (links:Element['links']) => links?.filter(l=>copyIds.has(l.to))
      .map(l=>({...l,to:copyIds.get(l.to)!}));
    const copies = selected.map(el => {
      if (el.group && !groups.has(el.group)) groups.set(el.group,crypto.randomUUID());
      return {...el,id:copyIds.get(el.id)!,links:copyLinks(el.links),storedLinks:copyLinks(el.storedLinks),group:el.group ? groups.get(el.group) : undefined,
        locked:false,x:el.x+30,y:el.y+30};
    });
    setElements([...elements,...copies]);
    select(copies.map(el => el.id));
  }

  function handleDeleteElement() {
    if (locked) return;
    setElements(elements.filter(el => !ids.includes(el.id)).map(el=>({
      ...el,links:el.links?.filter(l=>!ids.includes(l.to)),
      storedLinks:el.storedLinks?.filter(l=>!ids.includes(l.to))
    })));
    select([]);
  }

  return { sequence:history.current.sequence, name:history.current.name, elements, setElements, ids, select, selectedId, setSelectedId, patch, locked, travel,
    grouped:selected.some(el => el.group), undo:history.past.length, redo:history.future.length,
    handleUpdateElement, handleDuplicateElement, handleDeleteElement };
}
