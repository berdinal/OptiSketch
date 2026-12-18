import React, {useState} from 'react';
import { Search, LockKeyhole, Layers3 } from 'lucide-react';
import { ComponentType as C, OpticalElement } from '../types';
import { COMPONENT_CONFIG, symbol } from '../constants';

const categories: [string,C[]][] = [
  ['Sources & receivers',[C.LASER,C.DETECTOR,C.FIBER,C.BLOCKER]],
  ['Microscopy',[C.SAMPLE,C.REFLECTOR,C.OBJECTIVE,C.SLM,C.STOP,C.CAMERA]],
  ['Beam optics',[C.MIRROR,C.LENS,C.BEAMSPLITTER,C.PRISM,C.DICHROIC]],
  ['Beam control',[C.POLARIZER,C.WAVEPLATE,C.FILTER,C.IRIS,C.GRATING,C.CRYSTAL]],
  ['Annotations',[C.ARROW]]
];

function Glyph({type}:{type:C}) {
  const size = type===C.ARROW ? 112 : 70;
  return <svg aria-hidden viewBox={[-size/2,-size/2,size,size].join(' ')}>
    {symbol({type,x:0,y:0,rotation:0,id:''},'currentColor')}
  </svg>;
}

export function Sidebar({onAdd}:{onAdd:(type:C)=>void}) {
  const [query,search] = useState('');
  const matches = (type:C) => (COMPONENT_CONFIG[type].name+' '+type).toLowerCase().includes(query.trim().toLowerCase());
  return <aside className="library rail">
    <h2>Components</h2>
    <div className="searchbox"><Search size={16}/>
      <input type="search" placeholder="Search components" aria-label="Search components"
        value={query} onChange={e=>search(e.target.value)}/>
    </div>
    <div className="shelf">
      {categories.map(([name,types]) => types.some(matches) && <section key={name}>
        <h3>{name}</h3>
        <div className="parts">{types.filter(matches).map(type =>
          <button key={type} title={'Add '+COMPONENT_CONFIG[type].name} onClick={()=>onAdd(type)}
            draggable onDragStart={e=>e.dataTransfer.setData('application/optisketch',type)}>
            <Glyph type={type}/>{COMPONENT_CONFIG[type].name}
          </button>)}</div>
      </section>)}
      {!Object.values(C).some(matches) && <button className="tool" onClick={()=>search('')}>No results · Clear search</button>}
    </div>
  </aside>;
}

export function Outline({items,select}:{items:OpticalElement[];select:(id:string)=>void}) {
  return <aside className="rail setup-list">
    <h2><Layers3 size={17}/>Setup<span>{items.length}</span></h2>
    <div className="scene">
      {!items.length && <p>Click a component or drag it onto the bench to begin.</p>}
      {items.map(el=><button key={el.id} onClick={()=>select(el.id)}>
        <Glyph type={el.type}/>
        <span>{el.label || COMPONENT_CONFIG[el.type].name}
          <small>{el.label ? COMPONENT_CONFIG[el.type].name : [el.x,el.y].map(Math.round).join(', ')+' mm'}</small>
        </span>
        {el.locked && <LockKeyhole size={14}/>}
      </button>)}
    </div>
    <div className="tips">
      <h3>Bench controls</h3>
      <p>Select area <kbd>Drag</kbd></p>
      <p>Extend selection <kbd>Shift + click</kbd></p>
      <p>Move on axis <kbd>Shift + drag</kbd></p>
      <p>Pan <kbd>Right drag</kbd></p>
      <p>Zoom <kbd>Scroll</kbd></p>
      <p>Undo <kbd>⌘ / Ctrl Z</kbd></p>
    </div>
  </aside>;
}
