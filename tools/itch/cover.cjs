// The 630 x 500 store cover, from the harvest screenshot.
// Usage: node tools/itch/cover.cjs 815 72
const W=require('path').resolve(__dirname,'../../out/itch')+'/';
const R=require('path').resolve(__dirname,'../..')+'/';const { chromium } = require(R+'node_modules/playwright-core');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:630,height:500}});
const html=`<body style="margin:0;width:630px;height:500px;overflow:hidden;position:relative;background:#e9d0a0">
<div style="position:absolute;inset:0;background:url(file://${W}raw/harvest_x2.png) -${process.argv[2]||800}px -${process.argv[3]||172}px;image-rendering:pixelated"></div>
<div style="position:absolute;left:0;right:0;top:0;height:128px;background:#2a1d29;border-bottom:6px solid #e8475f"></div>
<div style="position:absolute;left:0;right:0;top:12px;text-align:center;font-family:'${process.argv[4]||'Poppins'}';font-weight:800;line-height:.98;color:#fff4fa">
<div style="font-size:60px;letter-spacing:-1px">Prismatic Rancher</div>
<div style="font-size:34px;margin-top:10px;color:#ffd257">Guts &amp; Glitter</div></div></body>`;
require('fs').writeFileSync(W+'cover.html',html);await p.goto('file://'+W+'cover.html');await p.waitForTimeout(300);await p.screenshot({path:W+'cover.png'});
console.log(await p.evaluate(()=>[...document.querySelectorAll('div>div')].map(d=>{const r=document.createRange();r.selectNodeContents(d);return Math.round(r.getBoundingClientRect().width)})));await b.close();})();
