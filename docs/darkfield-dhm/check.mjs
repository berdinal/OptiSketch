// Run from the repository root with node docs/darkfield-dhm/check.mjs
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const setup = JSON.parse(await readFile(new URL('./generated.json',import.meta.url),'utf8'));
const server = await createServer({server:{middlewareMode:true,ws:false}});
try {
  const {calculateBeams} = await server.ssrLoadModule('/utils/rayTracing.ts');
  const camera = setup.find(e=>e.type==='DETECTOR');
  for (const bypassStop of [false,true]) {
    for (const bypassND of [false,true]) {
      const optics = setup.filter(e=>!(bypassStop && e.type==='BLOCKER' && e.x===760))
        .map(e=>bypassND && e.type==='FILTER' && e.y===690 ? {...e,transmissionRatio:1} : e);
      // The generated camera surface is vertical, centered at (1110,500) with half-height 25.
      const hits = calculateBeams(optics).filter(b=>Math.abs(b.x2-camera.x)<1e-6 && Math.abs(b.y2-camera.y)<=25);
      console.log({bypassStop,bypassND,hits:hits.map(b=>({
        y_mm:b.y2.toFixed(3), angle_deg:(Math.atan2(b.y2-b.y1,b.x2-b.x1)*180/Math.PI).toFixed(3)
      }))});
    }
  }
} finally { await server.close(); }
