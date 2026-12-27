// Execute the shipped UI functions with a deterministic WebView bridge.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../web/app.js'),'utf8');
function mock(engineFields = []) {
  const els = new Map(), calls = [];
  function get(id) {
    if (!els.has(id)) els.set(id,{ value:'',style:{},classList:{add(){},remove(){},toggle(k,on){this[k]=on}},closest(){return null},querySelectorAll(){return []} });
    return els.get(id);
  }
  const document = { getElementById:get, querySelectorAll:sel=>sel==='[data-engine]' ? engineFields : [] };
  const context = {atob,document,window:{},send:(...args)=>calls.push(args), console};
  vm.runInNewContext(source.replace("document.addEventListener('DOMContentLoaded', boot);", `
    rpc=async (...args)=>{send(...args);return {data:{}}};toast=()=>{};
    globalThis.api={state,readEngineFields,loadedModels,slotReady,chatChoices,modelCaps,supportsModelscope,isOgaHipepModel,sanitizeServerForModel,runDecisionTest,mediaPart,decodeEmbedding,cosineSim,encodePcm16Wav,renderMarkdown,I18N};
  `), context);
  return {...context.api,get,calls};
}
test('hot context controls leave defaults unset and preserve explicit zero',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../web/index.html'),'utf8');
  const fields=['hot-context-protect-tokens','hot-context-idle-ttl'].map(engine=>{
    const input=html.match(new RegExp('<input [^>]*data-engine="'+engine+'"[^>]*>'))?.[0];
    for(const attr of ['type="number"','min="0"','max="2147483647"','step="1"']) assert.ok(input?.includes(attr));
    return {type:'number',dataset:{engine},value:''};
  });
  const {readEngineFields}=mock(fields);
  assert.deepEqual({...readEngineFields()},{});
  fields[0].value='0';
  assert.deepEqual({...readEngineFields()},{'hot-context-protect-tokens':'0'});
  fields[0].value='16384';
  fields[1].value='0';
  assert.deepEqual({...readEngineFields()},{'hot-context-protect-tokens':'16384','hot-context-idle-ttl':'0'});
});
test('external health alone proves no fixed model is ready',async()=>{
  const ui=mock();
  ui.state.server={mode:'external',running:true,ps:{models:[{name:'model-faker'}]}};
  assert.equal(ui.loadedModels().length,0);
  assert.equal(ui.slotReady('decision','d3:mini'),false);
  ui.state.server.ps.slots={decision:'d3:lite'};
  ui.get('decModelSelect').value='d3:mini';
  await ui.runDecisionTest();
  assert.equal(ui.calls.length,0);
  assert.equal(ui.slotReady('decision','d3:lite'),true);
});
test('all sidecars count, including rerank and tts without chat',()=>{
  const {state,loadedModels,slotReady}=mock();
  state.server={running:true,ps:{models:[{name:'model-faker'}],slots:{rerank:'qwen3-reranker:8b'}}};
  assert.equal(loadedModels().length,1);
  assert.equal(slotReady('tts','qwen3-tts:1.7b-customvoice'),false);
  state.server.ps={models:[{name:'llama3.2:1b'}],slots:{decision:'d3:lite',asr:'qwen3-asr:1.7b',tts:'qwen3-tts:1.7b-customvoice',embed:'embed-gemma2:740m'}};
  assert.equal(loadedModels().length,5);
  assert.equal(slotReady('tts','qwen3-tts:1.7b-customvoice'),true);
  assert.equal(slotReady('tts','qwen3-tts:1.7b-base'),true);
});
test('local folder cannot silently fall back to the catalog',()=>{
  const {state,chatChoices}=mock();
  state.models=[{name:'other:1b',installed:true}];
  state.server={running:true,localDir:true,ps:{models:[]}};
  assert.equal(chatChoices().length,0);
  state.server.ps.models.push({name:'mypackage:local'});
  assert.equal(chatChoices()[0].name,'mypackage:local');
});
test('new catalog roles and video payload',()=>{
  const {modelCaps,supportsModelscope,isOgaHipepModel,sanitizeServerForModel,mediaPart}=mock();
  const {models}=require('../../model_list.json');
  assert.ok(modelCaps(models['sweep-next-edit']['0.5b']).includes('single-turn'));
  assert.ok(modelCaps(models['ornith1.5-dflash']['9b']).includes('speculative'));
  assert.ok(modelCaps(models['muse-glimmer1.5']['30b']).includes('video'));
  assert.ok(modelCaps(models['qwen3-tts']['1.7b-customvoice']).includes('tts'));
  assert.ok(!modelCaps(models['qwen3-tts']['1.7b-customvoice']).includes('chat'));
  assert.ok(modelCaps(models['qwen3-tts']['1.7b-base']).includes('tts'));
  assert.ok(modelCaps(models['qwen3-asr']['1.7b']).includes('audio'));
  assert.ok(!modelCaps(models['qwen3-asr']['1.7b']).includes('chat'));
  assert.equal(supportsModelscope(models['qwen3-tts']['1.7b-customvoice']),true);
  assert.equal(supportsModelscope(models['qwen3-asr']['1.7b']),true);
  assert.equal(supportsModelscope(models['qwen3.8-flash-next-oga-hipep']['125b-a6b']),false);
  assert.equal(supportsModelscope(models['qwen3.5-oga-hipep']['9b']),false);
  assert.equal(supportsModelscope(models['gemma4-it']['e4b']),true);
  const hipepModel = { ...models['qwen4-oga-hipep']['35b-a3b'], name: 'qwen4-oga-hipep:35b-a3b', backend: 'oga-hipep' };
  const npuModel = { ...models['gemma4-it']['e4b'], name: 'gemma4-it:e4b', backend: 'flm' };
  assert.equal(isOgaHipepModel(hipepModel), true);
  assert.equal(isOgaHipepModel(npuModel), false);
  assert.equal(sanitizeServerForModel({ preemption: true, ctxLen: 8192 }, hipepModel).cfg.preemption, false);
  assert.equal(sanitizeServerForModel({ preemption: true, ctxLen: 8192 }, npuModel).cfg.preemption, true);
  const video=mediaPart({kind:'video',dataUrl:'data:video/mp4;base64,AAAA'});
  assert.equal(video.type,'video_url');
  assert.equal(video.video_url.url, 'data:video/mp4;base64,AAAA');
});
test('DOM, translation and bridge contract',()=>{
  const {I18N}=mock();
  const html=fs.readFileSync(path.join(__dirname,'../web/index.html'),'utf8');
  const bridge=fs.readFileSync(path.join(__dirname,'../win/backend_bridge.cpp'),'utf8');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,id] of source.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(id),id);
  assert.deepEqual(Object.keys(I18N.zh).sort(),Object.keys(I18N.en).sort());
  for(const [,key] of html.matchAll(/data-i18n(?:-placeholder|-title)?="([^"]+)"/g)) assert.ok(I18N.en[key],key);
  for(const [,action] of source.matchAll(/\brpc\('([^']+)'/g)) assert.ok(bridge.includes('action == "'+action+'"'),action);
  const version=fs.readFileSync(path.join(__dirname,'../app_version.hpp'),'utf8').match(/FLM_GUI_VERSION_STR "([^"]+)"/)[1];
  for(const [name,prefix] of [['flm.iss','AppVersion='],['flm.wxs','Version="']]){
    const folder=name==='flm.iss'?'inno':'wix';
    assert.ok(fs.readFileSync(path.join(__dirname,'../../',folder,name),'utf8').includes(prefix+version));
  }
  const manifest=fs.readFileSync(path.join(__dirname,'../app.manifest'),'utf8');
  assert.equal(manifest.match(/<assemblyIdentity version="([^"]+)"/)[1],version);
  assert.ok(html.includes('v'+version+' · Ryzen AI'));
});
test('audio, base64 vectors, Markdown and cosine similarity',()=>{
  const ui=mock();
  assert.equal(ui.encodePcm16Wav(new Float32Array(4800),48000,16000).byteLength,3244);
  const v=ui.decodeEmbedding('AACAPwAAAAA=');
  assert.equal(ui.cosineSim(v,[1,0]),1);
  assert.ok(ui.renderMarkdown('#### Title').includes('<h4>Title</h4>'));
});
