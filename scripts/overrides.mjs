// Loads and checks data/overrides.json, the hand-made corrections that survive every re-clean and refresh.
import fs from 'fs';import {SUBJECTS,TYPES} from './subjects.mjs';
const FIX={title:v=>typeof v==="string"&&v.trim()!=="",year:v=>Number.isInteger(v)&&v>=1500&&v<=new Date().getFullYear()+1,
 type:v=>TYPES.some(t=>t[0]===v),subject:v=>SUBJECTS.some(s=>s[0]===v),link:v=>/^https?:\/\/\S+$/.test(v),free:v=>v===false||/^https?:\/\/\S+$/.test(v)};
const HELP={title:"some text",year:"a year such as 1998, without quotes",type:"one of: "+TYPES.map(t=>t[0]).join(", "),subject:"one of: "+SUBJECTS.map(s=>s[0]).join(", "),link:"a full web address",free:"a full web address, or false if there is no free copy"};
export function check(o){const bad=[];
 if(!o||typeof o!=="object"||Array.isArray(o))return["The file must be a list of record numbers inside { }"];
 for(const[id,e]of Object.entries(o)){const say=m=>bad.push(`${id}: ${m}`);
  if(!/^W\d+$/.test(id))say('the record number should look like "W2592437270"');
  if(!e||typeof e!=="object"||Array.isArray(e)){say("needs a decision or a fix inside { }");continue;}
  for(const k of Object.keys(e))if(!["decision","fix","reason"].includes(k))say(`"${k}" is not recognised; use decision, fix and reason`);
  if(typeof e.reason!=="string"||!e.reason.trim())say("needs a reason");
  if(!("decision"in e)&&!("fix"in e))say("needs a decision or a fix");
  if("decision"in e&&!["kept","removed"].includes(e.decision))say('decision must be "kept" or "removed"');
  if("fix"in e){const f=e.fix;if(!f||typeof f!=="object"||Array.isArray(f)||!Object.keys(f).length)say("fix must list what to change");
   else{if(e.decision==="removed")say("a removed record cannot also have a fix");
    for(const[k,v]of Object.entries(f))if(!Object.hasOwn(FIX,k))say(`cannot fix "${k}"; use ${Object.keys(FIX).join(", ")}`);else if(!FIX[k](v))say(`${k} must be ${HELP[k]}`);}}}
 return bad;}
export function loadOverrides(){let o;const stop=m=>{console.error("\ndata/overrides.json has a problem, so nothing was changed.\n"+m+"\n");process.exit(1)};
 try{o=JSON.parse(fs.readFileSync(new URL("../data/overrides.json",import.meta.url),"utf8").replace(/^\uFEFF/,""))}catch(e){stop("  It is not valid JSON (often a missing or extra comma or quote): "+e.message)}
 const bad=check(o);if(bad.length)stop(bad.map(b=>"  "+b).join("\n"));return o;}
