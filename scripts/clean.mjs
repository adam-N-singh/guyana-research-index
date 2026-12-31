// Cleans works.json into kept / held / removed. Every removed or held record carries a reason.
import fs from 'fs';import {loadOverrides} from './overrides.mjs';
const dir=new URL("../data/",import.meta.url); const rd=f=>JSON.parse(fs.readFileSync(new URL(f,dir)));
export const norm=s=>(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/<[^>]+>/g," ").replace(/&[a-z]+;/g," ").replace(/[^a-z0-9. ]/g," ").replace(/\s+/g," ").trim();
export const abs=w=>{const a=[];for(const[k,v]of Object.entries(w.abstract_inverted_index||{}))for(const i of v)a[i]=k;return a.filter(Boolean).join(" ")};
// Phrases containing "Guyana" that do not mean the country
const NOT=[["French Guiana",/(french|franzosisch\w*|franse?|gallica) guyanas?\w*|guyana s? ?(francaise|francesa|franceza|francese|gallica|fr\b)|guyane( francaise)?/g],
["Venezuelan Guayana",/venezuelan guyana|guyana (venezolana|region of venezuela)|ciudad guyana|santo tome de guyana/g],
["Suriname (Dutch Guiana)",/(dutch|netherlands|hollandisch\w*|nederlands\w*) guyana/g],
["Brazilian Guiana",/brazilian guyana|guyana bra[sz]ileira/g],
["Guiana Shield geology or ecology",/(central |western |eastern |southern |northern )?guyana (shield|craton|highlands?|plateau|domain|massif|massiv|block)|(escudo|escudo de|planalto das?) guyanas?/g],
["Species or timber name",/guyana (dolphins?|teak|chestnut)/g]];
const HAS=/guyan|(british|britsch|britisch) (guiana|guyana)|guiana (inglesa|britanica)/;
const PLACE=/georgetown|berbice|essequibo|demerara|rupununi|kaieteur|potaro|mazaruni|cuyuni|corentyne|pomeroon|bartica|lethem|iwokrama|guyanese|british guiana|kanuku|pakaraima|barima|mahaica|linden|co.?operative republic/;
const FG=/kourou|cayenne|maroni|sinnamary|nouragues|saint laurent|petit saut|larivot|french department of guyana|csg\b|ariane|mitaraka|oyapock/;
const strip=t=>{let why=null;for(const[n,r]of NOT){const u=t.replace(r," ");if(u!==t)why??=n;t=u}return[t,why]};
const GENERIC=/^(the )?(british )?(guyana|guiana)( guy)?( (the )?co ?operative republic( of)?( guyana)?)?( cooperative republic of)?( statistical appendix| selected issues| suriname| overview| introduction| country profile)?[ .0-9]*$/;
const OV=loadOverrides(),ovOf=w=>OV[w.id.replace("https://openalex.org/","")];
function judge(w){const o=ovOf(w);if(o)return[o.decision||"kept",o.reason];const t=norm(w.title),a=norm(abs(w));
 if(!(w.title||"").trim())return["removed","No title"];
 if(/[\u0400-\u04ff\u0590-\u06ff\u3040-\u9fff\uac00-\ud7af]/.test(w.title)&&!HAS.test(t))return /Гайан|Гвиан|圭亚那|蓋亞那|ガイアナ|가이아나/.test(w.title)||HAS.test(strip(a)[0])?["kept","non-Latin title"]:["removed","Not Guyana: other"];
 if(["paratext","peer-review","erratum","supplementary-materials"].includes(w.type))return["removed","Not a research work"];
 if(/^occurrence download|^gnss data/.test(t))return["removed","Automatic data export"];
 if(/ in annonaceae flora of/.test(t)||/^[\d. ]+\w.* annonaceae flora of/.test(t)||/^(fig|figs|figure|figures|plate) ?\d/.test(t))return["removed","Fragment of a larger work"];
 const[ts,why]=strip(t),[as]=strip(a); const absCountry=PLACE.test(a)||HAS.test(as);
 if(!HAS.test(ts)){ if(why!=="French Guiana"&&absCountry&&PLACE.test(a))return["kept","rescued by abstract"]; return["removed","Not Guyana: "+(why||"other")];}
 if(FG.test(t)&&!PLACE.test(t)&&!/suriname|guyanas/.test(t))return["removed","Not Guyana: French Guiana"];
 if(a&&!HAS.test(as)&&!PLACE.test(a)&&/french gu[iy]ana|guyane|cayenne/.test(a))return["removed","Not Guyana: French Guiana"];
 if(GENERIC.test(t.replace(/\./g," ").replace(/\s+/g," ").trim()))return["held","Title too generic without its book or series"];
 return["kept",""];}
if(process.argv[1].endsWith("clean.mjs")){
 const W=rd("works.json"),out={kept:[],held:[],removed:[]};
 for(const w of W){const[b,r]=judge(w),fix=ovOf(w)?.fix;out[b].push({...w,...(fix?.title&&{title:fix.title}),...(fix?.year&&{publication_year:fix.year}),...(fix&&{_fix:fix}),_why:r});}
 const key=w=>norm(w.title).replace(/\./g,"").trim()||(w.title||"").trim().toLowerCase();
 const isSerial=w=>/report|review|survey|budget|statistic|bulletin|consultation/.test(norm(w.title));
 const same=(c,w)=>!isSerial(w)||Math.abs((c.publication_year||0)-(w.publication_year||0))<=1;
 // Duplicates of a record removed or fixed by hand go too, or the uncorrected copy would take its place
 const gone=new Map();for(const w of W)if(ovOf(w)?.decision==="removed"||ovOf(w)?.fix)(gone.get(key(w))||gone.set(key(w),[]).get(key(w))).push(w);
 out.kept=out.kept.filter(w=>{const g=!ovOf(w)&&gone.get(key(w))?.find(c=>same(c,w));if(g)out.removed.push({...w,_why:"Duplicate of a record corrected by hand"});return !g;});
 const G=new Map();for(const w of out.kept){const k=key(w);(G.get(k)||G.set(k,[]).get(k)).push(w);}
 const score=w=>(w.open_access.is_oa?4:0)+(w.abstract_inverted_index?2:0)+(w.doi?1:0); const kept=[];
 for(const g of G.values()){g.sort((a,b)=>!!ovOf(b)-!!ovOf(a)||score(b)-score(a)||(b.cited_by_count-a.cited_by_count));const chosen=[];
  for(const w of g){
   const m=ovOf(w)?.decision==="kept"?null:chosen.find(c=>same(c,w));
   if(m){(m._copies??=[]).push(w.id);out.removed.push({...w,_why:"Duplicate"});}else chosen.push(w);}kept.push(...chosen);}
 out.kept=kept;for(const k in out)fs.writeFileSync(new URL(k+".json",dir),JSON.stringify(out[k]));
 const c=a=>Object.entries(a.reduce((m,w)=>(m[w._why||"ok"]=(m[w._why||"ok"]||0)+1,m),{})).sort((x,y)=>y[1]-x[1]).map(x=>x.join(": ")).join("\n    ");
 console.log("total",W.length,"= kept",kept.length,"+ held",out.held.length,"+ removed",out.removed.length,"(sum",kept.length+out.held.length+out.removed.length+")");
 const ids=new Set(W.map(w=>w.id.replace("https://openalex.org/",""))),lost=Object.keys(OV).filter(i=>!ids.has(i));
 console.log("  corrections by hand:",Object.keys(OV).length-lost.length,"applied"+(lost.length?`; ${lost.length} no longer in the data: ${lost.join(", ")}`:""));
 console.log("  removed:\n   ",c(out.removed),"\n  held:\n   ",c(out.held),"\n  kept:\n   ",c(kept));}
