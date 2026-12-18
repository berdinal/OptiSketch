import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createServer } from 'vite';
import OpenAI from 'openai';

const vite = await createServer({ server: { middlewareMode:true, ws:false }, optimizeDeps: {noDiscovery:true, include:[]} });
try {
  const {generationRoute} = await vite.ssrLoadModule('/services/generationRoute.ts');
  let invalid = false;
  let plan;
  const client = new OpenAI({
    apiKey:'test-only', maxRetries:0,
    fetch: async (url,options) => {
      assert.match(String(url),/\/responses$/);
      const request = JSON.parse(options.body);
      assert.equal(request.model,'gpt-6-luna');
      if (plan) {
        const input=JSON.parse(request.input);
        assert.equal(input.selected[0],'e1');
        assert.equal(input.elements[0].notes,undefined);
        assert.equal(input.elements[0].links[0].to,'e1');
        return Response.json({status:'completed',output:[{type:'message',role:'assistant',
          content:[{type:'output_text',text:JSON.stringify(plan)}]}]});
      }
      assert.equal(request.input,'laser');
      assert.equal(request.store,false);
      assert.equal(request.text.format.strict,true);
      const props = request.text.format.schema.properties.elements.items.properties;
      const item = Object.fromEntries(Object.keys(props).map(k=>[k,null]));
      Object.assign(item,{type:'LASER',x:120,y:200,label:'Source',rotation:-90,wavelength:532});
      if (invalid) item.type = 'UNKNOWN';
      return Response.json({status:'completed',output:[{type:'message',role:'assistant',
        content:[{type:'output_text',text:JSON.stringify({elements:[item],paths:[]})}]}]});
    },
  });
  async function call(api, method='POST', description='laser', origin='http://localhost',edit) {
    const req = Readable.from([Buffer.from(JSON.stringify({description,edit}))]);
    req.method=method;
    req.headers={'content-type':'application/json',host:'localhost',origin};
    const res={setHeader(){},end(data){this.body=JSON.parse(data)}};
    await generationRoute(api)(req,res);
    return res;
  }
  assert.deepEqual((await call(null,'GET')).body,{enabled:false});
  assert.equal((await call(null)).statusCode,503);
  assert.equal((await call(client,'POST','')).statusCode,400);
  assert.equal((await call(client,'POST','laser','https://other.example')).statusCode,403);
  const response=await call(client);
  assert.equal(response.statusCode,200);
  const [{id,...element}]=response.body.elements;
  assert.ok(id);
  assert.deepEqual(element,{type:'LASER',x:120,y:200,label:'Source',rotation:270,wavelength:532});
  invalid=true;
  assert.equal((await call(client)).statusCode,502);
  const elements=[
    {id:'a',type:'LASER',x:10,y:100,rotation:0,notes:'private',links:[{to:'b',role:'Object'}]},
    {id:'b',type:'LENS',x:200,y:100,rotation:0,label:'L1',group:'g',links:[]},
    {id:'c',type:'CAMERA',x:400,y:100,rotation:0,locked:true,links:[]},
  ];
  async function edit(actions,selectionOnly=false) {
    plan={add:[],change:[],remove:[],connections:[],...actions};
    return call(client,'POST','edit','http://localhost',{elements,selected:['b'],selectionOnly});
  }
  const moved=await edit({change:[{id:'e1',field:'x',value:210}]},true);
  assert.deepEqual(moved.body.elements,[elements[0],{...elements[1],x:210},elements[2]]);
  const inserted=await edit({
    add:[{id:'n1',type:'FILTER',x:105,y:100,rotation:0,label:'ND'}],
    change:[{id:'n1',field:'transmissionRatio',value:0.1}],
    connections:[
      {action:'disconnect',from:'e0',to:'e1',role:'Object'},
      {action:'connect',from:'e0',to:'n1',role:'Object'},
      {action:'connect',from:'n1',to:'e1',role:'Object'},
    ],
  });
  const result=inserted.body.elements;
  assert.equal(result[0].links[0].to,result[3].id);
  assert.equal(result[3].links[0].to,'b');
  assert.equal(result[3].transmissionRatio,0.1);
  assert.deepEqual((await edit({remove:['e1']})).body.elements[0].links,[]);
  for (const actions of [
    {remove:['e2']}, {change:[{id:'e1',field:'beamWidth',value:-1}]},
    {change:[{id:'e2',field:'x',value:0}]}, {remove:['missing']},
    {connections:[{action:'connect',from:'e0',to:'missing',role:'Reference'}]},
  ]) assert.equal((await edit(actions)).statusCode,422);
  assert.equal((await edit({remove:['e1']},true)).statusCode,422);
  assert.equal((await edit({change:[{id:'e0',field:'x',value:10}]},true)).statusCode,422);

  const {requestAi} = await vite.ssrLoadModule('/services/aiRequest.ts');
  const originalFetch = globalThis.fetch;
  try {
    const connection = {apiKey: 'test-browser-only', model: 'gpt-5-mini'};
    await assert.rejects(() => requestAi({description: 'laser'}, connection), /requires HTTPS/);

    globalThis.isSecureContext = true;
    const calls = [];
    globalThis.fetch = async (url, options) => {
      const headers = new Headers(options.headers);
      const body = JSON.parse(options.body);
      calls.push({url: String(url), authorization: headers.get('authorization'), body});
      if (String(url) === '/api/generate') return Response.json({elements});
      assert.equal(String(url), 'https://api.openai.com/v1/responses');
      assert.equal(headers.get('authorization'), 'Bearer test-browser-only');
      assert.equal(body.model, 'gpt-5-mini');
      assert.equal(body.store, false);
      let output;
      if (body.input === 'laser') {
        const fields = body.text.format.schema.properties.elements.items.properties;
        const laser = Object.fromEntries(Object.keys(fields).map(field => [field, null]));
        Object.assign(laser, {type: 'LASER', x: 120, y: 200, rotation: 0, label: 'Source'});
        output = {elements: [laser], paths: []};
      } else {
        const input = JSON.parse(body.input);
        assert.equal(input.elements[0].notes, undefined);
        assert.deepEqual(input.selected, ['e1']);
        output = {add: [], change: [{id: 'e1', field: 'x', value: 250}], remove: [], connections: []};
      }
      return Response.json({status: 'completed', output: [{type: 'message', role: 'assistant',
        content: [{type: 'output_text', text: JSON.stringify(output)}]}]});
    };
    const [laser] = await requestAi({description: 'laser'}, connection);
    assert.equal(laser.type, 'LASER');
    assert.ok(laser.id);
    const edited = await requestAi({
      description: 'Move L1',
      edit: {elements, selected: ['b'], selectionOnly: true},
    }, connection);
    assert.equal(edited[1].x, 250);
    assert.equal(edited[0].notes, 'private');
    assert.deepEqual(await requestAi({description: 'laser'}), elements);
    assert.equal(calls.length, 3);
    assert.equal(calls[2].authorization, null);
    assert.deepEqual(calls[2].body, {description: 'laser'});
  } finally {
    globalThis.fetch = originalFetch;
    delete globalThis.isSecureContext;
  }

} finally {
  await vite.close();
}
