const fs=require('node:fs')
require('node:http').createServer((req,res)=>{
const path=req.url==='/'?'index.html':req.url.slice(1)
if(!/^(index\.html|(guard|game|art|pickups|ui)\.js)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
res.setHeader('Cache-Control','no-store')
res.setHeader('Content-Type',path.endsWith('.html')?'text/html; charset=utf-8':'text/javascript')
res.end(fs.readFileSync(path))
}).listen(18463,'127.0.0.1')

