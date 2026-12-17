const http = require("node:http")
const fs = require("node:fs")
const path = require("node:path")
const { spawn } = require("node:child_process")
process.chdir(path.join(__dirname, ".."))
const host = "localhost:4328"
const origin = "http://" + host
const local = ".local-cms"
fs.mkdirSync(local, {recursive:true})
fs.mkdirSync("public/uploads", {recursive:true})
const markdownAssets = [
 "node_modules/codemirror/lib/codemirror.css","scripts/markdown.css",
 "node_modules/codemirror/lib/codemirror.js","node_modules/codemirror/mode/xml/xml.js",
 "node_modules/codemirror/mode/meta.js","node_modules/codemirror/mode/markdown/markdown.js",
 "node_modules/codemirror/addon/mode/overlay.js","node_modules/codemirror/mode/gfm/gfm.js",
 "node_modules/marked/lib/marked.umd.js","node_modules/dompurify/dist/purify.min.js"
]
const tags=markdownAssets.map(file=>file.endsWith(".css")
 ? '<link rel="stylesheet" href="/'+file+'">'
 : '<script src="/'+file+'"></script>').join("")
let tina
let job = {running:false, log:""}
const server = http.createServer((req,res) => {
  res.setHeader("Cache-Control","no-store")
  res.setHeader("X-Frame-Options","SAMEORIGIN")
  function send(status,body,type="text/plain; charset=utf-8"){
    res.writeHead(status,{"Content-Type":type})
    res.end(body)
  }
  if(req.headers.host !== host) return send(403,"Forbidden")
  const route = new URL(req.url,origin).pathname
  if(req.method==="POST" && route==="/publish"){
    if(req.headers.origin!==origin || req.headers["x-azeta"]!=="publish") return send(403,"Forbidden")
    if(job.running) return send(409,"正在发布")
    job={running:true,log:"正在本机构建…\n"}
    const child=spawn(process.execPath,["publish.cjs"],{windowsHide:true})
    for(const stream of [child.stdout,child.stderr]){
      stream.setEncoding("utf8")
      stream.on("data",chunk=>{job.log=(job.log+chunk).slice(-16000)})
    }
    child.on("close",code=>{job.running=false;job.ok=code===0})
    return send(202,"OK")
  }
  if(req.method!=="GET") return send(405,"")
  if(route==="/status") return send(200,JSON.stringify(job),"application/json")
  if(route==="/") return send(200,fs.readFileSync("scripts/editor.html"),"text/html; charset=utf-8")
  if(markdownAssets.includes(route.slice(1))) return send(200,fs.readFileSync(route.slice(1)),route.endsWith(".css")?"text/css":"text/javascript")
  if(route==="/admin/index.html") return send(200,fs.readFileSync(local+route,"utf8").replace("</head>",tags+"</head>"),"text/html; charset=utf-8")
  if(route.startsWith("/uploads/")||route.startsWith("/assets/")){
    let file
    try {file=path.resolve("public","."+decodeURIComponent(route))}catch{return send(400,"")}
    const mime={".jpg":"jpeg",".jpeg":"jpeg",".png":"png",".webp":"webp",".gif":"gif",".avif":"avif"}[path.extname(file).toLowerCase()]
    if(mime && file.startsWith(path.resolve("public")+path.sep) && fs.existsSync(file))
      return send(200,fs.readFileSync(file),"image/"+mime)
  }
  send(404,"")
})
function open(){
  console.log("本地写作台 "+origin+"   关闭此窗口即可停止服务")
  if(!process.env.AZETA_NO_OPEN) spawn("cmd.exe",["/c","start","",origin],{windowsHide:true})
}
server.on("error",err=>{if(err.code==="EADDRINUSE")open();else throw err})
server.listen(4328,"localhost",()=>{
  console.log("正在启动 TinaCMS…")
  tina=spawn(process.execPath,["node_modules/@tinacms/cli/bin/tinacms","dev","--port","4001"],{windowsHide:true})
  let ready=false
  tina.stdout.on("data",b=>{
    process.stdout.write(b)
    if(!ready && b.toString().includes("Dev Server is active")){ready=true;open()}
  })
  tina.stderr.pipe(process.stderr)
  tina.on("exit",code=>{server.close();process.exitCode=code||0})
})
process.on("SIGINT",()=>{tina?.kill();server.close()})
