const { _electron }=require('../niulai-android/node_modules/playwright');
const assert=require('node:assert/strict');
const path=require('path'),fs=require('fs'),os=require('os');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'niu-qa-'));
(async()=>{
const app=await _electron.launch({executablePath:require('electron'),args:[path.resolve(__dirname,'watch-fixture.cjs'),'--qa-user-data-dir='+dir,'--qa-auto-quit=80000'],timeout:20000});
try{
const p=await app.firstWindow(); p.setDefaultTimeout(4500);
const errors=[];
p.on('pageerror',err=>errors.push(err.message));
const shot=async(name)=>{
  await p.waitForTimeout(600);
  const layout=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.querySelector('#refresh').getBoundingClientRect().right]);
  console.log(name,layout);
  assert.ok(layout[1]<=layout[0]+1 && layout[2]<=layout[0]+1,name+' overflow');
  const png=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
  fs.writeFileSync('../'+process.argv[2]+name+'.png',Buffer.from(png,'base64'));
};
const size=async(w,h,z=1)=>app.evaluate(({BrowserWindow},[w,h,z])=>{const win=BrowserWindow.getAllWindows()[0];win.setSize(w,h);win.webContents.setZoomFactor(z)},[w,h,z]);
await p.waitForSelector('#price number-flow');
await size(1180,820);await shot('Home');
await size(860,640);await shot('Small');
await p.click('[data-tab=orderbook]');
await p.locator('#plugin-workshop-catalog [data-workshop-action=open][data-plugin-id=pro-market]:visible').first().click();
await shot('ProSmall');await size(1180,820);await shot('Pro');
await size(860,640,1.25);await shot('Zoom');
if(process.argv[2]==='after'){
 const list=p.locator('.pmw-watch-row:visible');
 await list.first().focus();
 await p.keyboard.press('ArrowDown');
 assert.ok(await list.nth(1).evaluate(e=>e===document.activeElement));
 assert.equal(await list.first().getAttribute('aria-pressed'),'true');
 await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.querySelector('.pmw-price-line strong').textContent==='483.200');
 await p.keyboard.press('End');
 assert.ok(await list.last().evaluate(e=>e===document.activeElement));
 await p.keyboard.press('Home');
 assert.ok(await list.first().evaluate(e=>e===document.activeElement));
 await p.click('[data-tab=home]');
 const price=async value=>p.waitForFunction(x=>document.querySelector('#price').textContent===x,value);
 await price('483.200');
 await shot('ZoomHome');
 await p.keyboard.press('Alt+ArrowUp');
 await price('3,428.62');
 await p.click('[data-step="1"]');await price('483.200');
 await size(860,640);
 const push=async mode=>app.evaluate(({BrowserWindow},mode)=>{
   const data=global.fixture,entry=data.quotes[data.state.selected];
   data.dark=true;
   entry.error='offline';
   if(mode==='missing')entry.quote=null;
   BrowserWindow.getAllWindows()[0].webContents.send('desktop:snapshot',data);
 },mode);
 await push('failed');
 await p.waitForSelector('#quote-retry:visible');
 assert.match(await p.innerText('#connection'),/保留上次报价/);
 assert.equal(await p.locator('#price number-flow').count(),0);
 await shot('Offline');
 await p.click('#quote-retry');
 await p.waitForSelector('#quote-retry',{state:'hidden'});
 await price('483.200');
 await push('missing');
 await price('—');
 assert.match(await p.innerText('#connection'),/暂未取得报价/);
 await shot('Missing');
 assert.deepEqual(errors,[]);
 console.log('PASS focus, selection, HK precision, Alt, mouse, failed update, retry, missing price, layout and renderer errors');
}
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

