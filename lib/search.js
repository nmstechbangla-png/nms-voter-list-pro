import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { SEATS } from "../seats-config.js";

const DIR = path.join(process.cwd(), "private", "data");
const seats = Object.values(SEATS).flatMap(Object.values).flat();
const names = Object.fromEntries(seats.map((s) => [s.seatNo, s.file]));
// ভাগ করা টুকরা > একক .enc > খোলা .json
function find(no) {
  const all = fs.existsSync(DIR) ? fs.readdirSync(DIR) : [], name = names[no];
  const parts = all.filter((f) => f.startsWith(`${name}.`) && /\.\d{3}\.enc$/.test(f)).sort();
  const files = parts.length ? parts : [`${name}.enc`, name].filter((f) => all.includes(f)).slice(0, 1);
  return files.length ? files.map((f) => path.join(DIR, f)) : null;
}

export const locations = () => Object.fromEntries(Object.entries(SEATS).map(([d, ds]) => [d,
  Object.fromEntries(Object.entries(ds).map(([n, l]) => [n, l.map((s) => ({ no: s.seatNo, name: s.seatName, active: !!find(s.seatNo) }))]))]));

const en = (s) => s.replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c));
const norm = (s) => String(s ?? "").normalize("NFC").replace(/[\u200B-\u200D]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const SHORT = { voter_no: "v", name: "n", father_name: "f", mother_name: "m", dob: "d", union_pourashava: "u", ward: "w", address: "a" };
const ALT = { serial_no: "serial", father_name: "father", mother_name: "mother", occupation: "profession", dob: "date_of_birth", union_pourashava: "union" };
const FIELDS = ["id", "serial_no", "upazila", "village_area", "center_name", "occupation", "gender", "district", ...Object.keys(SHORT)];

// ফাইল গঠন: iv(12) + tag(16) + AES-256-GCM(gzip(JSON))
function read(file, key) {
  let buf = fs.readFileSync(file);
  if (file.endsWith(".enc")) {
    const d = crypto.createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    buf = zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(28)), d.final()]));
  }
  return JSON.parse(buf.toString("utf8").replace(/^\uFEFF/, ""));
}

const cache = new Map(); // সর্বশেষ ১টি আসন মেমোরিতে থাকে
function load(seat, key) {
  let rows = cache.get(seat);
  if (rows) cache.delete(seat);
  else {
    const files = find(seat);
    if (!files) throw [409, "এই আসনের ডাটা আপলোড করা হয়নি"];
    while (cache.size >= 1) cache.delete(cache.keys().next().value);
    rows = [];
    for (const file of files) {
      let data;
      try { data = read(file, key); } catch (e) { console.error(e); throw [500, "ডাটা ফাইল পড়া যায়নি। বর্তমান পাসওয়ার্ড দিয়ে আবার এনক্রিপ্ট করুন"]; }
      for (const r of Array.isArray(data) ? data : data.voters || []) {
        const v = { seat_no: seat }, k = {};
        for (const f of FIELDS) {
          const x = r[f] ?? r[ALT[f]] ?? r[SHORT[f]];
          if (x == null || x === "") continue;
          v[f] = x;
          const t = norm(x);
          k[f] = t === x ? x : t; // একই হলে মেমোরিতে কপি রাখে না
        }
        rows.push({ v, k });
      }
    }
  }
  cache.set(seat, rows);
  return rows;
}

export async function search(q, key) {
  if (!seats.some((s) => s.seatNo === q.seat)) throw [400, "আসন নির্বাচন করুন"];
  const tests = [];
  const input = (f) => norm(String(q[f] ?? "").slice(0, 100));
  const has = (value, ...cols) => { for (const t of value.split(" ").filter(Boolean)) tests.push((k) => cols.some((c) => k[c]?.includes(t))); };
  for (const f of ["name", "father_name", "mother_name", "address", "occupation"]) has(input(f), f);
  // শর্ট ফরম্যাটে উপজেলা/গ্রাম না থাকলে ঠিকানায় খোঁজে
  has(input("upazila"), "upazila", "address");
  has(input("village_area"), "village_area", "address");
  has(input("union_pourashava"), "union_pourashava", "address");
  for (const f of ["ward", "voter_no", "serial_no", "gender"]) { const x = en(input(f)); if (x) tests.push((k) => en(k[f] || "") === x); }
  const year = en(input("birth_year"));
  if (year) tests.push((k) => en(k.dob || "").split(/[/.-]/).includes(year));
  const ymd = (s) => {
    let m = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/.exec(s);
    if (m) return `${m[1]}-${+m[2]}-${+m[3]}`;
    m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
    return m ? `${m[3]}-${+m[2]}-${+m[1]}` : "";
  };
  if (input("dob")) {
    const want = ymd(en(input("dob")));
    if (!want) throw [400, "জন্মতারিখ লিখুন: 15/08/1995"];
    tests.push((k) => ymd(en(k.dob || "")) === want);
  }
  if (!tests.length) throw [400, "অন্তত একটি তথ্য লিখুন"];
  const offset = Math.max(0, parseInt(q.offset) || 0), found = [];
  let skip = offset;
  for (const { v, k } of load(q.seat, key)) {
    if (!tests.every((t) => t(k))) continue;
    if (skip) { skip--; continue; }
    if (found.push(v) > 20) break;
  }
  return { rows: found.slice(0, 20), more: found.length > 20 };
}
