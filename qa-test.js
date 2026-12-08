#!/usr/bin/env node
/* HabitKit headless QA — jsdom harness.
 * Requires EXACTLY /home/hatch/workspace/publish/washkit/node_modules/jsdom
 * Asserts the hand-verified seed numbers for Tue 8 Dec 2026. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("/home/hatch/workspace/publish/washkit/node_modules/jsdom");

const DIR = __dirname;
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");

let pass = 0, fail = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass++; }
  else { fail++; failures.push(label); console.log("FAIL: " + label); }
}
function eq(a, b, label) { ok(a === b, label + " (got " + JSON.stringify(a) + ", want " + JSON.stringify(b) + ")"); }

const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  const msg = String((e && e.message) || e);
  if (/Could not load|getContext|Not implemented/.test(msg)) return;
  errors.push("jsdomError: " + msg);
});
vc.on("error", (m) => {
  const msg = String(m);
  if (/Could not load|getContext|Not implemented/.test(msg)) return;
  errors.push("console.error: " + msg);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dom = new JSDOM(html, {
    url: "http://localhost/",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  const { window } = dom;
  const doc = window.document;
  const $ = (id) => doc.getElementById(id);
  const txt = (el) => (el ? el.textContent : "");

  await sleep(300);

  // ---- 0. no uncaught JS errors ----
  eq(errors.length, 0, "no uncaught JS errors: " + errors.slice(0, 3).join(" | "));

  // ---- 1. file-level hygiene ----
  ok(!/[\u2713\u2605\u2715\u2714\u2705\u2B50]/.test(html), "no pictographic emoji/dingbats in file");
  ok(html.indexOf("undefined") === -1, 'word "undefined" never appears in file');
  ok(html.indexOf("habitkit-hero.webp") > -1, "hero photo referenced by relative filename");
  ok(html.indexOf("habitkit-flatlay.webp") > -1, "flat-lay photo referenced by relative filename");
  ok(!/base64/.test(html), "no base64-embedded images");

  // ---- 2. intro ----
  ok($("intro"), "intro element exists");
  window.hideIntro();
  ok($("intro").classList.contains("hidden"), "hideIntro hides the intro");

  // ---- 3. header / date ----
  ok(/Tue 8 Dec 2026/.test(txt($("topDate"))), "header date reads Tue 8 Dec 2026");
  eq(txt($("bestStreakNum")), "14", "best streak badge is 14");

  // ---- 4. today ring + count ----
  eq(txt($("todayCount")), "5 of 6 done", "today count is 5 of 6");
  eq(txt($("ringPct")), "83", "ring shows 83%");
  ok(/clean sweep/.test(txt($("meansLine"))), "what-this-means line present");

  // ---- 5. per-habit streaks / best / 14-day ----
  const H = window.HabitKit;
  ok(H && H.state && Array.isArray(H.state.habits), "window.HabitKit.state exposed");
  eq(H.state.habits.length, 6, "6 seeded habits");
  const byId = {};
  H.state.habits.forEach((h) => { byId[h.id] = h; });
  const exp = {
    h1: { streak: 5, best: 6, d14: 12 },
    h2: { streak: 3, best: 3, d14: 10 },
    h3: { streak: 4, best: 4, d14: 12 },
    h4: { streak: 0, best: 6, d14: 12 },
    h5: { streak: 14, best: 14, d14: 14 },
    h6: { streak: 1, best: 2, d14: 9 },
  };
  // streaks/best/14-day recomputed from stored done-dates, same rules as the app
  function isoAgo(n) { const d = new Date(); d.setDate(d.getDate() - n);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function streak(h) { let n = 0; while (h.done.indexOf(isoAgo(n)) > -1) n++; return n; }
  function best(h) { let b = 0, r = 0; for (let n = 60; n >= 0; n--) { if (h.done.indexOf(isoAgo(n)) > -1) { r++; if (r > b) b = r; } else r = 0; } return b; }
  function d14(h) { let c = 0; for (let n = 0; n < 14; n++) if (h.done.indexOf(isoAgo(n)) > -1) c++; return c; }
  for (const id of Object.keys(exp)) {
    eq(streak(byId[id]), exp[id].streak, id + " streak");
    eq(best(byId[id]), exp[id].best, id + " best streak");
    eq(d14(byId[id]), exp[id].d14, id + " 14-day done count");
  }
  // wall card text shows the same numbers
  const wallTxt = txt($("wall"));
  ok(/Streak 5 days/.test(wallTxt), "wall shows H1 streak 5");
  ok(/Best 14 days/.test(wallTxt), "wall shows H5 best 14");
  ok(/14\/14 \(100%\)/.test(wallTxt), "wall shows H5 14/14 (100%)");
  ok(/9\/14 \(64%\)/.test(wallTxt), "wall shows H6 9/14 (64%)");

  // ---- 6. week chart ----
  // week.counts is chronological (oldest first, for the chart): ago 6..0 = 5,5,4,5,6,5,5
  // days-ago 0..6 order (the hand-verified listing) is the reverse: 5,5,6,5,4,5,5
  eq(JSON.stringify(H.week.counts), JSON.stringify([5, 5, 4, 5, 6, 5, 5]), "week counts chronological 5,5,4,5,6,5,5");
  eq(JSON.stringify(H.week.counts.slice().reverse()), JSON.stringify([5, 5, 6, 5, 4, 5, 5]), "week counts days-ago 0..6 = 5,5,6,5,4,5,5");
  eq(H.week.avg, 83, "week average 83%");
  eq(txt($("weekAvg")), "83", "week average rendered as 83");
  ok(/Best day: 6 Dec/.test(txt($("reviewLines"))), "review names best day 6 Dec");
  ok(/Weakest: 4 Dec/.test(txt($("reviewLines"))), "review names weakest day 4 Dec");
  ok(/all 6 done/.test(txt($("reviewLines"))), "review best day is all 6 done");
  ok(/4 of 6 done/.test(txt($("reviewLines"))), "review weakest day is 4 of 6");

  // ---- 7. challenge ----
  eq(txt($("chDay")), "14", "challenge day 14");
  eq(txt($("chTotal")), "66", "challenge total 66");
  eq(txt($("chPct")), "21%", "challenge 21%");
  ok(/Tea without sugar/.test(txt($("challengeBand"))), "challenge habit is Tea without sugar");
  ok(/25 Nov 2026/.test(txt($("challengeBand"))), "challenge start date shown");

  // ---- 8. copy summary (pristine state: 5 of 6, 83%) ----
  $("copyBtn").click();
  const summary = $("summaryText").value || window.HabitKit.lastSummary;
  ok(summary.indexOf("5 of 6") > -1, 'copy summary contains "5 of 6"');
  ok(summary.indexOf("83%") > -1, 'copy summary contains "83%"');

  // ---- 9. coach overlay ----
  ok(!$("coach").classList.contains("hidden"), "coach shows on first visit");
  eq(txt($("coachStep")), "Step 1 of 3", "coach starts at Step 1 of 3");
  $("coachNext").click();
  eq(txt($("coachStep")), "Step 2 of 3", "coach Next advances to Step 2 of 3");
  $("coachNext").click();
  eq(txt($("coachStep")), "Step 3 of 3", "coach Next advances to Step 3 of 3");
  eq(txt($("coachNext")), "Start tracking", "coach final button reads Start tracking");
  $("coachNext").click();
  ok($("coach").classList.contains("hidden"), "coach Next on step 3 closes the coach");

  // ---- 10. tick H4 today -> 6/6; H4 streak becomes 7, not 1:
  // H4 already has days-ago 1..6 done, so adding today completes a 7-day run.
  // (The brief's "streak 1" was wrong for this seed: streak counts consecutive
  // done days back from today, and 1..6 were already done.)
  const tickH4 = doc.querySelector('[data-habit="h4"].tick-btn, .tick-btn[data-habit="h4"]');
  ok(!!tickH4, "H4 tick button exists");
  tickH4.click();
  eq(txt($("todayCount")), "6 of 6 done", "ticking H4 makes today 6 of 6");
  eq(txt($("ringPct")), "100", "ring goes to 100% after H4 tick");
  eq(streak(window.HabitKit.state.habits.filter((h) => h.id === "h4")[0]), 7, "H4 streak becomes 7 (1..6 already done)");
  // restore: untick H4
  doc.querySelector('.tick-btn[data-habit="h4"]').click();
  eq(txt($("todayCount")), "5 of 6 done", "unticking H4 restores 5 of 6");

  // ---- 11. untick H5 -> 4/6, then restore ----
  doc.querySelector('.tick-btn[data-habit="h5"]').click();
  eq(txt($("todayCount")), "4 of 6 done", "unticking H5 drops today to 4 of 6");
  eq(streak(window.HabitKit.state.habits.filter((h) => h.id === "h5")[0]), 0, "H5 streak drops to 0 when today unticked");
  doc.querySelector('.tick-btn[data-habit="h5"]').click();
  eq(txt($("todayCount")), "5 of 6 done", "re-ticking H5 restores 5 of 6");

  // ---- 12. 28-day grid ----
  const firstGrid = doc.querySelector(".wall-card .minigrid");
  eq(firstGrid ? firstGrid.querySelectorAll("button").length : -1, 28, "28-day grid has 28 cells");
  const allGrids = doc.querySelectorAll(".wall-card .minigrid");
  let all28 = true;
  allGrids.forEach((g) => { if (g.querySelectorAll("button").length !== 28) all28 = false; });
  ok(all28 && allGrids.length === 6, "every habit card has a 28-cell grid");
  // toggling a wall cell works
  const h4cell = doc.querySelector('.minigrid button[data-habit="h4"][data-iso="' + isoAgo(0) + '"]');
  ok(!!h4cell, "H4 today cell exists in wall grid");
  h4cell.click();
  eq(txt($("todayCount")), "6 of 6 done", "wall-grid toggle ticks H4 today");
  h4cell.click();
  eq(txt($("todayCount")), "5 of 6 done", "wall-grid toggle unticks H4 today (restored)");

  // ---- 13. add habit via the form ----
  const before = window.HabitKit.state.habits.length;
  $("fName").value = "Drink 2 litres of water";
  $("fTime").value = "Morning";
  $("fFreq").value = "Daily";
  $("fMins").value = "5";
  $("fWhy").value = "Test habit";
  $("addForm").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  eq(window.HabitKit.state.habits.length, before + 1, "form add increases habit count");
  ok(txt($("todayList")).indexOf("Drink 2 litres of water") > -1, "new habit appears in today's list");
  eq(txt($("todayCount")), "5 of 7 done", "today count updates to 5 of 7 after add");

  // ---- 14. library add ----
  const libBtn = doc.querySelector('[data-lib="Write 3 lines in a journal"]');
  ok(!!libBtn, "library card exists");
  libBtn.click();
  eq(window.HabitKit.state.habits.length, before + 2, "library add increases habit count");
  ok(txt($("todayList")).indexOf("Write 3 lines in a journal") > -1, "library habit appears in today's list");

  // ---- 15. timer ----
  ok($("timerStart") && $("timerPause") && $("timerReset"), "timer start/pause/reset buttons exist");
  eq(txt($("timerDisplay")), "02:00", "timer starts at 02:00");
  $("timerStart").click();
  await sleep(1600);
  ok(txt($("timerDisplay")) !== "02:00", "timer display changes after start (got " + txt($("timerDisplay")) + ")");
  $("timerPause").click();
  const paused = txt($("timerDisplay"));
  await sleep(1200);
  eq(txt($("timerDisplay")), paused, "timer pauses (display frozen)");
  $("timerReset").click();
  eq(txt($("timerDisplay")), "02:00", "timer reset returns to 02:00");
  $("mode25").click();
  eq(txt($("timerDisplay")), "25:00", "25-minute mode shows 25:00");
  $("mode2").click();
  eq(txt($("timerDisplay")), "02:00", "back to 2-minute mode");

  // ---- 16. guides ----
  eq(doc.querySelectorAll(".guide").length, 6, "6 guides present");
  const g0 = doc.querySelector(".guide");
  g0.querySelector("button").click();
  ok(g0.classList.contains("open"), "guide expands on click");

  // ---- 17. challenge picker ----
  const pick = $("chPick");
  ok(pick.options.length >= 6, "challenge picker lists habits");
  pick.value = window.HabitKit.state.habits.filter((h) => h.id === "h3")[0].id;
  $("chStart").click();
  eq(txt($("chDay")), "1", "starting own challenge shows day 1");
  ok(/30-minute walk/.test(txt($("challengeBand"))), "challenge switches to chosen habit");

  // ---- 18. remove samples (last: destructive) ----
  const totalBefore = window.HabitKit.state.habits.length;
  $("removeSamples").click();
  eq(window.HabitKit.state.habits.length, totalBefore - 6, "remove-samples removes exactly the 6 seeded habits");
  ok(window.HabitKit.state.habits.every((h) => !h.sample), "no sample habits remain");
  ok(window.HabitKit.state.habits.some((h) => h.name === "Drink 2 litres of water"), "user-added habit survives remove-samples");
  ok(window.HabitKit.state.habits.some((h) => h.name === "Write 3 lines in a journal"), "library-added habit survives remove-samples");

  console.log("\nQA: " + pass + " passed, " + fail + " failed (" + (pass + fail) + " assertions)");
  if (failures.length) { console.log("Failures:\n- " + failures.join("\n- ")); process.exit(1); }
  else { console.log("ALL GREEN"); }
})().catch((e) => { console.error("HARNESS ERROR:", e); process.exit(2); });
