// ব্যবহার: node password.js "নতুন-পাসওয়ার্ড"  (এরপর .enc ফাইলগুলো আবার এনক্রিপ্ট করুন)
import fs from "node:fs";
import crypto from "node:crypto";
import { deriveKey, checkOf } from "./lib/key.js";
const password = process.argv[2] || "";
if (password.length < 12) { console.error("কমপক্ষে ১২ অক্ষরের পাসওয়ার্ড দিন"); process.exit(1); }
const salt = crypto.randomBytes(16).toString("hex");
const config = fs.readFileSync("config.js", "utf8")
  .replace(/PASSWORD_SALT = ".*"/, `PASSWORD_SALT = "${salt}"`)
  .replace(/PASSWORD_CHECK = ".*"/, `PASSWORD_CHECK = "${checkOf(deriveKey(password, salt))}"`);
fs.writeFileSync("config.js", config);
console.log("config.js আপডেট হয়েছে");
