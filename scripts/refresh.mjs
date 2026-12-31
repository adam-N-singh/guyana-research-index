// The monthly refresh: download, clean, compare with last time, then rebuild the site.
// Stops, and puts the old data back, if a count changed by more than 10%. ACCEPT_BIG_CHANGE=true allows it.
// The data from before the refresh is kept in data/previous/.
import fs from 'fs';
import {spawnSync} from 'child_process';
import {fileURLToPath} from 'url';

const LIMIT = 0.10;
const DATA = new URL("../data/", import.meta.url);
const FILES = ["works.json", "works-meta.json", "kept.json", "held.json", "removed.json"];
const at = f => new URL(f, DATA);
const read = f => JSON.parse(fs.readFileSync(at(f), "utf8"));

function report(text) {
  console.log("\n" + text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
}
function run(script) {
  const env = {...process.env};
  if (script !== "pull.mjs") delete env.OPENALEX_KEY; // only the download needs the key
  return spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))], {stdio: "inherit", env}).status === 0;
}

const before = read("summary.json");
for (const k of ["downloaded", "kept"]) if (!(before[k] > 0)) {
  console.error(`data/summary.json has no usable "${k}" count, so there is nothing to compare with.`);
  process.exit(1);
}

fs.mkdirSync(at("previous/"), {recursive: true});
const had = FILES.filter(f => fs.existsSync(at(f)));
for (const f of had) fs.copyFileSync(at(f), at("previous/" + f));

function fail(message) {
  for (const f of had) fs.copyFileSync(at("previous/" + f), at(f));
  report("**Refresh stopped. The live site was not changed.** " + message);
  process.exit(1);
}

if (!run("pull.mjs")) fail("The download did not finish. The reason is in the log above.");
if (!run("clean.mjs")) fail("Cleaning the records failed. The reason is in the log above.");

const now = {collected: read("works-meta.json").collected, downloaded: read("works.json").length, kept: read("kept.json").length};
const lines = ["downloaded", "kept"].map(k => ({k, change: (now[k] - before[k]) / before[k]}));
const percent = x => (x > 0 ? "+" : "") + (x * 100).toFixed(1) + "%";
const table = `| Records | Last time (${before.collected}) | Now | Change |\n|---|---|---|---|\n` +
  lines.map(l => `| ${l.k} | ${before[l.k]} | ${now[l.k]} | ${percent(l.change)} |`).join("\n");

const big = lines.filter(l => Math.abs(l.change) > LIMIT);
if (big.length && process.env.ACCEPT_BIG_CHANGE !== "true") {
  fail(`The number of records ${big.map(l => l.k).join(" and ")} changed by more than 10%, which usually means something went wrong. ` +
    `If the change is real, run the refresh again and tick the box to accept it.\n\n${table}`);
}

if (!run("build.mjs")) fail("Building the site failed. The reason is in the log above.");
fs.writeFileSync(at("summary.json"), JSON.stringify(now, null, 2) + "\n");
report(`**Refresh finished.**${big.length ? " A change of more than 10% was accepted by hand." : ""}\n\n${table}`);
