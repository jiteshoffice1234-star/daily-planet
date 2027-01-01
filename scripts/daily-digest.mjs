import fs from "node:fs/promises";
const NOW=new Date().toISOString(); const day=NOW.slice(0,10); const month=NOW.slice(0,7);
await fs.mkdir("archives/"+month,{recursive:true});
for(const f of ["tools","models","jobs","internships","courses","industry","research","automation","funding","companies"]){
  try{ const db=JSON.parse(await fs.readFile("data/"+f+".json","utf8"));
    await fs.writeFile("archives/"+month+"/"+f+"-"+day+".json",JSON.stringify(db,null,2)+"\n");
  }catch(e){}
}
let md="# Daily Planet daily digest - "+day+"\n\nAutomated pre-digest for editorial review. No story is published from this file without human review.\n\n";
try{ const ind=JSON.parse(await fs.readFile("data/industry.json","utf8"));
  md+="## Industry items in the queue ("+(ind.items||[]).length+")\n\n"+(ind.items||[]).slice(0,15).map(i=>"- ["+i.title+"]("+i.url+") - "+i.source.label+" ("+i.source_type+")").join("\n")+"\n\n";
}catch(e){}
try{ const j=JSON.parse(await fs.readFile("data/jobs.json","utf8"));
  md+="## Fresh AI jobs ("+(j.items||[]).length+" in database)\n\n"+(j.items||[]).slice(0,10).map(i=>"- "+i.title+" - "+i.company+" - "+i.location).join("\n")+"\n\n";
}catch(e){}
await fs.writeFile("drafts/daily-digest-"+day+".md",md);
try{
  const fs2=await import("node:fs");const root="archives";
  const months=(await fs.readdir(root)).filter(d=>/\d{4}-\d{2}/.test(d)).sort().reverse();
  const out={months:[]};
  for(const m of months.slice(0,12)){out.months.push({month:m,files:(await fs.readdir(root+"/"+m)).filter(f=>f.endsWith(".json")).sort()});}
  await fs.writeFile("data/archive-index.json",JSON.stringify(out,null,2)+"\n");
}catch(e){console.log("archive-index failed:",e.message);}
console.log("digest written for",day);
