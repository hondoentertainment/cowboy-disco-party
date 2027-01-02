import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { currentPartyDay, datedFiles, moveDates } from "../scripts/set-party-date.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const exists = (file) => existsSync(new URL("../" + file, import.meta.url));
const pages = readdirSync(new URL("..", import.meta.url)).filter((name) => name.endsWith(".html"));

function browser(file) {
  const window = {};
  const classes = new Set();
  const document = { documentElement: { classList: classes } };
  vm.runInNewContext(read(file), { window, document, Date });
  return { window, classes };
}

test("every link, script, style and picture on every page exists", () => {
  for (const page of pages) {
    const html = read(page);
    for (const [, target] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
      if (/^(https?:|data:|mailto:|sms:|tel:|\/\/|\/_vercel\/)/.test(target)) continue;
      const [path, anchor] = target.split("#");
      const file = path.split("?")[0].replace(/^\//, "") || (path === "/" ? "index.html" : page);
      assert.ok(exists(file), `${page} points at ${target}`);
      if (anchor && file.endsWith(".html")) {
        assert.ok(read(file).includes(`id="${anchor}"`), `${page} points at missing ${target}`);
      }
    }
  }
});

test("every file kept for offline use exists, or the whole offline copy fails", () => {
  const list = read("sw.js").match(/const ASSETS = \[([\s\S]*?)\]/)[1];
  for (const [, file] of list.matchAll(/"\/([^"]+)"/g)) {
    assert.ok(exists(file), file);
  }
});

test("the invite-only parts of the pages hide once the party is over", () => {
  const { window, classes } = browser("js/config.js");
  assert.equal(classes.has("party-over"), Date.now() >= Date.parse(window.CDP.PARTY_END));
});

test("moving the party leaves no trace of the old day", async () => {
  const from = currentPartyDay(read("js/config.js"));
  const spelled = (iso, options) =>
    new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...options });
  const oldDay = spelled(from, { month: "long", day: "numeric" });
  const oldShort = spelled(from, { month: "short", day: "numeric" });
  for (const to of ["2027-05-28", "2028-01-15"]) {
    for (const file of await datedFiles(new URL("..", import.meta.url))) {
      const moved = moveDates(read(file), from, to);
      assert.ok(!moved.includes(from), `${file} keeps ${from}`);
      assert.ok(!moved.includes(from.replaceAll("-", "")), `${file} keeps the calendar date`);
      assert.ok(!moved.includes(oldShort + ","), `${file} keeps ${oldShort}`);
      assert.ok(!new RegExp(oldDay + "\\b").test(moved), `${file} keeps ${oldDay}`);
    }
  }
  const winter = moveDates(read("js/config.js"), from, "2028-01-15");
  assert.match(winter, /PARTY_DATE: "2028-01-15T18:00:00-08:00"/, "winter time is an hour different");
  assert.match(moveDates(read("index.html"), from, "2027-05-28"), /Friday, May 28, 2027/);
  assert.equal(moveDates(moveDates(read("index.html"), from, "2028-01-15"), "2028-01-15", from), read("index.html"));
});

test("the poll only ever offers Saturdays that are still to come", () => {
  const { upcomingSaturdays } = browser("js/poll-dates.js").window.CDP_POLL;
  for (const now of ["2026-12-29", "2026-10-15", "2026-11-29", "2027-01-01"]) {
    const today = new Date(now + "T12:00:00");
    const groups = upcomingSaturdays([10, 11], today);
    assert.ok(groups.length > 0, now);
    for (const date of groups.flatMap((group) => group.dates)) {
      assert.equal(new Date(date.value).getDay(), 6, date.value);
      assert.ok(new Date(date.value) > today, date.value);
    }
  }
  const next = upcomingSaturdays([10, 11], new Date("2026-12-29T12:00:00"));
  assert.equal(next[0].dates[0].value, "Saturday, October 2, 2027");
  assert.equal(next.flatMap((group) => group.dates).length, 9);
});

test("nothing guests type is put into a page as HTML", () => {
  for (const file of ["js/admin.js", "js/poll-results.js", "js/gallery.js", "js/booth.js", "js/hunt.js", "js/wall.js"]) {
    for (const [, value] of read(file).matchAll(/innerHTML\s*=\s*([^;]*);/g)) {
      assert.match(value, /^(""|'[^']*'|"[^"]*")$/, `${file}: innerHTML = ${value}`);
    }
  }
});

test("the hunt board shows the newest photo, and counts each prompt once per guest", () => {
  const { found, leaders, PROMPTS } = browser("js/hunt-list.js").window.CDP_HUNT;
  const photos = [
    { id: 4, hunt: "fringe", name: "Dana" },
    { id: 3, hunt: "fringe", name: "dana " },
    { id: 2, hunt: "boots", name: "Dana" },
    { id: 1, hunt: "fringe", name: "Lee" },
    { id: 0, hunt: "buckle", name: "Guest" },
    { id: 9, hunt: "gone", name: "Lee" },
    { id: 8, name: "Lee" },
  ];
  assert.equal(found(photos).fringe.id, 4);
  assert.deepEqual(Object.keys(found(photos)).sort(), ["boots", "buckle", "fringe"]);
  assert.equal(JSON.stringify(leaders(photos)), '[{"name":"Dana","count":2},{"name":"Lee","count":1}]');
  assert.equal(new Set(PROMPTS.map((prompt) => prompt.id)).size, PROMPTS.length);
  for (const { id } of PROMPTS) assert.match(id, /^[a-z-]{1,30}$/, "the API drops any other id");
});
