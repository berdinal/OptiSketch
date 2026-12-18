import type OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { ComponentType, type OpticalElement } from '../types';

const unit = z.number().min(0).max(1).nullable();
const optic = z.object({
  type: z.enum(ComponentType),
  x: z.number().min(0).max(1200),
  y: z.number().min(0).max(800),
  rotation: z.number(),
  label: z.string(),
  beamColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
  beamWidth: z.number().min(1).max(10).nullable(),
  beamIntensity: unit,
  transmissionRatio: unit,
  refractiveIndex: z.number().min(1).max(3).nullable(),
  notes: z.string().nullable(),
  wavelength: z.number().min(1).max(100000).nullable(),
  cutoff: z.number().min(1).max(100000).nullable(),
  shortPass: z.boolean().nullable(),
  focalLength: z.number().min(-10000).max(10000).nullable(),
  waist: z.number().min(0.001).max(100).nullable(),
  gaussian: z.boolean().nullable(),
  axis: z.number().nullable(),
  quarter: z.boolean().nullable(),
  indicators: z.boolean().nullable(),
  length: z.number().min(20).max(1200).nullable(),
});
const path = z.object({
  role:z.enum(['Illumination','Object','Reference']),
  labels:z.array(z.string()).min(2).max(40),
});
const setup = z.object({ elements: z.array(optic).min(1).max(60), paths:z.array(path).max(12) });
const format = zodTextFormat(setup, 'optical_setup');

const instructions = `Design an editable optical bench from the user's description.
Return optical components with short labels. Use null for irrelevant or unspecified options.
Bench is 1200 by 800 mm. Coordinates are centers, x right, y down, clockwise degrees.
Keep a 60 mm margin and space optics apart. Trace each branch to align downstream centers.
LASER at 0 emits right, 90 down. Set beamColor (#RRGGBB), wavelength in nm and intensity.
Use gaussian and waist (radius in mm) for envelopes and indicators for polarization.
MIRROR and DICHROIC at 0 are vertical. A rightward beam reflects UP at 45, DOWN at 135.
Dichroic cutoff is in nm. shortPass false transmits at and above cutoff.
BEAMSPLITTER at 0 transmits right and reflects up for rightward incidence, at 90 reflects down.
Set transmissionRatio for splitters and filters. PRISM uses refractiveIndex.
LENS, POLARIZER, WAVEPLATE, FILTER and IRIS at 0 face horizontal beams, 90 vertical.
Use signed nonzero focalLength in mm. Polarization axis in degrees is separate from rotation.
quarter true means quarter wave, false half wave. Terminate rays with DETECTOR, BLOCKER or FIBER.
Use SAMPLE for transmission, REFLECTOR for a reflective specimen, SLM for a reflective
spatial light modulator (a pixelated mirror, distinct from the specimen). CAMERA records images.
For a normal ray-traced bench return paths: []. For reflection microscopy or publication
schematics, specify the complete drawing as paths. Each path connects the exact unique
labels of consecutive components, including all intermediate optics. Arrows are automatic.
Draw illumination up to the specimen, Object from the specimen to the camera, Reference
from the first splitter to the same camera. Include both roles on the final shared segment.
For reflection DHM use a dedicated return splitter between SLM and objective. Fold the
object illumination by 90 degrees at the reflective SLM. Retrace through the objective
from the reflective sample, divert at the return splitter, and put STOP between relay
lenses in the collected beam before recombination. Reference bypasses sample and SLM.
Prefer orthogonal paths, generous spacing (100 units), tidy parallel arms, no unrelated
crossings or unused ports. Reflecting surfaces bisect incident and outgoing directions.
A vertical REFLECTOR returns a horizontal ray. CAMERA at 0 receives from left.
Use compact, unique figure labels (SLM, MO, BS1, DF, etc), no explanations on the figure.
Keep notes null unless needed. Use null for unused settings.
Use ARROW only for requested annotations. For unrelated requests refuse to generate.`;

export async function design(client: OpenAI, model: string, input: string, signal?: AbortSignal): Promise<OpticalElement[]> {
  const response = await client.responses.parse({
    model, input, instructions, store: false, max_output_tokens: 16000, text: { format },
  }, { signal });
  const result = response.output_parsed;
  if (response.status !== 'completed' || !result) throw new Error('Incomplete setup');
  const elements: OpticalElement[] = result.elements.map(item => {
    const {type, x, y, rotation, label, ...options} = item;
    if (options.focalLength === 0 || (type===ComponentType.OBJECTIVE && (options.focalLength??25)<0)) throw new Error('Invalid focal length');
    return {
      id: crypto.randomUUID(), type, x, y, rotation: ((rotation%360)+360)%360, label,
      ...Object.fromEntries(Object.entries(options).filter(([,v])=>v !== null)),
    };
  });
  if (result.paths.length) {
    const byLabel = new Map(elements.map(e=>[e.label,e]));
    if (byLabel.size!==elements.length) throw new Error('Ambiguous component labels');
    for (const e of elements) e.links=[];
    for (const {role,labels} of result.paths) {
      for (let i=1;i<labels.length;i++) {
        const from=byLabel.get(labels[i-1]), to=byLabel.get(labels[i]);
        if (!from || !to || from===to) throw new Error('Invalid connection');
        if (!from.links!.some(l=>l.to===to.id && l.role===role)) from.links!.push({to:to.id,role});
      }
    }
  }
  return elements;
}
