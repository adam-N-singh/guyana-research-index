# Guyana Research Index

Search 6,151 articles, theses, books and reports about Guyana in one place: https://adam-n-singh.github.io/guyana-research-index/

Records come from [OpenAlex](https://openalex.org). The site links to research and does not host it. The "Report a mistake" links stay hidden until the report form is set up (see below).

## Update the live site

Rebuild with `node scripts/build.mjs`, then commit and push. GitHub puts the `site/` folder online within a few minutes.

## Files

To see it, open `site/index.html`. To rebuild it after a data or design change, run `node scripts/build.mjs`.

- `site/` - the finished static site. It is deleted and rebuilt on every build, so do not edit it by hand
- `src/` - the search code and styles
- `scripts/build.mjs` - turns `data/kept.json` into the site. The "collected" date is set at the top
- `scripts/subjects.mjs` - groups OpenAlex topics into the 23 subjects
- `scripts/overrides.mjs` - checks the corrections file and explains any problem
- `setup/create-report-form.gs` - creates the report form in your Google account
- `site.config.json` - holds the form address
- `scripts/serve.mjs` - optional local preview at http://localhost:4173

These files stay on the computer that builds the site and are not on GitHub. The raw records include full abstracts, which publishers may own:

- `plans/` - working plans
- `data/works.json` - all 7,510 original records from OpenAlex, unchanged
- `data/kept.json` - 6,151 records for the site
- `data/held.json` - 403 records titled only "Guyana" or similar; they need their book or series name
- `data/removed.json` - 956 removed records, each with a reason in `_why`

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

Then run these, in this order:

    node scripts/clean.mjs
    node scripts/build.mjs

If the file has a mistake, the first command says what is wrong and changes nothing. Removing or fixing a record also removes its duplicates.
