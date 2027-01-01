import fs from "node:fs/promises";
const esc=s=>String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const base="https://jiteshoffice1234-star.github.io/daily-planet/";
const art=JSON.parse(await fs.readFile("data/articles.json","utf8"));
const items=(art.articles||[]).filter(a=>!a.sample).slice(0,20).map(a=>`
  <item><title>${esc(a.headline)}</title><link>${base}article.html?slug=${a.slug}</link><guid>${base}article.html?slug=${a.slug}</guid>
  <pubDate>${new Date(a.published_at).toUTCString()}</pubDate><description>${esc(a.dek)}</description>
  <category>${esc(a.category)}</category></item>`).join("");
const xml=`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Daily Planet News</title><link>${base}</link><description>Independent AI intelligence and news publication</description><language>en</language>${items}</channel></rss>`;
await fs.writeFile("rss.xml",xml); console.log("rss.xml written,", (art.articles||[]).length, "articles in edition");
