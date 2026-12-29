// ব্যবহার: DATA_KEY="লম্বা-গোপন-কী" node encrypt.js noakhali-4.json
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { SEATS } from "./seats-config.js";
const [src] = process.argv.slice(2), secret = process.env.DATA_KEY;
if (!src || !secret || secret.length < 20) { console.error("JSON ফাইলের নাম ও কমপক্ষে ২০ অক্ষরের DATA_KEY দিন"); process.exit(1); }
const json = fs.readFileSync(src, "utf8").replace(/^\uFEFF/, "");
JSON.parse(json);
if (!Object.values(SEATS).flatMap(Object.values).flat().some((s) => s.file === path.basename(src))) { console.error("ফাইলের নাম noakhali-4.json এর মতো দিন (seats-config.js দেখুন)"); process.exit(1); }
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv("aes-256-gcm", crypto.createHash("sha256").update(secret).digest(), iv);
const body = Buffer.concat([c.update(zlib.gzipSync(json, { level: 9 })), c.final()]);
const out = path.join("private", "data", `${path.basename(src)}.enc`);
fs.writeFileSync(out, Buffer.concat([iv, c.getAuthTag(), body]));
console.log("তৈরি হয়েছে:", out);
