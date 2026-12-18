import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const vite=await createServer({server:{middlewareMode:true,ws:false}});
try {
  const {darkfield,examples}=await vite.ssrLoadModule('/examples.ts');
  const {calculateBeams}=await vite.ssrLoadModule('/utils/rayTracing.ts');
  const rays=calculateBeams(darkfield);
  const hits=rays.filter(b=>b.hit?.type==='CAMERA');
  assert.equal(hits.length,5);
  assert.equal(hits.filter(b=>b.kind==='scatter').length,4);
  assert.equal(rays.filter(b=>b.hit?.type==='STOP' && b.kind==='direct').length,1);
  const ref=hits.find(b=>b.kind==='direct');
  assert.ok(Math.abs(ref.opacity-0.00225625)<1e-8);
  const reflection=examples['Reflection DHM · SLM'];
  const paths=calculateBeams(reflection);
  const labels=role=>paths.filter(p=>p.role===role).map(p=>p.route[0].label+'→'+p.hit.label);
  assert.deepEqual(labels('Illumination'),['Laser→BS1','BS1→SLM','SLM→BS2','BS2→MO','MO→Specimen']);
  assert.deepEqual(labels('Reference'),['BS1→M1','M1→M2','M2→BS3','BS3→Camera']);
  assert.deepEqual(labels('Object').sort(),['Specimen→MO','MO→BS2','BS2→L1','L1→DF','DF→L2','L2→BS3','BS3→Camera'].sort());
  const ends=paths.filter(b=>b.hit.type==='CAMERA');
  assert.equal(ends.length,2);
  assert.ok(Math.abs(ends[0].y2-ends[1].y2)>6);
  const moved=reflection.map(e=>e.type==='SLM'?{...e,x:500,label:'Modulator'}:e);
  assert.ok(calculateBeams(moved).some(b=>b.x2===500 && b.hit.label==='Modulator'));
  const change=(type,props)=>darkfield.map(e=>e.type===type?{...e,...props}:e);
  assert.equal(calculateBeams(change('LASER',{visibility:0})).find(b=>b.hit?.type==='CAMERA').opacity,ref.opacity);
  const cone=calculateBeams([{...darkfield[0],coneAngle:3}]);
  assert.equal(cone.filter(b=>b.kind==='cone').length,2);
  const legacy=JSON.parse(await readFile(new URL('./fixtures/darkfield-dhm.json',import.meta.url),'utf8'));
  assert.equal(calculateBeams(legacy).filter(b=>b.hit?.type==='DETECTOR').length,1);
} finally { await vite.close(); }
