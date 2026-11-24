// Regression tests for the v3 audit fixes (calculation and UI-logic findings C1–C11, U2, MVRV source).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const ctx=vm.createContext({});vm.runInContext(html.match(/<script id="grid-engine">([\s\S]*?)<\/script>/)[1],ctx);
const E=ctx.GridEngine,H=3600000,DAY=E.DAY;
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const base={model:'binance',granularity:'1h',initialBalance:1000,numGrids:4,spacing:'arithmetic',feeRate:.001,endAction:'mark',sellOnStop:true};
const wave=(n,step=H)=>Array.from({length:n},(_,i)=>({t:Date.UTC(2025,0,1)+i*step,p:100+15*Math.sin(i*.4)}));

test('C1: exit override needs stop + sell-on-stop and never re-marks retained BTC',()=>{
  const bars=wave(200),cfg={...base,numGrids:10,bottom:80,top:120,exitPriceOverride:50};
  assert.throws(()=>E.simulate(bars,cfg),/Exact final exit/);
  assert.throws(()=>E.simulate(bars,{...cfg,endAction:'stop',sellOnStop:false}),/Exact final exit/);
  const r=E.simulate(bars,{...cfg,endAction:'stop'});
  assert.equal(r.exit.price,50);assert.equal(r.stats.btc,0);
  near(r.exit.equity-1000,r.stats.pnl,1e-6); // bot P&L and total P&L now agree
  const kept=E.simulate(bars,{...base,numGrids:10,bottom:80,top:120,endAction:'stop',sellOnStop:false});
  near(kept.exit.equity,kept.stats.fiat+kept.stats.btc*bars.at(-1).p,1e-6);
});
test('C2: a grid whose interval loses money every cycle is rejected; solver reports unreachable targets',()=>{
  const cfg={...base,numGrids:170,bottom:98,top:102};
  assert.ok(E.gridProfitRange(cfg).lo<0);
  assert.throws(()=>E.simulate(wave(50),cfg),/loses money on every completed cycle/);
  const solved=E.solveGridCount({...base,bottom:99,top:101},5);
  assert.equal(solved.n,2);assert.equal(solved.unreachable,true);
  assert.equal(E.solveGridCount({...base,bottom:70,top:130},.5).unreachable,false);
});
test('C3: exchange-style convention pairs seed BTC and still reconciles to the same total P&L',()=>{
  const bars=Array.from({length:120},(_,i)=>({t:i*H,p:100+i*.25+6*Math.sin(i*.5)}));
  const cfg={...base,numGrids:20,bottom:90,top:140};
  const strict=E.simulate(bars,cfg),ex=E.simulate(bars,{...cfg,gridConvention:'exchange'});
  near(strict.stats.pnl,ex.stats.pnl,1e-9);
  assert.ok(ex.stats.matchedPairs>strict.stats.matchedPairs);
  assert.ok(ex.matches.some(m=>m.seed));
  near(ex.stats.gridProfit+ex.stats.floating,ex.stats.pnl);
});
test('C4/C5: OHLC stops trigger intrabar; threshold mode fills at the stop or at a gapped open',()=>{
  const ohlc=[{t:0,p:100,o:100,h:100,l:100},{t:H,p:100,o:100,h:101,l:60},{t:2*H,p:100,o:100,h:100,l:100}].map(b=>({...b,hasOHLC:true}));
  const cfg={...base,executionMode:'ohlc',bottom:80,top:120,sl:70};
  assert.equal(E.simulate(ohlc,cfg).exit.price,60);
  assert.equal(E.simulate(ohlc,{...cfg,stopFill:'threshold'}).exit.price,70);
  const gap=[{t:0,p:100,o:100,h:100,l:100},{t:H,p:55,o:50,h:56,l:50}].map(b=>({...b,hasOHLC:true}));
  assert.equal(E.simulate(gap,{...cfg,stopFill:'threshold'}).exit.price,50);
  const close=[{t:0,p:100},{t:H,p:90},{t:2*H,p:40}];
  assert.equal(E.simulate(close,{...base,bottom:80,top:120,sl:79}).exit.price,40);
  assert.equal(E.simulate(close,{...base,bottom:80,top:120,sl:79,stopFill:'threshold'}).exit.price,79);
});
test('C6/C7: cycle windows are clipped at the next halving and chain exactly to full-run ROI',()=>{
  const start=Date.UTC(2023,5,1),bars=Array.from({length:400},(_,i)=>({t:start+i*DAY,p:30000*(1+.3*Math.sin(i/40))+i*20}));
  const r=E.simulate(bars,{...base,granularity:'1d',numGrids:30,bottom:15000,top:60000});
  for(const months of [1,6,12]){
    const w=E.cycleWindows(r,months),c3=w.filter(x=>x.cycle===3);
    assert.ok(c3.length>0,'pre-halving period present for '+months+'m');
    assert.equal(c3.at(-1).clipped,true);
    assert.equal(c3.at(-1).end,Date.UTC(2024,3,20));
    near(w.reduce((a,x)=>a*(1+x.portfolio/100),1),1+r.stats.roi/100,1e-9);
    near(w.reduce((a,x)=>a+x.grid,0),r.stats.gridProfit,1e-9);
  }
});
test('C6: a run starting one bar before a halving still chains to full-run ROI',()=>{
  const start=Date.UTC(2024,3,19),bars=Array.from({length:120},(_,i)=>({t:start+i*DAY,p:60000+3000*Math.sin(i/9)}));
  const r=E.simulate(bars,{...base,granularity:'1d',numGrids:20,bottom:50000,top:70000});
  near(E.cycleWindows(r,3).reduce((a,x)=>a*(1+x.portfolio/100),1),1+r.stats.roi/100,1e-9);
});
test('C8: imported intervals are detected, not forced into 1H',()=>{
  const mk=step=>Array.from({length:20},(_,i)=>({t:i*step}));
  assert.equal(E.detectInterval(mk(900000)).granularity,'15m');
  assert.equal(E.detectInterval(mk(300000)).granularity,'5m');
  assert.equal(E.detectInterval(mk(2*H)).granularity,'2h');
  assert.equal(E.detectInterval(mk(12*H)).granularity,'12h');
  const r=E.simulate(wave(300,900000),{...base,granularity:'15m',numGrids:10,bottom:80,top:120});
  assert.equal(r.missing,0);
});
test('C10/C11: legacy ratios return N/A on undefined denominators; hold benchmark pays exit fee after a stop',()=>{
  const r=E.ratios([100,101,102,103,104],H);assert.equal(r.sortino,null);
  assert.equal(E.ratios([100,100,100],H).sharpe,null);
  const bars=[{t:0,p:100},{t:H,p:90},{t:2*H,p:40}],s=E.simulate(bars,{...base,bottom:80,top:120,sl:79});
  near(s.stats.holdNetROI,(1000*.4/1.001*.999/1000-1)*100,1e-9);
});

function ui(){
  const elements=new Map(),element=()=>({children:[],textContent:'',replaceChildren(){this.children=[];},append(...x){this.children.push(...x);}});
  const document={getElementById:id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);},createElement:element};
  const c=vm.createContext({document,Intl});
  vm.runInContext(html.match(/<script id="grid-engine">([\s\S]*?)<\/script>/)[1],c);
  const app=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].at(-1)[1];
  vm.runInContext(app.replace("document.addEventListener('DOMContentLoaded',init,{once:true});","globalThis.hooks={parseCointhMvrv,parseRepoMvrv,buildRunNotes,annual};"),c);
  return c;
}
test('MVRV: CoinTH column format parses in either documented shape; errors surface',()=>{
  const h=ui().hooks;
  const top=h.parseCointhMvrv({ok:true,dates:['2026-11-18','2026-11-19'],data:{mvrv:[1.1,null]}});
  assert.equal(top.length,1);assert.equal(top[0].t,Date.UTC(2026,10,18));assert.equal(top[0].v,1.1);
  assert.equal(h.parseCointhMvrv({ok:true,data:{dates:['2026-11-19'],mvrv:[1.2]}}).length,1);
  assert.throws(()=>h.parseCointhMvrv({ok:false,error:{message:'upstream'}}),/upstream/);
  assert.equal(h.parseRepoMvrv({mvrv:[{x:1,y:2},{x:2,y:-1}]}).length,1);
});
test('U2/C11: stale data stays in run notes; annualized rates are withheld under 30 days',()=>{
  const h=ui().hooks,r=E.simulate(wave(200),{...base,numGrids:10,bottom:80,top:120});
  r.dataInfo={stale:true,ageDays:3.2};
  assert.match(h.buildRunNotes(r).join(' '),/Stale price source/);
  assert.match(h.buildRunNotes(r).join(' '),/APR, CAGR and APY are hidden/);
  assert.equal(h.annual(123,10),'N/A · <30d');assert.equal(h.annual(12.3456,45),'+12.35%');
});
