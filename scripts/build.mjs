// Builds the static site into site/. No dependencies: node scripts/build.mjs
import fs from 'fs';import crypto from 'crypto';import zlib from 'zlib';import {norm,abs} from './clean.mjs';import {SUBJECTS,TYPES,subjectOf} from './subjects.mjs';
const R=new URL("../",import.meta.url),out=new URL("site/",R),NAME="Guyana Research Index",HOME="/guyana-research-index/";
const day=f=>JSON.parse(fs.readFileSync(new URL("data/"+f,R),"utf8")).collected,WHEN=day("works-meta.json");
if(day("summary.json")>WHEN){console.error(`The records on this computer are from ${WHEN}, older than the live site (${day("summary.json")}). Run node scripts/refresh.mjs first. The site was not changed.`);process.exit(1)}
const COLLECTED=new Date(WHEN).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
const FORM=(()=>{let f;try{f=JSON.parse(fs.readFileSync(new URL("site.config.json",R),"utf8").replace(/^\uFEFF/,"")).reportForm||""}catch(e){console.error("site.config.json is missing or is not valid JSON: "+e.message);process.exit(1)}
 if(f&&!(/^https:\/\/\S+$/.test(f)&&f.includes("RECORDID"))){console.error("reportForm in site.config.json must be the full https address from the setup script, including RECORDID. The site was not changed.");process.exit(1)}return f})();
// Same rule as reportUrl in src/app.js
const reportUrl=r=>FORM.replaceAll("RECORDTITLE",()=>encodeURIComponent([...r.title].slice(0,150).join(""))).replaceAll("RECORDID",r.oa);
const W=JSON.parse(fs.readFileSync(new URL("data/kept.json",R)));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TM={article:"article",review:"article","data-paper":"article",preprint:"article",letter:"article",editorial:"article",dissertation:"thesis",book:"book","book-chapter":"chapter",report:"report","book-review":"review","conference-paper":"conference","conference-abstract":"conference",dataset:"dataset","reference-entry":"reference"};
const ti=k=>TYPES.findIndex(t=>t[0]===k),si=k=>SUBJECTS.findIndex(s=>s[0]===k);
const http=u=>/^https?:\/\//i.test(u||"")?u:"";const DOI="https://doi.org/";
const recs=W.map(w=>{const fix=w._fix||{};let title=w.title.replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();if(title.length>300)title=title.slice(0,297).replace(/\s\S*$/,"")+"…";
 const link=http(fix.link)||http(w.doi)||http(w.best_oa_location?.landing_page_url)||http(w.open_access.oa_url);const free="free"in fix?http(fix.free):w.open_access.is_oa?http(w.open_access.oa_url):"";
 return{title,year:w.publication_year||0,type:ti(fix.type||TM[w.type]||"other"),subj:si(fix.subject||subjectOf(w)),oa:w.id.replace("https://openalex.org/",""),link,free,w};})
 .sort((a,b)=>b.year-a.year||(a.title<b.title?-1:1));
// Row: title, year, type, subject, OpenAlex id, link ("" = OpenAlex only), free copy (0 none, 1 same as link, or address)
const short=u=>u.startsWith(DOI)?"~"+u.slice(DOI.length):u;
const rows=recs.map(r=>[r.title,r.year,r.type,r.subj,r.oa,short(r.link),!r.free?0:r.free===r.link?1:short(r.free)]);
// Deeper search: sorted unique words only, never readable abstract text
const STOP=new Set("the and for with was were are this that from have has had not but which their these those into been also its between than more most other such both can may our they them there using used use who during within through over under after before being about while where when all one two three however results study paper based among per each some any only very found show shows shown guyana".split(" "));
const words=recs.map(r=>{const t=new Set(norm(r.title).split(" "));return[...new Set(norm(abs(r.w)).replace(/\./g," ").split(" "))].filter(x=>x.length>2&&!STOP.has(x)&&!t.has(x)&&!/^\d/.test(x)).sort().join(" ")});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(new URL("subjects/",out),{recursive:true});
const put=(f,s)=>fs.writeFileSync(new URL(f,out),s);const js=o=>JSON.stringify(o).replace(/\u2028|\u2029/g," ").replace(/</g,"\\u003c");
// Both files carry the same version, so a browser never pairs new records with old abstract words
const V=crypto.createHash("sha256").update(JSON.stringify([rows,words])).digest("hex").slice(0,10);
put("records.js",`window.FINDER=${js({v:V,types:TYPES.map(t=>t[1]),typeKeys:TYPES.map(t=>t[0]),subjects:SUBJECTS.map(s=>s[1]),subjectKeys:SUBJECTS.map(s=>s[0]),report:FORM,rows})};`);
put("abstract-words.js",`window.FINDER_WORDS=${js({v:V,words})};`);
for(const f of ["style.css","app.js"])fs.copyFileSync(new URL("src/"+f,R),new URL(f,out));
const n=x=>x.toLocaleString("en-GB"),total=recs.length,nFree=recs.filter(r=>r.free).length,nAbs=words.filter(Boolean).length;
const page=({title,desc,body,up="",cur="",scripts="",head=""})=>`<!doctype html>
<html lang="en-GY"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#114b3c">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23114b3c' d='M0 0h16v16H0z'/%3E%3Cpath fill='%23fff' d='M3 4h10v2H3zm0 3.5h10v2H3z'/%3E%3Cpath fill='%23f2c14e' d='M3 11h10v2H3z'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${up}style.css">${head}</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar"><div class="wrap"><a class="name" href="${up}index.html">${NAME}</a><nav aria-label="Main">${[["index.html","Search"],["subjects/index.html","Subjects"],["about.html","About"]].map(([h,t])=>`<a href="${up}${h}"${cur===t?' aria-current="page"':""}>${t}</a>`).join("")}</nav></div></header>
${body}
<footer><div class="wrap"><p>Records come from <a href="https://openalex.org">OpenAlex</a>, collected ${COLLECTED}. This site links to research and does not host it.</p></div></footer>
${scripts}</body></html>
`;
const opt=(a,all)=>`<option value="">${all}</option>`+a.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join("");
const counts=SUBJECTS.map((_,i)=>recs.filter(r=>r.subj===i).length);
const list=SUBJECTS.map((s,i)=>[...s,counts[i]]).filter(s=>s[2]);
put("index.html",page({title:NAME,desc:`Search ${n(total)} articles, theses, books and reports about Guyana.`,cur:"Search",scripts:`<script src="app.js" onerror="document.getElementById('loading').hidden=false"></script>`,head:`<link rel="preload" href="records.js" as="script">`,body:`
<main id="main"><section class="find"><div class="wrap">
<h1>Find research about Guyana</h1>
<p class="lede">Search ${n(total)} articles, theses, books and reports, from the 1600s to today.</p>
<form id="form" role="search"><label for="q">Words in the title</label>
<div class="field"><input id="q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="mangrove, sugar"><button type="submit">Search</button></div>
<label class="check"><input type="checkbox" id="deep"> <span>Also search abstracts <small>(downloads about __DEEP__ MB once)</small></span></label></form>
<div class="loading" id="loading" hidden><p id="loading-text" role="status">The search did not load.</p><p><button type="button" id="retry" onclick="location.reload()">Try again</button><a href="subjects/index.html">Browse by subject</a></p></div>
<div class="years" id="years" hidden><button type="button" class="skip" id="to-results" hidden>Skip to results</button><p id="years-label">Choose a decade</p><div class="slats" id="slats" role="group" aria-labelledby="years-label"></div></div>
</div></section>
<noscript><div class="wrap"><p class="note">Search needs JavaScript. You can still <a href="subjects/index.html">browse every record by subject</a>.</p></div></noscript>
<div class="wrap cols" id="app" hidden>
<details class="filters" id="filters"><summary>Filters <span id="fcount"></span></summary><div>
<label for="subject">Subject</label><select id="subject">${opt(list,"All subjects")}</select>
<label for="type">Type</label><select id="type">${opt(TYPES,"All types")}</select>
<fieldset><legend>Years</legend><label for="from">From</label><input id="from" type="number" inputmode="numeric" min="1600" max="2100"><label for="to">To</label><input id="to" type="number" inputmode="numeric" min="1600" max="2100"></fieldset>
<label class="check"><input type="checkbox" id="free"> <span>Listed as free to read</span></label>
<button type="button" id="clear">Clear filters</button></div></details>
<section aria-label="Results"><div class="top"><p id="status" role="status" tabindex="-1"></p><div><label for="sort">Sort by</label><select id="sort"><option value="best">Best match</option><option value="new">Newest</option><option value="old">Oldest</option></select></div></div>
<ol id="results" class="records"></ol><button type="button" id="more" hidden></button></section></div></main>`}));
put("subjects/index.html",page({title:`Subjects | ${NAME}`,desc:"Browse research about Guyana by subject.",up:"../",cur:"Subjects",body:`
<main id="main" class="wrap text"><h1>Browse by subject</h1><p>Subjects are assigned automatically, so some records will be in an unexpected place.</p>
<ul class="subjects">${list.map(s=>`<li><a href="${s[0]}.html">${esc(s[1])}</a> <span>${n(s[2])}</span></li>`).join("")}</ul></main>`}));
const item=r=>{const h=r.link||"https://openalex.org/"+r.oa;return`<li><a class="t" href="${esc(h)}">${esc(r.title)}</a><p><span>${r.year||"Year unknown"}</span><span>${TYPES[r.type][1]}</span>${r.free?`<a class="free" href="${esc(r.free)}">Listed as free</a>`:""}${r.link?`<a href="https://openalex.org/${r.oa}">OpenAlex record</a>`:""}${FORM?`<a href="${esc(reportUrl(r))}" target="_blank" rel="noopener nofollow" aria-label="Report a mistake: ${esc(r.title)}">Report a mistake</a>`:""}</p></li>`};
for(const s of list){const i=si(s[0]),m=new Map();for(const r of recs.filter(r=>r.subj===i)){const d=r.year?Math.floor(r.year/10)*10+"s":"Year unknown";(m.get(d)||m.set(d,[]).get(d)).push(r)}
 put(`subjects/${s[0]}.html`,page({title:`${s[1]} | ${NAME}`,desc:`${n(s[2])} research records about Guyana: ${s[1]}.`,up:"../",cur:"Subjects",body:`
<main id="main" class="wrap text"><p class="back"><a href="index.html">All subjects</a></p><h1>${esc(s[1])}</h1><p>${n(s[2])} ${s[2]===1?"record":"records"}, newest first. <a href="../index.html#subject=${s[0]}">Search within this subject</a></p>
<nav class="jump" aria-label="Decades">${[...m.keys()].map(d=>`<a href="#d${d.replace(/\W/g,"")}">${d}</a>`).join("")}</nav>
${[...m].map(([d,a])=>`<h2 id="d${d.replace(/\W/g,"")}">${d}</h2><ol class="records">${a.map(item).join("")}</ol>`).join("\n")}</main>`}));}
// GitHub Pages shows this for any missing address, at any depth, so its links start from the site's own folder
put("404.html",page({title:`Page not found | ${NAME}`,desc:"This page does not exist.",up:HOME,body:`
<main id="main" class="wrap text"><h1>Page not found</h1><p>The address may be mistyped, or the page may have moved. <a href="${HOME}index.html">Search the records</a> or <a href="${HOME}subjects/index.html">browse by subject</a>.</p></main>`}));
put("about.html",page({title:`About | ${NAME}`,desc:"Where the records come from and what is missing.",cur:"About",body:`
<main id="main" class="wrap text"><h1>About the finder</h1>
<p>Research about Guyana is spread across journals, universities and archives around the world. This site puts ${n(total)} records in one place so you can see what exists and go to the source.</p>
<h2>Where the records come from</h2><p>All of them come from OpenAlex, a free index of research. They were collected on ${COLLECTED} by looking in titles for Guyana, Guyanese, British Guiana, and places such as Berbice, Demerara, Essequibo, the Rupununi and Jonestown. Duplicates and records about French Guiana and other places were removed.</p>
<h2>What to expect</h2><ul><li>A few records may still be about somewhere else. In a check of 200 in December 2026, 195 were clearly about Guyana.</li><li>${n(nFree)} records are listed as free to read. Some of those links may be out of date or blocked.</li><li>Only ${n(nAbs)} records have an abstract, so searching abstracts will not reach the rest.</li><li>Older records may use colonial names or language that is offensive today. Titles are shown as published.</li></ul>
<h2>What is missing</h2><p>Work with none of these names in its title is not here. Many University of Guyana theses and papers are also missing. You can look through them on the <a href="https://researchandinnovation.uog.edu.gy/category/research-post/">university's research site</a>.</p>
${FORM?`<h2>Found a mistake?</h2><p>Choose “Report a mistake” under any record. It opens a short form on Google with the record already filled in. You do not need to give your name or email. A person reads each report before anything changes.</p>
`:""}<h2>How search works</h2><p>Search runs on your own device, and this site does not record what you type. A result must match every word you enter. Common spellings such as Makushi and Macushi are treated as the same word.</p></main>`}));
const gz=f=>zlib.gzipSync(fs.readFileSync(new URL(f,out))).length;const deep=(gz("abstract-words.js")/1e6).toFixed(1);
put("index.html",fs.readFileSync(new URL("index.html",out),"utf8").replace("__DEEP__",deep));
const kb=f=>Math.round(gz(f)/1024);console.log("records",total,"| first load gz KB",["index.html","style.css","app.js","records.js"].map(f=>f+" "+kb(f)).join(", "),"= total",["index.html","style.css","app.js","records.js"].reduce((a,f)=>a+kb(f),0),"| abstracts",deep,"MB");
console.log(FORM?"\"Report a mistake\" links: on":"\"Report a mistake\" links: OFF. Add the form address to site.config.json to turn them on.");console.log(list.map(s=>s[2]+" "+s[1]).join("\n"));console.log("sum",counts.reduce((a,b)=>a+b),"| largest subject page gz KB",Math.max(...list.map(s=>kb(`subjects/${s[0]}.html`))));
