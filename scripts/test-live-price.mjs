import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('../niulai-android/node_modules/playwright');
const { normalizeState, normalizeCounts } = require('../main-modules/desktop-state.cjs');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch({executablePath:process.env.NIULAI_QA_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
const A = 's_sh000001', H = 'rt_hk00700';
const snapshot = ({code=A,price=1234.56,motion=true,suspended=false,source='sina',error=null,age=0}={}) => ({
 state:normalizeState({stocks:[{code:A,name:'Index'},{code:H,name:'HK'}],selected:code,settings:{motion,autoActions:false,workshopPlugins:{'pro-market':true}}}),
 counts:normalizeCounts({}), quotes:{[code]:{quote:{code,price,change:0.5,changePct:0.1,source,session:'regular'},received:Date.now()-age,error}},histories:{},reactions:{},quoteSource:{},suspended,refreshing:false,dark:false,version:'qa'
});
let checks=0;
async function check(label, f) { await f(); checks++; console.log('PASS '+label); }
try {
 const page=await browser.newPage({viewport:{width:1100,height:850},reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(initial => {
   let current=initial, cb;
   window.__qaPush=(v)=>{current=v;cb(v)};
   const noop=()=>{};
   window.desktopPet=new Proxy({
      bootstrap:async()=>current,onSnapshot:fn=>{cb=fn},updates:async()=>({}),onUpdate:noop,onNewsArrived:noop,
      onKnock:noop,onPreview:noop,onCollapsed:noop,onMamaVoice:noop,
      chartHistory:async()=>({points:[]}),chartMinutes:async()=>({points:[]}),marketDetails:async()=>({}),marketNews:async()=>({items:[]})
   },{get:(t,k)=>k in t?t[k]:async()=>({})});
 },snapshot());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 const price=page.locator('#price');
 await price.locator('number-flow').waitFor();
 const push=async(opts)=>page.evaluate(v=>window.__qaPush(v),snapshot(opts));
 const state=async()=>price.evaluate(e=>({text:e.textContent,flow:e.querySelector('number-flow')?.value,aria:e.querySelector('number-flow')?.getAttribute('aria-hidden'),nodes:e.querySelectorAll('number-flow').length}));
 await check('initial precise group formatting, decorative flow',async()=>{const s=await state();assert.equal(s.text,'1,234.56');assert.equal(s.nodes,1);assert.equal(s.flow,1234.56);assert.equal(s.aria,'true');});
 await check('same symbol updates canonical text immediately and reuses flow',async()=>{await price.evaluate(e=>window.__oldFlow=e.querySelector('number-flow'));await push({price:1235.6789});assert.equal((await state()).text,'1,235.6789');assert.equal(await price.evaluate(e=>window.__oldFlow===e.querySelector('number-flow')),true);});
 await check('duplicate rounded quote never replaces flow',async()=>{await push({price:1235.67891});assert.equal((await state()).text,'1,235.6789');assert.equal(await price.evaluate(e=>window.__oldFlow===e.querySelector('number-flow')),true);});
 await check('symbol switch resets instead of cross-symbol animation; HK precision',async()=>{await push({code:H,price:301.2});assert.equal((await state()).text,'301.200');assert.equal(await price.evaluate(e=>window.__oldFlow!==e.querySelector('number-flow')),true);});
 await check('source switch resets animation',async()=>{await price.evaluate(e=>window.__oldFlow=e.querySelector('number-flow'));await push({code:H,price:301.25,source:'other'});assert.equal(await price.evaluate(e=>window.__oldFlow!==e.querySelector('number-flow')),true);});
 await check('suspended quote remains plain and exact',async()=>{await push({code:H,price:301.25,suspended:true});assert.deepEqual(await state(),{text:'301.250',nodes:0,flow:undefined,aria:undefined});});
 await check('stale error remains plain and exact',async()=>{await push({price:111.11,error:'offline'});assert.equal((await state()).nodes,0);assert.equal((await state()).text,'111.11');});
 await check('missing quote remains plain',async()=>{await push({price:null});assert.equal((await state()).nodes,0);assert.match((await state()).text,/^[—–-]$/);});
 await check('motion setting disables visual animation',async()=>{await push({price:100.1,motion:false});assert.equal((await state()).nodes,0);assert.equal((await state()).text,'100.10');});
 await check('live OS reduced motion stops existing flow and prevents new one',async()=>{await push({price:100.2});await price.locator('number-flow').waitFor();await page.emulateMedia({reducedMotion:'reduce'});await price.locator('number-flow').waitFor({state:'detached'});await push({price:100.3});assert.equal((await state()).nodes,0);assert.equal((await state()).text,'100.30');});
 await check('restore OS motion rebuilds flow only on refresh',async()=>{await page.emulateMedia({reducedMotion:'no-preference'});await push({price:100.4});await price.locator('number-flow').waitFor();assert.equal((await state()).text,'100.40');});
 await check('primary quote is unmounted upon switching tabs',async()=>{await page.locator('[data-tab="watchlist"]').click();assert.equal((await state()).nodes,0);await page.locator('[data-tab="home"]').click();await price.locator('number-flow').waitFor();});
 await check('professional workspace selected quote displays animated mirror and exact data',async()=>{
   await page.locator('[data-tab=orderbook]').click();
   await page.locator('#plugin-workshop-catalog [data-workshop-action=open][data-plugin-id=pro-market]:visible').first().click();
   const pro=page.locator('#pro-market-workspace [data-field=price]');
   await pro.locator('number-flow').waitFor();
   assert.equal(await pro.textContent(),'100.40');
   await push({price:105.1234});
   assert.equal(await pro.textContent(),'105.1234');
   await page.waitForTimeout(250);
   if (process.env.NIULAI_QA_SCREENSHOT) await page.locator('#pro-market-workspace .pmw-quote').screenshot({path:process.env.NIULAI_QA_SCREENSHOT,animations:'disabled'});
   await push({price:105.5,motion:false});
   assert.equal(await pro.locator('number-flow').count(),0);
   assert.equal(await pro.textContent(),'105.50');
 });
 assert.deepEqual(errors,[],'browser runtime errors');
 console.log('TOTAL '+checks+' checks');
} finally {await browser.close();}
