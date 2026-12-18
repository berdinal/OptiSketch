import { COMPONENT_CONFIG } from '../constants';
import { ComponentType, OpticalElement } from '../types';
import { Segment, calculateBeams } from './rayTracing';

interface Box { x: number; y: number; rx: number; ry: number }

function footprint(el: OpticalElement): Box {
  const config = COMPONENT_CONFIG[el.type];
  const w = el.type === ComponentType.FIBER ? 26 : (el.length ?? config.width) / 2;
  const h = el.type === ComponentType.MIRROR ? 30 : config.height / 2;
  const angle = el.rotation * Math.PI / 180;
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  return { x: el.x, y: el.y, rx: w*c + h*s + 3, ry: h*c + w*s + 3 };
}

// Intersect the finite beam with the horizontal and vertical spans of a label.
function crosses(box: Box, beam: ReturnType<typeof calculateBeams>[number]) {
  let start = 0, end = 1;
  function intersect(offset: number, delta: number, radius: number) {
    if (!delta) return Math.abs(offset) <= radius;
    const a = (offset - radius) / delta, b = (offset + radius) / delta;
    start = Math.max(start, Math.min(a,b));
    end = Math.min(end, Math.max(a,b));
    return start <= end;
  }
  return intersect(box.x - beam.x1, beam.x2 - beam.x1, box.rx + beam.width/2)
      && intersect(box.y - beam.y1, beam.y2 - beam.y1, box.ry + beam.width/2);
}

export function layoutFigure(elements: OpticalElement[], fontSize: number, measure: (s: string) => number, clip = true) {
  const beams = calculateBeams(elements);
  const boxes = elements.map(footprint);
  const labels = elements.flatMap((el, i) => {
    if (!fontSize || !el.label) return [];
    const { x, y, rx: w, ry: h } = boxes[i];
    const rx = measure(el.label)/2 + 4, ry = fontSize * 0.65;
    const dx = w + rx + 5, dy = h + ry + 5;
    const positions = [[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]];
    const choices = positions.map(([a,b]) => ({ x: x+a, y: y+b, rx, ry }));
    const clear = choices.filter(p => !boxes.some(q =>
      Math.abs(p.x-q.x) < rx+q.rx && Math.abs(p.y-q.y) < ry+q.ry));
    const pos = el.labelOffset ? {x:x+el.labelOffset.x,y:y+el.labelOffset.y,rx,ry} : clear.find(p => !beams.some(ray => crosses(p, ray))) ?? clear[0] ?? choices[0];
    boxes.push(pos);
    return [{ ...pos, text: el.label, id: el.id }];
  });

  // Free rays extend thousands of units. Only frame the apparatus and its labels.
  const left = Math.floor(Math.min(...boxes.map(b => b.x-b.rx))) - 24;
  const top = Math.floor(Math.min(...boxes.map(b => b.y-b.ry))) - 24;
  const width = Math.ceil(Math.max(...boxes.map(b => b.x+b.rx))) + 24 - left;
  const height = Math.ceil(Math.max(...boxes.map(b => b.y+b.ry))) + 24 - top;
  // Trim escaping rays in the vector data too, for editors that ignore SVG overflow.
  if (clip) for (const b of beams) {
    const dx = b.x2 - b.x1, dy = b.y2 - b.y1;
    const t = Math.min(1,
      dx ? (left + (dx > 0 ? width : 0) - b.x1) / dx : Infinity,
      dy ? (top + (dy > 0 ? height : 0) - b.y1) / dy : Infinity);
    b.x2 = b.x1 + dx * t;
    b.y2 = b.y1 + dy * t;
  }
  return { beams, labels, left, top, width, height };
}


// Separate co-propagating channels for print without changing the traced geometry.
export function separateChannels(beams: Segment[]) {
  return beams.map(b => {
    if (b.role) return b;
    const matches = beams.filter(other =>
      Math.hypot(other.x1-b.x1,other.y1-b.y1,other.x2-b.x2,other.y2-b.y2)<0.001);
    const colors = [...new Set(matches.map(ray => ray.wavelength+' '+ray.color))];
    if (colors.length < 2) return b;
    const index = colors.indexOf(b.wavelength+' '+b.color);
    const offset = (index-(colors.length-1)/2)*(Math.max(3,...matches.map(ray=>ray.width))+3);
    const angle = Math.atan2(b.y2-b.y1,b.x2-b.x1);
    const dx = -offset*Math.sin(angle), dy = offset*Math.cos(angle);
    return {...b,x1:b.x1+dx,x2:b.x2+dx,y1:b.y1+dy,y2:b.y2+dy};
  });
}
