import { arrange } from './utils/selection';
import { AiSettings } from './components/AiSettings';
import { requestAi, type AiConnection } from './services/aiRequest';
import { EditWithAI } from './components/EditWithAI';
import { useEditor } from './utils/editor';
import React, { useState, useRef } from 'react';
import { FigureExport } from './components/FigureExport';
import { examples } from './examples';
import { Sidebar, Outline } from './components/Sidebar';
import { Canvas } from './components/Canvas';
import { PropertyPanel } from './components/PropertyPanel';
import { OpticalElement, ComponentType } from './types';

import { Sparkles, Save, FolderOpen, Loader2, Sun, Moon, Undo2, Redo2, Group, Ungroup, LockKeyhole, UnlockKeyhole, Grid2X2, Plus, PanelLeft, PanelRight, X, ChevronDown, BookOpen } from 'lucide-react';

const App: React.FC = () => {
  const [canvasVersion, setCanvasVersion] = useState(0);
  const {elements,setElements,ids,select,selectedId,setSelectedId,handleUpdateElement,
    handleDeleteElement,handleDuplicateElement,locked,grouped,patch,travel,undo,redo} = useEditor(Object.values(examples)[0]);
  const [grid,setGrid] = useState(25);
  const pair = elements.filter(el => ids.includes(el.id));
  const [serverAiEnabled,setServerAiEnabled] = useState<boolean|null>(null);
  const [aiConnection,setAiConnection] = useState<AiConnection>();
  const aiEnabled = aiConnection ? true : serverAiEnabled;
  React.useEffect(()=>{
    fetch('/api/generate').then(r=>r.json()).then(data=>setServerAiEnabled(data.enabled===true))
      .catch(()=>setServerAiEnabled(false));
  },[]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('theme')==='dark');
  const [library,showLibrary] = useState(window.innerWidth>=1050);
  const [inspector,showInspector] = useState(window.innerWidth>=1050);
  React.useEffect(()=>{
    const breakpoint=window.matchMedia('(min-width:1050px)');
    const resize=()=>{showLibrary(breakpoint.matches);showInspector(breakpoint.matches)};
    breakpoint.addEventListener('change',resize);
    return ()=>breakpoint.removeEventListener('change',resize);
  },[]);
  const ai = useRef<HTMLDialogElement>(null);
  const compact = () => window.innerWidth<1050;
  const choose = (id:string|null, toggle=false) => {
    setSelectedId(id,toggle);
    if(id && !compact()) showInspector(true);
    if(compact()) {showLibrary(false); showInspector(false);}
  };
  function selectMany(next:string[]) {
    select(next);
    if (compact()) {showLibrary(false);showInspector(false);}
  }
  const replace = (next: OpticalElement[]) => {
    setElements(next);
    setSelectedId(null);
    setErrorMsg(null);
    setCanvasVersion(v=>v+1);
    if(compact()) {showLibrary(false);showInspector(false);}
  };
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<SVGSVGElement>(null);

  const selectedElement = elements.find((el) => el.id === selectedId) || null;

  const handleAddElement = (type: ComponentType, point?: {x:number;y:number}) => {
    const box = canvasRef.current!.viewBox.baseVal;
    const center = {x:Math.round((box.x+box.width/2)/5)*5,y:Math.round((box.y+box.height/2)/5)*5};
    while (!point && elements.some(el=>Math.hypot(center.x-el.x,center.y-el.y)<55)) center.y+=60;
    const newElement: OpticalElement = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      ...(point ?? center),
      ...(elements.some(e=>e.links) ? {links:[]} : {}),
      rotation: type === ComponentType.DICHROIC ? 45 : 0,
      label: type === ComponentType.ARROW ? "Note" : undefined,
    };
    setElements((prev) => [...prev, newElement]);
    choose(newElement.id);
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const next = await requestAi({description:aiPrompt.trim()}, aiConnection);
      replace(next);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    const jsonString = JSON.stringify(elements, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `optical-setup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  React.useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') ||
          (event.target as HTMLElement).closest('input,textarea,select')) return;
      const command=event.metaKey || event.ctrlKey;
      const key=event.key.toLowerCase();
      if (command && key==='a') {
        event.preventDefault();
        selectMany(elements.map(el=>el.id));
      } else if (command && key==='d' && ids.length) {
        event.preventDefault();
        if (!event.repeat) handleDuplicateElement();
      } else if (!command && selectedElement && !locked && event.key.startsWith('Arrow')) {
        event.preventDefault();
        const step=event.shiftKey ? 10 : 1;
        const dx=key==='arrowright'?step:key==='arrowleft'?-step:0;
        const dy=key==='arrowdown'?step:key==='arrowup'?-step:0;
        handleUpdateElement(selectedElement.id,{x:selectedElement.x+dx,y:selectedElement.y+dy});
      } else if (command && key==='s') {
        event.preventDefault();
        handleSave();
      } else if (event.key==='Escape') {
        choose(null);
      } else if (ids.length && !locked && ['Delete','Backspace'].includes(event.key)) {
        event.preventDefault();
        handleDeleteElement();
      }
    };
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  });

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const loadedElements = JSON.parse(content);
        
        // Basic validation
        if (Array.isArray(loadedElements) && loadedElements.every(el => el && typeof el.id === 'string'
          && Object.values(ComponentType).includes(el.type) && [el.x, el.y, el.rotation].every(Number.isFinite)
          && (el.links == null || (Array.isArray(el.links) && el.links.every((l:any)=>l &&
            ['Illumination','Object','Reference'].includes(l.role) && loadedElements.some(target=>target?.id===l.to))))
          && (el.label == null || typeof el.label === 'string'))
          && new Set(loadedElements.map(el => el.id)).size === loadedElements.length) {
            replace(loadedElements);
        } else {
            setErrorMsg("Invalid file format. Expected a JSON array.");
        }
      } catch (err) {
        console.error(err);
        setErrorMsg("Failed to read file. Please ensure it is a valid JSON.");
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset input
  };

  return (
    <div className={isDarkMode?'studio night':'studio'}>
      <header className="topbar">
        <h1><svg viewBox="0 0 36 36" width="34" height="34" fill="none" strokeWidth="2" strokeLinejoin="round">
          <rect width="36" height="36" rx="10" fill="#285de0"/>
          <path d="M7 26L18 7L29 26Z" stroke="white"/><path d="M3 19H17L33 13M17 19L33 21" stroke="#92edff"/>
        </svg>OptiSketch</h1>
        <label className="picker tool"><BookOpen size={16}/>Examples<ChevronDown size={14}/>
          <select aria-label="Open example setup" value="" onChange={e=>replace(examples[e.target.value])}>
            <option value="" disabled>Open example setup</option>
            {Object.keys(examples).map(name=><option key={name}>{name}</option>)}
          </select>
        </label>
        <button className="tool" title="New blank setup" onClick={()=>replace([])}><Plus/> <span>New</span></button>
        <div className="grow"/>
        <AiSettings connection={aiConnection} onChange={setAiConnection} disabled={isGenerating}/>
        <button className="tool" title="Generate with AI" disabled={isGenerating} onClick={()=>ai.current?.showModal()}>
          {isGenerating ? <Loader2 className="animate-spin"/>:<Sparkles/>}<span>Generate</span>
        </button>
        <button className="tool" title="Switch theme" onClick={()=>{localStorage.setItem('theme',isDarkMode?'light':'dark');setIsDarkMode(!isDarkMode)}}>
          {isDarkMode?<Sun/>:<Moon/>}
        </button>
        <i/>
        <input hidden type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json"/>
        <button className="tool" title="Open JSON" onClick={handleLoadClick}><FolderOpen/><span>Open</span></button>
        <button className="tool" title="Save JSON" onClick={handleSave}><Save/><span>Save</span></button>
        <FigureExport elements={elements}/>
      </header>
      <dialog ref={ai} className="m-auto rounded-xl p-6 w-[440px] backdrop:bg-slate-950/50">
        <form className="space-y-4" onSubmit={e=>{e.preventDefault();ai.current?.close();handleAiGenerate()}}>
          <h2 className="flex items-center justify-between font-semibold text-lg">Generate a setup<button type="button" onClick={()=>ai.current?.close()} aria-label="Close"><X size={18}/></button></h2>
          <textarea maxLength={4000} aria-label="Describe setup" placeholder="Describe the optics and beam path…" className="w-full border rounded-lg p-3" rows={4} value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)}/>
          {aiEnabled===null ? <p>Checking generation server…</p> : aiEnabled ?
            <p>Your description will be sent to OpenAI. The generated setup replaces the bench and can be undone.</p> :
            <p>Open AI settings to enter your OpenAI API key.</p>}
          <button disabled={!aiEnabled || !aiPrompt.trim()} className="primary">Generate</button>
        </form>
      </dialog>
      <nav className="tools">
        <button className="tool" aria-pressed={library} title="Components" onClick={()=>{showLibrary(!library);if(compact())showInspector(false)}}><PanelLeft/></button>
        <i/>
        <button className="tool" title="Undo" disabled={!undo} onClick={()=>travel(true)}><Undo2/></button>
        <button className="tool" title="Redo" disabled={!redo} onClick={()=>travel(false)}><Redo2/></button>
        <i/>
        <button className="tool" title="Group" disabled={ids.length<2 || locked} onClick={()=>patch({group:crypto.randomUUID()})}><Group/><span>Group</span></button>
        <button className="tool" title="Ungroup" disabled={!grouped || locked} onClick={()=>patch({group:undefined})}><Ungroup/><span>Ungroup</span></button>
        <button className="tool" title={locked?'Unlock':'Lock'} disabled={!ids.length} onClick={()=>patch({locked:!locked})}>{locked?<UnlockKeyhole/>:<LockKeyhole/>}<span>{locked?'Unlock':'Lock'}</span></button>
        <div className="grow"/>
        <EditWithAI elements={elements} ids={ids} enabled={aiEnabled} connection={aiConnection} busy={isGenerating} apply={replace}/>
        <i/>
        <label className="tool"><Grid2X2/><select aria-label="Grid spacing" value={grid} onChange={e=>setGrid(+e.target.value)}>
          {[5,10,25,50].map(n=><option key={n} value={n}>{n} mm</option>)}
        </select></label>
        <i/>
        <button className="tool" aria-pressed={inspector} title="Inspector" onClick={()=>{showInspector(!inspector);if(compact())showLibrary(false)}}><PanelRight/></button>
      </nav>
      <div className="workspace">
        {library && <Sidebar onAdd={handleAddElement}/>}
        <main className="flex-1 relative flex flex-col">
            {errorMsg && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500/90 text-white px-4 py-2 rounded shadow-lg text-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                    <span>{errorMsg}</span>
                    <button onClick={() => setErrorMsg(null)} className="ml-2 hover:bg-white/20 rounded p-0.5">✕</button>
                </div>
            )}
            <Canvas grid={grid} ids={ids} locked={locked} key={canvasVersion}
                elements={elements} 
                selectedId={selectedId}
                onSelect={choose} onSelectMany={selectMany} onAdd={handleAddElement}
                onUpdate={handleUpdateElement}
                isDarkMode={isDarkMode}
                canvasRef={canvasRef}
            />
        </main>
        
        {inspector && <div className="inspector">
          {selectedElement ? <PropertyPanel elements={elements}
            unitCount={new Set(pair.map(el=>el.group?'g:'+el.group:'i:'+el.id)).size}
            onArrange={(axis,space)=>setElements(arrange(elements,ids,axis,space))} onClose={()=>setSelectedId(null)} locked={locked} count={ids.length}
            element={selectedElement} 
            onUpdate={handleUpdateElement} 
            onDelete={handleDeleteElement}
            onDuplicate={handleDuplicateElement}
            isDarkMode={isDarkMode}
        /> : <Outline items={elements} select={id=>setSelectedId(id)}/>}
        </div>}
      </div>
      <footer className="status">
        <span>{elements.length} components</span>
        <span>{ids.length} selected</span>
        {pair.length===2 && <strong>Center distance {Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y).toFixed(2)} mm</strong>}
        <div className="grow"/>
        <span>{selectedElement ? 'Shift-drag to constrain · Arrow keys to nudge' : 'Drag to select · Shift-click to add or remove'}</span>
      </footer>
    </div>
  );
};

export default App;