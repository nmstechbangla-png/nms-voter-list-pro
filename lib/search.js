import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { SEATS } from "../seats-config.js";

const DIR = path.join(process.cwd(), "private", "data");
const seats = Object.values(SEATS).flatMap(Object.values).flat();
const names = Object.fromEntries(seats.map((s) => [s.seatNo, s.file]));
const find = (no) => [".enc", ""].map((x) => path.join(DIR, names[no] + x)).find((f) => fs.existsSync(f));

export const locations = () => Object.fromEntries(Object.entries(SEATS).map(([d, ds]) => [d,
  Object.fromEntries(Object.entries(ds).map(([n, l]) => [n, l.map((s) => ({ no: s.seatNo, name: s.seatName, active: !!find(s.seatNo) }))]))]));

const en = (s) => s.replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c));
const norm = (s) => String(s ?? "").normalize("NFC").replace(/[\u200B-\u200D]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const SHORT = { voter_no: "v", name: "n", father_name: "f", mother_name: "m", dob: "d", union_pourashava: "u", ward: "w", address: "a" };
const ALT = { serial_no: "serial", father_name: "father", mother_name: "mother", occupation: "profession", dob: "date_of_birth", union_pourashava: "union" };
const FIELDS = ["id", "serial_no", "upazila", "village_area", "center_name", "occupation", "gender", "district", ...Object.keys(SHORT)];

// ফাইল গঠন: iv(12) + tag(16) + AES-256-GCM(gzip(JSON))
function read(file) {
  let buf = fs.readFileSync(file);
  if (file.endsWith(".enc")) {
    if (!process.env.DATA_KEY) throw [500, "DATA_KEY সেট করা হয়নি"];
    const key = crypto.createHash("sha256").update(process.env.DATA_KEY).digest();
    const d = crypto.createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    buf = zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(28)), d.final()]));
  }
  return JSON.parse(buf.toString("utf8").replace(/^\uFEFF/, ""));
}

const cache = new Map(); // সর্বশেষ ২টি আসন মেমোরিতে থাকে
function load(seat) {
  let rows = cache.get(seat);
  if (rows) cache.delete(seat);
  else {
    const file = find(seat);
    if (!file) throw [409, "এই আসনের ডাটা আপলোড করা হয়নি"];
    while (cache.size >= 2) cache.delete(cache.keys().next().value);
    let data;
    try { data = read(file); } catch (e) { if (Array.isArray(e)) throw e; console.error(e); throw [500, "ডাটা ফাইল পড়া যায়নি। JSON ও DATA_KEY যাচাই করুন"]; }
    rows = (Array.isArray(data) ? data : data.voters || []).map((r) => {
      const v = { seat_no: seat }, k = {};
      for (const f of FIELDS) { const x = r[f] ?? r[ALT[f]] ?? r[SHORT[f]]; if (x != null && x !== "") { v[f] = x; k[f] = norm(x); } }
      return { v, k };
    });
  }
  cache.set(seat, rows);
  return rows;
}

export async function search(q) {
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
  for (const { v, k } of load(q.seat)) {
    if (!tests.every((t) => t(k))) continue;
    if (skip) { skip--; continue; }
    if (found.push(v) > 20) break;
  }
  return { rows: found.slice(0, 20), more: found.length > 20 };
}
