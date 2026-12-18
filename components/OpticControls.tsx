import React from 'react';
import { ComponentType as C, OpticalElement } from '../types';

export function OpticControls({el, update}: {el:OpticalElement; update:(data:Partial<OpticalElement>)=>void}) {
  const number = (key:keyof OpticalElement, label:string, fallback:number, min:number, max:number) =>
    <label className="block">{label}
      <input key={el.id+key+String(el[key])} type="number" step="any" min={min} max={max}
        defaultValue={Number(el[key] ?? fallback)}
        onKeyDown={e => { if (e.key==='Enter') e.currentTarget.blur(); }}
        onBlur={e => {
          const value = e.target.valueAsNumber;
          if (!Number.isFinite(value) || value<min || value>max || (key==='focalLength' && !value)) {
            e.target.value = String(el[key] ?? fallback);
          } else if (value !== (el[key] ?? fallback)) update({[key]:value});
        }}
        className="block w-full rounded border border-slate-500 p-1 mt-1 bg-transparent"/>
    </label>;
  const toggle = (key:keyof OpticalElement,label:string) =>
    <label className="block"><input type="checkbox" checked={!!el[key]} onChange={e=>update({[key]:e.target.checked})}/> {label}</label>;
  return <div className="space-y-3 text-sm">
    {el.labelOffset && <button className="text-sky-500" onClick={()=>update({labelOffset:undefined})}>Reset label position</button>}
    {el.type===C.ARROW && number('length','Arrow length (mm)',100,20,3000)}
    {el.type===C.SAMPLE && number('scatterAngle','Scatter spread (°)',10,0.01,60)}
    {el.type===C.OBJECTIVE && number('focalLength','Focal length (mm)',25,0.1,1000)}
    {el.type===C.STOP && number('stopDiameter','Stop diameter (mm)',3,0.01,50)}
    {el.type===C.LENS && number('focalLength','Focal length (mm, ±)',100,-10000,10000)}
    {el.type===C.DICHROIC && <>
      {number('cutoff','Cutoff (nm)',550,1,100000)}
      {toggle('shortPass','Short-pass')}
      <p className="text-xs">Reflects {el.shortPass ? 'at and above' : 'below'} cutoff.</p>
    </>}
    {el.type===C.LASER && <>
      {number('wavelength','Wavelength (nm)',635,1,100000)}
      {number('coneAngle','Illumination half-angle (°)',0,0,60)}
      {toggle('gaussian','Gaussian envelope')}
      {el.gaussian && number('waist','Exit waist radius (mm)',6,0.001,100)}
      {toggle('indicators','Show polarization')}
    </>}
    {el.type===C.WAVEPLATE && toggle('quarter','Quarter-wave (off = half-wave)')}
    {[C.LASER,C.POLARIZER,C.WAVEPLATE].includes(el.type) &&
      number('axis',el.type===C.WAVEPLATE?'Fast axis (°)':'Polarization axis (°)',0,-360,360)}
  </div>;
}
