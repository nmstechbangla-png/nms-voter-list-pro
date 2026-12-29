// ব্যবহার (PowerShell):
//   $env:ADMIN_PASSWORD="লগইন-পাসওয়ার্ড"; node --max-old-space-size=8192 encrypt.js noakhali-3.json
// বড় ফাইলকে ছোট এনক্রিপ্টেড টুকরায় ভাগ করে: private/data/noakhali-3.json.001.enc ...
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { SEATS } from "./seats-config.js";
import { PASSWORD_SALT, PASSWORD_CHECK } from "./config.js";
import { deriveKey, checkOf } from "./lib/key.js";

const fail = (m) => { console.error(m); process.exit(1); };
const src = process.argv[2], secret = process.env.ADMIN_PASSWORD;
if (!src || !secret) fail("JSON ফাইলের নাম ও ADMIN_PASSWORD দিন");
const name = path.basename(src);
if (!Object.values(SEATS).flatMap(Object.values).flat().some((s) => s.file === name)) fail("ফাইলের নাম noakhali-3.json এর মতো দিন (seats-config.js দেখুন)");
const key = deriveKey(secret, PASSWORD_SALT);
if (checkOf(key) !== PASSWORD_CHECK) fail("পাসওয়ার্ড মেলেনি");

const data = JSON.parse(fs.readFileSync(src, "utf8").replace(/^\uFEFF/, ""));
const rows = Array.isArray(data) ? data : data.voters || [];
if (!rows.length) fail("ফাইলে কোনো ভোটার পাওয়া যায়নি");
const DROP = ["source_file", "status", "district"]; // সার্চে লাগে না
for (const r of rows) for (const f of DROP) delete r[f];

const dir = path.join("private", "data");
for (const f of fs.readdirSync(dir)) if (f === `${name}.enc` || (f.startsWith(`${name}.`) && /\.\d{3}\.enc$/.test(f))) fs.unlinkSync(path.join(dir, f));
const SIZE = 10000;
let total = 0, n = 0;
for (let i = 0; i < rows.length; i += SIZE) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(rows.slice(i, i + SIZE)), { level: 9 })), c.final()]);
  const out = Buffer.concat([iv, c.getAuthTag(), body]);
  fs.writeFileSync(path.join(dir, `${name}.${String(++n).padStart(3, "0")}.enc`), out);
  total += out.length;
}
console.log(`${rows.length} জন, ${n}টি ফাইল, মোট ${(total / 1048576).toFixed(1)} MB (private/data/)`);
