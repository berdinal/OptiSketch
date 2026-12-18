import { Connections } from './Connections';
import { OpticControls } from './OpticControls';

import React from 'react';
import { OpticalElement, ComponentType } from '../types';
import { X, Trash2, RotateCw, Move, Palette, Spline, Sun, Copy, Triangle } from 'lucide-react';
import { COMPONENT_CONFIG } from '../constants';

interface PropertyPanelProps {
  unitCount:number; onArrange:(axis:"x"|"y",space:boolean)=>void;
  elements: OpticalElement[]; onClose:()=>void; locked: boolean; count: number;
  element: OpticalElement | null;
  onUpdate: (id: string, updates: Partial<OpticalElement>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  isDarkMode: boolean;
}

export const PropertyPanel: React.FC<PropertyPanelProps> = ({ unitCount,onArrange,elements, onClose, locked, count, element, onUpdate, onDelete, onDuplicate, isDarkMode }) => {
  const panelBg = isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200';
  const headerBg = isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200';
  const textMain = isDarkMode ? 'text-slate-200' : 'text-slate-800';
  const textLabel = isDarkMode ? 'text-slate-400' : 'text-slate-500';
  const textSub = isDarkMode ? 'text-slate-500' : 'text-slate-400';
  
  const inputClass = isDarkMode 
    ? 'bg-slate-900 border-slate-600 text-white' 
    : 'bg-white border-slate-300 text-slate-900';
  
  const buttonMainClass = isDarkMode
    ? 'bg-slate-700 hover:bg-slate-600 text-slate-300 border-slate-600 hover:border-slate-500'
    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200 hover:border-slate-300';

  if (!element) return null;
  const linked=elements.some(el=>el.links);
  const config = COMPONENT_CONFIG[element.type];

  return (
    <div className={`w-64 border-l flex flex-col h-full shadow-xl z-10 transition-colors duration-300 ${panelBg}`}>
      <div className="p-4 border-b flex items-center justify-between" style={{borderColor:'var(--edge)'}}>
        <h2 className="text-sm font-semibold">{config.name}{locked && ' · Locked'}</h2>
        <button className="tool" title="Deselect" onClick={onClose}><X/></button>
      </div>
      <fieldset disabled={locked} className="p-4 space-y-5 flex-1 min-h-0 overflow-y-auto disabled:opacity-60">
        
        {unitCount>1 && <section className="space-y-2 text-xs">
          <h3 className="font-semibold">{count} selected · Arrange</h3>
          <div className="grid grid-cols-2 gap-2">
            <button className="tool border" title="Align Y to the active component" onClick={()=>onArrange('y',false)}>Align row</button>
            <button className="tool border" title="Align X to the active component" onClick={()=>onArrange('x',false)}>Align column</button>
            {unitCount>2 && <>
              <button className="tool border" title="Space centers horizontally" onClick={()=>onArrange('x',true)}>Space X</button>
              <button className="tool border" title="Space centers vertically" onClick={()=>onArrange('y',true)}>Space Y</button>
            </>}
          </div>
          <p>Align to the active optic. Groups move together.</p>
        </section>}
        {/* Position Controls */}
        <div className="space-y-3">
          <label className={`text-xs font-semibold uppercase tracking-wider ${textLabel}`}>Position (mm)</label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`text-xs mb-1 block ${textSub}`}>X-Axis</label>
              <input
                type="number"
                aria-label="x" step="0.001" value={Number(element.x.toFixed(6))}
                onChange={(e) => onUpdate(element.id, { x: Number(e.target.value) })}
                className={`w-full border rounded px-2 py-1 text-sm focus:border-sky-500 focus:outline-none transition-colors ${inputClass}`}
              />
            </div>
            <div>
              <label className={`text-xs mb-1 block ${textSub}`}>Y-Axis</label>
              <input
                type="number"
                aria-label="y" step="0.001" value={Number(element.y.toFixed(6))}
                onChange={(e) => onUpdate(element.id, { y: Number(e.target.value) })}
                className={`w-full border rounded px-2 py-1 text-sm focus:border-sky-500 focus:outline-none transition-colors ${inputClass}`}
              />
            </div>
          </div>
        </div>

        {/* Rotation Control */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className={`text-xs font-semibold uppercase tracking-wider ${textLabel}`}>Rotation</label>
            <RotateCw className={`w-3 h-3 ${textSub}`} />
          </div>
          <div className="flex items-center gap-3">
             <input
              type="range"
              min="0"
              max="360" step="0.001"
              value={element.rotation}
              onChange={(e) => onUpdate(element.id, { rotation: Number(e.target.value) })}
              className={`flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-sky-500 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}
            />
            <input
              type="number"
              aria-label="rotation" step="0.001" value={Number(element.rotation.toFixed(6))}
              onChange={(e) => onUpdate(element.id, { rotation: Number(e.target.value) })}
              className={`w-24 border rounded px-2 py-1 text-sm focus:border-sky-500 focus:outline-none text-right transition-colors ${inputClass}`}
            />
          </div>
        </div>
        
        {/* Label Control */}
         <div className="space-y-3">
          <label className={`text-xs font-semibold uppercase tracking-wider ${textLabel}`}>Label</label>
          <input
            type="text"
            value={element.label || ''}
            placeholder="Optional label..."
            onChange={(e) => onUpdate(element.id, { label: e.target.value })}
            className={`w-full border rounded px-2 py-1 text-sm focus:border-sky-500 focus:outline-none transition-colors ${inputClass}`}
          />
        </div>

        {linked ? <Connections element={element} elements={elements} update={links=>onUpdate(element.id,{links})}/> : <>
        <OpticControls el={element} update={data=>onUpdate(element.id,data)}/>
        {/* Laser Specific Controls */}
        {element.type === ComponentType.LASER && (
          <div className={`space-y-4 pt-4 border-t ${isDarkMode ? 'border-slate-700' : 'border-slate-200'}`}>
            <h3 className={`text-sm font-bold flex items-center gap-2 ${textMain}`}>
              <Palette className="w-4 h-4" /> Beam Properties
            </h3>
            
            <div className="space-y-2">
              <label className={`text-xs ${textSub}`}>Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={element.beamColor || '#ef4444'}
                  onChange={(e) => onUpdate(element.id, { beamColor: e.target.value })}
                  className="w-8 h-8 rounded border-none cursor-pointer bg-transparent"
                />
                <input 
                  type="text" 
                  value={element.beamColor || '#ef4444'}
                  onChange={(e) => onUpdate(element.id, { beamColor: e.target.value })}
                  className={`flex-1 border rounded px-2 py-1 text-sm font-mono transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className={`text-xs flex items-center justify-between ${textSub}`}>
                <span>Beam Width</span>
                <span className={textLabel}>{element.beamWidth || 2}px</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={element.beamWidth || 2}
                onChange={(e) => onUpdate(element.id, { beamWidth: Number(e.target.value) })}
                className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-sky-500 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}
              />
            </div>

            <div className="space-y-2">
              <label className={`text-xs flex items-center justify-between ${textSub}`}>
                <span className="flex items-center gap-1"><Sun className="w-3 h-3"/> Brightness</span>
                <span className={textLabel}>{Math.round((element.beamIntensity ?? 1) * 100)}%</span>
              </label>
              <input
                type="range"
                min="0.05"
                max="1"
                step="0.05"
                value={element.beamIntensity ?? 1}
                onChange={(e) => onUpdate(element.id, { beamIntensity: Number(e.target.value) })}
                className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-sky-500 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}
              />
            </div>
          </div>
        )}

        {/* Beamsplitter Specific Controls */}
        {[ComponentType.BEAMSPLITTER, ComponentType.FILTER].includes(element.type) && (
          <div className={`space-y-4 pt-4 border-t ${isDarkMode ? 'border-slate-700' : 'border-slate-200'}`}>
             <h3 className={`text-sm font-bold flex items-center gap-2 ${textMain}`}>
              <Spline className="w-4 h-4" /> Optical Properties
            </h3>
            <div className="space-y-2">
              <label className={`text-xs flex items-center justify-between ${textSub}`}>
                <span>Transmission</span>
                <span className={textLabel}>{Number(((element.transmissionRatio ?? 0.5) * 100).toFixed(2))}%</span>
              </label>
              <div className="relative pt-1">
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.001"
                    value={element.transmissionRatio ?? 0.5}
                    onChange={(e) => onUpdate(element.id, { transmissionRatio: Number(e.target.value) })}
                    className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-sky-500 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}
                />
                <div className={`flex justify-between text-[10px] mt-1 font-mono ${textSub}`}>
                    <span>{element.type === ComponentType.FILTER ? "Loss" : "Reflection"} {Number(((1 - (element.transmissionRatio ?? 0.5)) * 100).toFixed(2))}%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Prism Specific Controls */}
        {element.type === ComponentType.PRISM && (
          <div className={`space-y-4 pt-4 border-t ${isDarkMode ? 'border-slate-700' : 'border-slate-200'}`}>
             <h3 className={`text-sm font-bold flex items-center gap-2 ${textMain}`}>
              <Triangle className="w-4 h-4" /> Physics
            </h3>
            <div className="space-y-2">
              <label className={`text-xs flex items-center justify-between ${textSub}`}>
                <span>Refractive Index (n)</span>
                <span className={textLabel}>{element.refractiveIndex ?? 1.5}</span>
              </label>
              <input
                  type="range"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={element.refractiveIndex ?? 1.5}
                  onChange={(e) => onUpdate(element.id, { refractiveIndex: Number(e.target.value) })}
                  className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-sky-500 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-200'}`}
              />
              <div className={`flex justify-between text-[10px] font-mono ${textSub}`}>
                 <span>Air (1.0)</span>
                 <span>Glass (1.5)</span>
                 <span>Diamond (2.4)</span>
              </div>
            </div>
          </div>
        )}

        </>}
        {element.labelOffset && linked && <button className="tool" onClick={()=>onUpdate(element.id,{labelOffset:undefined})}>Reset label position</button>}
        <details><summary className="cursor-pointer">Notes</summary>
          <textarea className="mt-2 border p-2 rounded bg-transparent w-full" rows={2}
            placeholder="Excluded from figures" value={element.notes??''} onChange={e=>onUpdate(element.id,{notes:e.target.value})}/>
        </details>
      </fieldset>

      <div className={`p-4 border-t space-y-2 ${isDarkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}>
        <button
          onClick={() => onDuplicate(element.id)}
          className={`w-full flex items-center justify-center gap-2 border px-4 py-2 rounded transition-all ${buttonMainClass}`}
        >
          <Copy className="w-4 h-4" />
          <span>Duplicate {count>1 ? count : ''}</span>
        </button>

        <button
          disabled={locked}
          onClick={() => onDelete(element.id)}
          className="w-full flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50 hover:border-red-500 px-4 py-2 rounded transition-all"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete {count>1 ? count : ''}</span>
        </button>
      </div>
    </div>
  );
};
