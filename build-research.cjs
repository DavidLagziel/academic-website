// Run from the repository root: npm install --no-save --no-package-lock jsdom@26.1.0 && node build-research.cjs
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const origin = 'https://www.dlagziel.com';
const source = fs.readFileSync('index.html', 'utf8');
const papers = JSON.parse(fs.readFileSync('paper-abstracts.json', 'utf8'));
const dom = new JSDOM(source,{url:origin+'/',runScripts:'dangerously',beforeParse(w){w.scrollTo=()=>{};}});
const d = dom.window.document;
const rows = JSON.parse(d.getElementById('research-data').textContent);
const changes = new Set();
const read = (sel) => d.querySelector(sel);
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const write = (path, data) => {fs.writeFileSync(path, data);changes.add(origin+'/'+path);};
const listPaths=[['publications','publications.html','Publications'],['working-papers','working-papers.html','Working Papers']];
for(const [view,path,title] of listPaths){
  const clone = d.documentElement.cloneNode(true);
  clone.querySelector('body').dataset.defaultView=view;
  clone.querySelector('title').textContent=title+' | David Lagziel';
  clone.querySelector('link[rel="canonical"]').href=origin+'/'+path;
  clone.querySelector('meta[name="description"]').content=title+' by David Lagziel in economic theory, game theory, information economics, and political economy.';
  clone.querySelectorAll('main > section').forEach(s => {s.hidden=s.id!==view;});
  clone.querySelectorAll('.top a[href^="#"]').forEach(a=>a.setAttribute('href','./'+a.getAttribute('href')));
  clone.querySelectorAll('nav a').forEach(a=>{
    if(a.getAttribute('href')==='./'+path)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  // Show the native HTML lists immediately; expose JavaScript controls after initialization.
  clone.querySelectorAll('.research-search,.paper-disclosure').forEach(n=>n.hidden=true);
  write(path,'<!doctype html>\n'+clone.outerHTML+'\n');
}
const header = read('.top').cloneNode(true);
for(const a of header.querySelectorAll('a')){
  const href=a.getAttribute('href');
  a.setAttribute('href',href.startsWith('#')?'../'+href:href.replace(/^\.\//,'../'));
  if(a.getAttribute('href')==='../working-papers.html')a.setAttribute('aria-current','true');
  else a.removeAttribute('aria-current');
}
const footer=read('footer').outerHTML;
const css=read('style').textContent;
const icon=read('link[rel="icon"]').outerHTML;
for(const row of rows.filter(p=>p[0]==='w')){
  const [,,title,, ,pdfLink,field,topics,summary]=row;
  const slug = pdfLink.match(/^\.\/files\/([a-z0-9-]+)\.pdf$/)?.[1];
  if(!slug || !papers[slug])throw Error('Missing scholarly record for '+title);
  const {authors,abstract,date}=papers[slug];
  const pdf=slug+'.pdf';
  if(!fs.existsSync('files/'+pdf))throw Error('Missing PDF: '+pdf);
  const url=origin+'/files/'+slug+'.html';
  const entry=[...d.querySelectorAll('#working-list .entry')].find(a=>a.querySelector('h3').textContent===title);
  const archives=[...entry.querySelectorAll('.paper-actions a')].filter(a=>['arXiv','SSRN'].includes(a.textContent)).map(a=>a.outerHTML).join(' ');
  const authorTags=authors.map(a=>'<meta name="citation_author" content="'+esc(a)+'">').join('\n');
  const dateLabel=new Intl.DateTimeFormat('en',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}).format(new Date(date));
  write('files/'+slug+'.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | David Lagziel</title>
<link rel="canonical" href="${url}">
<meta name="description" content="${esc(summary)}">
<meta name="citation_title" content="${esc(title)}">
${authorTags}
<meta name="citation_publication_date" content="${date.replaceAll('-','/')}">
<meta name="citation_pdf_url" content="${origin}/files/${pdf}">
${icon}
<style>${css}
.paper-page{max-width:53rem}.paper-page h1{font-size:clamp(2rem,5vw,3.25rem)}.paper-page .paper-keywords{font-size:.92rem;color:var(--muted)}.paper-page .full-abstract{max-width:68ch}
</style></head>
<body><a class="skip" href="#content">Skip to content</a>${header.outerHTML}
<main id="content" class="wrap section paper-page">
<p class="eyebrow">Working paper</p>
<article><h1>${esc(title)}</h1><p class="muted">${esc(authors.join(' · '))}</p>
<p class="muted">Version date: <time datetime="${date}">${dateLabel}</time></p>
<div class="actions links"><a class="button primary" href="./${pdf}">Read paper (PDF)</a> ${archives}</div>
<section class="full-abstract" aria-labelledby="abstract-heading"><h2 id="abstract-heading">Abstract</h2><p>${esc(abstract)}</p></section>
<p class="paper-keywords">${esc([field,...topics].join(' · '))}</p>
</article><p><a href="../working-papers.html">All working papers</a></p></main>
${footer}</body></html>
`);
}
const old = fs.readFileSync('sitemap.xml','utf8');
const urls = new Set([...old.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
for(const url of changes)urls.add(url);
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].sort().map(u=>'  <url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
