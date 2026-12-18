import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite=await createServer({server:{middlewareMode:true,ws:false}});
try {
  const {boxSelection,toggleSelection,arrange}=await vite.ssrLoadModule('/utils/selection.ts');
  const parts=[
    {id:'a',x:10,y:15,group:'arm'},
    {id:'b',x:20,y:25,group:'arm'},
    {id:'c',x:85,y:70},
    {id:'d',x:95,y:80},
  ];
  const start={x:5,y:5},end={x:10,y:15};
  assert.deepEqual(boxSelection(parts,end,start,[]),boxSelection(parts,start,end,[]));
  assert.deepEqual(boxSelection(parts,start,end,['d']).ids,['d','a','b']);
  assert.deepEqual(toggleSelection(parts,['d'],'a'),['d','b','a']);
  assert.deepEqual(toggleSelection(parts,['a','b','c'],'b'),['c']);
  const all=parts.map(p=>p.id);
  const row=arrange(parts,all,'y',false);
  assert.deepEqual(row.map(p=>p.y),[75,85,80,80]);
  const spaced=arrange(parts,all,'x',true);
  assert.deepEqual(spaced.map(p=>p.x),[10,20,55,95]);
  const locked=parts.map(p=>({...p,locked:p.id==='b'}));
  assert.equal(arrange(locked,all,'x',false),locked);
  assert.equal(arrange(parts,['a','b'],'x',false),parts);
  assert.equal(parts[2].x,85);
} finally { await vite.close(); }
