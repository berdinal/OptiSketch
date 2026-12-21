import { Beam, Fans, pattern, strokeColor } from './Beam';
import React, { useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { OpticalElement } from '../types';
import { symbol } from '../constants';
import { separateChannels, layoutFigure } from '../utils/figure';
import { downloadFigure } from '../utils/download';

const ink = '#182637';
const font = 'Arial, Helvetica, sans-serif';

export function FigureExport({ elements }: { elements: OpticalElement[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button disabled={!elements.length} aria-label="Export figure" title={elements.length ? 'Export figure' : 'Add components to export'}
      className="primary"
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
      <Download size={16}/> <span>Export</span>
    </button>
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Export figure"
      className="m-auto rounded-xl shadow-xl backdrop:bg-slate-950/60 bg-white text-slate-800 w-[820px]">
      {open && <FigurePreview elements={elements} close={() => dialog.current?.close()} />}
    </dialog>
  </>;
}

export function FigurePreview({ elements, close }: { elements: OpticalElement[]; close?: () => void }) {
  const preview = useRef<SVGSVGElement>(null);
  const schematic = elements.some(e=>e.links);
  const [mm, setWidth] = useState(schematic ? 180 : 85);
  const [dpi, setDpi] = useState(600);
  const [size, setSize] = useState(schematic ? 22 : 30);
  const [transparent, setTransparent] = useState(false);
  const [mono,setMono] = useState(false);
  const [legend,setLegend] = useState(elements.some(e=>e.type==="SAMPLE" || e.links));
  const [paths, setPaths] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const figure = useMemo(() => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = size + 'px ' + font;
    return layoutFigure(elements, size, text => ctx.measureText(text).width);
  }, [elements, size]);
  const { top, beams, labels } = figure;
  const channels = beams.filter((b,i) => beams.findIndex(c=>b.role ? c.role===b.role : c.wavelength===b.wavelength && c.color===b.color && c.kind===b.kind)===i);
  const channel = (b:typeof beams[number]) => channels.findIndex(c=>b.role ? c.role===b.role : c.wavelength===b.wavelength && c.color===b.color && c.kind===b.kind);
  const visibleBeams = separateChannels(beams);
  const showKey = paths && legend && channels.length>0;
  const keyWidth = Math.max(channels.some(b=>b.kind!=='direct') ? 355 : 255,
    ...channels.map(b=>b.role ? 100+b.role.length*16 : 0));
  const width = showKey ? Math.max(figure.width,keyWidth) : figure.width;
  const left = figure.left - (width-figure.width)/2;
  const columns = Math.max(1,Math.floor(width/keyWidth));
  const height = figure.height + (showKey ? Math.ceil(channels.length/columns)*44+12 : 0);
  const px = mm ? Math.round(mm * dpi / 25.4) : 1920;
  const py = Math.max(1, Math.round(px * height / width));
  const tooLarge = py > 16384 || px * py > 32000000;

  async function save(format: 'svg' | 'png') {
    setBusy(true);
    setError(false);
    try {
      await downloadFigure(preview.current!, format, px, py, mm);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const drawing = (
    <div className="bg-slate-100 border rounded-lg h-72 p-4 flex items-center justify-center">
      <div style={{ aspectRatio: width / height, maxWidth: '100%', width: (254 * width / height) + 'px',
        background: transparent ? 'repeating-conic-gradient(#eee 0 25%, white 0 50%) 0 / 16px 16px' : 'white' }}>
        <svg ref={preview} width="100%" height="100%" viewBox={[left,top,width,height].join(' ')}
          overflow="hidden" color={ink} fontFamily={font}>
          <title>Optical schematic</title>
          <desc>Schematic only. Arrows indicate propagation. Colors and line spacing are illustrative.</desc>
          {!transparent && <rect x={left} y={top} width={width} height={height} fill="white"/>}
          {paths && <g aria-label="Beam paths">
            <Fans beams={visibleBeams} mono={mono}/>
            {visibleBeams.map((b,i) => <Beam key={i} b={b} print channel={mono ? channel(b) : undefined}/>)}
          </g>}
          {showKey && channels.map((b,i) => <g key={i} transform={`translate(${left+(schematic ? (width-Math.min(columns,channels.length)*keyWidth)/2+24 : 24)+i%columns*keyWidth} ${top+figure.height+20+Math.floor(i/columns)*44})`}>
            <line x2="60" strokeWidth="3" stroke={mono ? '#151515' : strokeColor(b)} strokeDasharray={pattern(b,mono?i:undefined)}/>
            <text x="74" y="8" fill={mono?'black':ink} fontSize="24">{b.role ?? (b.wavelength+' nm'+(b.kind==='scatter'?' · scatter rays':b.kind==='cone'?' · cone':''))}</text>
          </g>)}
          {mono && <style>{'.optics [stroke]:not([stroke="none"]):not([stroke="transparent"]){stroke:#111}.optics [fill]:not([fill="none"]){fill:#555}'}</style>}
          <g className="optics">
          {elements.map(el => <g key={el.id} transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}>
            {symbol(el,ink)}
          </g>)}
          </g>
          <g fill={mono ? "black":ink} fontSize={size} textAnchor="middle">
            {labels.map(l => <text key={l.id} x={l.x} y={l.y + size * .34}>{l.text}</text>)}
          </g>
        </svg>
      </div>
    </div>
  );
  if (!close) return drawing;

  return <div className="p-6 space-y-5 text-sm">
    <div className="flex justify-between items-center">
      <h2 className="text-xl font-semibold">Export figure</h2>
      <button onClick={close} aria-label="Close"><X size={20}/></button>
    </div>
    {drawing}
    <div className="flex gap-4 flex-wrap items-end">
      <label>Figure width
        <select className="block border p-2 rounded mt-1" value={mm} onChange={e => setWidth(+e.target.value)}>
          <option value="85">Single column · 85 mm</option>
          <option value="180">Double column · 180 mm</option>
          <option value="0">Slides · 1920 px</option>
        </select>
      </label>
      {!!mm && <label>PNG sampling
        <select className="block border p-2 rounded mt-1" value={dpi} onChange={e => setDpi(+e.target.value)}>
          <option value="300">300 ppi</option><option value="600">600 ppi</option>
        </select>
      </label>}
      <label>Labels {size && mm ? '· ' + (size*mm*72/25.4/width).toFixed(1) + ' pt' : ''}
        <select className="block border p-2 rounded mt-1" value={size} onChange={e => setSize(+e.target.value)}>
          <option value="0">Hidden</option><option value="14">Small</option>
          <option value="22">Medium</option><option value="30">Large</option>
        </select>
      </label>
      <div className="space-y-2">
        <label className="block"><input type="checkbox" checked={mono} onChange={e=>setMono(e.target.checked)}/> Monochrome</label>
        <label className="block"><input type="checkbox" disabled={!paths} checked={legend} onChange={e=>setLegend(e.target.checked)}/> Beam legend</label>
      </div>
      <div className="space-y-2">
        <label className="block"><input type="checkbox" checked={paths} onChange={e => setPaths(e.target.checked)}/> Beam paths</label>
        <label className="block"><input type="checkbox" checked={transparent} onChange={e => setTransparent(e.target.checked)}/> Transparent background</label>
      </div>
    </div>
    {error && <p role="alert" className="text-red-700">Export failed. Try a smaller size or SVG.</p>}
    <div className="border-t pt-4 flex flex-wrap items-center gap-3">
      <span className="mr-auto text-slate-600">{tooLarge ? 'Too tall for PNG. Use SVG or reduce sampling.' : `PNG · ${px} × ${py} px`}</span>
      <button className="border rounded px-4 py-2 disabled:opacity-50" disabled={busy || tooLarge} onClick={() => save('png')}>Download PNG</button>
      <button className="primary" disabled={busy} onClick={() => save('svg')}>Download SVG</button>
    </div>
  </div>;
}
