# Guyana Research Index

Search more than 6,000 articles, theses, books and reports about Guyana in one place: https://adam-n-singh.github.io/guyana-research-index/

Records come from [OpenAlex](https://openalex.org). The site links to research and does not host it. It collects titles that contain Guyana, Guyanese, British Guiana or a distinctly Guyanese place. The list of places is at the top of `scripts/pull.mjs`. The "Report a mistake" links stay hidden until the report form is set up (see below).

## Update the live site

Rebuild with `node scripts/build.mjs`, then commit and push. GitHub puts the `site/` folder online within a few minutes. Run `git pull` first, because the monthly refresh also saves changes here.

## Monthly refresh

On the 5th of each month, GitHub downloads the latest records, cleans them, applies the corrections, rebuilds the site and publishes it.

It stops, and leaves the live site alone, if the number of records downloaded or kept changes by more than 10% since last time, or if the download is incomplete.

**Set up the key (once).** Get a free key from https://openalex.org/signup. In this project on GitHub, open **Settings**, **Secrets and variables**, **Actions**, choose **New repository secret**, name it `OPENALEX_KEY` and paste the key. The refresh cannot run without it.

**Run it now.** Open the **Actions** tab, choose **Monthly refresh**, then **Run workflow**. If a big change is real, tick "Accept a change of more than 10%".

**If it stops.** The run shows a red mark in the Actions tab, and its page says why. GitHub turns off scheduled jobs after 60 days without activity in a project. A successful refresh counts as activity, but if several fail in a row you may need to turn it back on in the Actions tab.

## Files

To see it, open `site/index.html`. To rebuild it after a data or design change, run `node scripts/build.mjs`.

- `site/` - the finished static site. It is deleted and rebuilt on every build, so do not edit it by hand
- `src/` - the search code and styles
- `scripts/build.mjs` - turns `data/kept.json` into the site.
- `scripts/refresh.mjs` - the whole refresh in one command; `scripts/pull.mjs` is the download part
- `data/summary.json` - the date and record counts from the last refresh
- `scripts/subjects.mjs` - groups OpenAlex topics into the 23 subjects
- `scripts/overrides.mjs` - checks the corrections file and explains any problem
- `setup/create-report-form.gs` - creates the report form in your Google account
- `site.config.json` - holds the form address
- `scripts/serve.mjs` - optional local preview at http://localhost:4173

These files stay on the computer that builds the site and are not on GitHub. The raw records include full abstracts, which publishers may own:

- `plans/` - working plans
- `data/works.json` - all the original records from OpenAlex, unchanged
- `data/kept.json` - the records for the site
- `data/held.json` - records titled only "Guyana" or similar; they need their book or series name
- `data/removed.json` - removed records, each with a reason in `_why`

Corrections and checks:

- `data/hand-check-200.csv` - the 200 records read by hand, with verdicts
- `data/overrides.json` - corrections made by hand; they survive a re-clean or refresh
- `scripts/clean.mjs` - rebuilds the three lists: `node scripts/clean.mjs`

## Set up the report form (once)

1. Open https://script.google.com and choose **New project**.
2. Replace everything in the editor with `setup/create-report-form.gs`, save, and choose **Run**.
3. Approve Google's permission request.
4. Copy the long address from the log into `site.config.json`, between the quotes after `reportForm`.
5. Run `node scripts/build.mjs`. It should say the links are on.
6. Open a report link in a private window and send a test report, to check that people can use it without signing in.

## Correct a record

Each report includes a record number such as `W2592437270`. Check the source, then add the record to `data/overrides.json`. Every entry needs a reason.

```json
{
  "W1111111111": { "decision": "removed", "reason": "About French Guiana" },
  "W2222222222": { "decision": "kept", "reason": "About Guyana, removed by mistake" },
  "W3333333333": { "fix": { "year": 1998, "subject": "education" }, "reason": "Year on the title page" }
}
```

A fix can change `title`, `year`, `type`, `subject`, `link` or `free` (a web address, or `false` if there is no free copy). Subject and type names are listed in `scripts/subjects.mjs`.

The easiest way is to edit the file on GitHub, then run the monthly refresh by hand (see above).

To do it on the computer that builds the site, run `git pull`, make the change, then run these in order, and commit and push:

    node scripts/clean.mjs
    node scripts/build.mjs

If the second command says the records are older than the live site, run `node scripts/refresh.mjs` instead. If the corrections file has a mistake, the first command says what is wrong and changes nothing. Removing or fixing a record also removes its duplicates.
