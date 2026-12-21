import { isBeamColor, sequenceFromTrace, switchPaths } from './utils/paths';
import { calculateBeams } from './utils/rayTracing';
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

import { CircleHelp, TextCursorInput, Boxes, Layers, SlidersHorizontal, Save, FolderOpen, Loader2, Sun, Moon, Undo2, Redo2, Group, Ungroup, LockKeyhole, UnlockKeyhole, Grid2X2, Plus, PanelLeft, X, ChevronDown } from 'lucide-react';

const App: React.FC = () => {
  const [canvasVersion, setCanvasVersion] = useState(0);
  const {sequence,name,elements,setElements,ids,select,selectedId,setSelectedId,handleUpdateElement,
    handleDeleteElement,handleDuplicateElement,locked,grouped,patch,travel,undo,redo} = useEditor(Object.values(examples)[0], Object.keys(examples)[0]);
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
  const [tab,setTab] = useState<'parts'|'setup'|'inspect'>('parts');
  const panel = tab==='inspect' && !selectedId ? 'parts' : tab;
  React.useEffect(()=>{
    const breakpoint=window.matchMedia('(min-width:1050px)');
    const resize=()=>{showLibrary(breakpoint.matches);setTab("parts")};
    breakpoint.addEventListener('change',resize);
    return ()=>breakpoint.removeEventListener('change',resize);
  },[]);
  const ai = useRef<HTMLDialogElement>(null);
  const compact = () => window.innerWidth<1050;
  const choose = (id:string|null, toggle=false) => {
    setSelectedId(id,toggle);
    if(id) setTab("inspect");
    if(compact()) {showLibrary(false);}
  };
  function selectMany(next:string[]) {
    select(next);
    if(next.length) setTab("inspect");
    if (compact()) {showLibrary(false);}
  }
  const replace = (next: OpticalElement[], title = name) => {
    setElements(next,title,next.some(e=>e.links));
    setTab("parts");
    setSelectedId(null);
    setErrorMsg(null);
    setCanvasVersion(v=>v+1);
    if(compact()) {showLibrary(false);}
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
      ...(sequence ? {links:[]} : {}),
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
      replace(next,"Generated setup");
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
          && [el.links,el.storedLinks].every(links=>links == null || (Array.isArray(links) && links.every((l:any)=>l &&
            typeof l.role === 'string' && l.role.trim() && (l.color === undefined || isBeamColor(l.color)) && loadedElements.some(target=>target?.id===l.to))))
          && (el.label == null || typeof el.label === 'string'))
          && new Set(loadedElements.map(el => el.id)).size === loadedElements.length) {
            replace(loadedElements,file.name.replace(/\.json$/i,""));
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
        <h1>
          <svg width="40" height="32" viewBox="0 0 40 32" fill="none" strokeWidth="2">
            <path d="M6 27 19 4 32 27Z" stroke="currentColor"/>
            <path d="M0 19 12 19 26 16 40 9M26 16 40 16M26 16 40 23" stroke="#ff7546"/>
          </svg>OptiSketch
        </h1>
        <i/>
        <button className="tool" title="New blank setup" onClick={()=>replace([],"Untitled setup")}><Plus/><span>New</span></button>
        <button className="tool" title="Open JSON" onClick={handleLoadClick}><FolderOpen/><span>Open</span></button>
        <button className="tool" title="Save JSON" onClick={handleSave}><Save/><span>Save</span></button>
        <div className="grow"/>
        <AiSettings connection={aiConnection} onChange={setAiConnection} disabled={isGenerating}/>
        <button className="tool" title="Generate with AI" disabled={isGenerating} onClick={()=>ai.current?.showModal()}>
          {isGenerating ? <Loader2 className="animate-spin"/>:<TextCursorInput/>}<span>Generate</span>
        </button>
        <EditWithAI elements={elements} ids={ids} enabled={aiEnabled} connection={aiConnection} busy={isGenerating} apply={replace}/>
        <i/>
        <button className="tool" title="Switch theme" onClick={()=>{localStorage.setItem('theme',isDarkMode?'light':'dark');setIsDarkMode(!isDarkMode)}}>
          {isDarkMode?<Sun/>:<Moon/>}
        </button>
        <i/>
        <input hidden type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json"/>
        <a className="tool" title="Help" aria-label="Help" href="./help.html" target="_blank" rel="noopener"><CircleHelp/><span>Help</span></a>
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
      <div className="workspace">
        {library && <div className="library">
          <nav className="tabs" aria-label="Side panel">
            <button aria-pressed={panel==='parts'} onClick={()=>setTab('parts')}><Boxes/>Parts</button>
            <button aria-pressed={panel==='setup'} onClick={()=>setTab('setup')}><Layers/>Setup</button>
            <button aria-pressed={panel==='inspect'} disabled={!selectedId} title={selectedId?"Inspect selection":"Select a component to inspect"} onClick={()=>setTab('inspect')}><SlidersHorizontal/>Inspect</button>
          </nav>
          <div hidden={panel!=='parts'} className="catalog"><Sidebar onAdd={handleAddElement}/></div>
          {panel==='setup' && <Outline items={elements} select={id=>{setSelectedId(id);setTab("inspect")}}/>}
          {panel==='inspect' && selectedElement && <div className="inspector">
            <PropertyPanel elements={elements}
              unitCount={new Set(pair.map(el=>el.group?'g:'+el.group:'i:'+el.id)).size}
              onArrange={(axis,space)=>setElements(arrange(elements,ids,axis,space))}
              onClose={()=>setSelectedId(null)} locked={locked} count={ids.length}
              element={selectedElement}
              onUpdate={handleUpdateElement}
              onDelete={handleDeleteElement}
              onDuplicate={handleDuplicateElement}
            />
          </div>}
        </div>}
        <main className="flex-1 relative flex flex-col">
          <nav className="tools" aria-label="Bench">
            <button className="tool" aria-pressed={library} title="Side panel" onClick={()=>showLibrary(!library)}><PanelLeft/></button>
            <label className="picker tool" title="Open example setup">
              <span>{name}</span><ChevronDown/>
              <select aria-label="Open example setup" value="" onChange={e=>replace(examples[e.target.value],e.target.value)}>
                <option value="" disabled>Examples</option>
                {Object.keys(examples).map(key=><option key={key}>{key}</option>)}
              </select>
            </label>
            <div className="grow"/>
            {ids.length>0 && <>
              <button className="tool" title="Group" disabled={ids.length<2 || locked} onClick={()=>patch({group:crypto.randomUUID()})}><Group/><span>Group</span></button>
              <button className="tool" title="Ungroup" disabled={!grouped || locked} onClick={()=>patch({group:undefined})}><Ungroup/><span>Ungroup</span></button>
              <button className="tool" title={locked?'Unlock':'Lock'} disabled={!ids.length} onClick={()=>patch({locked:!locked})}>{locked?<UnlockKeyhole/>:<LockKeyhole/>}<span>{locked?'Unlock':'Lock'}</span></button>
              <i/>
            </>}
            <button className="tool" title="Undo" disabled={!undo} onClick={()=>travel(true)}><Undo2/></button>
            <button className="tool" title="Redo" disabled={!redo} onClick={()=>travel(false)}><Redo2/></button>
            <i/>
            <label className="tool"><Grid2X2/><select aria-label="Grid spacing" value={grid} onChange={e=>setGrid(+e.target.value)}>
              {[5,10,25,50].map(n=><option key={n} value={n}>{n} mm</option>)}
            </select></label>
          </nav>
            {errorMsg && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500/90 text-white px-4 py-2 rounded shadow-lg text-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                    <span>{errorMsg}</span>
                    <button onClick={() => setErrorMsg(null)} className="ml-2 hover:bg-white/20 rounded p-0.5">✕</button>
                </div>
            )}
            <Canvas sequence={sequence}
              onGenerateSequence={()=>{
                const next = sequenceFromTrace(elements, calculateBeams(switchPaths(elements, false)));
                if (!next) {
                  setErrorMsg('No traced rays hit another component.');
                  return null;
                }
                setErrorMsg(null);
                setElements(next, undefined, true);
                choose(null);
                const existing = new Set(elements.flatMap(part=>
                  (part.links ?? part.storedLinks ?? []).map(link=>link.role)));
                return next.flatMap(part=>part.links ?? []).find(link=>!existing.has(link.role))?.role ?? null;
              }}
              onRemoveBeam={beamName=>setElements(parts=>parts.map(part=>part.links?.some(link=>link.role===beamName)
                ? {...part,links:part.links.filter(link=>link.role!==beamName)} : part))}
              onRenameBeam={(oldName, beam)=>setElements(parts=>parts.map(part=>({
                ...part, links: part.links?.map(link=>link.role === oldName
                  ? {...link, role:beam.name, color:beam.color} : link)
              })))}
              onModeChange={next=>{
                setElements(switchPaths(elements,next),undefined,next);
                choose(null);
              }}
                grid={grid} ids={ids} locked={locked} key={canvasVersion+":"+name}
                elements={elements} 
                selectedId={selectedId}
                onSelect={choose} onSelectMany={selectMany} onAdd={handleAddElement}
                onUpdate={handleUpdateElement}
                isDarkMode={isDarkMode}
                canvasRef={canvasRef}
            />
        </main>
        
      </div>
      <footer className="status">
        <span className="bench-label">Optical bench</span>
        <span>{elements.length} components</span>
        <span>{ids.length} selected</span>
        {selectedId && (!library || panel!=='inspect') && <button className="inspect-link"
          onClick={()=>{setTab('inspect');showLibrary(true)}}>Inspect</button>}
        {pair.length===2 && <strong>Center distance {Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y).toFixed(2)} mm</strong>}

      </footer>
    </div>
  );
};

export default App;