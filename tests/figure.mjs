import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
try {
  const { separateChannels, layoutFigure } = await vite.ssrLoadModule('/utils/figure.ts');
  const { examples } = await vite.ssrLoadModule('/examples.ts');
  const measure = s => s.length * 15;
  for (const elements of Object.values(examples)) {
    const f = layoutFigure(elements, 30, measure);
    assert.equal(f.labels.length, elements.length);
    assert.equal(layoutFigure(elements, 0, measure).labels.length, 0);
    for (const l of f.labels) {
      assert.ok(l.x-l.rx > f.left && l.x+l.rx < f.left+f.width);
      assert.ok(l.y-l.ry > f.top && l.y+l.ry < f.top+f.height);
    }
    for (const d of elements.filter(e => e.type === 'DETECTOR' || e.type === 'FIBER')) {
      assert.ok(f.beams.some(b => Math.hypot(b.x2-d.x, b.y2-d.y) < 0.001), d.label);
    }
  }
  const laser = {type:'LASER', x:-700, y:2400, rotation:180};
  const crop = layoutFigure([laser], 0, measure);
  assert.ok(crop.width < 150);
  assert.equal(crop.beams[0].x2, crop.left);
  assert.ok(layoutFigure([{...laser, label:'Long source name'}], 30, measure).width > crop.width);
  const { calculateBeams } = await vite.ssrLoadModule('/utils/rayTracing.ts');
  const { radius } = await vite.ssrLoadModule('/utils/optics.ts');
  const { switchPaths, connectBeam, sequenceFromTrace } = await vite.ssrLoadModule('/utils/paths.ts');
  const reflection = examples['Reflection DHM · SLM'];
  const traced = switchPaths(reflection,false);
  assert.ok(calculateBeams(traced).every(b=>!b.role));
  const restored = switchPaths(JSON.parse(JSON.stringify(traced)),true);
  assert.deepEqual(calculateBeams(restored),calculateBeams(switchPaths(reflection,true)));
  const sequence = switchPaths(examples['Mach–Zehnder interferometer'],true);
  assert.equal(calculateBeams(sequence).length,0);
  const [first,second] = sequence;
  first.links = connectBeam(first,second.id,'Illumination');
  assert.equal(connectBeam(first,second.id,'Illumination'),first.links);
  assert.equal(connectBeam(first,first.id,'Object'),first.links);
  assert.equal(connectBeam({...first,locked:true},second.id,'Object'),first.links);
  second.links = connectBeam(second,first.id,'Object');
  assert.deepEqual(calculateBeams(sequence).map(b=>b.role),['Illumination','Object']);

  const generated = sequenceFromTrace(sequence, calculateBeams(switchPaths(sequence, false)));
  assert.ok(generated);
  assert.deepEqual(generated[0].links[0], sequence[0].links[0]);
  const imported = calculateBeams(generated).filter(beam=>beam.role==='Laser');
  assert.ok(imported.some(beam=>beam.route[0].id==='BS1' && beam.hit.id==='M1'));
  assert.ok(imported.some(beam=>beam.route[0].id==='BS1' && beam.hit.id==='M2'));
  assert.equal(sequenceFromTrace(sequence, []), null);
  const recolored = [{...first,links:[{to:second.id,role:'Pump',color:'#196363'}]}, {...second,links:[]}];
  const [pump] = calculateBeams(JSON.parse(JSON.stringify(switchPaths(switchPaths(recolored,false),true))));
  assert.equal(pump.role,'Pump');
  assert.equal(pump.color,'#196363');

  const combined = calculateBeams(examples['Dichroic combiner']);
  assert.deepEqual(combined.filter(b => Math.abs(b.x2-860)<1e-6).map(b=>b.wavelength).sort(),[488,635]);
  const outputs = separateChannels(combined).filter(b => Math.abs(b.x2-860)<1e-6);
  assert.ok(Math.abs(outputs[0].y2-outputs[1].y2)>6);
  const telescope = calculateBeams(examples['Gaussian telescope']);
  assert.ok(radius(telescope[1],100)<0.01);
  assert.ok(Math.abs(radius(telescope[2],270)-20)<0.001);
  const polar = calculateBeams(examples['Polarization analysis']);
  assert.ok(Math.abs(polar[2].stokes[2])>0.999);
  assert.ok(Math.abs(polar.at(-1).opacity-0.5)<1e-6);
  const start = {...laser,x:0,y:0,rotation:0};
  assert.equal(calculateBeams([start,{type:'POLARIZER',x:100,y:0,rotation:0,axis:90}]).length,1);
  const focused = calculateBeams([start,{type:'LENS',x:100,y:10,rotation:0,focalLength:100}]);
  assert.ok(Math.abs(focused[1].y2/(focused[1].x2-100)-0.1)<1e-6);
  const manual = layoutFigure([{...start,label:'A',labelOffset:{x:50,y:-40}}],30,measure);
  assert.equal(manual.labels[0].y,-40);
} finally {
  await vite.close();
}
