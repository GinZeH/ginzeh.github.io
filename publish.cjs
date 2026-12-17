const fs=require("node:fs"), os=require("node:os"), path=require("node:path")
const {execFileSync:run}=require("node:child_process")
const {createHash}=require("node:crypto")
process.chdir(__dirname)
process.env.ASTRO_TELEMETRY_DISABLED="1"
const args=["-i",path.join(os.homedir(),".ssh","id_ed25519_azeta"),"-o","IdentitiesOnly=yes","-o","BatchMode=yes","-o","ConnectTimeout=12","-o","StrictHostKeyChecking=yes","-o","UserKnownHostsFile=known_hosts","root@8.163.240.249"]
const site="/var/www/azeta.top"
const ssh=(cmd,input)=>run("ssh",[...args,cmd],{input,stdio:["pipe","pipe","inherit"],maxBuffer:32*1024*1024})
function publish(){
 const files=fs.readdirSync("dist",{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative("dist",path.join(f.parentPath,f.name)).replaceAll("\\","/"))
 if(!files.includes("index.html")||!files.includes("pagefind/pagefind.js"))throw Error("构建产物不完整")
 const remote=JSON.parse(ssh('cd '+site+' && python3 -c \'import pathlib,json,hashlib;print(json.dumps({str(p):hashlib.file_digest(p.open("rb"),"sha256").hexdigest() for p in pathlib.Path(".").rglob("*") if p.is_file()}))\''))
 const changes=files.filter(f=>createHash("sha256").update(fs.readFileSync("dist/"+f)).digest("hex")!==remote[f])
 const stale=Object.keys(remote).filter(f=>!files.includes(f))
 console.log("新增或修改",changes.length,"个文件，清理旧文件",stale.length,"个，跳过",files.length-changes.length,"个")
 if(!changes.length&&!stale.length)return
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),"azeta-"))
 const archive=path.join(temp,"changes.tar.gz")
 try{
  fs.writeFileSync(path.join(temp,"remove.json"),JSON.stringify(stale))
  fs.mkdirSync(path.join(temp,"dist"))
  for (const f of changes){
   const to=path.join(temp,"dist",f)
   fs.mkdirSync(path.dirname(to),{recursive:true})
   fs.copyFileSync(path.join("dist",f),to)
  }
  run("tar",["-czf",archive,"-C",temp,"remove.json","dist"])
  const cmd=[
    "set -eu","tmp=$(mktemp -d)","trap 'rm -rf \"$tmp\"' EXIT",'cd "$tmp"',"tar -xzf -",
    "mkdir -p dist","rsync -rcp --delay-updates --chmod=D755,F644 dist/ "+site+"/",
    'python3 -c \'import json,pathlib; root=pathlib.Path("'+site+'"); [ (root/p).unlink(missing_ok=True) for p in json.load(open("remove.json")) if (root/p).resolve().is_relative_to(root)]\''
  ].join("; ")
  const data=fs.readFileSync(archive)
  ssh(cmd,data)
  console.log("上传完成",(data.length/1024).toFixed(1),"KiB")
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
function backup(){
 const git=(...args)=>run("git",args,{stdio:"inherit"})
 git("add","-A","--","src","public","content","tina","scripts","*.ts","*.mjs","*.cjs","*.json","*.yaml","*.yml","*.js","*.cmd","*.md",".gitignore")
 if(run("git",["diff","--cached","--name-only"]).length)
  git("commit","-m","chore: back up blog "+new Date().toISOString()+" [skip ci]")
 git("push","origin","HEAD:master")
}
if(!process.argv.includes("--built")){
 process.env.PATH=path.resolve("node_modules/.bin")+path.delimiter+process.env.PATH
 const build=JSON.parse(fs.readFileSync("package.json","utf8")).scripts.build.replaceAll("npx tsx ","tsx ")
 run("cmd.exe",["/d","/c",build],{stdio:"inherit"})
}
if(!process.argv.includes("--build-only")) for(const [label,action] of [["网站发布",publish],["GitHub 源码备份",backup]]){
 try{action();console.log(label+"完成")}catch(e){console.error(label+"失败",e.message);process.exitCode=1}
}

