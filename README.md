# NMS Voter List Pro (JSON সংস্করণ)

## গুরুত্বপূর্ণ
রিপোর নাম কঠিন হলেও পাবলিক রিপো সবাই খুঁজে পেতে ও ডাউনলোড করতে পারে। তাই GitHub-এ শুধু **এনক্রিপ্ট করা `.json.enc`** ফাইল তুলবেন, খোলা `.json` কখনো নয়। সম্ভব হলে রিপো Private রাখুন (Vercel-এ চলবে)।

## ডাটা যোগ করা (Node 20+)
1. ফাইলের নাম দিন জেলা-ক্রম অনুযায়ী, যেমন `noakhali-3.json`, `noakhali-4.json` (সব নাম `seats-config.js`-এ আছে), এবং প্রজেক্ট ফোল্ডারে রাখুন।
2. PowerShell: `$env:DATA_KEY="আপনার-লম্বা-গোপন-কী"; node encrypt.js noakhali-4.json`
   Mac/Linux: `DATA_KEY="আপনার-লম্বা-গোপন-কী" node encrypt.js noakhali-4.json`
3. তৈরি হওয়া `private/data/noakhali-4.json.enc` ফাইলটি GitHub-এ তুলুন। খোলা ফাইলটি আপলোড করবেন না।

সব আসনে একই DATA_KEY ব্যবহার করুন এবং কী-টি সংরক্ষণ করুন।

## Vercel সেটিং (Settings → Environment Variables)
- `ADMIN_PASSWORD`: নতুন শক্ত পাসওয়ার্ড (`password` চলবে না)
- `DATA_KEY`: এনক্রিপ্ট করার সেই একই কী (২০+ অক্ষর)
- `ADMIN_USERNAME`, `SESSION_SECRET`: ঐচ্ছিক

সেট করে Redeploy দিন। `config.js`-এর মান শুধু নিজের কম্পিউটারে চালানোর জন্য।

## লোকাল টেস্ট
`private/data/`-তে `noakhali-4.json` রেখে `npm start`, তারপর http://localhost:3000

## JSON গঠন
অ্যারে, অথবা `{ "voters": [...] }`। কী: `serial, voter_no, name, father, mother, profession, date_of_birth, address, ward, union, upazila, district, gender`; লম্বা নাম (`father_name`, `dob` ইত্যাদি) ও শর্ট কী (`v n f m d u w a`) দুটোই চলে।
