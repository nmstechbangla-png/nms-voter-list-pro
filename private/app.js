const $ = (s) => document.querySelector(s);
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text ?? "", ...props });
const L = { name: "নাম", father_name: "পিতার নাম", mother_name: "মাতার নাম", birth_year: "জন্মসাল (1995)", dob: "জন্মতারিখ (15/08/1995)", voter_no: "ভোটার নম্বর", serial_no: "সিরিয়াল নম্বর", address: "ঠিকানা", occupation: "পেশা", gender: "লিঙ্গ" };
const modes = [["নাম + পিতা", "name father_name"], ["নাম + জন্মসাল", "name birth_year"], ["নাম + জন্মতারিখ", "name dob"], ["ভোটার / সিরিয়াল নং", "voter_no serial_no"], ["পিতা + মাতা + এলাকা", "father_name mother_name"], ["অ্যাডভান্সড", "name father_name mother_name birth_year address occupation gender"]];
let tree = {}, mode = 0, last, offset = 0;

document.documentElement.dataset.theme = localStorage.theme || "dark";
$("#theme").onclick = () => { const r = document.documentElement; localStorage.theme = r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark"; };
$("#logout").onclick = async () => { await fetch("/api/logout", { method: "POST" }); location.reload(); };

function setMode(i) {
  mode = i;
  [...$("#tabs").children].forEach((b, j) => b.setAttribute("aria-selected", i === j));
  $("#fields").replaceChildren(...modes[i][1].split(" ").map((n) => el("input", "", { name: n, placeholder: L[n] })));
}
$("#tabs").append(...modes.map(([t], i) => el("button", t, { type: "button", role: "tab", onclick: () => setMode(i) })));
setMode(0);

const fill = (s, items) => s.replaceChildren(...items.map(([v, t]) => el("option", t, { value: v })));
function onDiv() { fill($("#dist"), Object.keys(tree[$("#div").value]).map((d) => [d, d])); onDist(); }
function onDist() { fill($("#seat"), tree[$("#div").value][$("#dist").value].map((s) => [s.no, `${s.no} · ${s.name}`])); onSeat(); }
function onSeat() {
  const s = tree[$("#div").value][$("#dist").value].find((x) => x.no === $("#seat").value);
  $("#badge").textContent = s.active ? "Active" : "Not Uploaded";
  $("#badge").className = "badge" + (s.active ? " on" : "");
}
fetch("/api/locations").then((r) => r.json()).then((t) => {
  tree = t; fill($("#div"), Object.keys(t).map((d) => [d, d])); onDiv();
  const all = Object.values(t).flatMap(Object.values).flat();
  $("#count").textContent = `${all.filter((s) => s.active).length} of ${all.length} seats active`;
});
$("#div").onchange = onDiv; $("#dist").onchange = onDist; $("#seat").onchange = onSeat;

function card(v) {
  const rows = [["ভোটার নং", v.voter_no], ["সিরিয়াল", v.serial_no], ["পিতা", v.father_name], ["মাতা", v.mother_name], ["জন্মতারিখ", v.dob], ["পেশা", v.occupation], ["ঠিকানা", v.address], ["এলাকা", [v.village_area, v.ward && "ওয়ার্ড " + v.ward, v.union_pourashava, v.upazila, v.district].filter(Boolean).join(", ")], ["কেন্দ্র", v.center_name], ["আসন", v.seat_no]];
  const a = el("article");
  a.append(el("h4", v.name), ...rows.filter((r) => r[1]).map(([k, x]) => el("p", `${k}: ${x}`)));
  const copy = el("button", "Copy Details", { onclick: async () => { await navigator.clipboard.writeText([v.name, ...rows.filter((r) => r[1]).map((r) => r.join(": "))].join("\n")); copy.textContent = "Copied"; } });
  const print = el("button", "Print Voter Slip", { onclick: () => { a.classList.add("print"); window.print(); a.classList.remove("print"); } });
  a.append(copy, " ", print);
  return a;
}
async function run(append) {
  const start = performance.now();
  $("#status").textContent = "খোঁজা হচ্ছে…"; $("#more").hidden = true;
  if (!append) $("#results").replaceChildren();
  try {
    const r = await fetch("/api/search", { method: "POST", body: JSON.stringify({ ...last, offset }) });
    if (r.status === 401) return location.reload();
    const d = await r.json();
    if (!r.ok) return ($("#status").textContent = d.error);
    $("#results").append(...d.rows.map(card));
    offset += d.rows.length; $("#more").hidden = !d.more;
    $("#status").textContent = offset ? `${offset} জন দেখানো হচ্ছে। Found in ${((performance.now() - start) / 1000).toFixed(2)}s via Edge D1` : "কোনো ভোটার পাওয়া যায়নি। বানান বা ফিল্টার বদলে দেখুন।";
  } catch { $("#status").textContent = "সংযোগ পাওয়া যায়নি। আবার চেষ্টা করুন।"; }
}
$("#form").onsubmit = (e) => {
  e.preventDefault();
  last = { seat: $("#seat").value, ...Object.fromEntries(new FormData(e.target)) };
  document.querySelectorAll("[data-loc]").forEach((i) => (last[i.dataset.loc] = i.value));
  offset = 0; run(false);
};
$("#more").onclick = () => run(true);
window.lucide?.createIcons();
