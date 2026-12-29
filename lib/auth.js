import { USERNAME, PASSWORD_SALT, PASSWORD_CHECK, SESSION_HOURS } from "../config.js";
import { deriveKey, checkOf } from "./key.js";
// সেশন কুকিতে পাসওয়ার্ড থেকে তৈরি কী থাকে; রিপোতে থাকে শুধু তার হ্যাশ।
export function checkLogin(username, password) {
  const key = deriveKey(password, PASSWORD_SALT);
  return username === USERNAME && checkOf(key) === PASSWORD_CHECK ? key : null;
}
export function cookie(key) {
  const secure = process.env.VERCEL ? "; Secure" : "";
  return `nms=${key ? key.toString("base64url") : ""}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${key ? SESSION_HOURS * 3600 : 0}${secure}`;
}
export function isAuthed(req) {
  const key = Buffer.from(/(?:^|;\s*)nms=([^;]+)/.exec(req.headers.cookie || "")?.[1] || "", "base64url");
  return key.length === 32 && checkOf(key) === PASSWORD_CHECK ? key : null;
}
