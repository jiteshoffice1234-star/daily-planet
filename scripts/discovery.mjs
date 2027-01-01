#!/usr/bin/env node
/*
 Daily Planet News - discovery engine (2-hourly).
 Reads public, official sources only. Respects robots.txt and ToS:
 - There's An AI For That (primary tool discovery): public listing pages only, never /api/ (disallowed by robots.txt).
   If the source blocks the read, the run records that honestly and changes nothing.
 - Hugging Face models API (official, public, no key).
 - arXiv Atom API (official).
 - Remotive + RemoteOK public job APIs (official feeds, attribution kept).
 - GitHub Search API (public, unauthenticated, rate-limited).
 - RSS feeds of official company blogs + technology press.
 No credentials are used or stored. Everything written here is public data by design (GitHub Pages).
*/
import fs from "node:fs/promises";
const NOW = () => new Date().toISOString();
const UA = "DailyPlanetNews-Discovery/1.0 (+https://jiteshoffice1234-star.github.io/daily-planet/; respectful reader; robots.txt honoured)";
const log = (...a)=>console.log("[discovery]", ...a);

async function jfetch(url, timeout=20000, headers={}){
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(), timeout);
  try{
    const r=await fetch(url,{headers:{"User-Agent":UA,"Accept":"application/json,text/xml,*/*",...headers},signal:ctl.signal,redirect:"follow"});
    const text=await r.text();
    if(!r.ok) throw new Error("HTTP "+r.status+" "+text.slice(0,120).replace(/\s+/g," "));
    return text;
  } finally { clearTimeout(t); }
}
const jload=async f=>JSON.parse(await fs.readFile(f,"utf8").catch(()=>null));
const jsave=async (f,o)=>fs.writeFile(f,JSON.stringify(o,null,2)+"\n");
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const stripTags=h=>h.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();

const results={};
async function source(name, fn){
  const started=Date.now();
  try{ const n=await fn(); results[name]={ok:true,records:n,ms:Date.now()-started}; log(name,"ok:",n); }
  catch(e){ results[name]={ok:false,error:String(e.message||e).slice(0,300),ms:Date.now()-started}; log(name,"FAILED:",e.message); }
}

/* ---------- TAAFT (primary tool source) ---------- */
async function taft(){
  const file="data/tools.json", db=await jload(file)||{items:[],runs:[]};
  let html;
  try{ html=await jfetch("https://theresanaiforthat.com/new/",25000,{"Accept":"text/html"}); }
  catch(e){
    db.runs.unshift({at:NOW(),new:0,checked:0,note:"source read blocked ("+String(e.message||e).slice(0,120)+"); nothing recorded, no workaround used"});
    db.runs=db.runs.slice(0,100); db.last_checked=NOW(); await jsave(file,db);
    results.taft_block={ok:false,error:"blocked by source bot protection; recorded honestly, will retry next cycle"}; return 0;
  }
  const text=stripTags(html);
  if(/just a moment|captcha|challenge-platform/i.test(text.slice(0,2000))||!/released\s+\d+\s*(mo|y|w|d|h)\s+ago/i.test(text)){
    db.runs.unshift({at:NOW(),new:0,checked:0,note:"source returned a bot-challenge page; nothing recorded, no workaround used"});
    db.runs=db.runs.slice(0,100); db.last_checked=NOW(); await jsave(file,db);
    results.taft_block={ok:false,error:"bot challenge; recorded honestly"}; return 0;
  }
  // Conservative parser: a card is accepted only if name, verbatim description and release-age all parse cleanly.
  const seen=new Set(db.items.map(t=>(t.name||"").toLowerCase()+"|"+(t.tool_website||"")));
  const cards=[]; const re=/([A-Z][A-Za-z0-9 .&'’\-]{1,38})\s+(v\d[\d.]*)?\s+([^.!?]{12,180}[.!?])\s+([A-Z][A-Za-z ]{2,38}?)\s+(?:Open\s+)?[\d,]{0,9}\s*(?:(?:www\.)?[a-z0-9-]+\.[a-z.]{2,7})?\s+((?:No pricing)|(?:Free(?: Trial)?)(?: \+ from \$[\d.,]+(?:\/mo)?)?|(?:Free Trial \+ from \$[\d.,]+)|(?:From \$[\d.,]+(?:\/mo)?))\s+Released\s+(\d+\s*(?:mo|y|w|d|h))\s+ago/gi;
  let m;
  while((m=re.exec(text))&&cards.length<40){
    const name=(m[1]||"").trim(); if(!name||name.length<2) continue;
    const desc=(m[3]||"").trim(); const task=(m[4]||"").trim();
    const pricing=(m[5]||"").trim(); const age=(m[6]||"").trim();
    if(desc.length<12||task.length<2) continue;
    const key=name.toLowerCase();
    if(seen.has(key)) continue; seen.add(key);
    cards.push({id:slug(name),name,description_source:desc,task,pricing,age_source_listing:age,first_seen:NOW(),last_checked:NOW(),status:"new",source_url:"https://theresanaiforthat.com/new/",tool_website:null});
  }
  if(cards.length===0){ db.runs.unshift({at:NOW(),new:0,checked:0,note:"page read succeeded but parser matched 0 cards; parser needs attention, nothing invented"}); }
  else { db.items.unshift(...cards); db.runs.unshift({at:NOW(),new:cards.length,checked:cards.length,note:"new tool listings recorded with verbatim descriptions and attribution"}); }
  db.runs=db.runs.slice(0,100); db.updated_at=NOW(); db.last_checked=NOW();
  db.source={name:"There's An AI For That",official_site:"https://theresanaiforthat.com",access:"public /new/ listing pages only (robots.txt: use=reference permitted, /api/ disallowed and untouched); no official API exists; descriptions quoted verbatim from listings"};
  await jsave(file,db); return cards.length;
}

/* ---------- Hugging Face models ---------- */
async function hfModels(){
  const file="data/models.json", db=await jload(file);
  const raw=JSON.parse(await jfetch("https://huggingface.co/api/models?sort=lastModified&direction=-1&limit=60"));
  const recent=(raw||[]).filter(m=>m.id&&!m.id.startsWith("datasets/")).slice(0,40).map(m=>({id:m.id,org:(m.id.split("/")[1]?m.id.split("/")[0]:null)||null,name:m.id.includes("/")?m.id.split("/")[1]:m.id,pipeline_tag:m.pipeline_tag||null,last_modified:m.lastModified||null,created:m.createdAt||null,url:"https://huggingface.co/"+m.id,detected_at:NOW()}));
  const have=new Set((db.recent||[]).map(r=>r.id));
  const fresh=recent.filter(r=>!have.has(r.id));
  db.recent=[...fresh,...(db.recent||[])].slice(0,60);
  db.updated_at=NOW(); db.source={...db.source,note:"items[] = editorial baseline pending verification; recent[] = automated detections from the official Hugging Face API (public, no key)"};
  await jsave(file,db); return fresh.length;
}

/* ---------- arXiv research ---------- */
async function arxiv(){
  const file="data/research.json", db=await jload(file);
  const url="http://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.CL+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=25";
  const xml=await jfetch(url,25000);
  const entries=[...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(e=>{
    const g=s=>{const x=e[1].match(new RegExp("<"+s+"[^>]*>([\\s\\S]*?)</"+s+">"));return x?x[1].replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim():"";};
    const link=(e[1].match(/<id>([^<]+)<\/id>/)||[])[1]||"";
    return {id:link,title:g("title").replace(/\s+/g," "),url:link,published:g("published"),authors:[...e[1].matchAll(/<name>([^<]+)<\/name>/g)].map(a=>a[1]).slice(0,4).join(", "),summary:g("summary").slice(0,400),first_seen:NOW()};
  }).filter(x=>x.title&&x.url);
  const have=new Set(db.items.map(x=>x.url)); const fresh=entries.filter(x=>!have.has(x.url));
  db.items=[...fresh,...db.items].slice(0,120);
  db.updated_at=NOW(); db.source={name:"arXiv (official Atom API)",access:"http://export.arxiv.org/api/query - official public API",note:"cs.AI / cs.CL / cs.LG latest submissions; abstracts quoted from arXiv"};
  await jsave(file,db); return fresh.length;
}

/* ---------- Jobs: Remotive + RemoteOK ---------- */
const AIWORDS=/(ai|artificial intelligence|machine learning|ml engineer|llm|prompt|data scien|nlp|computer vision|agent|automation)/i;
async function remotive(){
  const file="data/jobs.json", db=await jload(file);
  const raw=JSON.parse(await jfetch("https://remotive.com/api/remote-jobs?limit=100"));
  const jobs=(raw.jobs||[]).filter(j=>AIWORDS.test(j.title||"")).map(j=>({id:"remotive-"+slug(j.url||j.title),title:j.title,company:j.company_name,location:j.location||"Remote",work_mode:"remote",salary:j.salary||null,description:(j.description||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,400),apply_url:j.url,source:{label:"Remotive (official public API)",url:j.url},published_at:j.publication_date,first_discovered:NOW(),last_verified:NOW(),status:"OPEN"}));
  const have=new Set(db.items.map(x=>x.apply_url)); const fresh=jobs.filter(j=>!have.has(j.apply_url));
  db.items=[...fresh,...db.items].slice(0,200);
  db.updated_at=NOW(); db.source={name:"Remotive (official public API) + RemoteOK (official feed)",access:"https://remotive.com/api/remote-jobs + https://remoteok.com/api - public feeds used with attribution",note:"AI-related roles filtered by keyword; statuses recomputed from last_verified and deadlines on every page load"};
  await jsave(file,db); return fresh.length;
}
async function remoteok(){
  const file="data/jobs.json", db=await jload(file);
  const raw=JSON.parse(await jfetch("https://remoteok.com/api",25000,{"Accept":"application/json"}));
  const arr=Array.isArray(raw)?raw.filter(j=>j&&j.position):[];
  const jobs=arr.filter(j=>AIWORDS.test(j.position||"")).slice(0,40).map(j=>({id:"remoteok-"+(j.id||slug(j.position)),title:j.position,company:j.company_name||j.company||"",location:j.location||"Remote",work_mode:"remote",salary:j.salary_max?("$"+j.salary_max):null,description:(j.description||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,300),apply_url:j.url?("https://remoteok.com"+j.url):(j.apply_url||""),source:{label:"RemoteOK (official public feed)",url:j.url?("https://remoteok.com"+j.url):""},published_at:j.date||null,first_discovered:NOW(),last_verified:NOW(),status:"OPEN"}));
  const have=new Set(db.items.map(x=>x.apply_url)); const fresh=jobs.filter(j=>j.apply_url&&!have.has(j.apply_url));
  db.items=[...fresh,...db.items].slice(0,200); db.updated_at=NOW(); await jsave(file,db); return fresh.length;
}

/* ---------- GitHub automation repos (MCP, agents, n8n) ---------- */
async function ghRepos(){
  const file="data/automation.json", db=await jload(file);
  const since=new Date(Date.now()-14*864e5).toISOString().slice(0,10);
  const url="https://api.github.com/search/repositories?q=topic:mcp-server+created:%3E"+since+"&sort=updated&per_page=15";
  const raw=JSON.parse(await jfetch(url));
  const repos=(raw.items||[]).map(r=>({id:"gh-"+r.full_name,repo:r.full_name,title:r.full_name,summary:(r.description||"").slice(0,250),url:r.html_url,stars:r.stargazers_count,created_at:r.created_at,pushed_at:r.pushed_at,topic:"mcp",first_seen:NOW(),source:{label:"GitHub (public search API)",url:r.html_url}}));
  const have=new Set(db.items.map(x=>x.url)); const fresh=repos.filter(x=>!have.has(x.url));
  db.items=[...fresh,...db.items].slice(0,120);
  db.updated_at=NOW(); db.source={name:"GitHub Search API (public, unauthenticated)",access:"https://api.github.com/search/repositories - subject to GitHub rate limits; new MCP-server-topic repos in the last 14 days"};
  await jsave(file,db); return fresh.length;
}

/* ---------- Industry RSS ---------- */
const FEEDS=[
  {name:"OpenAI (official news)",url:"https://openai.com/news/rss.xml",type:"official-announcement"},
  {name:"Anthropic (official news)",url:"https://www.anthropic.com/rss.xml",type:"official-announcement"},
  {name:"Google DeepMind (official blog)",url:"https://deepmind.google/blog/rss.xml",type:"official-announcement"},
  {name:"Hugging Face (official blog)",url:"https://huggingface.co/blog/feed.xml",type:"official-announcement"},
  {name:"TechCrunch AI",url:"https://techcrunch.com/category/artificial-intelligence/feed/",type:"press-report"},
  {name:"Ars Technica AI",url:"https://arstechnica.com/ai/feed/",type:"press-report"}
];
async function industry(){
  const file="data/industry.json", db=await jload(file);
  let added=0;
  for(const f of FEEDS){
    try{
      const xml=await jfetch(f.url,15000);
      const items=[...xml.matchAll(/<(?:item|entry)[\s\S]*?<\/(?:item|entry)>/g)].slice(0,8).map(m=>{
        const blk=m[0];
        const t=(blk.match(/<title[^>]*>([\s\S]*?)<\/title>/)||[])[1]||"";
        const l=(blk.match(/<link[^>]*>([\s\S]*?)<\/link>/)||blk.match(/<link[^>]*href="([^"]+)"/)||[])[1]||"";
        const p=(blk.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/)||[])[1]||"";
        return {title:t.replace(/<[^>]+>/g,"").replace(/<!\[CDATA\[|\]\]>/g,"").trim(),url:l.trim().replace(/<!\[CDATA\[|\]\]>/g,"").trim(),published:parseDate(p),source:{label:f.name,url:f.url},source_type:f.type,first_seen:NOW()};
      }).filter(x=>x.title&&x.url);
      const have=new Set(db.items.map(x=>x.url));
      const fresh=items.filter(x=>!have.has(x.url)); added+=fresh.length;
      db.items=[...fresh,...db.items].slice(0,150);
    }catch(e){ log("feed failed:",f.name,e.message); }
  }
  db.updated_at=NOW(); db.source={name:"official company blogs + technology press (RSS)",access:"public RSS feeds; titles and links only, never republished articles",note:"classification: official-announcement = the company speaking about itself (a claim by that company); press-report = a journalist's report. Daily Planet verifies before turning either into a story."};
  await jsave(file,db); return added;
}
function parseDate(s){ try{ const d=new Date(s); return isNaN(d)?null:d.toISOString(); }catch(e){ return null; } }

/* ---------- editorial pipeline + drafts ---------- */
async function queueDrafts(){
  const pipe=await jload("data/pipeline.json")||{queue:[],updated_at:NOW()};
  const have=new Set(pipe.queue.map(q=>q.id));
  const additions=[];
  const tools=await jload("data/tools.json");
  for(const t of (tools.items||[]).filter(t=>t.status==="new")) additions.push({id:"tool-"+t.id,title:t.name+" ("+ (t.task||"AI tool") +")",source_url:t.source_url,status:"DISCOVERED",added_at:NOW(),kind:"ai-tool"});
  const ind=await jload("data/industry.json");
  for(const i of (ind.items||[]).filter(x=>x.source_type==="official-announcement")){ const id="ind-"+slug(i.url); if(!have.has(id)&&!pipe.queue.some(q=>q.id===id)) additions.push({id,title:i.title,source_url:i.url,status:"DISCOVERED",added_at:NOW(),kind:"industry"}); }
  for(const a of additions){ if(have.has(a.id)) continue; have.add(a.id); pipe.queue.push(a);
    const dir="drafts/"+NOW().slice(0,10); await fs.mkdir(dir,{recursive:true}).catch(()=>{});
    const md=`# DRAFT: ${a.title}\n\n- Status: DISCOVERED (awaiting editorial review)\n- Kind: ${a.kind}\n- Source: ${a.source_url}\n- Discovered: ${a.added_at}\n\n## Rules for this draft\n- Quote the source, attribute the source. Do not invent features, dates or numbers.\n- Verify independently before publication.\n- See docs/EDITORIAL-WORKFLOW.md for the full pipeline.\n`;
    await fs.writeFile(dir+"/"+a.id+".md",md).catch(()=>{});
  }
  pipe.queue=pipe.queue.slice(-400); pipe.updated_at=NOW();
  await jsave("data/pipeline.json",pipe); return additions.length;
}

await fs.mkdir("logs",{recursive:true});
await source("taft",taft);
await source("hf-models",hfModels);
await source("arxiv",arxiv);
await source("remotive-jobs",remotive);
await source("remoteok-jobs",remoteok);
await source("github-automation",ghRepos);
await source("industry-rss",industry);
await source("editorial-queue",queueDrafts);
const stamp=NOW().replace(/[:.]/g,"-").slice(0,19);
await fs.writeFile("logs/discovery-"+stamp+".json",JSON.stringify({started:stamp,results},null,2)+"\n");
const files=await fs.readdir("logs"); files.sort();
while(files.length>200){ const old=files.shift(); await fs.rm("logs/"+old,{force:true}); }
log("done:",JSON.stringify(results,null,1));
process.exitCode=0;
