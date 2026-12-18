import { ComponentType as C, OpticalElement } from '../types';

export function focal(el: OpticalElement) {
  return el.focalLength || (el.type === C.OBJECTIVE ? 25 : 100);
}

export type State = {
  wavelength: number;
  q: { real: number; imag: number } | null;
  stokes: [number, number, number];
  indicators: boolean;
};

export function source(el: OpticalElement): State {
  const angle = (el.axis ?? 0)*Math.PI/90;
  const wavelength = el.wavelength ?? 635;
  return {
    wavelength, indicators: !!el.indicators,
    stokes: [Math.cos(angle),Math.sin(angle),0],
    q: el.gaussian ? {real:0,imag:Math.PI*(el.waist ?? 6)**2/(wavelength*1e-6)} : null
  };
}

// Gaussian complex beam parameter in mm, assuming free space between thin lenses.
export function radius(state: State, distance: number) {
  const q = state.q;
  if (!q) return 0;
  return Math.sqrt(state.wavelength*1e-6/Math.PI * ((q.real+distance)**2/q.imag + q.imag));
}

export function through(state: State, distance: number, el: OpticalElement) {
  let { q, stokes } = state;
  let transmission = 1;
  if (q) {
    const x = q.real + distance, y = q.imag;
    const f = focal(el);
    const denom = (1-x/f)**2+(y/f)**2;
    q = el.type === C.LENS || el.type === C.OBJECTIVE
      ? {real:(x-(x*x+y*y)/f)/denom,imag:y/denom}
      : {real:x,imag:y};
  }
  // An ideal retarder rotates normalized Stokes coordinates about its fast axis.
  const a = (el.axis ?? 0)*Math.PI/90;
  const u = Math.cos(a), v = Math.sin(a);
  const [s,t,r] = stokes;
  const dot = u*s+v*t;
  if (el.type === C.WAVEPLATE) {
    stokes = el.quarter ? [u*dot+v*r,v*dot-u*r,u*t-v*s] : [2*u*dot-s,2*v*dot-t,-r];
  } else if (el.type === C.POLARIZER) {
    transmission = Math.max(0,(1+dot)/2);
    stokes = [u,v,0];
  } else if (el.type === C.FILTER) {
    transmission = el.transmissionRatio ?? 0.5;
  }
  return {q,stokes,transmission};
}
