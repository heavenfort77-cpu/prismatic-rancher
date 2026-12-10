// Films the game frame by frame. node film.cjs still|full [shot,...]
const R='/home/claude/prismatic-rancher/';const { chromium } = require(R+'node_modules/playwright-core');const { SAVE_V } = require(R+'tools/expect.cjs');
const fs=require('fs'),cp=require('child_process');const W=1080,H=1920,FPS=30;const MODE=process.argv[2]||'still';const ONLY=(process.argv[3]||'').split(',').filter(Boolean);
const D='/home/claude/trailer/';fs.mkdirSync(D+'outv',{recursive:true});
const FULL={shop:{waders:1,earmuffs:1,suit:1,harness:1,course:1},ranch:{slots:[0,2,4,6,8,11],big:[0,1,0,0,0,0],pens:3,res:[99,99,99]},worker:{tier:4},troll:{hired:1},orc:{hired:1}};
function inject(){let q=[],clock=1000;const real=window.requestAnimationFrame.bind(window);window.__held=false;
 const pn=performance.now.bind(performance);performance.now=()=>window.__held?clock:pn();
 window.requestAnimationFrame=f=>{if(window.__held){q.push(f);return 0;}return real(t=>{if(window.__held)q.push(f);else f(t);});};
 const anims=new Map();
 window.__holdOn=()=>{clock=pn();window.__held=true;};
 window.__step=(ms,shot)=>{clock+=ms;const w=q;q=[];for(const f of w)f(clock);
  for(const a of document.getAnimations()){if(!anims.has(a)){anims.set(a,0);a.pause();}anims.set(a,anims.get(a)+ms);a.currentTime=anims.get(a);}
  return shot?document.getElementById('view').toDataURL('image/jpeg',0.93):0;};}
async function wild(p,x,z,k){await p.evaluate(([x,z,k])=>{[[3.5,-4],[4,3],[-3.5,4],[2,-9],[-4,-7],[1,8]].forEach(([a,b],n)=>__game.spawnAt(x+a,z+b,[[8,3,9,2,4,6],[10,11,5,6,7,4],[11,10,0,1,2,8]][k][n],n===1,0,[1,8,32,64,4,16][n],0));},[x,z,k]);}
const shots={
 v:{b:'T',dom:1,secs:2.5,query:'&splash',noTitle:1,async prep(p){await p.waitForFunction(()=>window.__game&&__game.scene()==='splash',null,{timeout:60000});}},
 meadow:{b:'T',secs:2.5,async prep(p,g){await g.start(60,-60);await p.evaluate(()=>{[[-4.5,-9,0],[-4.6,-3,7],[4,-6,2],[4.8,-1,4],[-4.5,4,10],[4.6,4.5,3],[-1,8,1],[0.5,-8.5,11],[3.5,9,6],[-5,10,5]].forEach(([x,z,c],k)=>__game.spawnAt(60+x,-60+z,c,k===3,0,[1,4,0,2,8,16,0,32,64,0][k],0));});await g.run(0.5);}},
 net:{b:'T',secs:3.0,async prep(p,g){await g.start(60,-60);await p.evaluate(()=>{[[-4.5,-3,7],[4,-8,4],[4.5,5,2],[-4,7,10],[-3,-10,1]].forEach(([x,z,c],k)=>__game.spawnAt(60+x,-60+z,c,k===1,0,[0,4,1,2,8][k],0));});await g.run(0.4);
   await p.evaluate(()=>{let last=0,n=0;window.__ai=()=>{n++;const s=__game.state(),h=__game.hunt();const us=__game.unicorns();const L=(us.list||us).filter(u=>u&&Number.isFinite(u.x));let b=null,bd=1e9;for(const u of L){const d=Math.hypot(u.x-s.x,u.z-s.z);const net=u.state===3||u.netted||u.phase===3;const w=net?d-100:d;if(w<bd){bd=w;b=u;}}
    if(!b)return;const dx=b.x-s.x,dz=b.z-s.z,d=Math.hypot(dx,dz)||1;__game.bot(d>1.2?dx/d:0,d>1.2?dz/d:0,d>4,dx/d,dz/d);if(h.tieTarget>=0){if(n%4===0)__game.action(1);}else if(d<6&&n-last>24){last=n;__game.action(1);}};});}},
 pens:{b:'T',secs:1.8,async prep(p,g){await g.start(15.5,3.5);await g.run(1);}},
 harvest:{b:'T',secs:3.9,async prep(p,g){await g.start(14.2,17.5);await p.evaluate(()=>__game.send(1));await g.run(3.4);
   await p.evaluate(()=>{let n=0;window.__ai=()=>{n++;const h=__game.harv?__game.harv():__game.harvInfo?__game.harvInfo():null;window.__h=h;if(h&&h.phase===2&&n%3===0&&h.mark>0.62&&h.mark<0.75)__game.action(1);};});}},
 bog:{b:'T',secs:1.0,async prep(p,g){await g.start(0,235);await wild(p,0,235,0);await g.run(0.4);await p.evaluate(()=>__game.bot(1,0,true,1,0));}},
 cave:{b:'T',secs:1.0,async prep(p,g){await g.start(74,358);await wild(p,74,358,1);await g.run(0.4);await p.evaluate(()=>{__game.bot(1,-0.25,true,1,0);});}},
 volcano:{b:'T',secs:1.0,async prep(p,g){await g.start(540,60);await wild(p,540,60,2);await g.run(0.4);await p.evaluate(()=>{__game.bot(1,0.1,true,1,0);});}},
 race:{b:'U',secs:3.2,async prep(p,g){await g.start(-40,42);await p.evaluate(()=>{__game.setMeet(4,1e6);__game.autoBot('race',-1,1,.9,true);});for(let k=0;k<400;k++){await g.run(0.1);const r=await p.evaluate(()=>{const r=__game.race();return[r.phase,r.racers[0].run]});if(r[0]===2&&r[1]>3)break;}}},
 hands:{b:'T',secs:1.6,async prep(p,g){await g.start(24,10);await g.run(1);}},
 elder:{b:'T',secs:2.2,async prep(p,g){await g.start(580,0);await p.evaluate(()=>{__game.elderClock(1e6);__game.placeElder(583,-5);});await g.run(0.6);await p.evaluate(()=>{let n=0;window.__ai=()=>{n++;if(n<48)__game.placeElder(583,-5);if(n===10)__game.blastAt(__game.state().x-1,__game.state().z+1,false);__game.bot(n<30?0:-0.4,0,false,1,0);};});}},
 rodeo:{b:'T',secs:2.8,async prep(p,g){let ok=false;for(let a=0;a<8&&!ok;a++){await g.start(580,0);await p.evaluate(()=>{__game.elderClock(1e6);__game.placeElder(596,0);__game.blastAt(570,12,true);});
   for(let k=0;k<70;k++){await g.run(0.1);if(await p.evaluate(()=>__game.elder().phase===2))break;}
   await p.evaluate(()=>{const s=__game.state();__game.placeElder(s.x+3.5,s.z);});await g.run(0.15);await p.evaluate(()=>__game.action(1));await g.run(0.3);ok=await p.evaluate(()=>__game.elder().phase===3);console.log('ride',a,ok);}
   await p.evaluate(()=>{window.__ai=()=>{const e=__game.elder(),b=e.rodeo.buck;if(e.phase===3&&(b.phase===1||b.phase===2))__game.bot(-b.side,0,false);else __game.bot(0,0,false);};});await g.run(0.4);}},
 title:{b:'T',dom:1,secs:3.2,async prep(p,g){await g.start(0,9);await g.run(1);await p.evaluate(()=>{document.getElementById('btnPause').click();document.getElementById('pause').style.display='none';document.querySelector('.title__list').style.display='none';document.getElementById('hud').style.display='none';document.documentElement.style.setProperty('--ts','3.5px');document.documentElement.style.setProperty('--fs','3px');document.getElementById('btnQuit').click();});}},
};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [name,s] of Object.entries(shots)){if(ONLY.length&&!ONLY.includes(name))continue;const t0=Date.now();
 const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log(name,'ERR',e.message));await p.addInitScript(inject);
 await p.goto('file://'+D+'b'+s.b+'/dist/index.html?test=1&tier=medium'+(s.query||''));
 if(!s.noTitle)await p.waitForFunction(()=>window.__game&&__game.scene()==='title',null,{timeout:60000});
 const g={start:async(x,z,e)=>{await p.evaluate(([x,z,e,v])=>{localStorage.setItem('prismatic-rancher.save',JSON.stringify(Object.assign({v,x,z},e)));__game.continueRun();__game.skipGuide();},[x,z,e||FULL,SAVE_V]);await p.evaluate(()=>{if(!window.__held)window.__holdOn();});await p.waitForTimeout(50);},
  run:async secs=>{await p.evaluate(n=>{for(let i=0;i<n;i++){window.__step(1000/30);}},Math.round(secs*30));}};
 if(s.noTitle){await s.prep(p,g);await p.evaluate(()=>window.__holdOn());await p.waitForTimeout(50);}else await s.prep(p,g);
 const N=Math.round(s.secs*FPS);let ff=null;const tmp=D+'outv/'+name+'.tmp.mp4';
 if(MODE==='full')ff=cp.spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-',...(fs.existsSync(D+'capv_'+name+'.png')?['-i',D+'capv_'+name+'.png','-filter_complex',`[0:v][1:v]overlay=(W-w)/2:1330-h/2:enable='gte(t,${{title:1.2,meadow:0,cave:0,volcano:0}[name]??0.15})',format=yuv420p[o]`,'-map','[o]']:['-vf','format=yuv420p']),'-r','30','-c:v','libx264','-crf','18','-preset','veryfast','-g','30',tmp],{stdio:['pipe','inherit','inherit']});
 const picks=new Set([0,.33,.66,.98].map(q=>Math.floor(N*q)));
 for(let i=0;i<N;i++){const want=MODE==='full'||picks.has(i);const d=await p.evaluate(([ms,w])=>{if(window.__ai)window.__ai();return window.__step(ms,w);},[1000/FPS,want&&!s.dom]);
  if(!want)continue;const buf=s.dom?await p.screenshot({type:'jpeg',quality:93}):Buffer.from(d.split(',')[1],'base64');
  if(ff){if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}else fs.writeFileSync(D+'outv/st_'+name+'_'+[...picks].indexOf(i)+'.jpg',buf);}
 if(ff){ff.stdin.end();const c=await new Promise(r=>ff.on('exit',r));if(c===0)fs.renameSync(tmp,D+'outv/'+name+'.mp4');}
 const inf=await p.evaluate(()=>JSON.stringify({h:window.__h&&{phase:__h.phase,mark:__h.mark,along:__h.along},hunt:__game.hunt()}).slice(0,200));
 console.log(name,N,'frames',((Date.now()-t0)/1000).toFixed(0)+'s',inf);await p.close();}
await b.close();})().catch(e=>{console.log(e.message.slice(0,600));process.exit(1)});
