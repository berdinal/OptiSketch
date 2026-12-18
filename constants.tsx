import React from 'react';
import { ComponentType } from './types';

export const COMPONENT_CONFIG: Record<ComponentType, { name: string; width: number; height: number; icon: React.ReactNode; render: (color: string) => React.ReactNode }> = {
  [ComponentType.LASER]: {
    name: 'Laser Source',
    width: 60,
    height: 30,
    icon: (
      <svg viewBox="0 0 60 30" className="w-8 h-4 fill-current">
        <rect x="0" y="5" width="50" height="20" rx="2" />
        <rect x="50" y="12" width="10" height="6" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-30" y="-10" width="50" height="20" rx="2" fill={color} stroke="currentColor" strokeWidth="2" />
        <rect x="20" y="-3" width="10" height="6" fill={color} stroke="currentColor" strokeWidth="1" />
        <path d="M -10 0 L 10 0" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
      </g>
    ),
  },
  [ComponentType.MIRROR]: {
    name: 'Mirror',
    width: 10,
    height: 50,
    icon: (
      <svg viewBox="0 0 20 60" className="w-4 h-8 stroke-current">
        <line x1="10" y1="5" x2="10" y2="55" strokeWidth="4" />
        <line x1="10" y1="5" x2="2" y2="10" strokeWidth="1" />
        <line x1="10" y1="55" x2="2" y2="50" strokeWidth="1" />
      </svg>
    ),
    render: (color) => (
      <g>
        {/* Reflective surface */}
        <line x1="0" y1="-25" x2="0" y2="25" stroke="#38bdf8" strokeWidth="4" />
        {/* Back hashing */}
        <g stroke="currentColor" strokeWidth="1" opacity="0.6">
          <line x1="0" y1="-25" x2="-6" y2="-20" />
          <line x1="0" y1="-15" x2="-6" y2="-10" />
          <line x1="0" y1="-5" x2="-6" y2="0" />
          <line x1="0" y1="5" x2="-6" y2="10" />
          <line x1="0" y1="15" x2="-6" y2="20" />
          <line x1="0" y1="25" x2="-6" y2="30" />
        </g>
      </g>
    ),
  },
  [ComponentType.LENS]: {
    name: 'Lens',
    width: 20,
    height: 60,
    icon: (
      <svg viewBox="0 0 20 60" className="w-4 h-8 fill-current">
        <ellipse cx="10" cy="30" rx="6" ry="28" />
      </svg>
    ),
    render: (color) => (
      <g>
        <ellipse cx="0" cy="0" rx="6" ry="28" fill="#a5f3fc" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 -25 L 0 25" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" />
      </g>
    ),
  },
  [ComponentType.BEAMSPLITTER]: {
    name: 'Beamsplitter',
    width: 40,
    height: 40,
    icon: (
      <svg viewBox="0 0 40 40" className="w-8 h-8 stroke-current">
        <rect x="5" y="5" width="30" height="30" fill="none" strokeWidth="2" />
        <line x1="5" y1="35" x2="35" y2="5" strokeWidth="1" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-20" y="-20" width="40" height="40" fill={color} fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
        <line x1="-20" y1="20" x2="20" y2="-20" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.7" />
      </g>
    ),
  },
  [ComponentType.PRISM]: {
    name: 'Prism',
    width: 40,
    height: 40,
    icon: (
      <svg viewBox="0 0 40 40" className="w-8 h-8 fill-current">
        <polygon points="20,5 5,35 35,35" />
      </svg>
    ),
    render: (color) => (
      <g>
        <polygon points="0,-15 -15,15 15,15" fill="#a5f3fc" fillOpacity="0.3" stroke="#38bdf8" strokeWidth="2" />
      </g>
    ),
  },
  [ComponentType.DETECTOR]: {
    name: 'Detector',
    width: 20,
    height: 40,
    icon: (
      <svg viewBox="0 0 20 40" className="w-4 h-8 fill-current">
        <path d="M 5 5 L 5 35 Q 15 20 5 5" />
        <rect x="0" y="10" width="5" height="20" />
      </svg>
    ),
    render: (color) => (
      <g>
        <path d="M 0 -15 L 0 15 Q 15 0 0 -15" fill="#f87171" stroke="currentColor" strokeWidth="2" />
        <rect x="-8" y="-10" width="8" height="20" fill={color} stroke="currentColor" strokeWidth="1" />
      </g>
    ),
  },
  [ComponentType.BLOCKER]: {
    name: 'Blocker/Screen',
    width: 10,
    height: 50,
    icon: (
      <svg viewBox="0 0 10 50" className="w-2 h-8 stroke-current">
        <line x1="5" y1="5" x2="5" y2="45" strokeWidth="4" />
      </svg>
    ),
    render: (color) => (
      <g>
        <line x1="0" y1="-25" x2="0" y2="25" stroke={color} strokeWidth="6" strokeLinecap="round" />
      </g>
    ),
  },
  [ComponentType.FIBER]: {
    name: 'Fiber Port',
    width: 30,
    height: 30,
    icon: (
      <svg viewBox="0 0 30 30" className="w-8 h-8 stroke-current fill-none">
        <circle cx="15" cy="15" r="10" strokeWidth="2" />
        <circle cx="15" cy="15" r="4" fill="currentColor" />
      </svg>
    ),
    render: (color) => (
      <g>
        <circle cx="0" cy="0" r="12" stroke={color} strokeWidth="2" fill="none" />
        <circle cx="0" cy="0" r="4" fill="#38bdf8" />
        <line x1="-15" y1="0" x2="-25" y2="0" stroke="#f59e0b" strokeWidth="2" />
      </g>
    )
  },
  [ComponentType.SLM]: {
    name:'Reflective SLM',width:26,height:68,icon:null,
    render: color => <g stroke={color} strokeWidth="1.8">
      <rect x="-7" y="-33" width="14" height="66" rx="2" fill={color}/>
      {Array.from({length:9},(_,i)=><rect key={i} x="-5" y={-31+i*7} width="10" height="5" stroke="none" fill="#bcb6fa"/>)}
      <path d="M0 -31V31" strokeWidth="1.2"/>
    </g>
  },
  [ComponentType.REFLECTOR]: {
    name:'Reflective sample',width:22,height:62,icon:null,
    render: color => <g stroke={color} strokeWidth="2">
      <rect x="1" y="-30" width="10" height="60" rx="1" fill={color} fillOpacity=".18"/>
      <path d="M0 -30V-18L-4 -14L0 -10V-2L-5 3L0 8V16L-3 20L0 24V30" strokeWidth="4" fill="none"/>
    </g>
  },
  [ComponentType.SAMPLE]: {
    name:'Sample', width:14,height:48,icon:null,
    render: color => <g stroke={color} strokeWidth="1.4">
      <rect x="-5" y="-24" width="10" height="48" rx="2" fill="#67e8f9" fillOpacity=".25"/>
      <path d="M-1 -22V22" stroke="#0284c7"/>
      <g fill="#e879a5"><circle cy="-7" r="3"/><circle cx="2" r="2"/><circle cx="-1" cy="5" r="2.6"/></g>
    </g>
  },
  [ComponentType.STOP]: {
    name:'Fourier stop',width:12,height:50,icon:null,
    render: color => <g stroke={color}><path d="M0 -25V25" strokeDasharray="3 3"/>
      <rect x="-5" y="-25" width="10" height="50" fill="transparent" stroke="none"/>
      </g>
  },
  [ComponentType.CAMERA]: {
    name:'Camera',width:68,height:46,icon:null,
    render: color => <g stroke={color} strokeWidth="2">
      <rect x="4" y="-21" width="29" height="42" rx="4" fill={color} fillOpacity=".15"/>
      <path d="M0 -16V16" stroke="#0d9488" strokeWidth="5"/>
      <path d="M10 -20V20M17 -12H27M17 -6H27M17 0H27M17 6H27M17 12H27"/>
    </g>
  },
  [ComponentType.OBJECTIVE]: {
    name:'Microscope Objective',width:44,height:36,icon:null,
    render: color => <g stroke={color} strokeWidth="1.7">
      <path d="M-14 -6L-7 -14H19V14H-7L-14 6Z" fill={color} fillOpacity=".17"/>
      <ellipse cx="-14" rx="3" ry="6" fill="#7dd3fc"/>
      <path d="M-6 -14V14M13 -14V14M17 -14V14"/>
      <path d="M0 -14V14" stroke="#0d9488" strokeWidth="4"/>
    </g>
  },
  [ComponentType.FILTER]: {
    name: 'Filter (ND/Color)',
    width: 10,
    height: 40,
    icon: (
      <svg viewBox="0 0 10 40" className="w-2 h-8 fill-current">
        <rect x="2" y="0" width="6" height="40" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-3" y="-20" width="6" height="40" fill="#f472b6" fillOpacity="0.4" stroke={color} strokeWidth="2" />
        <line x1="-3" y1="-20" x2="3" y2="20" stroke={color} strokeWidth="1" opacity="0.5" />
      </g>
    ),
  },
  [ComponentType.POLARIZER]: {
    name: 'Polarizer',
    width: 20,
    height: 40,
    icon: (
      <svg viewBox="0 0 20 40" className="w-4 h-8 stroke-current fill-none">
        <circle cx="10" cy="20" r="8" strokeWidth="2" />
        <line x1="10" y1="12" x2="10" y2="28" strokeWidth="2" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-2" y="-20" width="4" height="40" fill={color} opacity="0.3" />
        <circle cx="0" cy="0" r="15" fill="none" stroke={color} strokeWidth="2" />
        <line x1="0" y1="-15" x2="0" y2="15" stroke="#38bdf8" strokeWidth="2" />
        <line x1="-10" y1="0" x2="10" y2="0" stroke={color} strokeWidth="1" opacity="0.3" />
      </g>
    ),
  },
  [ComponentType.IRIS]: {
    name: 'Iris / Aperture',
    width: 10,
    height: 40,
    icon: (
      <svg viewBox="0 0 10 40" className="w-2 h-8 fill-current">
        <rect x="0" y="0" width="10" height="12" />
        <rect x="0" y="28" width="10" height="12" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-5" y="-20" width="10" height="15" fill={color} stroke="currentColor" />
        <rect x="-5" y="5" width="10" height="15" fill={color} stroke="currentColor" />
        <line x1="0" y1="-5" x2="0" y2="5" stroke="red" strokeWidth="1" strokeDasharray="2 2" />
      </g>
    ),
  },
  [ComponentType.GRATING]: {
    name: 'Diffraction Grating',
    width: 10,
    height: 50,
    icon: (
      <svg viewBox="0 0 10 50" className="w-2 h-8 stroke-current">
        <rect x="2" y="5" width="6" height="40" fill="none" strokeWidth="2"/>
        <line x1="2" y1="10" x2="8" y2="10" strokeWidth="1"/>
        <line x1="2" y1="20" x2="8" y2="20" strokeWidth="1"/>
        <line x1="2" y1="30" x2="8" y2="30" strokeWidth="1"/>
        <line x1="2" y1="40" x2="8" y2="40" strokeWidth="1"/>
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-3" y="-25" width="6" height="50" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="2" />
        {/* Grating lines */}
        <g stroke={color} strokeWidth="1">
            <line x1="-3" y1="-20" x2="3" y2="-20" />
            <line x1="-3" y1="-10" x2="3" y2="-10" />
            <line x1="-3" y1="0" x2="3" y2="0" />
            <line x1="-3" y1="10" x2="3" y2="10" />
            <line x1="-3" y1="20" x2="3" y2="20" />
        </g>
      </g>
    ),
  },
  [ComponentType.CRYSTAL]: {
    name: 'Non-linear Crystal',
    width: 30,
    height: 20,
    icon: (
      <svg viewBox="0 0 30 20" className="w-6 h-4 stroke-current fill-none">
        <rect x="2" y="2" width="26" height="16" strokeWidth="2" />
        <path d="M10 2 L20 18" strokeWidth="1" />
      </svg>
    ),
    render: (color) => (
      <g>
        <rect x="-15" y="-10" width="30" height="20" fill="#d8b4fe" fillOpacity="0.3" stroke={color} strokeWidth="2" />
        <path d="M -5 -10 L 5 10" stroke={color} strokeWidth="1" />
        <path d="M 5 -10 L 15 10" stroke={color} strokeWidth="1" opacity="0.5"/>
      </g>
    ),
  },
  [ComponentType.DICHROIC]: {
    name: 'Dichroic mirror', width: 10, height: 50,
    icon: <svg width="26" height="32"><path d="M5 29L21 3" stroke="#0d9488" strokeWidth="4"/></svg>,
    render: color => <g><path d="M0 -25V25" stroke="#0d9488" strokeWidth="5"/>
      <path d="M-5 -25V25" stroke={color} strokeDasharray="4 3" strokeWidth="2"/></g>
  },
  [ComponentType.WAVEPLATE]: {
    name: 'Waveplate', width: 24, height: 44,
    icon: <svg width="24" height="32"><rect x="7" y="1" width="10" height="30" fill="#818cf8"/></svg>,
    render: color => <g><rect x="-5" y="-22" width="10" height="44" fill="#818cf8" stroke={color}/>
      <path d="M-10 10L10 -10" stroke={color} strokeWidth="2"/></g>
  },
  [ComponentType.ARROW]: {
    name: 'Annotation arrow', width: 100, height: 18,
    icon: <svg width="32" height="24"><path d="M0 12H30M20 4L30 12L20 20" fill="none" stroke="currentColor" strokeWidth="2"/></svg>,
    render: color => <path d="M-50 0H50M38 -7L50 0L38 7" fill="none" stroke={color} strokeWidth="3"/>
  }
};

export function symbol(el: import('./types').OpticalElement, color: string) {
  if (el.type === ComponentType.OBJECTIVE && el.links?.some(link=>link.role==='Illumination')) {
    return <g transform="scale(-1 1)">{COMPONENT_CONFIG[el.type].render(color)}</g>;
  }
  if (el.type === ComponentType.STOP && el.links) {
    return <g stroke={color} strokeWidth="2">
      <path d="M0 -28V28" strokeDasharray="4 3"/>
      <rect x="-4" y="-8" width="8" height="16" rx="1" fill={color}/>
      <path d="M-7 -28H7M-7 28H7"/>
    </g>;
  }
  if (el.type === ComponentType.STOP) {
    const d = el.stopDiameter ?? 3;
    return <g>{COMPONENT_CONFIG[el.type].render(color)}
      <rect x="-2" y={-d/2} width="4" height={d} fill={color}/></g>;
  }
  if (el.type !== ComponentType.ARROW) return COMPONENT_CONFIG[el.type].render(color);
  const r = (el.length ?? 100)/2;
  return <g stroke={color} fill="none">
    <path d={`M${-r} 0H${r}`} stroke="transparent" strokeWidth="14"/>
    <path d={`M${-r} 0H${r}m-12 -7l12 7 -12 7`} strokeWidth="3"/>
  </g>;
}