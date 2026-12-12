/* หน้าแอดมิน: สรุปชั่วโมง และประวัติการทำรายการ */
function admin() {
  var name = {}, tot = {}, r = "", l = "";
  D.users.forEach(function (u) { name[u.id] = u.full_name; });
  D.done.forEach(function (s) { tot[s.user_id] = (tot[s.user_id] || 0) + s.events.end_hour - s.events.start_hour; });
  D.users.filter(function (u) { return u.role === "student"; }).forEach(function (u) { r += "<tr><td>" + esc(u.student_id) + "</td><td>" + esc(u.full_name) + "</td><td>" + (tot[u.id] || 0) + "</td></tr>"; });
  D.log.forEach(function (x) { l += "<tr><td>" + esc(new Date(x.at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + "</td><td>" + esc(name[x.actor] || "-") + "</td><td>" + esc(x.action) + " " + esc(x.detail) + "</td></tr>"; });
  return '<div class="card"><h3>สรุปชั่วโมงนิสิต</h3><div class="scroll"><table><tr><th>รหัสนิสิต</th><th>ชื่อ</th><th>ชั่วโมงที่นับแล้ว</th></tr>' + (r || '<tr><td colspan="3" class="empty">ยังไม่มีนิสิตสมัคร</td></tr>') + '</table></div></div><div class="card"><h3>ประวัติการจอง ยกเลิก และเช็กชื่อ</h3><div class="meta">ใครทำอะไรเมื่อไร ย้อนตรวจสอบได้ทุกรายการ</div><div class="scroll"><table><tr><th>เวลา</th><th>ผู้ทำรายการ</th><th>รายการ</th></tr>' + (l || '<tr><td colspan="3" class="empty">ยังไม่มีรายการ</td></tr>') + "</table></div></div>";
}

