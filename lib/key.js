import crypto from "node:crypto";
export const deriveKey = (password, salt) => crypto.scryptSync(String(password).slice(0, 200), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 });
export const checkOf = (key) => crypto.createHash("sha256").update(key).digest("hex");
