(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, early = false;

  // This file runs first, so the page can say it is loading and keep anything typed before the records arrive
  function say(text, failed) { $("loading-text").textContent = text; $("retry").hidden = !failed; $("loading").hidden = false; }
  function fetchRecords() {
    say("Loading the records\u2026");
    var s = document.createElement("script"); s.src = "records.js";
    s.onload = function () { if (!window.FINDER) return s.onerror(); $("loading").hidden = true; start(window.FINDER); };
    s.onerror = function () { s.remove(); say("The records did not load. Check your connection."); $("retry").hidden = false; };
    document.head.append(s);
  }
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!window.FINDER && $("retry").hidden) { early = true; say("Loading the records\u2026 Your search will run when they arrive."); }
  });
  $("retry").onclick = fetchRecords;
  fetchRecords();

  function start(F) {
  var DOI = "https://doi.org/", PAGE = 30, shown = PAGE, hits = [], words = null, wordsState = "";
  var ALIKE = [["makushi", "macushi", "makuxi", "macusi"], ["wapishana", "wapichan", "wapisiana", "wapixana"], ["warrau", "warao"], ["akawaio", "acawai", "akawai"],
    ["patamona", "patamuna"], ["labour", "labor"], ["colour", "color"], ["behaviour", "behavior"], ["creolese", "creole"], ["demerara", "demerary"]];
  var SKIP = /^(the|of|in|on|and|a|an|to|for|guyana|guyanas|guiana)$/;
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }
  var R = F.rows.map(function (r, i) { return { i: i, title: r[0], year: r[1], type: r[2], subj: r[3], oa: r[4], link: r[5], free: r[6], n: " " + norm(r[0]) + " " }; });
  function url(s) { return s.charAt(0) === "~" ? DOI + s.slice(1) : s; }

  // Drops plural endings so "floods" also finds "flood" and "flooding"
  function stem(t) { return t.length > 5 && /ies$/.test(t) ? t.slice(0, -3) : t.length > 4 && /[^su]s$/.test(t) ? t.slice(0, -1) : t; }
  function terms(q) {
    var t = norm(q).split(" ").filter(Boolean), k = t.filter(function (x) { return !SKIP.test(x); });
    return (k.length ? k : t).map(function (x) {
      var s = stem(x), g = ALIKE.filter(function (a) { return a.some(function (y) { return y === x || y === s; }); })[0];
      return g || [s];
    });
  }
  function score(r, ts, deep) {
    var total = 0;
    for (var j = 0; j < ts.length; j++) {
      var best = 0;
      for (var m = 0; m < ts[j].length; m++) {
        var t = ts[j][m];
        if (r.n.indexOf(" " + t + " ") >= 0) best = Math.max(best, 4);
        else if (r.n.indexOf(" " + t) >= 0) best = Math.max(best, 3);
        else if (deep && words && (" " + words[r.i]).indexOf(" " + t) >= 0) best = Math.max(best, 1);
      }
      if (!best) return 0;
      total += best;
    }
    return total;
  }
  function state() {
    return { q: $("q").value.trim(), subject: $("subject").value, type: $("type").value, from: $("from").value, to: $("to").value, free: $("free").checked ? "1" : "", deep: $("deep").checked ? "1" : "", sort: $("sort").value };
  }
  function save(s) {
    var p = new URLSearchParams(); Object.keys(s).forEach(function (k) { if (s[k] && !(k === "sort" && s[k] === "best")) p.set(k, s[k]); });
    try { history.replaceState(null, "", p.toString() ? "#" + p : location.pathname); } catch (e) { /* the page still works without a shareable address */ }
  }
  function load(first) {
    var p = new URLSearchParams(location.hash.slice(1));
    if (first && !location.hash) {
      // Keep what was typed or ticked while loading, or sent by the form before this file ran
      p.set("q", $("q").value || new URLSearchParams(location.search).get("q") || ""); if ($("deep").checked) p.set("deep", "1");
    }
    ["q", "subject", "type", "from", "to"].forEach(function (k) { $(k).value = p.get(k) || ""; });
    $("free").checked = p.get("free") === "1"; $("deep").checked = p.get("deep") === "1"; $("sort").value = p.get("sort") || "best";
    if (!$("sort").value) $("sort").value = "best";
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function a(href, text, cls) { var e = el("a", cls, text); e.href = href; return e; }
  // Same rule as reportUrl in scripts/build.mjs
  function reportUrl(r) {
    return F.report.split("RECORDTITLE").join(encodeURIComponent(Array.from(r.title).slice(0, 150).join(""))).split("RECORDID").join(r.oa);
  }
  function row(r) {
    var li = el("li"), src = "https://openalex.org/" + r.oa, link = r.link ? url(r.link) : src, p = el("p");
    li.append(a(link, r.title, "t"));
    p.append(el("span", "", r.year || "Year unknown"), el("span", "", F.types[r.type]), el("span", "", F.subjects[r.subj]));
    if (r.free) p.append(a(r.free === 1 ? link : url(r.free), "Listed as free", "free"));
    if (r.link) p.append(a(src, "OpenAlex record"));
    if (F.report) {
      var m = a(reportUrl(r), "Report a mistake"); m.target = "_blank"; m.rel = "noopener nofollow";
      m.setAttribute("aria-label", "Report a mistake: " + r.title); p.append(m);
    }
    li.append(p); return li;
  }
  // Phones get 20-year bars, because ten-year bars are too thin to tap
  var narrow = matchMedia("(max-width: 36em)");
  function step() { return narrow.matches ? 20 : 10; }
  function period(y) { return y < 1840 ? 1830 : 1840 + Math.floor((y - 1840) / step()) * step(); }
  function range(d) { return d === 1830 ? ["", "1839"] : [String(d), String(d + step() - 1)]; }
  function name(d) { return d === 1830 ? "Before 1840" : step() === 10 ? d + "s" : d + " to " + (d + 19); }
  function bars(pool, s) {
    var c = {}, max = 1, box = $("slats"), last = period(new Date().getFullYear()), focus = document.activeElement && document.activeElement.dataset.d;
    pool.forEach(function (r) { if (r.year) { var d = period(r.year); c[d] = (c[d] || 0) + 1; max = Math.max(max, c[d]); } });
    box.textContent = "";
    for (var d = 1830; d <= last; d = d === 1830 ? 1840 : d + step()) {
      var b = el("button"), n = c[d] || 0, y = range(d), on = s.from === y[0] && s.to === y[1];
      b.type = "button"; b.dataset.d = d; b.setAttribute("aria-pressed", on); b.title = name(d) + ": " + n.toLocaleString();
      b.setAttribute("aria-label", name(d) + ", " + n + (n === 1 ? " record" : " records"));
      var i = el("i"); i.style.height = n ? Math.max(3, Math.round(n / max * 100)) + "%" : "0"; b.append(i);
      b.append(el("span", d % 40 === 0 || on ? "" : "quiet", d === 1830 ? "<1840" : String(d)));
      box.append(b); if (String(d) === focus) b.focus();
    }
    $("years-label").textContent = step() === 10 ? "Choose a decade" : "Choose a 20-year period";
  }
  function draw() {
    var list = $("results"); list.textContent = "";
    hits.slice(0, shown).forEach(function (r) { list.append(row(r)); });
    var left = hits.length - shown; $("more").hidden = left <= 0; $("more").textContent = "Show " + Math.min(PAGE, left) + " more";
  }
  function run() {
    var s = state(), ts = s.q ? terms(s.q) : [], from = +s.from || 0, to = +s.to || 9999, sc = {};
    var si = s.subject ? F.subjectKeys.indexOf(s.subject) : -1, ty = s.type ? F.typeKeys.indexOf(s.type) : -1;
    var pool = R.filter(function (r) {
      if (si >= 0 && r.subj !== si || ty >= 0 && r.type !== ty || s.free && !r.free) return false;
      if (!ts.length) return !s.q;
      return (sc[r.i] = score(r, ts, s.deep));
    });
    hits = s.from || s.to ? pool.filter(function (r) { return r.year && r.year >= from && r.year <= to; }) : pool.slice();
    if (s.sort === "old") hits.sort(function (x, y) { return (x.year || 9999) - (y.year || 9999); });
    else if (s.sort === "best" && ts.length) hits.sort(function (x, y) { return sc[y.i] - sc[x.i] || y.year - x.year; });
    shown = PAGE; draw(); bars(pool, s); save(s);
    var nf = [s.subject, s.type, s.from || s.to, s.free].filter(Boolean).length; $("fcount").textContent = nf ? "(" + nf + " on)" : ""; $("clear").hidden = !nf;
    var msg = hits.length.toLocaleString() + (hits.length === 1 ? " record" : " records");
    if (from > to) msg = "The first year is later than the last year. Swap them to see records.";
    else if (!hits.length) msg = "No records match. " + (nf ? "Clear the filters or try fewer words." : s.deep ? "Try fewer words or a different spelling." : "Try fewer words, or tick \u201cAlso search abstracts\u201d.");
    if (s.deep && wordsState === "loading") msg += " Loading abstracts\u2026";
    if (s.deep && wordsState === "old") msg += " The site has just been updated, so only titles were searched. Refresh the page in a few minutes.";
    if (s.deep && wordsState === "failed") msg += " Abstracts did not load, so only titles were searched. Untick and tick the box to try again.";
    $("status").textContent = msg;
  }
  function deep() {
    if (!$("deep").checked || words || wordsState === "loading") return run();
    wordsState = "loading"; run();
    var t = document.createElement("script"); t.src = "abstract-words.js";
    t.onload = function () { var W = window.FINDER_WORDS; words = W && W.v === F.v ? W.words : null; wordsState = words ? "ready" : W ? "old" : "failed"; run(); };
    t.onerror = function () { wordsState = "failed"; t.remove(); run(); };
    document.head.append(t);
  }
  var timer;
  $("q").addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 120); });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(timer); run(); $("status").scrollIntoView({ block: "center" }); });
  ["subject", "type", "free", "sort"].forEach(function (k) { $(k).addEventListener("change", run); });
  ["from", "to"].forEach(function (k) { $(k).addEventListener("change", run); });
  $("deep").addEventListener("change", deep);
  $("slats").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var y = range(+b.dataset.d), on = b.getAttribute("aria-pressed") === "true"; $("from").value = on ? "" : y[0]; $("to").value = on ? "" : y[1]; run();
  });
  $("clear").addEventListener("click", function () { ["subject", "type", "from", "to"].forEach(function (k) { $(k).value = ""; }); $("free").checked = false; run(); $("filters").querySelector("summary").focus(); });
  $("more").addEventListener("click", function () { var at = shown; shown += PAGE; draw(); var x = $("results").children[at]; if (x) x.querySelector("a").focus(); });
  addEventListener("hashchange", function () {
    if (/^#[^=]+$/.test(location.hash)) return save(state()); // "Skip to content" is not a search
    load(); deep();
  });
  narrow.addEventListener("change", run);
  $("to-results").addEventListener("click", function () { $("status").focus(); });
  if (matchMedia("(min-width: 56em)").matches) $("filters").open = true;
  $("app").hidden = $("years").hidden = false; $("to-results").hidden = false; load(true); deep();
  if (early) $("status").scrollIntoView({ block: "center" });
  }
})();
