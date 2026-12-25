const http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const PORT=process.env.PORT||3000,DB=path.join(__dirname,'reyting.json'),PAGE=path.join(__dirname,'index.html');
let players=new Map();
if(fs.existsSync(DB))players=new Map(Object.entries(JSON.parse(fs.readFileSync(DB,'utf8'))));
const reward=l=>l<=5?1:l<=10?2:3;
const stars=n=>{let s=0;for(let l=1;l<=n;l++)s+=reward(l);return s;};
const rank=()=>[...players].map(([name,done])=>({name,done,stars:stars(done)})).sort((a,b)=>b.stars-a.stars);
const send=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','null');
  if(req.method==='GET'&&req.url==='/'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    return res.end(fs.readFileSync(PAGE));
  }
  if(req.method==='GET'&&req.url==='/rank')return send(res,200,rank());
  if(req.method==='POST'&&req.url==='/win'){
    let body='';
    req.on('data',d=>{body+=d;if(body.length>1000)req.destroy();});
    req.on('end',()=>{
      try{
        const {name,level}=JSON.parse(body);
        const n=String(name).trim().slice(0,20);
        if(!n||!Number.isInteger(level)||level<0)return send(res,400,{});
        const done=players.get(n)||0;
        let gained=0;
        // yulduz faqat yangi (navbatdagi) bosqich uchun beriladi
        if(level===done+1){gained=reward(level);players.set(n,level);}
        else if(!players.has(n))players.set(n,0);
        fs.writeFileSync(DB,JSON.stringify(Object.fromEntries(players)));
        const d=players.get(n);
        send(res,200,{gained,done:d,stars:stars(d),rank:rank()});
      }catch(e){send(res,400,{});}
    });
    return;
  }
  send(res,404,{});
}).listen(PORT,'0.0.0.0',()=>{
  console.log('Shu kompyuterda: http://localhost:'+PORT);
  Object.values(os.networkInterfaces()).flat()
    .filter(i=>i.family==='IPv4'&&!i.internal)
    .forEach(i=>console.log('Tarmoqdagilar uchun: http://'+i.address+':'+PORT));
});
