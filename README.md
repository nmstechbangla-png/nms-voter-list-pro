# NMS Voter List Pro (JSON সংস্করণ)

## গুরুত্বপূর্ণ
রিপোর নাম কঠিন হলেও পাবলিক রিপো সবাই খুঁজে পেতে ও ডাউনলোড করতে পারে। তাই GitHub-এ শুধু **এনক্রিপ্ট করা `.json.enc`** ফাইল তুলবেন, খোলা `.json` কখনো নয়। সম্ভব হলে রিপো Private রাখুন (Vercel-এ চলবে)।

## লগইন
ইউজার `nmsadmin`; পাসওয়ার্ড রিপোতে খোলা লেখা নেই। Vercel Environment Variables লাগে না।

## ডাটা যোগ করা
- টেস্ট: শুধু বানানো ডেমো `private/data/noakhali-4.json` আপলোড করুন।
- আসল ডাটা (Node 20+, PowerShell): `$env:ADMIN_PASSWORD="পাসওয়ার্ড"; node encrypt.js noakhali-4.json`, তারপর শুধু `.enc` ফাইলটি আপলোড করুন।
- পাবলিক রিপোতে আসল ডাটা রাখার আগে লম্বা পাসওয়ার্ড দিন: `node password.js "..."`। পাসওয়ার্ড বদলালে সব ডাটা আবার এনক্রিপ্ট করতে হবে।

## লোকাল টেস্ট
`npm start`, তারপর http://localhost:3000

## JSON গঠন
অ্যারে, অথবা `{ "voters": [...] }`। কী: `serial, voter_no, name, father, mother, profession, date_of_birth, address, ward, union, upazila, district, gender`; লম্বা নাম (`father_name`, `dob` ইত্যাদি) ও শর্ট কী (`v n f m d u w a`) দুটোই চলে।
