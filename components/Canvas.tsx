import { boxSelection, toggleSelection, type Axis, type Point } from '../utils/selection';
import { Minus, Plus, Maximize } from 'lucide-react';
import { layoutFigure } from '../utils/figure';
import { Beam, Fans } from './Beam';
import React, { useState, useCallback, useMemo } from 'react';
import { ComponentType, OpticalElement } from '../types';
import { symbol, COMPONENT_CONFIG } from '../constants';


interface CanvasProps {
  elements: OpticalElement[];
  grid: number; ids: string[]; locked: boolean;
  selectedId: string | null;
  onAdd:(type:ComponentType,point:{x:number;y:number})=>void;
  onSelectMany: (ids:string[])=>void;
  onSelect: (id: string | null, toggle?: boolean) => void;
  onUpdate: (id: string, updates: Partial<OpticalElement>, moving?:string[]) => void;
  isDarkMode: boolean;
  canvasRef: React.RefObject<SVGSVGElement | null>;
}

export const Canvas: React.FC<CanvasProps> = ({ onAdd, grid, ids, locked, elements, selectedId, onSelect, onSelectMany, onUpdate, isDarkMode, canvasRef }) => {
  const drag = React.useRef<{
    origin: Point; client: Point; base: string[]; shift: boolean; moved: boolean;
    part?: OpticalElement; label?: Point; axis?: Axis;
  } | null>(null);
  const [box,setBox]=useState<ReturnType<typeof boxSelection>|null>(null);
  const [axis,setAxis]=useState<Axis>();
  const [rotationDrag, setRotationDrag] = useState<{ id: string } | null>(null);
  const [panState, setPanState] = useState<{ isPanning: boolean; startX: number; startY: number; viewBoxX: number; viewBoxY: number } | null>(null);
  const layout = useMemo(() => elements.length
    ? layoutFigure(elements,19,text=>text.length*11,false) : null,[elements]);
  function fitted() {
    if (!elements.length) return { x: 0, y: 0, w: 1200, h: 800 };
    const f = layout!;
    const w = Math.max(450,f.width+100,(f.height+130)*1.5);
    return {x:f.left+(f.width-w)/2,y:f.top+(f.height-w/1.5)/2,w,h:w/1.5};
  }
  const [viewBox,setViewBox] = useState(fitted);
  const zoom = 1200/viewBox.w;
  const [snapLines, setSnapLines] = useState<{ x1: number; y1: number; x2: number; y2: number }[]>([]);

  const beams = layout?.beams ?? [];

  // Convert client coordinates to SVG coordinates
  const getMousePosition = useCallback((evt: React.MouseEvent | MouseEvent) => {
    const svg = canvasRef.current;
    if (!svg) return { x: 0, y: 0 };
    const CTM = svg.getScreenCTM();
    if (!CTM) return { x: 0, y: 0 };
    return {
      x: (evt.clientX - CTM.e) / CTM.a,
      y: (evt.clientY - CTM.f) / CTM.d,
    };
  }, [canvasRef]);

  function beginDrag(e:React.PointerEvent, part?:OpticalElement, label?:Point) {
    if (e.button!==0 || !e.isPrimary) return;
    e.stopPropagation();
    drag.current={origin:getMousePosition(e),client:{x:e.clientX,y:e.clientY},base:ids,
      shift:e.shiftKey, moved:false,part,label};
    // Keep an existing multi-selection intact for dragging. Resolve Shift-click on release.
    if (part && !e.shiftKey) {
      // Do not resize the bench by opening a collapsed inspector during a drag.
      onSelectMany(ids.includes(part.id) ? [...ids.filter(i=>i!==part.id),part.id] :
        toggleSelection(elements,[],part.id));
    }
  }

  const handleRotationMouseDown = (e: React.MouseEvent, id: string) => {
      if(e.button!==0) return;
      e.stopPropagation();
      e.preventDefault();
      onSelect(id);
      setRotationDrag({ id });
  };

  const handleCanvasMouseDown = (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    if (e.button === 0 && e.pointerType!=='touch') return beginDrag(e);
    if (e.button === 1 || e.button === 2 || e.pointerType==='touch') { // Middle or Right click to pan
       e.preventDefault();
       setPanState({
           isPanning: true,
           startX: e.clientX,
           startY: e.clientY,
           viewBoxX: viewBox.x,
           viewBoxY: viewBox.y
       });
    }
  };

  function handleMouseMove(e: React.PointerEvent) {
    if (!e.isPrimary) return;
    const pos = getMousePosition(e);
    const gesture=drag.current;
    if (rotationDrag) {
        // Handle Rotation
        const element = elements.find(el => el.id === rotationDrag.id);
        if (element) {
            const dx = pos.x - element.x;
            const dy = pos.y - element.y;
            // Calculate angle. Handle starts at -90deg (top), so we add 90 to align with mouse
            let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
            
            // Snap to 45 degree increments with 5 degree tolerance
            const SNAP_ANGLE = 45;
            const tolerance = 5;
            
            // Calculate nearest multiple
            const nearest = Math.round(angle / SNAP_ANGLE) * SNAP_ANGLE;
            
            if (Math.abs(angle - nearest) < tolerance) {
                angle = nearest;
            }
            
            // Normalize to 0-360 for cleanliness (optional)
            angle = (angle + 360) % 360;

            onUpdate(rotationDrag.id, { rotation: angle });
        }
    } else if (gesture) {
      const {origin,client,part,label,base}=gesture;
      if (!gesture.moved && Math.hypot(e.clientX-client.x,e.clientY-client.y)<4) return;
      const firstMove=!gesture.moved;
      gesture.moved=true;
      if (!part) {
        setBox(boxSelection(elements,origin,pos,gesture.shift ? base : []));
        return;
      }
      const moving=base.includes(part.id) ? base : toggleSelection(elements,[],part.id);
      if (firstMove && gesture.shift) onSelectMany(moving);
      if (elements.some(el=>moving.includes(el.id) && el.locked)) return;
      const dx=pos.x-origin.x, dy=pos.y-origin.y;
      // Once chosen, the constrained axis stays fixed until Shift is released.
      if (e.shiftKey) gesture.axis ??= Math.abs(dx)>=Math.abs(dy) ? 'x' : 'y';
      else gesture.axis=undefined;
      setAxis(gesture.axis);
      const freezeX=gesture.axis==='y', freezeY=gesture.axis==='x';
      if (label) {
        onUpdate(part.id,{labelOffset:{x:label.x+(freezeX?0:dx),y:label.y+(freezeY?0:dy)}},moving);
        return;
      }
      let newX=part.x+dx, newY=part.y+dy;
      // Grid snap
      const pitch = e.altKey ? 1 : e.ctrlKey ? grid : 5;
      newX = freezeX ? part.x : Math.round(newX / pitch) * pitch;
      newY = freezeY ? part.y : Math.round(newY / pitch) * pitch;

      // Smart Alignment Snap
      const SNAP_DIST = e.altKey ? 0 : 10;
      const guides: typeof snapLines = [];
      let snappedX = freezeX;
      let snappedY = freezeY;

      for(const other of elements) {
          if (moving.includes(other.id)) continue;

          // Snap X centers
          if (!snappedX && Math.abs(newX - other.x) < SNAP_DIST) {
              newX = other.x;
              guides.push({ x1: other.x, y1: Math.min(other.y, newY), x2: other.x, y2: Math.max(other.y, newY) });
              snappedX = true;
          }

          // Snap Y centers
          if (!snappedY && Math.abs(newY - other.y) < SNAP_DIST) {
              newY = other.y;
              guides.push({ x1: Math.min(other.x, newX), y1: other.y, x2: Math.max(other.x, newX), y2: other.y });
              snappedY = true;
          }
      }

      setSnapLines(guides);
      const current=elements.find(el=>el.id===part.id);
      if (current && (newX!==current.x || newY!==current.y)) onUpdate(part.id,{x:newX,y:newY},moving);

    } else if (panState?.isPanning) {
        // Panning logic
        const scale = canvasRef.current?.getScreenCTM()?.a || zoom;
        const dx = (e.clientX - panState.startX) / scale;
        const dy = (e.clientY - panState.startY) / scale;
        setViewBox(prev => ({
            ...prev,
            x: panState.viewBoxX - dx,
            y: panState.viewBoxY - dy
        }));
    }
  }

  function handleMouseUp(e: React.PointerEvent) {
    if (!e.isPrimary) return;
    const gesture=drag.current;
    if (gesture && e.type==='pointerup') {
      const {part,shift,moved,origin,base}=gesture;
      if (!part) {
        if (moved) onSelectMany(boxSelection(elements,origin,getMousePosition(e),shift?base:[]).ids);
        else if (!shift) onSelect(null);
      } else if (!moved && shift) onSelectMany(toggleSelection(elements,base,part.id));
      else if (!moved) onSelect(part.id);
    }
    clearGesture();
  }

  function clearGesture() {
    drag.current=null;
    setBox(null);
    setAxis(undefined);
    setRotationDrag(null);
    setPanState(null);
    setSnapLines([]);
  };

  React.useEffect(()=>{
    const cancel=(e:KeyboardEvent)=>{
      if (e.key==='Escape' && drag.current && !drag.current.part) {
        e.stopPropagation();
        clearGesture();
      }
    };
    window.addEventListener('keydown',cancel,true);
    return ()=>window.removeEventListener('keydown',cancel,true);
  },[]);

  const scaleView = (level:number, anchor={x:viewBox.x+viewBox.w/2,y:viewBox.y+viewBox.h/2}) => {
    const ratio = zoom / Math.min(8,Math.max(0.05,level));
    setViewBox({x:anchor.x+(viewBox.x-anchor.x)*ratio,y:anchor.y+(viewBox.y-anchor.y)*ratio,
      w:viewBox.w*ratio,h:viewBox.h*ratio});
  };
  const handleWheel = (e: React.WheelEvent) => {
    scaleView(zoom*Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002),getMousePosition(e));
  };

  // Prevent context menu on canvas for right-click pan
  const handleContextMenu = (e: React.MouseEvent) => {
      e.preventDefault();
  }

  // Define grid colors based on theme
  const gridColor = isDarkMode ? '#40516a' : '#b9c6d9';
  const bgColor = isDarkMode ? 'bg-slate-900' : 'bg-slate-50';
  const componentColor = isDarkMode ? '#c0d0e7' : '#2c415f'; // Slate 400 vs Slate 500
  const componentSelectedColor = '#38bdf8'; // Sky 400

  return (
    <div className={`flex-1 relative overflow-hidden cursor-crosshair ${bgColor}`}>
      <svg
        ref={canvasRef}
        onDragOver={e=>e.preventDefault()}
        onDrop={e=>{
          e.preventDefault();
          const type=e.dataTransfer.getData('application/optisketch') as ComponentType;
          const p=getMousePosition(e);
          if(Object.values(ComponentType).includes(type)) onAdd(type,{x:Math.round(p.x/5)*5,y:Math.round(p.y/5)*5});
        }}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        className="w-full h-full block touch-none"
        onPointerMove={handleMouseMove}
        onPointerUp={handleMouseUp}
        onPointerCancel={handleMouseUp}
        onPointerDownCapture={e=>e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerDown={handleCanvasMouseDown}
        onWheel={handleWheel}
        onContextMenu={handleContextMenu}
      >
        <defs>
          <pattern id="bench" x={-grid/2} y={-grid/2} patternUnits="userSpaceOnUse" width={grid} height={grid}>
            <circle cx={grid/2} cy={grid/2} r={Math.min(1.15,grid/10)} fill={gridColor}/>
          </pattern>
        </defs>
        <rect x={viewBox.x-viewBox.w*5} y={viewBox.y-viewBox.h*5} width={viewBox.w*11} height={viewBox.h*11} fill="url(#bench)" pointerEvents="none"/>
        {ids.length===2 && <polyline points={elements.filter(el=>ids.includes(el.id)).map(el=>el.x+','+el.y).join(' ')}
          stroke="#f59e0b" strokeDasharray="6 4" strokeWidth="3" pointerEvents="none"/>}
        {/* Alignment Guides */}
        {snapLines.map((line, i) => (
            <line
                key={i}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke="#d946ef" // Fuchsia 500
                strokeWidth="1"
                strokeDasharray="4 4"
            />
        ))}

        {/* Draw Beams */}
        <g className="pointer-events-none">
          <Fans beams={beams}/>
          {beams.map((b,i) => <Beam key={i} b={b}/>)}
        </g>
        
        {elements.map((el) => {
          const config = COMPONENT_CONFIG[el.type];
          const label = layout?.labels.find(l=>l.id===el.id);
          const lx = label ? label.x-el.x : 0;
          const ly = label ? label.y-el.y : 0;
          const isSelected = (box?.ids ?? ids).includes(el.id);
          // Determine max dimension for selection ring and handle placement
          const radius = Math.max(el.length ?? config.width, config.height);
          
          return (
            <g
              key={el.id}
              transform={`translate(${el.x}, ${el.y}) rotate(${el.rotation})`}
              onPointerDown={(e) => beginDrag(e,el)}
              className="cursor-move"
              // Set current text color to affect currentColor in children
              color={isSelected ? componentSelectedColor : componentColor}
            >
              {/* Selection Ring */}
              {isSelected && (
                <circle
                  r={radius}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="1"
                  strokeDasharray="4 2"
                  pointerEvents="none"
                />
              )}
              
              {/* Rotation Handle */}
              {el.locked && <text y={-radius+12} fill="#f59e0b" textAnchor="middle" fontSize="13">Locked</text>}
              {isSelected && !box && !locked && selectedId===el.id && (
                  <g 
                    className="cursor-grabbing group"
                    onPointerDown={(e) => handleRotationMouseDown(e, el.id)}
                  >
                      <line x1="0" y1={-radius} x2="0" y2={-radius - 20} stroke="#0ea5e9" strokeWidth="1" />
                      
                      {/* Transform to handle center so scaling works from center out without translation */}
                      <g transform={`translate(0, ${-radius - 20})`}>
                          {/* Invisible larger hit target for stable interaction */}
                          <circle cx="0" cy="0" r="15" fill="transparent" />
                          
                          {/* Visual Handle - now scales from center (0,0) */}
                          <circle 
                              cx="0" 
                              cy="0" 
                              r="5" 
                              fill="#0ea5e9" 
                              stroke="white" 
                              strokeWidth="1.5"
                              className="transition-transform duration-200 group-hover:scale-125" 
                          />
                      </g>
                  </g>
              )}

              {/* Component Visual */}
              {symbol(el,isSelected ? componentSelectedColor : componentColor)}

              {/* Text Label */}
              {el.label && (
                <text
                    x={lx}
                    y={ly + 6}
                    onPointerDown={e=>beginDrag(e,el,{x:lx,y:ly})}
                    textAnchor="middle"
                    fill={isDarkMode ? "white" : "#1e293b"}
                    fontSize="19"
                    transform={`rotate(${-el.rotation})`} // Counter-rotate to keep readable
                    className="cursor-move select-none font-medium"
                >
                    {el.label}
                </text>
              )}
            </g>
          );
        })}
        {box && <rect x={box.x} y={box.y} width={box.width} height={box.height}
          fill="#3983ff" fillOpacity=".13" stroke="#3983ff" strokeWidth="1.5"
          vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
      </svg>
      {(box || axis) && <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none rounded-md bg-blue-600 px-3 py-1 text-xs text-white">
        {box ? box.ids.length+' selected' : axis==='x' ? 'Horizontal' : 'Vertical'}
      </div>}
      
      {!elements.length && <div className="pointer-events-none absolute inset-0 flex flex-col justify-center items-center text-center">
        <h2 className="font-semibold text-lg">Blank bench</h2>
        <p>Drag a component here or open an example.</p>
      </div>}
      <div className="zoom">
        <button className="tool" title="Zoom out" onClick={()=>scaleView(zoom/1.2)}><Minus/></button>
        <button className="tool" title="Reset zoom" onClick={()=>scaleView(1)}>{Math.round(zoom*100)}%</button>
        <button className="tool" title="Zoom in" onClick={()=>scaleView(zoom*1.2)}><Plus/></button>
        <button className="tool" title="Fit setup" onClick={()=>setViewBox(fitted())}><Maximize/></button>
      </div>
    </div>
  );
};
