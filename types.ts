
export enum ComponentType {
  SLM = 'SLM',
  REFLECTOR = 'REFLECTOR',
  SAMPLE = 'SAMPLE',
  STOP = 'STOP',
  CAMERA = 'CAMERA',
  ARROW = 'ARROW',
  DICHROIC = 'DICHROIC',
  WAVEPLATE = 'WAVEPLATE',
  LASER = 'LASER',
  MIRROR = 'MIRROR',
  LENS = 'LENS',
  BEAMSPLITTER = 'BEAMSPLITTER',
  PRISM = 'PRISM',
  DETECTOR = 'DETECTOR',
  BLOCKER = 'BLOCKER',
  FIBER = 'FIBER',
  OBJECTIVE = 'OBJECTIVE',
  FILTER = 'FILTER',
  POLARIZER = 'POLARIZER',
  IRIS = 'IRIS',
  GRATING = 'GRATING',
  CRYSTAL = 'CRYSTAL'
}

export type BeamRole = 'Illumination' | 'Object' | 'Reference';
export interface OpticalElement {
  links?: {to:string; role:BeamRole}[];
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  rotation: number; // in degrees
  label?: string;
  labelOffset?: { x: number; y: number };
  locked?: boolean;
  group?: string;
  length?: number;
  scatterAngle?: number;
  scatterFraction?: number;
  stopDiameter?: number;
  coneAngle?: number;
  visibility?: number;
  notes?: string;
  wavelength?: number;
  cutoff?: number;
  shortPass?: boolean;
  focalLength?: number;
  waist?: number;
  gaussian?: boolean;
  axis?: number;
  quarter?: boolean;
  indicators?: boolean;
  // Beam properties (primarily for Lasers)
  beamColor?: string;
  beamWidth?: number;
  beamIntensity?: number; // 0.0 to 1.0
  // Properties for other components
  transmissionRatio?: number; // 0.0 to 1.0 (for Beamsplitters, Filters)
  refractiveIndex?: number; // For Prisms (default ~1.5)
}

export interface DragItem {
  type: ComponentType;
}

export interface CanvasState {
  width: number;
  height: number;
  scale: number;
}
