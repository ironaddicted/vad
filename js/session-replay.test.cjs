const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const deployedSource=fs.readFileSync(__dirname+'/session-replay.js','utf8');
assert.match(deployedSource,/const SESSION_REPLAY_ENABLED = false;/,'Preserve the owner-requested pause');
vm.runInNewContext(deployedSource,{}); // Paused code must not touch browser APIs or load a recorder.
const source=deployedSource.replace('const SESSION_REPLAY_ENABLED = false;','const SESSION_REPLAY_ENABLED = true;');
function setup({host='vadconstructions.com',path='/',search='',choice=null,gpc=false,blocked=false}={}){
 const head=[],body=[],protectedNodes=[],storage=new Map(),listeners={};let observer;
 if(choice)storage.set('site-replay-consent-v1',JSON.stringify({choice,at:Date.now()}));
 function el(tag){return {tag,hidden:false,attrs:{},dataset:{},listeners:{},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},addEventListener(k,f){this.listeners[k]=f},focus(){},querySelector(){return this.buttons?.[0]},querySelectorAll(){return this.buttons||[]},set innerHTML(value){this.html=value;this.buttons=[...value.matchAll(/data-replay-choice="([^"]+)"/g)].map(x=>{const b=el('button');b.dataset.replayChoice=x[1];return b})}};}
 const protectedNode=el('form');protectedNodes.push(protectedNode);
 const document={readyState:'complete',documentElement:{},head:{append(x){head.push(x)}},body:{append(x){body.push(x)}},createElement:el,querySelector(){return null},querySelectorAll(){return protectedNodes},addEventListener(k,f){listeners[k]=f},cookie:''};
 const window={},location={hostname:host,pathname:path,search,protocol:'https:',reload(){this.reloaded=true}},navigator={globalPrivacyControl:gpc};
 const localStorage={getItem:k=>{if(blocked)throw Error('blocked');return storage.get(k)||null},setItem:(k,v)=>{if(blocked)throw Error('blocked');storage.set(k,v)}};
 vm.runInNewContext(source,{window,document,location,navigator,localStorage,URLSearchParams,Date,MutationObserver:class{constructor(cb){observer=cb}observe(){}}});
 return {window,head,body,location,protectedNodes,observer,storage,scripts:()=>head.filter(x=>x.tag==='script'),choose(value){body.find(x=>x.id==='replay-choice').buttons.find(x=>x.dataset.replayChoice===value).listeners.click()}};
}
for(const path of ['/assets.html','/assets/','/estimate/','/bins.html','/api/project-chat/']){let s=setup({path,choice:'accepted'});assert.equal(s.scripts().length,0);assert.equal(s.body.length,0)}
for(const host of ['localhost','example.com'])assert.equal(setup({host,choice:'accepted'}).scripts().length,0);
let s=setup();assert.equal(s.scripts().length,0);s.choose('declined');assert.equal(s.scripts().length,0);
s=setup();s.choose('accepted');assert.equal(s.scripts().length,1);assert.match(s.scripts()[0].src,/zazlzjmscv$/);assert.equal(s.protectedNodes[0].attrs['data-clarity-mask'],'true');
assert.deepEqual(Array.from(s.window.clarity.q[0]).slice(0,1),['consentv2']);assert.equal(s.window.clarity.q[0][1].ad_Storage,'denied');
s.window.siteReplay.event('generate_lead');assert.equal(s.window.clarity.q.at(-1)[1],'generate_lead');let count=s.window.clarity.q.length;s.window.siteReplay.event('private_email');assert.equal(s.window.clarity.q.length,count);
s.choose('declined');assert.equal(s.window.clarity.q.at(-1)[0],'stop');count=s.window.clarity.q.length;s.window.siteReplay.event('generate_lead');assert.equal(s.window.clarity.q.length,count);
for(const choice of [null,'accepted','declined'])assert.equal(setup({choice,gpc:true}).scripts().length,0);
assert.equal(setup({choice:'accepted',search:'?email=test@example.com'}).scripts().length,0);
s=setup({choice:'accepted',path:'/bathroom-remodeling/',search:'?utm_source=google'});assert.equal(s.scripts().length,1);assert(s.window.clarity.q.some(a=>a[0]==='set'&&a[1]==='service_type'&&a[2]==='bathroom'));
s=setup({host:'queencitybacksplash.com',path:'/cost-estimator/',choice:'accepted'});assert.match(s.scripts()[0].src,/zazp7y30rz$/);
s=setup({blocked:true});s.choose('accepted');assert.equal(s.scripts().length,1);
console.log('PASS: opt-in/decline, withdrawal, GPC, blocked storage, form masking, event allowlist, service tags, correct project IDs, sensitive URLs and internal-page exclusion.');
