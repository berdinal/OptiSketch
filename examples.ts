import reflection from './docs/reflection-dhm/generated.json';
import { ComponentType as C, OpticalElement } from './types';

function optic(type: C, label: string, x: number, y: number, rotation = 0): OpticalElement {
  return { id: label, type, label, x, y, rotation };
}

// Native equivalent of the geometry in docs/darkfield-dhm/generated.json.
export const darkfield: OpticalElement[] = [
  {...optic(C.LASER,'532 nm',80,500),wavelength:532,beamColor:'#139354',gaussian:true,waist:2.5,visibility:0.8},
  {...optic(C.BEAMSPLITTER,'BS1',230,500,90),transmissionRatio:0.5},
  {...optic(C.SAMPLE,'S',350,500),scatterAngle:10,scatterFraction:0.02,labelOffset:{x:-15,y:-52}},
  {...optic(C.OBJECTIVE,'MO',375,500),focalLength:25,labelOffset:{x:18,y:47}},
  {...optic(C.LENS,'TL',480,500),focalLength:80},
  {...optic(C.LENS,'L1',660,500),focalLength:100},
  {...optic(C.STOP,'DF',760,500),stopDiameter:3},
  {...optic(C.LENS,'L2',935,500),focalLength:175},
  optic(C.MIRROR,'M1',230,690,135),
  {...optic(C.FILTER,'ND 1%',570,690),transmissionRatio:0.01},
  optic(C.MIRROR,'M2',1012.1556,690,44.675),
  optic(C.BEAMSPLITTER,'BS2',1010,500),
  optic(C.BLOCKER,'Dump',1010,375,90),
  optic(C.CAMERA,'CMOS',1110,500),
];

export const examples: Record<string, OpticalElement[]> = {
  'Mach–Zehnder interferometer': [
    optic(C.LASER, 'Laser', 200, 520),
    optic(C.BEAMSPLITTER, 'BS1', 400, 520),
    optic(C.MIRROR, 'M1', 400, 240, 45),
    optic(C.MIRROR, 'M2', 760, 520, 45),
    optic(C.BEAMSPLITTER, 'BS2', 760, 240),
    optic(C.DETECTOR, 'D1', 960, 240, 180),
    optic(C.DETECTOR, 'D2', 760, 90, 90),
  ],
  'Darkfield DHM': darkfield,
  'Reflection DHM · SLM': reflection as OpticalElement[],
  'Polarization analysis': [
    {...optic(C.LASER, 'Laser', 220, 400), indicators:true},
    optic(C.POLARIZER, 'Polarizer', 390, 400),
    {...optic(C.WAVEPLATE, 'λ/4', 560, 400), quarter:true, axis:45},
    optic(C.POLARIZER, 'Analyzer', 730, 400),
    optic(C.DETECTOR, 'Detector', 900, 400, 180),
  ],
  'Fiber coupling': [
    {...optic(C.LASER, 'Laser', 220, 500), gaussian:true, waist:5},
    optic(C.IRIS, 'Iris', 380, 500),
    optic(C.MIRROR, 'M1', 540, 500, 45),
    optic(C.MIRROR, 'M2', 540, 280, 45),
    {...optic(C.LENS, 'Coupler', 720, 280), focalLength:160},
    optic(C.FIBER, 'Fiber', 880, 280, 180),
  ],
  'Dichroic combiner': [
    {...optic(C.LASER, 'Blue', 530, 560, 270), wavelength:488, beamColor:'#2684ec', beamWidth:6},
    {...optic(C.LASER, 'Red', 240, 280), wavelength:635},
    optic(C.DICHROIC, 'DM', 530, 280, 45),
    optic(C.DETECTOR, 'Detector', 860, 280, 180),
  ],
  'Gaussian telescope': [
    {...optic(C.LASER, 'Laser', 200, 400), gaussian:true, waist:10},
    {...optic(C.LENS, 'L1', 400, 400), focalLength:100},
    {...optic(C.LENS, 'L2', 700, 400), focalLength:200},
    optic(C.BLOCKER, 'Screen', 970, 400),
  ],
};
