// Serves out/itch/unz the way itch.io does: the game in a frame on another site.
const http=require('http'),fs=require('fs'),path=require('path');const U=path.resolve(__dirname,'../../out/itch/unz');
const T={'.html':'text/html','.mp3':'audio/mpeg'};
http.createServer((q,s)=>{const f=path.join(U,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(U)||!fs.existsSync(f)){s.writeHead(404);return s.end();}
 const st=fs.statSync(f).size,h={'content-type':T[path.extname(f)]||'application/octet-stream','accept-ranges':'bytes'};const m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
 if(m){const a=+m[1],z=m[2]?+m[2]:st-1;s.writeHead(206,{...h,'content-range':`bytes ${a}-${z}/${st}`,'content-length':z-a+1});return fs.createReadStream(f,{start:a,end:z}).pipe(s);}
 s.writeHead(200,{...h,'content-length':st});fs.createReadStream(f).pipe(s);}).listen(8102,'127.0.0.1');
http.createServer((q,s)=>{const u=new URL(q.url,'http://x');s.writeHead(200,{'content-type':'text/html'});s.end(`<meta name=viewport content="width=device-width"><body style="margin:0;background:#222"><iframe id=g allow="autoplay; fullscreen *; gamepad" allowfullscreen src="http://127.0.0.1:8102/${u.searchParams.get('q')?'?'+u.searchParams.get('q'):''}" style="border:0;width:100vw;height:100vh"></iframe>`)}).listen(8101,'localhost');
