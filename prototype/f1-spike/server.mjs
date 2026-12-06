import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.dirname(fileURLToPath(import.meta.url));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8"};
const server=http.createServer((req,res)=>{const url=new URL(req.url,"http://127.0.0.1");const file=path.resolve(root,"."+(url.pathname==="/"?"/index.html":decodeURIComponent(url.pathname)));if(!file.startsWith(root+path.sep)&&file!==path.join(root,"index.html")){res.writeHead(403);res.end("forbidden");return;}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end("not found");return;}res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream","cache-control":"no-store"});res.end(data);});});
server.listen(4173,"127.0.0.1",()=>console.log("F1 spike at http://127.0.0.1:4173"));
