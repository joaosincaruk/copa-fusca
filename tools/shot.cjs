const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../public'),out=process.argv[2];const mt={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURI(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});p.on('console',m=>console.log(m.text().slice(0,600)));p.on('pageerror',e=>console.log('PE',e.message));
 const shots=JSON.parse(process.argv[3]);await p.goto(`http://localhost:${srv.address().port}/test.html${process.argv[4]||''}`);await p.waitForFunction('window.ready',{timeout:100000});
 for(const [n,a,t,f] of shots){console.log(n,await p.evaluate(([a,t,f])=>shot(a,t,f),[a,t,f||60]));const u=await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.88));fs.writeFileSync(`${out}/${n}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
 await b.close();srv.close()});
