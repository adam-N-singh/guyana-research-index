// Counts records per topic and region for the research gaps page.
// title: the words are in the title. This is the count to publish.
// abstract: not in the title, but at least twice in the abstract. Many of these are about something else, so they are not added.
// mention: once, in the abstract only.
// Usage: node scripts/count-topics.mjs [kept.json] [output.json]
import fs from 'fs';
import {norm, abs} from './clean.mjs';
import {TOPICS, REGIONS, SKIP} from './gap-topics.mjs';

const input = process.argv[2] || new URL("../data/kept.json", import.meta.url), output = process.argv[3];
const flat = s => " " + norm(s).replace(/\./g, " ").replace(/\s+/g, " ").trim() + " ";
const pattern = list => new RegExp("(?<= )(?:" + [...list].sort((a, b) => b.length - a.length).map(w => w.replaceAll("*", "[a-z0-9]*")).join("|") + ")(?= )", "g");
const all = JSON.parse(fs.readFileSync(input)), skipped = all.filter(w => SKIP.some(re => re.test(w._fix?.title || w.title)));
const records = all.filter(w => !skipped.includes(w)).map(w => ({w, id: w.id.split("/").pop(), title: flat(w._fix?.title || w.title), abstract: flat(abs(w)), year: w.publication_year || 0, free: !!w.open_access.is_oa}));

function count(topic) {
  const re = pattern(topic.words), no = topic.not && pattern(topic.not), out = topic.without && pattern(topic.without), hits = {title: [], abstract: [], mention: []};
  for (const r of records) {
    // "without" leaves out whole records, such as Jonestown under Suicide
    if (out && r.title.search(out) >= 0) continue;
    const find = s => ((no ? s.replace(no, "#") : s).match(re) || []).length;
    if (find(r.title)) hits.title.push(r);
    else { const n = find(r.abstract); if (n > 1) hits.abstract.push(r); else if (n) hits.mention.push(r); }
  }
  const about = hits.title;
  return {key: topic.key, name: topic.name, group: topic.group, title: hits.title.length, abstract: hits.abstract.length, mention: hits.mention.length,
    since2010: about.filter(r => r.year >= 2010).length, free: about.filter(r => r.free).length,
    ids: {title: hits.title.map(r => r.id), abstract: hits.abstract.map(r => r.id), mention: hits.mention.map(r => r.id)}};
}
const result = {records: records.length, withAbstract: records.filter(r => r.abstract.trim()).length, since2010: records.filter(r => r.year >= 2010).length, topics: TOPICS.map(count), regions: REGIONS.map(count)};
const placed = new Set(result.regions.flatMap(r => r.ids.title));
const line = t => [t.name.padEnd(44), ...[t.title, t.abstract, t.mention, t.since2010, t.free].map(n => String(n).padStart(6))].join("");
console.log(`${all.length} records, ${skipped.length} left out as paperwork, listings or merged reviews. ${result.records} counted, ${result.withAbstract} with an abstract, ${result.since2010} since 2010\n`);
console.log("".padEnd(44) + ["title", "abstr", "ment.", "2010+", "free"].map(s => s.padStart(6)).join(""));
let g = ""; for (const t of result.topics) { if (t.group !== g) console.log("-- " + (g = t.group)); console.log(line(t)); }
console.log("-- Regions"); for (const t of result.regions) console.log(line(t));
console.log(`records with a region's place name in the title: ${placed.size}`);
result.skipped = skipped.map(w => w.id.split("/").pop());
if (output) fs.writeFileSync(output, JSON.stringify(result));
