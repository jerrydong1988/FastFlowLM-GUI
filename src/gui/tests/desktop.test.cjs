// Execute the shipped UI functions with a deterministic WebView bridge.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../web/app.js'),'utf8');
function mock() {
  const els = new Map(), calls = [];
  function get(id) {
    if (!els.has(id)) els.set(id,{ value:'',style:{},classList:{add(){},remove(){},toggle(k,on){this[k]=on}},closest(){return null},querySelectorAll(){return []} });
    return els.get(id);
  }
  const context = {document:{getElementById:get},window:{},send:(...args)=>calls.push(args), console};
  vm.runInNewContext(source.replace("document.addEventListener('DOMContentLoaded', boot);", `
    rpc=async (...args)=>{send(...args);return {data:{}}};toast=()=>{};
    globalThis.api={state,loadedModels,slotReady,chatChoices,modelCaps,runDecisionTest};
  `), context);
  return {...context.api,get,calls};
}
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
test('all sidecars count, including rerank without chat',()=>{
  const {state,loadedModels}=mock();
  state.server={running:true,ps:{models:[{name:'model-faker'}],slots:{rerank:'qwen3-reranker:8b'}}};
  assert.equal(loadedModels().length,1);
  state.server.ps={models:[{name:'llama3.2:1b'}],slots:{decision:'d3:lite',asr:'whisper-v3:turbo',embed:'embed-gemma2:740m'}};
  assert.equal(loadedModels().length,4);
});
test('local folder cannot silently fall back to the catalog',()=>{
  const {state,chatChoices}=mock();
  state.models=[{name:'other:1b',installed:true}];
  state.server={running:true,localDir:true,ps:{models:[]}};
  assert.equal(chatChoices().length,0);
  state.server.ps.models.push({name:'mypackage:local'});
  assert.equal(chatChoices()[0].name,'mypackage:local');
});
