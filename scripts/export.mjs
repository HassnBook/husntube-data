// Exports the public catalogue from Supabase table "mirror" into a gzipped JSON snapshot.
// Runs inside GitHub Actions. Needs env: SUPABASE_URL, SUPABASE_SERVICE_KEY.
import { gzipSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const URL_BASE = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY || "";
if (!URL_BASE || !KEY) { console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY"); process.exit(1); }

// Same collections the app mirrors (notices are excluded on purpose).
const COLLS = ["videos", "reels", "lists", "products", "books", "apps", "cats", "shelves"];
const PAGE = 600;

async function page(offset) {
  const q = `select=coll,id,d,u,del&coll=in.(${COLLS.join(",")})&order=u.asc&limit=${PAGE}&offset=${offset}`;
  const r = await fetch(`${URL_BASE}/rest/v1/mirror?${q}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Accept: "application/json" },
  });
  if (!r.ok) throw new Error(`Supabase HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const rows = {};
for (const c of COLLS) rows[c] = {};
let uMax = 0, off = 0, total = 0;
for (let i = 0; i < 500; i++) {
  const batch = await page(off);
  for (const r of batch) {
    if (r.u > uMax) uMax = Number(r.u);
    if (r.del) { delete rows[r.coll]?.[r.id]; continue; }
    if (rows[r.coll]) rows[r.coll][r.id] = Object.assign({ id: r.id }, r.d || {});
  }
  total += batch.length;
  off += batch.length;
  if (batch.length < PAGE) break;
}

const snapshot = { u: uMax, generated: new Date().toISOString(), rows };
const json = JSON.stringify(snapshot);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/catalog.json.gz", gzipSync(json, { level: 9 }));
writeFileSync("dist/meta.json", JSON.stringify({ u: uMax, generated: snapshot.generated, rows: total }));
const counts = Object.fromEntries(COLLS.map(c => [c, Object.keys(rows[c]).length]));
console.log("rows read:", total, "| live per collection:", JSON.stringify(counts));
console.log("json bytes:", json.length, "| gzip bytes:", gzipSync(json, { level: 9 }).length, "| u:", uMax);
