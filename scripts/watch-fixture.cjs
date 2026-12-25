const {ipcMain}=require('electron');
if (!process.argv.some(a=>a.startsWith('--qa-user-data-dir=') && a.includes('niu-qa-'))) throw Error('Temporary QA profile required');
const {normalizeState,normalizeCounts}=require('../main-modules/desktop-state.cjs');
const rows=[['s_sh000001','上证指数',3428.62,22.15],['rt_hk00700','腾讯控股',483.2,-6.8],['sh600519','贵州茅台',1462.88,0],['gb_aapl','苹果',216.34,2.41],['sz300750','宁德时代',263.87,-3.23],['sh601318','中国平安',54.78,0.67]];
const state=normalizeState({stocks:rows.map(([code,name])=>({code,name})),selected:rows[0][0],settings:{motion:true,autoActions:false,workshopPlugins:{'pro-market':true}}});
const data=global.fixture={state,counts:normalizeCounts({}),quotes:{},histories:{},reactions:{},quoteSource:{},suspended:false,refreshing:false,dark:false,version:'qa'};
for(const [code,name,price,change] of rows.map((r,i)=>[state.stocks[i].code,...r.slice(1)]))data.quotes[code]={quote:{code,name,price,change,changePct:change/(price-change)*100,source:'sina',session:'regular',quotedAt:Date.now()},received:Date.now()};
const register=ipcMain.handle.bind(ipcMain);
ipcMain.handle=(channel,handler)=>register(channel,async(e,arg,payload)=>{
 if(channel==='desktop:stock'&&arg==='select'){
   state.selected=payload.code;
   e.sender.send('desktop:snapshot',data);
 }
 if(channel==='desktop:refresh'){
   const entry=data.quotes[state.selected];
   entry.error=null;
   entry.received=Date.now();
   e.sender.send('desktop:snapshot',data);
   return entry;
 }
 if(['desktop:bootstrap','desktop:stock','desktop:refresh'].includes(channel))return data;
 if(channel==='desktop:chart-history'){
   const [symbol,period]=arg.split(',');
   const bars=Array.from({length:160},(_,i)=>{
     const d=new Date(Date.UTC(2026,4,1+i));
     const open=3180+i*1.45+42*Math.sin(i/9)+18*Math.sin(i/3);
     const close=open+19*Math.sin(i*1.7);
     return [d.toISOString().slice(0,10),open,close,Math.max(open,close)+9,Math.min(open,close)-7,Math.round(10000000*(2+Math.sin(i/7)+Math.cos(i*4)))].map(String);
   });
   return JSON.stringify({code:0,data:{[symbol]:{['qfq'+period]:bars}}});
 }
 return {items:[],points:[]};
});
require('../main.js');

