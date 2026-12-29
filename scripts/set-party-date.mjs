/**
 * Move the party to a new day, everywhere at once.
 * Usage: npm run set-date -- 2027-05-29
 *
 * Start and end times stay the same. The day changes in js/config.js,
 * every page, the calendar file, the manifest and the README.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const TIME_ZONE = "America/Los_Angeles";
const DAYS = "Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday";

function parseDay(iso) {
  const date = new Date(iso + "T12:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || date.toISOString().slice(0, 10) !== iso) {
    throw new Error(`"${iso}" is not a date. Use the form 2027-05-29.`);
  }
  return date;
}

function words(iso) {
  const date = parseDay(iso);
  const part = (options) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(date);
  const month = part({ month: "long" });
  const monthDay = `${month} ${date.getUTCDate()}`;
  return { weekday: part({ weekday: "long" }), monthDay, short: part({ month: "short" }) + " " + date.getUTCDate(), year: date.getUTCFullYear() };
}

/** Seattle's distance from UTC that evening, such as -07:00. */
function offset(iso) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" })
    .formatToParts(new Date(iso + "T20:00:00Z"))
    .find((part) => part.type === "timeZoneName").value;
  return name.replace("GMT", "");
}

/** The day as calendar files write it, such as 20270918. */
function compact(iso) {
  return iso.replaceAll("-", "");
}

export function currentPartyDay(config) {
  const match = config.match(/PARTY_DATE:\s*"(\d{4}-\d{2}-\d{2})T/);
  if (!match) throw new Error("js/config.js has no PARTY_DATE.");
  return match[1];
}

export function moveDates(text, from, to) {
  const [old, next] = [words(from), words(to)];
  return text
    .replace(new RegExp(`${from}(T\\d{2}:\\d{2}:\\d{2})[+-]\\d{2}:\\d{2}`, "g"), `${to}$1${offset(to)}`)
    .replaceAll(from, to)
    .replace(new RegExp(`${compact(from)}T(\\d{6})`, "g"), `${compact(to)}T$1`)
    .replace(new RegExp(`(?:${DAYS})(,?) ${old.monthDay}\\b`, "g"), `${next.weekday}$1 ${next.monthDay}`)
    .replace(new RegExp(`(?:${DAYS})(,?) ${old.short}\\b`, "g"), `${next.weekday}$1 ${next.short}`)
    .replace(new RegExp(`\\b${old.monthDay}, ${old.year}`, "g"), `${next.monthDay}, ${next.year}`)
    .replace(new RegExp(`\\b${next.monthDay}, ${old.year}`, "g"), `${next.monthDay}, ${next.year}`)
    .replace(new RegExp(`\\b${old.short}, ${old.year}`, "g"), `${next.short}, ${next.year}`)
    .replace(new RegExp(`\\b${next.short}, ${old.year}`, "g"), `${next.short}, ${next.year}`);
}

export async function datedFiles(root) {
  const pages = (await readdir(root)).filter((name) => name.endsWith(".html"));
  return ["js/config.js", "assets/cowboy-disco-party.ics", "manifest.json", "README.md", ...pages];
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const to = process.argv[2] || "";
  const from = currentPartyDay(await readFile(path.join(root, "js/config.js"), "utf8"));
  words(to);
  for (const file of await datedFiles(root)) {
    const before = await readFile(path.join(root, file), "utf8");
    const after = moveDates(before, from, to);
    if (after !== before) {
      await writeFile(path.join(root, file), after);
      console.log("updated", file);
    }
  }
  console.log(`
The party moved from ${from} to ${to}. Still to do by hand:
- Pictures and PDFs in assets/ have the old date drawn on them. See the README.
- The committee plan comes from the Excel workbook. Run scripts/export-plan.py.
- PARTIFUL_URL in js/config.js still points at the last event.
- Clear last time's photos from the Blob store, or they will show again.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
