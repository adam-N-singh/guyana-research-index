// Local preview only: node scripts/serve.mjs, then open http://localhost:4173
import http from 'http';import fs from 'fs';import path from 'path';import zlib from 'zlib';import {fileURLToPath} from 'url';
const root=fileURLToPath(new URL("../site/",import.meta.url)),T={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
http.createServer((q,s)=>{let p;try{p=path.join(root,decodeURIComponent(q.url.split("?")[0]))}catch{s.writeHead(400);return s.end()}
 if(p.endsWith(path.sep))p+="index.html";if(!p.startsWith(root)||!fs.existsSync(p)||!fs.statSync(p).isFile()){s.writeHead(404);return s.end("Not found")}
 s.writeHead(200,{"content-type":T[path.extname(p)]||"application/octet-stream","content-encoding":"gzip","cache-control":"no-store"});s.end(zlib.gzipSync(fs.readFileSync(p)));
}).listen(4173,"127.0.0.1",()=>console.log("http://localhost:4173"));
