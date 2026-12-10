// Store screenshots from dist/index.html at 1x and 2x, into out/itch/raw.
const W=require('path').resolve(__dirname,'../../out/itch')+'/';
const R=require('path').resolve(__dirname,'../..')+'/', fs=require('fs');
const { chromium } = require(R+'node_modules/playwright-core'); const { SAVE_V } = require(R+'tools/expect.cjs');
(async()=>{ const D=W+'raw/'; fs.mkdirSync(D,{recursive:true});
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const gear={waders:1,earmuffs:1,suit:1,harness:1,course:1};
 const full={shop:gear,ranch:{slots:[0,2,4,6,8,11],big:[0,1,0,0,0,0],pens:3,res:[99,99,99]},worker:{tier:2},troll:{hired:1},orc:{hired:1}};
 for (const dpr of [1,2]) { const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:dpr});
  p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('file://'+R+'dist/index.html?test=1&tier=medium'); await p.waitForFunction(()=>window.__game&&__game.scene()==='title',null,{timeout:60000});
  const start=async(x,z,s)=>{await p.evaluate(([x,z,e,v])=>{localStorage.setItem('prismatic-rancher.save',JSON.stringify(Object.assign({v,x,z},e)));__game.continueRun();__game.skipGuide();},[x,z,full,SAVE_V]);await p.waitForTimeout(s*1000);};
  const shot=async n=>{await p.screenshot({path:D+n+'_x'+dpr+'.png'});};
  await start(16,17,.6); await p.evaluate(()=>__game.send(1)); await p.waitForTimeout(1500); await shot('harvest');
  await start(14,3,1); await shot('yard');
  await start(60,-60,.4);
  await p.evaluate(()=>{const q=[[-7,-3],[-3,-5],[4,-5],[8,-2],[-8,3],[7,4],[0,6],[-4,4]];q.forEach((o,k)=>__game.spawnAt(60+o[0],-60+o[1],(k*5+1)%12,k===3,0,0,0));});
  await p.waitForTimeout(300); await p.mouse.click(900,230); await p.waitForTimeout(260); await shot('meadow');
  await p.waitForTimeout(500); await shot('meadow2');
  await start(-40,42,.4); await p.evaluate(()=>{__game.setMeet(4,1e6);__game.autoBot('race',-1,1,.9,true);});
  for(let k=0;k<200;k++){const r=await p.evaluate(()=>{const r=__game.race();return [r.phase,r.racers[0].run]}); if(r[0]===2&&r[1]>14)break; await p.waitForTimeout(100);} await shot('race');
  for(let k=0;k<300;k++){const r=await p.evaluate(()=>__game.race().racers[0].run); if(r>70)break; await p.waitForTimeout(100);} await shot('race2');
  await p.evaluate(()=>__game.autoBot('off'));
  await start(580,0,.5); await p.evaluate(()=>__game.placeElder(586,-1)); await p.waitForTimeout(700); await shot('elder');
  await start(-38,43.5,.8); await shot('office');
  await p.close(); }
 await b.close(); })().catch(e=>{console.log(e.message);process.exit(1)});
