import { State, source, through, focal } from './optics';

import { linkedPaths } from './paths';
import { OpticalElement, ComponentType, BeamRole } from '../types';

interface Point {
  x: number;
  y: number;
}

interface Path extends State {
  role?: BeamRole;
  route: OpticalElement[];
  index: number;
  visibility: number;
  kind: 'direct' | 'scatter' | 'cone';
}

interface Ray extends Path {
  x: number;
  y: number;
  angle: number; // radians
  color: string;
  width: number;
  intensity: number;
}

export interface Segment extends Path {
  hit?: OpticalElement;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  opacity: number;
}

const DEG2RAD = Math.PI / 180;

// Transform local point to global coordinates
const toGlobal = (pt: Point, el: OpticalElement): Point => {
  const rad = el.rotation * DEG2RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: el.x + pt.x * cos - pt.y * sin,
    y: el.y + pt.x * sin + pt.y * cos,
  };
};

// Intersection between two line segments
const getIntersection = (
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point
): Point | null => {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (d === 0) return null; // Parallel

  const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;

  if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
    return {
      x: p1.x + u * (p2.x - p1.x),
      y: p1.y + u * (p2.y - p1.y),
    };
  }
  return null;
};

// Define optical surfaces for components
// All defined in local coordinates
const getSurfaces = (el: OpticalElement): { p1: Point; p2: Point; type: 'reflect' | 'transmit' | 'split' | 'absorb' | 'refract' }[] => {
  switch (el.type) {
    case ComponentType.SAMPLE:
    case ComponentType.OBJECTIVE:
    case ComponentType.STOP:
    case ComponentType.LENS:
    case ComponentType.WAVEPLATE:
    case ComponentType.FILTER:
    case ComponentType.POLARIZER:
      const half = el.type===ComponentType.STOP ? Math.max(30,(el.stopDiameter??3)/2)
        : el.type===ComponentType.LENS ? 30 : 20;
      return [{p1:{x:0,y:-half},p2:{x:0,y:half},type:'transmit'}];
    case ComponentType.DICHROIC:
    case ComponentType.SLM:
    case ComponentType.REFLECTOR:
    case ComponentType.MIRROR:
      // Vertical line at center
      return [{ p1: { x: 0, y: -25 }, p2: { x: 0, y: 25 }, type: 'reflect' }];
    case ComponentType.BEAMSPLITTER:
      // Diagonal -20,20 to 20,-20
      return [{ p1: { x: -20, y: 20 }, p2: { x: 20, y: -20 }, type: 'split' }];
    case ComponentType.PRISM:
      // Triangle: Top(0,-15), BottomLeft(-15,15), BottomRight(15,15)
      // Must define segments in Counter-Clockwise order to determine Normals correctly if needed
      return [
        { p1: { x: 0, y: -15 }, p2: { x: -15, y: 15 }, type: 'refract' }, // Left slant
        { p1: { x: -15, y: 15 }, p2: { x: 15, y: 15 }, type: 'refract' }, // Bottom
        { p1: { x: 15, y: 15 }, p2: { x: 0, y: -15 }, type: 'refract' },  // Right slant
      ];
    case ComponentType.BLOCKER:
    case ComponentType.CAMERA:
    case ComponentType.DETECTOR:
    case ComponentType.FIBER:
      return [{ p1: { x: 0, y: -25 }, p2: { x: 0, y: 25 }, type: 'absorb' }];
    default:
      return [];
  }
};

export const calculateBeams = (elements: OpticalElement[]): Segment[] => {
  if(elements.some(e=>e.links)) return linkedPaths(elements);
  const segments: Segment[] = [];
  const queue: Ray[] = [];


  // 1. Find Lasers and initialize rays
  elements.filter(el => el.type === ComponentType.LASER).forEach(laser => {
    const rad = laser.rotation * DEG2RAD;
    const startLocal = { x: 30, y: 0 };
    const startGlobal = toGlobal(startLocal, laser);
    
    const chief: Ray = {
      ...source(laser),
      route:[laser], index:1, visibility:laser.visibility??0.55, kind:'direct',
      x: startGlobal.x,
      y: startGlobal.y,
      angle: rad,
      color: laser.beamColor || '#ef4444',
      width: laser.beamWidth || 2,
      intensity: laser.beamIntensity !== undefined ? laser.beamIntensity : 1.0
    };
    queue.push(chief);
    if (laser.coneAngle) {
      for (const sign of [-1,1]) queue.push({...chief,kind:'cone',q:null,
        angle:rad+sign*laser.coneAngle*DEG2RAD});
    }
  });

  let bounces = 0;
  
  while (queue.length > 0) {
    const ray = queue.shift();
    if (!ray || ray.intensity < 1e-10) continue;

    bounces++;
    if (bounces>600) {
      break;
    }

    const rayEnd = {
      x: ray.x + Math.cos(ray.angle) * 3000,
      y: ray.y + Math.sin(ray.angle) * 3000,
    };

    let closestHit: { point: Point; dist: number; surfaceType: string; element: OpticalElement; p1: Point; p2: Point } | null = null;

    // Check intersection with all other elements
    elements.forEach(el => {
      const surfaces = getSurfaces(el);
      surfaces.forEach(surf => {
        const p1 = toGlobal(surf.p1, el);
        const p2 = toGlobal(surf.p2, el);
        
        const hit = getIntersection({ x: ray.x, y: ray.y }, rayEnd, p1, p2);
        
        if (hit) {
          const dx = hit.x - ray.x;
          const dy = hit.y - ray.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > 1e-6) { // Avoid self-intersection at start
            if (!closestHit || dist < closestHit.dist) {
              closestHit = {
                point: hit,
                dist,
                surfaceType: surf.type,
                element: el,
                p1,
                p2
              };
            }
          }
        }
      });
    });

    if (closestHit) {
      const optic = closestHit.element;
      const segment: Segment = {
        ...ray, hit:optic,
        x1: ray.x,
        y1: ray.y,
        x2: closestHit.point.x,
        y2: closestHit.point.y,
        color: ray.color,
        width: ray.width,
        opacity: ray.intensity
      };
      segments.push(segment);

      // Calculate Surface Angle and Normal
      // Surface vector
      const sx = closestHit.p2.x - closestHit.p1.x;
      const sy = closestHit.p2.y - closestHit.p1.y;
      const surfAngle = Math.atan2(sy, sx);
      
      // Normal vector angle (perpendicular to surface)
      // We need to determine which side the ray is coming from to pick the correct normal
      let normalAngle = surfAngle - Math.PI / 2;
      
      // Check dot product of Ray direction and Normal. 
      // If dot < 0, they oppose, meaning entering. If dot > 0, same direction, meaning exiting (need to flip normal).
      // Ideally, normal points OUT of the shape.
      // Ray direction vector
      const rx = Math.cos(ray.angle);
      const ry = Math.sin(ray.angle);
      // Normal vector
      const nx = Math.cos(normalAngle);
      const ny = Math.sin(normalAngle);
      
      // We assume geometry definition is CCW, so Normal (surf - 90) points OUT.
      // Dot product
      const dot = rx * nx + ry * ny;
      
      const outgoing = { ...ray, ...through(ray,closestHit.dist,optic), ...closestHit.point,
        route:[...ray.route,optic] };
      const offset = Math.hypot(outgoing.x-optic.x,outgoing.y-optic.y);
      if (optic.type===ComponentType.STOP && offset <= (optic.stopDiameter??3)/2) continue;
      // Four angular samples illustrate a point scatterer. Cone edges are guides only.
      if (optic.type===ComponentType.SAMPLE && ray.kind==='direct' && !ray.route.includes(optic)) {
        const fraction = optic.scatterFraction??0.02;
        for (const order of [-1,-0.5,0.5,1]) {
          queue.push({...outgoing, kind:'scatter', q:null,visibility:optic.visibility??ray.visibility,
            angle:ray.angle+order*(optic.scatterAngle??10)*DEG2RAD,
            intensity:ray.intensity*fraction/4});
        }
        outgoing.intensity*=1-fraction;
      }
      const dichroicPass = optic.type === ComponentType.DICHROIC &&
        ((ray.wavelength < (optic.cutoff ?? 550)) === !!optic.shortPass);
      if (closestHit.surfaceType === 'transmit' || dichroicPass) {
        if (optic.type === ComponentType.LENS || optic.type === ComponentType.OBJECTIVE) {
          const axis = optic.rotation * DEG2RAD;
          const sign = Math.cos(ray.angle-axis) < 0 ? -1 : 1;
          const height = -(outgoing.x-optic.x)*Math.sin(axis)+(outgoing.y-optic.y)*Math.cos(axis);
          outgoing.angle = axis + (sign < 0 ? Math.PI : 0) +
            Math.atan(Math.tan(ray.angle-axis)-sign*height/focal(optic));
        }
        if (optic.type===ComponentType.FILTER) outgoing.visibility=optic.visibility??ray.visibility;
        outgoing.intensity *= outgoing.transmission;
        queue.push(outgoing);
      } else if (closestHit.surfaceType === 'reflect') {
        const rAngle = 2 * surfAngle - ray.angle;
        queue.push({ ...outgoing, angle: rAngle,
          intensity: ray.intensity * 0.95 // Small loss
        });
      } 
      else if (closestHit.surfaceType === 'split') {
        const rAngle = 2 * surfAngle - ray.angle;
        const transRatio = closestHit.element.transmissionRatio ?? 0.5;
        
        // Reflection
        queue.push({ ...outgoing, angle: rAngle,
            intensity: ray.intensity * (1 - transRatio)
        });
        // Transmission
        queue.push({ ...outgoing, angle: ray.angle,
            intensity: ray.intensity * transRatio
        });
      }
      else if (closestHit.surfaceType === 'refract') {
          // Snell's Law
          // n1 * sin(theta1) = n2 * sin(theta2)
          
          const n1 = ray.index;
          const n2 = n1 === 1 ? optic.refractiveIndex ?? 1.5 : 1;
          const N_angle = dot > 0 ? normalAngle + Math.PI : normalAngle;
          const Nx = Math.cos(N_angle);
          const Ny = Math.sin(N_angle);
          
          const cosTheta1 = - (rx * Nx + ry * Ny); // Dot product of -Ray and Normal
          const ratio = n1 / n2;
          
          const sinSqTheta2 = ratio * ratio * (1 - cosTheta1 * cosTheta1);
          
          if (sinSqTheta2 > 1) {
              // Total Internal Reflection (TIR)
              const rAngle = 2 * surfAngle - ray.angle;
              queue.push({ ...outgoing, angle: rAngle,
                  intensity: ray.intensity
              });
          } else {
              // Refraction
              const cosTheta2 = Math.sqrt(1 - sinSqTheta2);
              
              // R_out = ratio * R_in + (ratio * cosTheta1 - cosTheta2) * N
              const R_out_x = ratio * rx + (ratio * cosTheta1 - cosTheta2) * Nx;
              const R_out_y = ratio * ry + (ratio * cosTheta1 - cosTheta2) * Ny;
              
              const newAngle = Math.atan2(R_out_y, R_out_x);
              
              queue.push({ ...outgoing, index:n2, angle: newAngle,
                  intensity: ray.intensity
              });
          }
      }
    } else {
      segments.push({
        ...ray,
        x1: ray.x,
        y1: ray.y,
        x2: rayEnd.x,
        y2: rayEnd.y,
        color: ray.color,
        width: ray.width,
        opacity: ray.intensity
      });
    }
  }

  return segments;
};
