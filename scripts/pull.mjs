// Downloads every record with Guyana, Guyanese, British Guiana or a distinctly Guyanese place in the title into data/works.json.
// Uses OPENALEX_KEY if it is set. Stops without changing anything if the download is incomplete.
import fs from 'fs';

const DATA = new URL("../data/", import.meta.url);
const KEY = (process.env.OPENALEX_KEY || "").trim();
const SIZE = 200;
const FIELDS = "id,title,publication_year,type,open_access,best_oa_location,primary_topic,abstract_inverted_index,doi,cited_by_count,language";
// Places left out because most matches are about something else: Lethem (the novelist), Leguan (German for iguana),
// Cuyuni (mostly Venezuela), Barima (mostly Ghana), Georgetown and Linden (many other towns)
const ALSO = ['"british guiana"', '"british guayana"', '"britisch guiana"', '"guyane anglaise"', '"guiana inglesa"', '"guayana inglesa"', '"guayana esequiba"',
  "guyanese", "berbice", "demerara", "demerary", "essequibo", "esequibo", "essequebo", "rupununi", "iwokrama", "kaieteur", "pakaraima", "kanuku", "konashen",
  "corentyne", "courantyne", "mazaruni", "potaro", "pomeroon", "mahaica", "mahaicony", "mabaruma", "bartica", "jonestown"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
class Stop extends Error {}
let left = null; // today's remaining OpenAlex allowance, in US dollars

async function page(filter, p) {
  let last;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await sleep(1000 * 2 ** attempt);
    try {
      const query = new URLSearchParams({filter, "per-page": SIZE, page: p, select: FIELDS, sort: "publication_date:desc"});
      // The key goes in a header, so it never appears in an address or a log
      const r = await fetch("https://api.openalex.org/works?" + query, {headers: KEY ? {authorization: "Bearer " + KEY} : {}, signal: AbortSignal.timeout(60000)});
      left = r.headers.get("x-ratelimit-remaining-usd") ?? left;
      if (r.status === 401 || r.status === 403) throw new Stop("OpenAlex refused the key. Check that OPENALEX_KEY is correct and has been activated.");
      if (r.status === 429 && left !== null && Number(left) < 0.001) throw new Stop("Today's free OpenAlex allowance is used up. Try again tomorrow" + (KEY ? "." : ", or set OPENALEX_KEY."));
      if (!r.ok) throw new Error("OpenAlex answered " + r.status);
      const d = await r.json();
      if (!Array.isArray(d.results) || !Number.isInteger(d.meta?.count)) throw new Error("OpenAlex sent an unexpected answer");
      return d;
    } catch (e) {
      if (e instanceof Stop) throw e;
      last = e;
    }
  }
  throw new Stop(`Page ${p} failed 5 times: ${last.message}`);
}

async function all(filter) {
  const first = await page(filter, 1), count = first.meta.count;
  if (count > 10000) throw new Stop(`${count} records match ${filter}, more than the 10,000 this download can page through.`);
  const got = new Map(first.results.map(w => [w.id, w])), todo = [];
  for (let i = 2; i <= Math.ceil(count / SIZE); i++) todo.push(i);
  await Promise.all(Array.from({length: 4}, async () => {
    while (todo.length) for (const w of (await page(filter, todo.shift())).results) got.set(w.id, w);
  }));
  console.log(`  ${filter}: ${got.size} of ${count}`);
  if (got.size < count * 0.99) throw new Stop(`Only ${got.size} of ${count} records arrived for ${filter}.`);
  return got;
}

try {
  if (process.env.GITHUB_ACTIONS && !KEY) throw new Stop("There is no OpenAlex key. In this project's Settings, open Secrets and variables, then Actions, and add it as OPENALEX_KEY.");
  const records = new Map([...await all("title.search:guyana"), ...await all("title.search:" + ALSO.join("|"))]);
  if (!records.size) throw new Stop("OpenAlex returned no records.");
  // Always in the same order, so the same records always give the same site
  fs.writeFileSync(new URL("works.json", DATA), JSON.stringify([...records.values()].sort((a, b) => a.id < b.id ? -1 : 1)));
  fs.writeFileSync(new URL("works-meta.json", DATA), JSON.stringify({collected: new Date().toISOString().slice(0, 10)}) + "\n");
  console.log(`Downloaded ${records.size} records. OpenAlex allowance left today: $${left ?? "unknown"}`);
} catch (e) {
  console.error("DOWNLOAD STOPPED: " + (e instanceof Stop ? e.message : e.stack));
  process.exitCode = 1;
}
