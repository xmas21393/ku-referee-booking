/* ระบบจองผู้ตัดสินกีฬา คณะสังคมศาสตร์ มก. : เวอร์ชันต่อ Supabase
   คีย์ด้านล่างเป็น publishable key (เปิดเผยในหน้าเว็บได้) ความปลอดภัยจริงอยู่ที่ Row Level Security ในฐานข้อมูล
   ห้ามใส่ secret key หรือ service_role key ในไฟล์นี้เด็ดขาด */
var SUPABASE_URL = "https://zloirkejfrxmxbvsgude.supabase.co";
var SUPABASE_KEY = "sb_publishable_aDQhR6uen-GP6gSMQo0rFw_G14LIaFb";
var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

var $ = function (i) { return document.getElementById(i); };
var me = null, tab = "jobs", mode = "login", busy = false;
var D = { events: [], board: [], mine: [], users: [], log: [], done: [] };

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function dt(s) { return new Date(s + "T00:00").toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
function today() { return new Date().toLocaleDateString("sv-SE"); }
function isStaff() { return me && (me.role === "organizer" || me.role === "admin"); }
function toast(m) { var t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 3200); }
function roleName(r) { return { student: "นิสิต", organizer: "ผู้จัดโครงการ", admin: "แอดมิน" }[r] || r; }

/* ---------- โหลดข้อมูล ---------- */
async function boot() {
  var r = await sb.auth.getSession();
  var s = r.data && r.data.session;
  if (!s) { me = null; return render(); }
  var p = await sb.from("profiles").select("id,student_id,full_name,phone,role").eq("id", s.user.id).single();
  if (p.error) { toast("โหลดโปรไฟล์ไม่สำเร็จ: " + p.error.message); me = null; return render(); }
  me = p.data;
  await loadData();
  render();
}

async function loadData() {
  var q = [
    sb.from("events").select("*").order("event_date").order("start_hour"),
    sb.from("slot_board").select("*").order("position"),
    sb.from("slots").select("id,position,checked_in,events(sport,event_date,start_hour,end_hour)").eq("user_id", me.id)
  ];
  if (me.role === "admin") {
    q.push(sb.from("profiles").select("id,student_id,full_name,role"));
    q.push(sb.from("audit_log").select("at,actor,action,detail").order("at", { ascending: false }).limit(40));
    q.push(sb.from("slots").select("user_id,events(start_hour,end_hour)").eq("checked_in", true));
  }
  var r = await Promise.all(q);
  r.forEach(function (x) { if (x.error) toast("โหลดข้อมูลไม่สำเร็จ: " + x.error.message); });
  D.events = r[0].data || []; D.board = r[1].data || []; D.mine = r[2].data || [];
  if (me.role === "admin") { D.users = r[3].data || []; D.log = r[4].data || []; D.done = r[5].data || []; }
}

async function act(rpc, args, okMsg) {
  if (busy) return; busy = true;
  var r = await sb.rpc(rpc, args);
  busy = false;
  if (r.error) { toast(r.error.message); return; }
  toast(okMsg);
  await loadData(); render();
}
function book(id) { act("book_slot", { p_slot_id: id }, "จองสำเร็จ"); }
function cancelSlot(id) { act("cancel_slot", { p_slot_id: id }, "ยกเลิกแล้ว"); }
function checkin(id, v) { act("set_check_in", { p_slot_id: id, p_value: v }, v ? "เช็กชื่อแล้ว" : "ยกเลิกการเช็กชื่อแล้ว"); }

/* ---------- ล็อกอิน ---------- */
function authView() {
  var up = mode === "signup";
  return '<div class="card auth"><h3>' + (up ? "สมัครใช้งาน" : "เข้าสู่ระบบ") + '</h3>' +
    '<form id="af" class="grid">' +
    '<label>อีเมล (แนะนำ @ku.th)<input name="email" type="email" required autocomplete="email"></label>' +
    '<label>รหัสผ่าน (อย่างน้อย 6 ตัว)<input name="password" type="password" minlength="6" required autocomplete="' + (up ? "new-password" : "current-password") + '"></label>' +
    (up ? '<label>ชื่อ-นามสกุล<input name="full_name" required></label><label>รหัสนิสิต (10 หลัก)<input name="student_id" required pattern="[0-9]{10}" inputmode="numeric"></label><label>เบอร์โทร<input name="phone" inputmode="tel"></label>' : '') +
    '<button class="btn" type="submit">' + (up ? "สมัคร" : "เข้าสู่ระบบ") + '</button></form>' +
    '<p class="meta">' + (up ? 'มีบัญชีแล้ว? <a href="#" id="sw">เข้าสู่ระบบ</a>' : 'ยังไม่มีบัญชี? <a href="#" id="sw">สมัครใช้งาน</a>') + '</p></div>';
}
function bindAuth() {
  var f = $("af"); if (!f) return;
  $("sw").onclick = function (e) { e.preventDefault(); mode = mode === "login" ? "signup" : "login"; render(); };
  f.onsubmit = async function (e) {
    e.preventDefault();
    var d = Object.fromEntries(new FormData(f)), r;
    if (mode === "signup") {
      r = await sb.auth.signUp({ email: d.email, password: d.password, options: { data: { full_name: d.full_name.trim(), student_id: d.student_id, phone: d.phone || null } } });
      if (r.error) return toast(r.error.message);
      if (!r.data.session) { toast("สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"); mode = "login"; return render(); }
    } else {
      r = await sb.auth.signInWithPassword({ email: d.email, password: d.password });
      if (r.error) return toast("เข้าสู่ระบบไม่สำเร็จ: " + r.error.message);
    }
    boot();
  };
}

/* ---------- หน้าจอ ---------- */
function boardOf(eid) { return D.board.filter(function (b) { return b.event_id === eid; }); }

function jobs() {
  var list = D.events.filter(function (e) { return e.event_date >= today(); });
  var h = '<div class="note">กดจองได้เฉพาะตำแหน่งว่าง ยกเลิกได้เฉพาะของตัวเอง และทุกการจองมีบันทึกว่าใครทำเมื่อไร</div>';
  list.forEach(function (ev) {
    h += '<div class="card"><div class="row"><div><h3>' + esc(ev.sport) + '</h3><div class="meta">' + dt(ev.event_date) + " เวลา " + ev.start_hour + ".00-" + ev.end_hour + ".00 น. ณ " + esc(ev.venue) + '</div></div><div><span class="tag">' + (ev.end_hour - ev.start_hour) + ' ชั่วโมง</span> <span class="tag pay">' + ev.pay_baht + ' บาท/วัน</span></div></div><div class="slots">';
    boardOf(ev.id).forEach(function (b) {
      if (!b.user_id) h += '<div class="slot free"><span class="no">' + b.position + '</span><span class="meta">ว่าง</span><button class="btn" onclick="book(' + b.id + ')">จองตำแหน่งนี้</button></div>';
      else if (b.user_id === me.id) h += '<div class="slot mine"><span class="no">' + b.position + '</span><span class="who">คุณ</span>' + (b.checked_in ? '<span class="meta">เข้าร่วมแล้ว</span>' : '<button class="btn alt" onclick="cancelSlot(' + b.id + ')">ยกเลิก</button>') + '</div>';
      else h += '<div class="slot taken"><span class="no">' + b.position + '</span><span class="who">' + esc(b.display_name) + '</span><span class="meta">จองแล้ว</span></div>';
    });
    h += "</div></div>";
  });
  return list.length ? h : h + '<div class="empty">ยังไม่มีงานที่เปิดรับ</div>';
}

function mine() {
  var done = 0, wait = 0, rows = "";
  D.mine.slice().sort(function (a, b) { return a.events.event_date < b.events.event_date ? 1 : -1; }).forEach(function (s) {
    var e = s.events, h = e.end_hour - e.start_hour;
    if (s.checked_in) done += h; else wait += h;
    rows += "<tr><td>" + dt(e.event_date) + "</td><td>" + esc(e.sport) + "</td><td>ตำแหน่ง " + s.position + "</td><td>" + h + "</td><td>" + (s.checked_in ? '<span class="tag">เข้าร่วมแล้ว</span>' : '<span class="tag pay">รอเข้าร่วม</span>') + "</td></tr>";
  });
  return '<div class="hours"><div><span class="meta">ชั่วโมงที่นับแล้ว</span><b>' + done + '</b></div><div><span class="meta">รอเข้าร่วม</span><b>' + wait + '</b></div></div><div class="card" style="margin-top:14px"><div class="scroll"><table><tr><th>วันที่</th><th>กีฬา</th><th>ตำแหน่ง</th><th>ชั่วโมง</th><th>สถานะ</th></tr>' + (rows || '<tr><td colspan="5" class="empty">ยังไม่มีประวัติ ไปที่ "งานที่เปิดรับ" เพื่อจองตำแหน่งแรก</td></tr>') + "</table></div></div>";
}

function org() {
  var h = '<div class="card"><h3>สร้างงานใหม่</h3><form class="grid" id="f"><label>กีฬา<input name="sport" required placeholder="เช่น ฟุตซอล"></label><label>สนาม<input name="venue" required></label><label>วันที่<input name="date" type="date" required></label><label>เริ่ม (ชม.)<input name="s" type="number" min="0" max="23" value="16" required></label><label>จบ (ชม.)<input name="e" type="number" min="1" max="24" value="18" required></label><label>จำนวนตำแหน่ง<input name="n" type="number" min="1" max="8" value="2" required></label><label>ค่าตอบแทน<input name="pay" type="number" min="0" value="100" required></label><label>&nbsp;<button class="btn" type="submit">เปิดรับสมัคร</button></label></form></div>';
  D.events.slice().reverse().forEach(function (ev) {
    h += '<div class="card"><h3>' + esc(ev.sport) + '</h3><div class="meta">' + dt(ev.event_date) + " " + ev.start_hour + ".00-" + ev.end_hour + '.00 น.</div><div class="slots">';
    boardOf(ev.id).forEach(function (b) {
      h += b.user_id ? '<div class="slot ' + (b.checked_in ? "done" : "taken") + '"><span class="no">' + b.position + '</span><span class="who">' + esc(b.display_name) + '</span><button class="btn' + (b.checked_in ? " alt" : "") + '" onclick="checkin(' + b.id + "," + !b.checked_in + ')">' + (b.checked_in ? "ยกเลิกเช็กชื่อ" : "เช็กชื่อว่ามาจริง") + "</button></div>"
        : '<div class="slot"><span class="no">' + b.position + '</span><span class="meta">ยังไม่มีคนจอง</span></div>';
    });
    h += "</div></div>";
  });
  return h;
}

function admin() {
  var name = {}, tot = {}, r = "", l = "";
  D.users.forEach(function (u) { name[u.id] = u.full_name; });
  D.done.forEach(function (s) { tot[s.user_id] = (tot[s.user_id] || 0) + s.events.end_hour - s.events.start_hour; });
  D.users.filter(function (u) { return u.role === "student"; }).forEach(function (u) { r += "<tr><td>" + esc(u.student_id) + "</td><td>" + esc(u.full_name) + "</td><td>" + (tot[u.id] || 0) + "</td></tr>"; });
  D.log.forEach(function (x) { l += "<tr><td>" + esc(new Date(x.at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + "</td><td>" + esc(name[x.actor] || "-") + "</td><td>" + esc(x.action) + " " + esc(x.detail) + "</td></tr>"; });
  return '<div class="card"><h3>สรุปชั่วโมงนิสิต</h3><div class="scroll"><table><tr><th>รหัสนิสิต</th><th>ชื่อ</th><th>ชั่วโมงที่นับแล้ว</th></tr>' + (r || '<tr><td colspan="3" class="empty">ยังไม่มีนิสิตสมัคร</td></tr>') + '</table></div></div><div class="card"><h3>ประวัติการจอง ยกเลิก และเช็กชื่อ</h3><div class="meta">ใครทำอะไรเมื่อไร ย้อนตรวจสอบได้ทุกรายการ</div><div class="scroll"><table><tr><th>เวลา</th><th>ผู้ทำรายการ</th><th>รายการ</th></tr>' + (l || '<tr><td colspan="3" class="empty">ยังไม่มีรายการ</td></tr>') + "</table></div></div>";
}

function render() {
  if (!me) { $("me").innerHTML = ""; $("nav").innerHTML = ""; $("view").innerHTML = authView(); return bindAuth(); }
  $("me").innerHTML = "<span>" + esc(me.full_name) + " (" + roleName(me.role) + ')</span> <button class="btn gold" id="out">ออกจากระบบ</button>';
  $("out").onclick = async function () { await sb.auth.signOut(); me = null; tab = "jobs"; boot(); };
  var tabs = [["jobs", "งานที่เปิดรับ"], ["mine", "ชั่วโมงของฉัน"]];
  if (isStaff()) tabs.push(["org", "ผู้จัดโครงการ"]);
  if (me.role === "admin") tabs.push(["admin", "แอดมิน"]);
  if (!tabs.some(function (t) { return t[0] === tab; })) tab = "jobs";
  $("nav").innerHTML = tabs.map(function (t) { return '<button class="' + (t[0] === tab ? "on" : "") + '" onclick="tab=\'' + t[0] + "';render()\">" + t[1] + "</button>"; }).join("");
  $("view").innerHTML = { jobs: jobs, mine: mine, org: org, admin: admin }[tab]();
  var f = $("f");
  if (f) f.onsubmit = function (e) {
    e.preventDefault();
    var d = new FormData(f), s = +d.get("s"), en = +d.get("e");
    if (en <= s) return toast("เวลาจบต้องหลังเวลาเริ่ม");
    act("create_event", { p_sport: d.get("sport").trim(), p_venue: d.get("venue").trim(), p_date: d.get("date"), p_start: s, p_end: en, p_pay: +d.get("pay"), p_slots: +d.get("n") }, "เปิดรับสมัครแล้ว");
  };
}

boot();
