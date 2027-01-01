/* Daily Planet News - shared client logic. No credentials, no build step. */
"use strict";
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>Array.from(el.querySelectorAll(s));
const Q=(k)=>new URLSearchParams(location.search).get(k);
const CATS={world:"World",business:"Business",technology:"Technology",ai:"AI",science:"Science",sports:"Sports",culture:"Culture"};
const esc=(s)=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let ARTICLES=[],DATA=null,CACHED={};
async function fetchJSON(u){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}
async function getJSON(u){if(!CACHED[u])CACHED[u]=await fetchJSON(u);return CACHED[u];}
function dt(iso){if(!iso)return"";try{return new Date(iso).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC";}catch(e){return iso;}}
function d(iso){if(!iso)return"";try{return new Date(iso).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});}catch(e){return iso;}}
function ago(iso){try{const s=(Date.now()-new Date(iso).getTime())/1000;if(isNaN(s))return"";if(s<3600)return Math.max(1,Math.round(s/60))+" min ago";if(s<86400)return Math.round(s/3600)+" h ago";return Math.round(s/86400)+" d ago";}catch(e){return"";}}
function chips(a){let h="";if(a.breaking)h+='<span class="chip breaking">Breaking</span>';if(a.sample)h+='<span class="chip sample">Sample</span>';return h;}
function link(a){return "article.html?slug="+encodeURIComponent(a.slug);}
function card(a,hero){const im=a.image?`<div class="imgwrap"><img src="${esc(a.image)}" alt="${esc(a.image_alt||a.headline)}" loading="lazy"></div>`:"";return `<article class="card${hero?" hero":""}">
 ${hero?im:""}${!hero&&a.image?`<a href="${link(a)}">${im}</a>`:""}
 <div class="cat">${esc(CATS[a.category]||a.category)}${chips(a)}</div>
 <h3><a href="${link(a)}">${esc(a.headline)}</a></h3>
 <p>${esc(a.dek||"")}</p>
 <div class="meta">${esc(a.author||"")} &middot; ${dt(a.published_at)}</div></article>`;}
function row(a,i){return `<a class="row" href="${link(a)}"><div class="num">${i}</div><div><h4>${esc(a.headline)}${chips(a)}</h4><div class="meta">${esc(CATS[a.category]||a.category)} &middot; ${ago(a.published_at)}</div></div></a>`;}
function bodyHTML(body){return (body||[]).map(p=>p.startsWith("## ")?`<h2>${esc(p.slice(3))}</h2>`:`<p>${esc(p)}</p>`).join("");}
function statusChip(st){const cls={OPEN:"st-open","CLOSING SOON":"st-closing",UNVERIFIED:"st-unverified",EXPIRED:"st-expired",CLOSED:"st-closed"}[st]||"st-closed";return `<span class="statuschip ${cls}">${esc(st)}</span>`;}
function jobStatus(j){const now=Date.now();if(j.status==="CLOSED")return"CLOSED";const v=j.last_verified?new Date(j.last_verified).getTime():0;const dl=j.deadline?new Date(j.deadline).getTime():null;if(dl&&dl<now)return"EXPIRED";if(dl&&dl-now<5*864e5)return"CLOSING SOON";if(!v||now-v>14*864e5)return"UNVERIFIED";return"OPEN";}
function priceBadge(p){const s=String(p||"").toLowerCase();if(s.startsWith("free")&&!s.includes("+"))return'<span class="badge badge-free">Free</span>';if(s.includes("trial")||s.includes("+"))return'<span class="badge badge-trial">Free tier</span>';return'<span class="badge badge-paid">Paid</span>';}
function hchart(rows,title){if(!rows.length)return"";const max=Math.max(...rows.map(r=>r[1]));return `<div class="chartwrap"><h4>${esc(title)}</h4>${rows.map(r=>`<div class="hbar"><div class="lbl">${esc(r[0])}</div><div class="bar" style="width:${Math.max(3,Math.round(r[1]/max*78))}%"></div><div class="val">${r[1]}</div></div>`).join("")}</div>`;}
/* ---------- sections ---------- */
const SECTIONS={
 breaking:{title:"Breaking news",file:"articles"},
 models:{title:"AI models & releases",file:"data/models.json"},
 tools:{title:"AI tools",file:"data/tools.json"},
 companies:{title:"AI companies",file:"data/companies.json"},
 research:{title:"AI research",file:"data/research.json"},
 jobs:{title:"AI jobs & careers",file:"data/jobs.json"},
 internships:{title:"AI internships",file:"data/internships.json"},
 courses:{title:"AI courses & education",file:"data/courses.json"},
 business:{title:"AI business & side hustles",file:"data/opportunities.json"},
 automation:{title:"AI automation",file:"data/automation.json"},
 startups:{title:"AI startups & funding",file:"data/funding.json"},
 industry:{title:"AI industry",file:"data/industry.json"},
 guides:{title:"AI guides & tutorials",file:"data/guides.json"},
 skills:{title:"Skills & learning paths",file:"data/skills.json"},
 videos:{title:"Videos",file:"data/videos.json"}
};
function renderModels(db){
 const base=db.items||[],recent=db.recent||[];
 let h="";
 const orgs={};base.forEach(m=>{const o=m.org||"other";orgs[o]=(orgs[o]||0)+1;});
 h+=hchart(Object.entries(orgs).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v]),"Baseline coverage by organisation");
 h+=`<p class="smallnote">${base.length} tracked model lines in the historical baseline (records pending row-by-row verification), plus ${recent.length} recent detections from the Hugging Face public API below. Nothing here is a claim by Daily Planet; each row links to its source.</p>`;
 h+=`<div class="section-title" style="margin-top:22px">Recent model activity <span>automated · Hugging Face API</span></div>`;
 h+=recent.slice(0,25).map(r=>`<a class="row" href="${esc(r.url)}" target="_blank" rel="noopener"><div class="num">&bull;</div><div><h4>${esc(r.id)}</h4><div class="meta">${esc(r.pipeline_tag||"model")} &middot; updated ${esc(r.last_modified?r.last_modified.slice(0,10):"")} &middot; via Hugging Face</div></div></a>`).join("")||"<p class='smallnote'>No automated detections yet.</p>";
 return h;
}
function renderTools(db){
 const items=db.items||[];
 let h=`<p class="smallnote">${items.length} tool${items.length===1?"":"s"} recorded from There's An AI For That listings. Descriptions are quoted verbatim from the listing and are the source's claims, verified only where we say so. Check cycle: every 2 hours.</p>`;
 const runs=db.runs||[];
 if(runs.length)h+=`<p class="smallnote">Latest check: ${esc(dt(runs[0].at))} &middot; ${esc(runs[0].note)}</p>`;
 h+=items.map(t=>`<div class="pcard"><h3>${esc(t.name)}</h3><dl>
 <dt>Listed as</dt><dd>${esc(t.description_source||"")}</dd>
 <dt>Task</dt><dd>${esc(t.task||"")}</dd>
 ${t.pricing?`<dt>Pricing (as listed)</dt><dd>${esc(t.pricing)}</dd>`:""}
 ${t.tool_website?`<dt>Website</dt><dd><a href="${esc(t.tool_website)}" target="_blank" rel="noopener">${esc(t.tool_website)}</a></dd>`:""}
 <dt>Source</dt><dd><a href="${esc(t.source_url)}" target="_blank" rel="noopener">There's An AI For That listing</a> &middot; first seen ${esc((t.first_seen||"").slice(0,10))}</dd>
 </dl></div>`).join("");
 return h;
}
function renderCompanies(db){return (db.items||[]).map(c=>`<div class="pcard"><h3>${esc(c.name)}</h3><dl><dt>Focus</dt><dd>${esc(c.focus)}</dd><dt>HQ</dt><dd>${esc(c.hq)}</dd><dt>Site</dt><dd><a href="${esc(c.site)}" target="_blank" rel="noopener">${esc(c.site)}</a></dd></dl></div>`).join("");}
function renderResearch(db){return `<p class="smallnote">Latest cs.AI / cs.CL / cs.LG submissions via the official arXiv API. Abstract summaries are quoted from arXiv.</p>`+(db.items||[]).slice(0,30).map(r=>`<div class="stepcard"><h3 style="font-size:17px"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a></h3><p class="smallnote">${esc((r.authors||"").slice(0,90))} &middot; submitted ${esc((r.published||"").slice(0,10))}</p><p style="font-family:var(--sans);font-size:13.5px;margin-top:6px">${esc((r.summary||"").slice(0,260))}…</p></div>`).join("")||"<p class='smallnote'>No papers recorded yet.</p>";}
function jobRow(j){const st=jobStatus(j);return `<div class="stepcard">${statusChip(st)}<strong style="font-size:17px">${esc(j.title)}</strong> &middot; <em>${esc(j.company||"")}</em>
 <p class="smallnote">${esc(j.location||"")} &middot; ${esc(j.work_mode||"")} ${j.salary?"&middot; "+esc(j.salary):""} &middot; published ${esc(j.published_at?(j.published_at+"").slice(0,10):"")} &middot; verified ${esc((j.last_verified||"").slice(0,10))}</p>
 ${j.description?`<p style="font-family:var(--sans);font-size:13.5px;margin-top:6px">${esc(j.description.slice(0,220))}…</p>`:""}
 <p style="margin-top:8px;font-family:var(--sans);font-size:13px">Source: <a href="${esc(j.source&&j.source.url||"#")}" target="_blank" rel="noopener">${esc(j.source&&j.source.label||"listing")}</a>${j.apply_url?` &middot; <a href="${esc(j.apply_url)}" target="_blank" rel="noopener">Apply &rarr;</a>`:""}</p></div>`;}
function renderJobs(db){
 const items=db.items||[];const live=items.filter(j=>["OPEN","CLOSING SOON","UNVERIFIED"].includes(jobStatus(j)));
 const hidden=items.length-live.length;
 return `<p class="smallnote">${live.length} live AI-related listing${live.length===1?"":"s"} from official public job feeds (Remotive, RemoteOK), with attribution. ${hidden} older record${hidden===1?"":"s"} hidden as expired/closed - they stay in the historical database, never shown as active. Statuses recompute on every page load.</p>
 <div class="filterbar" id="jobfilter"><button class="on" data-f="all">All live</button><button data-f="OPEN">Open</button><button data-f="CLOSING SOON">Closing soon</button><button data-f="UNVERIFIED">Unverified</button><button data-f="expired">Show expired/closed</button></div>
 <div id="joblist">${live.map(jobRow).join("")||"<p class='smallnote'>No live listings right now - the feed check runs every 2 hours.</p>"}</div>`;
}
function wireJobFilter(){
 const bar=$("#jobfilter");if(!bar)return;const list=$("#joblist");const live=[];let expired=[];
 bar.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;$$("button",bar).forEach(x=>x.classList.toggle("on",x===b));const f=b.dataset.f;
 const db=CACHED[SECTIONS.jobs.file];const items=(db?db.items:[]).slice();
 const ex=items.filter(j=>!["OPEN","CLOSING SOON","UNVERIFIED"].includes(jobStatus(j)));
 if(f==="expired")list.innerHTML=ex.map(jobRow).join("")||"<p class='smallnote'>No expired records.</p>";
 else list.innerHTML=items.filter(j=>jobStatus(j)===(f==="all"?null:f)).map(jobRow).join("")||"<p class='smallnote'>None in this status.</p>";});
}
function renderInternships(db){const items=db.items||[];return `<p class="smallnote">Internships enter this database only through editorial review - every entry must carry its original source. No permitted free public internship feed exists, so nothing here is auto-scraped. Deadlines drive the status; expired rows are hidden.</p>`+items.map(j=>jobRow(j)).join("")||"";}
function renderCourses(db){return (db.items||[]).map(c=>`<div class="pcard"><h3>${esc(c.name)}</h3><p>${priceBadge(c.price)} <span class="smallnote">${esc(c.institution)}</span></p><dl>
 <dt>Price</dt><dd>${esc(c.price)}</dd><dt>Certificate</dt><dd>${esc(c.certificate)}</dd><dt>Duration</dt><dd>${esc(c.duration)}</dd><dt>Level</dt><dd>${esc(c.level)}</dd><dt>Prerequisites</dt><dd>${esc(c.prerequisites)}</dd>
 <dt>Link</dt><dd><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></dd></dl></div>`).join("");}
function renderBusiness(db){return (db.items||[]).map(o=>`<div class="pcard"><h3>${esc(o.title)}</h3><dl>
 <dt>What it is</dt><dd>${esc(o.who)}</dd><dt>Tools required</dt><dd>${esc((o.tools||[]).join(", "))}</dd><dt>Starting costs</dt><dd>${esc(o.starting_costs)}</dd><dt>Skills</dt><dd>${esc((o.skills||[]).join(", "))}</dd><dt>Revenue models</dt><dd>${esc(o.revenue)}</dd></dl>
 <details><summary>How to start</summary><ol>${(o.how_to_start||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ol></details>
 <details><summary>Risks and limitations</summary><ul>${(o.risks||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ul><p class="warn">${esc(o.income_guarantee||"No income guarantee.")}</p></details></div>`).join("");}
function renderAutomation(db){return `<p class="smallnote">New MCP-server-topic repositories from the GitHub public search API (last 14 days), one query per cycle.</p>`+(db.items||[]).slice(0,25).map(r=>`<div class="stepcard"><h3 style="font-size:17px"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a></h3><p class="smallnote">${esc(r.summary||"").slice(0,200)}</p><p class="smallnote" style="margin-top:4px">${r.stars||0} stars &middot; created ${esc((r.created_at||"").slice(0,10))} &middot; via GitHub</p></div>`).join("")||"<p class='smallnote'>No detections yet.</p>";}
function renderStartups(db){return `<div class="notice">The funding tracker is live in structure and still filling with data. Funding claims are exactly that - claims by the companies until documents or reliable filings confirm them, so this desk verifies before it publishes.</div>`+(db.items||[]).map(f=>`<div class="stepcard"><h3 style="font-size:17px">${esc(f.title)}</h3><p class="smallnote">${esc(f.claim_by||"")} &middot; ${esc(f.claimed_amount||"")} &middot; status: ${esc(f.status||"UNVERIFIED")}</p></div>`).join("");}function renderIndustry(db){const items=db.items||[];return `<p class="smallnote">Headlines aggregated from official company blogs and technology press via RSS. Titles and links only - we do not republish articles. Company-blog items are the company speaking about itself; press items are a journalist's report. Verification happens before any of this becomes a Daily Planet story.</p>`+items.slice(0,40).map(i=>`<div class="stepcard"><span class="badge ${i.source_type==="official-announcement"?"badge-paid":"badge-trial"}">${esc(i.source_type==="official-announcement"?"Company announcement":"Press report")}</span> <strong style="font-size:15.5px"><a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.title)}</a></strong><p class="smallnote">${esc(i.source.label)} &middot; ${esc((i.published||i.first_seen||"").slice(0,10))}</p></div>`).join("")||"<p class='smallnote'>No headlines recorded yet - the feed check runs every 2 hours.</p>";}
function renderGuides(db){return (db.items||[]).map(g=>`<div class="stepcard"><h3 style="font-size:18px">${esc(g.title)}</h3><p class="min">${esc(g.level)} &middot; about ${esc(String(g.minutes))} minutes &middot; original Daily Planet tutorial</p><p style="font-family:var(--sans);font-size:14px;margin-top:6px">${esc(g.summary)}</p><ol>${(g.steps||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>${(g.warnings||[]).length?`<div class="warn">${(g.warnings||[]).map(w=>esc(w)).join(" ")}</div>`:""}</div>`).join("");}
function renderSkills(db){const roles=db.roles||[];return `<p class="smallnote">Role-based learning paths, sequenced by prerequisites, free-first resources linked. Effort figures are labelled estimates. Nothing here claims completion; every path ends in a project you can show.</p>`+roles.map(r=>`<div class="pcard"><h3>${esc(r.role)}</h3><p class="smallnote">${esc(r.why)}</p><div class="stepcard"><ol>${r.path.map(p=>`<li><strong>${esc(p.skill)}</strong> (step ${p.step}${p.prerequisites&&p.prerequisites!=="none"?", needs "+esc(p.prerequisites):""}) &middot; effort ${esc(p.effort)}<br>${esc(p.why_it_matters)}<br><span class="smallnote">Free: ${(p.free_resources||[]).map(u=>{const m=u.match(/^(https?:\/\/[^ )]+)/);return m?`<a href="${esc(m[1])}" target="_blank" rel="noopener">${esc(m[1].replace(/^https?:\/\//,"").slice(0,52))}</a>`:esc(u)}).join(" &middot; ")}</span><br><span class="smallnote">Project: ${esc(p.project)}</span></li>`).join("")}</ol></div></div>`).join("");}
function renderVideos(db){return `<p class="smallnote">Talks and courses from official creator channels, embedded from permitted players - never rehosted. Re-verified before featuring.</p>`+(db.items||[]).map(v=>`<div class="stepcard"><h3 style="font-size:17px">${esc(v.title)}</h3><p class="smallnote">${esc(v.channel)} &middot; ${esc(v.topic)} &middot; ${esc(v.level)} &middot; checked ${esc((v.last_checked||"").slice(0,10))}</p><div style="position:relative;padding-top:56%;margin-top:8px"><iframe src="${esc(v.embed)}" title="${esc(v.title)}" allowfullscreen loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div></div>`).join("");}
const RENDER={skills:renderSkills,videos:renderVideos,models:renderModels,tools:renderTools,companies:renderCompanies,research:renderResearch,jobs:renderJobs,internships:renderInternships,courses:renderCourses,business:renderBusiness,automation:renderAutomation,startups:renderStartups,industry:renderIndustry,guides:renderGuides};
async function renderSection(){
 const key=Q("sec");const def=SECTIONS[key];const box=$("#sec-body");if(!def){box.innerHTML="<p>Unknown section.</p>";return;}
 document.title=def.title+" - Daily Planet News";
 $$(".nav a").forEach(a=>{if(a.getAttribute("href")===`section.html?sec=${key}`)a.classList.add("active");});
 if(key==="breaking"){const b=ARTICLES.filter(a=>a.breaking);box.innerHTML=b.length?b.map((a,i)=>row(a,i+1)).join(""):"<p>No breaking stories in this edition. The ticker on the front page shows the newest stories.</p>";return;}
 try{const db=await getJSON(def.file);box.innerHTML=`<div class="pagehead"><div class="kicker">Section</div><h2 id="cat-title">${esc(def.title)}</h2></div>`+RENDER[key](db);}
 catch(e){box.innerHTML="<p>This desk is still warming up - its feed has not produced data yet.</p>";}
 if(key==="jobs"||key==="internships")wireJobFilter();
}
/* ---------- core boot ---------- */
async function boot(){
 try{DATA=await fetchJSON("data/articles.json");ARTICLES=(DATA.articles||[]).slice().sort((x,y)=>new Date(y.published_at)-new Date(x.published_at));}
 catch(e){console.error(e);return;}
 const stamp=$("#stamp");if(stamp)stamp.textContent="Updated "+dt(DATA.site&&DATA.site.updated_at||DATA.updated_at);
 const page=document.body.dataset.page;
 if(page==="home"){try{DISC=await getJSON("data/tools.json");}catch(e){}renderHome();}
 if(page==="article")renderArticle();
 if(page==="section")renderSection();
 if(page==="archive")renderArchive();
 if(page==="live")renderLive();
 if(page==="search")wireSearch();
 setInterval(()=>{fetchJSON("data/articles.json").then(nd=>{if(JSON.stringify(nd)!==JSON.stringify(DATA)){DATA=nd;ARTICLES=(nd.articles||[]).slice().sort((x,y)=>new Date(y.published_at)-new Date(x.published_at));if(page==="home")renderHome();const st=$("#stamp");if(st)st.textContent="Updated "+dt(nd.site&&nd.site.updated_at||nd.updated_at);}}).catch(()=>{});},300000);
 tick();
}
let DISC=null;
function renderHome(){
 const feat=$("#featured");if(feat){const f=ARTICLES.filter(a=>a.featured);const hero=f[0];const rest=f.slice(1,5);feat.innerHTML=(hero?card(hero,true):"")+'<div class="cardgrid">'+rest.map(a=>card(a)).join("")+"</div>";}
 const lat=$("#latest");if(lat)lat.innerHTML=ARTICLES.slice(0,10).map((a,i)=>row(a,i+1)).join("")||"<p>No stories yet.</p>";
 const tr=$("#trending");if(tr){const t=ARTICLES.slice().sort((x,y)=>(y.trending_score||0)-(x.trending_score||0)).slice(0,6);tr.innerHTML=t.map((a,i)=>row(a,i+1)).join("");}
 const br=$("#ticker-track");if(br){const b=ARTICLES.filter(a=>a.breaking);br.innerHTML=(b.length?b:ARTICLES.slice(0,6)).map(a=>`<a href="${link(a)}">${esc(a.headline)}</a><span class="time">${esc(ago(a.published_at))}</span>`).join("");if(br.innerHTML)br.innerHTML+=br.innerHTML;}
 const desk=$("#aidesk-tools");if(desk&&DISC){const tools=(DISC.items||DISC.tools||[]).slice(0,5);desk.innerHTML=tools.map(t=>`<div class="toolrow"><div class="tname">${esc(t.name)}</div><div class="tdesc">${esc(t.description_source||"")}</div><div class="tmeta">via There's An AI For That &middot; first seen ${esc((t.first_seen||"").slice(0,10))}</div></div>`).join("")||"<p class='foot'>First discovery run pending.</p>";}
}
function renderArticle(){
 const slugQ=Q("slug");const a=ARTICLES.find(x=>x.slug===slugQ);const box=$("#article");
 if(!a){box.innerHTML="<h1>Story not found</h1><p>This story is not in the current edition.</p><p><a href='index.html'>&larr; Back to the front page</a></p>";document.title="Not found - Daily Planet News";return;}
 document.title=a.headline+" - Daily Planet News";
 const md=$('meta[name="description"]');if(md)md.setAttribute("content",a.dek||a.headline);
 const url="https://jiteshoffice1234-star.github.io/daily-planet/article.html?slug="+a.slug;
 const share=`<div class="sharebar"><a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(a.headline)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">Share on X</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">LinkedIn</a><a href="https://wa.me/?text=${encodeURIComponent(a.headline+" "+url)}" target="_blank" rel="noopener">WhatsApp</a><button id="copylink">Copy link</button></div>`;
 box.innerHTML=`<div class="cat">${esc(CATS[a.category]||a.category)}${chips(a)}</div>
 <h1>${esc(a.headline)}</h1><p class="dek">${esc(a.dek||"")}</p>
 ${a.image?`<figure class="article-hero"><img src="${esc(a.image)}" alt="${esc(a.image_alt||a.headline)}"><figcaption>${esc(a.image_alt||"")}${a.image_credit?" &middot; "+esc(a.image_credit):""}</figcaption></figure>`:""}
 <div class="byline">By ${esc(a.author||"Daily Planet News Desk")} &middot; Published ${dt(a.published_at)}${a.updated_at&&a.updated_at!==a.published_at?" &middot; Updated "+dt(a.updated_at):""}${a.verification_status?" &middot; Status: "+esc(a.verification_status):""}</div>
 ${a.sample?'<div class="notice">Sample placeholder story. Daily Planet\'s editorial direction is still being set; this text exists only to demonstrate the layout. It is not reporting.</div>':""}
 <div class="body">${bodyHTML(a.body)}</div>
 ${a.source?`<div class="sourcebox"><strong>Source:</strong> ${a.source.url?`<a href="${esc(a.source.url)}" rel="noopener" target="_blank">${esc(a.source.label)}</a>`:esc(a.source.label)}${a.source.note?" &middot; "+esc(a.source.note):""}</div>`:""}
 ${share}<p><a href="index.html">&larr; Back to the front page</a></p>`;
 const cb=$("#copylink");if(cb)cb.addEventListener("click",()=>{navigator.clipboard&&navigator.clipboard.writeText(url);cb.textContent="Copied";setTimeout(()=>cb.textContent="Copy link",1500);});
 const rel=$("#related");if(rel){const r=ARTICLES.filter(x=>x.slug!==a.slug&&x.category===a.category).slice(0,4);rel.innerHTML=r.map(x=>card(x)).join("");}
 const ld={"@context":"https://schema.org","@type":"NewsArticle",headline:a.headline,description:a.dek||"",datePublished:a.published_at,dateModified:a.updated_at||a.published_at,author:{"@type":"Organization",name:a.author||"Daily Planet News Desk"},publisher:{"@type":"NewsMediaOrganization",name:"Daily Planet News"},isAccessibleForFree:true};
 const s=document.createElement("script");s.type="application/ld+json";s.textContent=JSON.stringify(ld);document.head.appendChild(s);
}
function wireSearch(){const inp=$("#q"),btn=$("#go"),res=$("#results");const run=()=>{const q=(inp.value||"").trim().toLowerCase();if(!q){res.innerHTML="";return;}
 const hits=ARTICLES.filter(a=>(a.headline+" "+(a.dek||"")+" "+(a.tags||[]).join(" ")+" "+(CATS[a.category]||"")).toLowerCase().includes(q));
 res.innerHTML=hits.length?hits.map((a,i)=>row(a,i+1)).join(""):"<p>No stories matched. Try a broader term.</p>";};
 btn.addEventListener("click",run);inp.addEventListener("keydown",e=>{if(e.key==="Enter")run();});const pre=Q("q");if(pre){inp.value=pre;run();}}
async function renderArchive(){
 const box=$("#archive-body");
 let idx=null;try{idx=await getJSON("data/archive-index.json");}catch(e){}
 if(!idx||!(idx.months||[]).length){box.innerHTML="<p class='smallnote'>The historical archive fills up from the daily digest job; the first monthly snapshot appears after its first run.</p>";return;}
 box.innerHTML=idx.months.map(m=>`<div class="section"><div class="section-title">${esc(m.month)}</div><div class="rowlist">${(m.files||[]).map(f=>`<a class="row" href="archives/${esc(m.month)}/${esc(f)}" target="_blank"><div class="num">&bull;</div><div><h4 style="font-size:15px">${esc(f)}</h4></div></a>`).join("")}</div></div>`).join("");
}
async function renderLive(){const box=$("#livebox");let lb=null;try{lb=await getJSON("data/liveblog.json");}catch(e){}
 if(!lb||!lb.active){box.innerHTML='<p style="font-family:var(--sans);font-size:14px">No live coverage is running right now. When a story breaks that the desk can verify continuously, this page becomes a timestamped feed: newest first, unconfirmed items labelled as unconfirmed.</p>';return;}
 box.innerHTML=`<div class="notice" style="background:#e5f5ea;border-color:#116b33;color:#116b33">LIVE: ${esc(lb.story)} &middot; updates verified as they land</div>`+(lb.events||[]).slice().reverse().map(e=>`<div class="stepcard"><p class="smallnote">${esc(dt(e.at))}${e.unconfirmed?' &middot; <strong>unconfirmed</strong>':""}</p><p style="margin-top:4px">${esc(e.text)}</p></div>`).join("");}
function tick(){const el=$("#today");if(el)el.textContent=d(new Date().toISOString());const y=$("#year");if(y)y.textContent=new Date().getUTCFullYear();}
document.addEventListener("DOMContentLoaded",boot);
