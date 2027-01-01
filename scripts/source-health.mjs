import fs from "node:fs/promises";
const logs=(await fs.readdir("logs")).filter(f=>f.startsWith("discovery-")).sort();
if(!logs.length){console.log("no discovery logs yet");process.exit(0);}
const latest=JSON.parse(await fs.readFile("logs/"+logs[logs.length-1],"utf8"));
const db=JSON.parse(await fs.readFile("data/sources.json","utf8"));
const map={taft:"taft",huggingface:"hf-models",arxiv:"arxiv",remotive:"remotive",remoteok:"remoteok",github:"github-automation","openai-rss":"industry-rss","anthropic-rss":"industry-rss","deepmind-rss":"industry-rss","hf-blog-rss":"industry-rss","techcrunch-rss":"industry-rss","ars-rss":"industry-rss"};
const r=latest.results||{};
for(const s of db.sources){
  const key=map[s.id];if(!key)continue;
  const res=r[key]||r.taft_block&&s.id==="taft"?r[key]||r.taft_block:null;
  if(!res)continue;
  s.last_check=latest.started?latest.started.replace("T"," ").slice(0,19)+"Z":new Date().toISOString();
  s.ok=!!res.ok;
  s.last_result=res.ok?("ok: "+res.records+" records"):(res.error||"failed").slice(0,120);
}
db.updated_at=new Date().toISOString();
await fs.writeFile("data/sources.json",JSON.stringify(db,null,2)+"\n");
console.log("source health updated:",db.sources.map(s=>s.id+":"+(s.ok?"ok":"down")).join(" "));
