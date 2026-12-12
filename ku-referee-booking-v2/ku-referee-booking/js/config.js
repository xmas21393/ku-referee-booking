/* ระบบจองผู้ตัดสินกีฬา คณะสังคมศาสตร์ มก. : เวอร์ชันต่อ Supabase
   คีย์ด้านล่างเป็น publishable key (เปิดเผยในหน้าเว็บได้) ความปลอดภัยจริงอยู่ที่ Row Level Security ในฐานข้อมูล
   ห้ามใส่ secret key หรือ service_role key ในไฟล์นี้เด็ดขาด */
var SUPABASE_URL = "https://zloirkejfrxmxbvsgude.supabase.co";
var SUPABASE_KEY = "sb_publishable_aDQhR6uen-GP6gSMQo0rFw_G14LIaFb";
var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

var $ = function (i) { return document.getElementById(i); };
var me = null, tab = "jobs", mode = "login", busy = false;
var D = { events: [], board: [], mine: [], users: [], log: [], done: [] };

/* ---------- ฟังก์ชันช่วยที่ใช้ทุกหน้า ---------- */
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function dt(s) { return new Date(s + "T00:00").toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
function today() { return new Date().toLocaleDateString("sv-SE"); }
function isStaff() { return me && (me.role === "organizer" || me.role === "admin"); }
function toast(m) { var t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 3200); }
function roleName(r) { return { student: "นิสิต", organizer: "ผู้จัดโครงการ", admin: "แอดมิน" }[r] || r; }
