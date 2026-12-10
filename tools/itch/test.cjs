// Plays the unzipped itch.io package (out/itch/unz) in a cross-site frame, desktop and phone.
// Touch runs stay at 1x: a screenshot of a framed page at 2x halves the place of later taps.
// Usage: sh tools/itch/pack.sh && node tools/itch/test.cjs
const W=require('path').resolve(__dirname,'../../out/itch')+'/';
const R=require('path').resolve(__dirname,'../..')+'/';const { chromium } = require(R+'node_modules/playwright-core');const { SAVE_V } = require(R+'tools/expect.cjs');
require('./serve.cjs');let ok=0,bad=0;const C=(n,v,x='')=>{v?ok++:bad++;if(!v)console.log('FAIL',n,x);};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
async function run(name,o){const c=await b.newContext({viewport:o.vp,hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:1});const errs=[],mus=[],p=await c.newPage();
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
 p.on('response',r=>{if(/\.mp3/.test(r.url()))mus.push(r.status())});p.on('request',r=>{if(!/^(data|blob):|localhost:8101|127\.0\.0\.1:8102/.test(r.url()))errs.push('outside '+r.url())});
 if(o.noMusic)await c.route(/\.mp3/,r=>r.abort());
 if(o.noStore)await c.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}}));
 if(o.save)await c.addInitScript(s=>{try{if(location.port==='8102'&&!localStorage.getItem('prismatic-rancher.save'))localStorage.setItem('prismatic-rancher.save',s)}catch(e){}},o.save);
 console.log('start',name);const url='http://localhost:8101/?q='+(o.plain?'':encodeURIComponent('test=1&tier=medium'));await p.goto(url);
 const open=async()=>{await p.waitForTimeout(500);const f=p.frames().find(f=>/8102/.test(f.url()));await f.waitForSelector('#title:not(.is-hidden)',{timeout:60000});return f;};
 let f=await open();const press=async s=>{const l=f.locator(s);if(o.touch){const i=await l.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x,y,hit:document.elementFromPoint(x,y)===e}});C(name+' '+s+' reachable',i.hit);await p.touchscreen.tap(i.x,i.y);}else await l.click();};
 const fits=await f.evaluate(()=>[...document.querySelectorAll('#title button')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}));C(name+' title fits',fits);if(o.touch)await p.screenshot({path:W+'ti_'+name.replace(/ /g,'_')+'.png'});
 await press('#btnPlay');await f.waitForFunction(()=>document.querySelector('#title').classList.contains('is-hidden')&&document.querySelector('#loading').classList.contains('is-hidden'),null,{timeout:60000});await p.waitForTimeout(2500);
 const pos=()=>f.evaluate(()=>window.__game?(s=>[s.x,s.z])([__game.state()].map(s=>s.player||s)[0]):null);
 const a=await p.screenshot();
 if(o.touch){const cdp=await c.newCDPSession(p);const x=o.vp.width*.2,y=o.vp.height*.6;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+50,y}]});await p.waitForTimeout(1500);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else{await p.keyboard.down('KeyD');await p.waitForTimeout(1500);await p.keyboard.up('KeyD');}
 const z=await p.screenshot();C(name+' picture moves',!a.equals(z));
 if(!o.plain){const s=await f.evaluate(()=>__game.scene());C(name+' in play',s==='play',s);}
 C(name+' hud pause shown',await f.locator('#btnPause').isVisible());
 await press('#btnPause');await f.locator('#pause').waitFor({state:'visible',timeout:8000}).catch(()=>{});C(name+' pauses',await f.locator('#pause').isVisible());if(o.touch)await p.screenshot({path:W+'t_'+name.replace(/ /g,'_')+'.png'});
 await press('#btnResume');await f.locator('#pause').waitFor({state:'hidden',timeout:8000}).catch(()=>{});C(name+' resumes',!(await f.locator('#pause').isVisible()));
 await p.waitForTimeout(o.noMusic?6000:500);C(name+' music',o.noMusic?mus.length===0:mus.some(s=>s===200||s===206),mus.join());
 if(o.noStore){C(name+' ran without saves',errs.length===0);}
 else{await p.waitForTimeout(6000);await p.goto('about:blank');await p.goto(url);f=await open();const has=await f.evaluate(()=>!!localStorage.getItem('prismatic-rancher.save'));C(name+' save kept after reload',has);await press('#btnPlay');await p.waitForTimeout(2500);C(name+' continues',!(await f.locator('#title').isVisible()));}
 C(name+' no errors',errs.length===0,errs.slice(0,3).join(' | '));await c.close();}
 const D={width:1280,height:720};
 if(process.argv[2]!=='p')await run('desktop plain',{vp:D,plain:1});
 if(process.argv[2]!=='p')await run('itch small frame',{vp:{width:960,height:540},plain:1});
 await run('phone upright',{vp:{width:390,height:844},touch:1,plain:1});
 await run('phone sideways',{vp:{width:844,height:390},touch:1,plain:1});
 await run('small phone sideways',{vp:{width:667,height:331},touch:1});
 await run('desktop music blocked',{vp:D,noMusic:1});
 await run('desktop saves blocked',{vp:D,noStore:1});
 await run('old save v27',{vp:D,save:JSON.stringify({v:27,x:5,z:9,savedAt:0,shop:{waders:1,course:1},ranch:{slots:[3,5]}})});
 await b.close();console.log(`RESULT itch ${bad?'FAIL':'PASS'} ${ok} of ${ok+bad}`);process.exit(bad?1:0);})().catch(e=>{console.log('runner error',e.message.slice(0,1800));process.exit(2)});
