import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const origin='127.0.0.1:4188';
createServer(async(req,res)=>{
 const path=req.url==='/'?'/index.html':req.url;
 if(req.headers.host!==origin||req.method!=='GET'||!/^\/(index\.(html|json)|studio\.js|takes\/K[0-9]{3}\.bin)$/.test(path))return res.writeHead(404).end();
 try{
 const data=await readFile(new URL('.'+path,import.meta.url));
 res.writeHead(200,{'Content-Type':({'js':'text/javascript','html':'text/html','json':'application/json'}[path.split('.').at(-1)]||'application/octet-stream'),'Cache-Control':'no-store'});
 res.end(data);
 }catch{res.writeHead(404).end()}
}).listen(4188,'127.0.0.1',()=>console.log('Open http://'+origin+'/'));
