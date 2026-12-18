import React from 'react';
import { X } from 'lucide-react';
import { BeamRole, OpticalElement } from '../types';
import { COMPONENT_CONFIG } from '../constants';

export function Connections({element,elements,update}:{
  element:OpticalElement; elements:OpticalElement[];
  update:(links:OpticalElement['links'])=>void
}) {
  const links=element.links??[];
  const targets=elements.filter(e=>e.id!==element.id);
  const title=(e:OpticalElement)=>e.label || COMPONENT_CONFIG[e.type].name;
  return <section className="space-y-2">
    <h3 className="font-semibold">Outgoing beams</h3>
    {links.map((link,i)=><div key={i} className="flex items-center gap-1">
      <select aria-label="Beam role" className="bg-transparent border rounded p-1 w-24"
        value={link.role} onChange={event=>update(links.map((l,j)=>i===j ?
          {...l,role:event.target.value as BeamRole} : l))}>
        <option>Illumination</option><option>Object</option><option>Reference</option>
      </select>
      <span className="truncate">→ {title(targets.find(e=>e.id===link.to)??element)}</span>
      <button title="Remove beam" className="ml-auto" onClick={()=>update(links.filter((_,j)=>j!==i))}><X size={14}/></button>
    </div>)}
    <select aria-label="Connect to component" className="bg-transparent w-full rounded border p-2" value=""
      onChange={event=>update([...links,{to:event.target.value,role:links[0]?.role??'Object'}])}>
      <option disabled value="">Connect to…</option>
      {targets.map(e=><option key={e.id} value={e.id}>{title(e)}</option>)}
    </select>
  </section>;
}
