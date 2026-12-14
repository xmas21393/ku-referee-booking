/* หน้าแอดมิน: จัดการผู้ใช้และสิทธิ์ ดูข้อมูลติดต่อ สรุปชั่วโมง และประวัติการทำรายการ */
function setAdminUserRole(userId, role) {
  if (me && String(me.id) === String(userId) && role !== "admin") {
    toast("ไม่สามารถลดสิทธิ์แอดมินของบัญชีตัวเองได้");
    if (typeof render === "function") render();
    return;
  }

  sb.from("profiles")
    .update({ role: role })
    .eq("id", userId)
    .then(function (res) {
      if (res && res.error) {
        toast("อัปเดตสิทธิ์ไม่สำเร็จ: " + res.error.message);
        if (typeof render === "function") render();
        return;
      }
      D.users = D.users.map(function (u) {
        return String(u.id) === String(userId) ? Object.assign({}, u, { role: role }) : u;
      });
      toast("อัปเดตสิทธิ์เป็น " + roleName(role) + " แล้ว");
      if (typeof render === "function") {
        render();
      } else if (typeof load === "function") {
        load();
      }
    });
}

function admin() {
  var name = {}, tot = {}, r = "", l = "", uRows = "";
  D.users.forEach(function (u) { name[u.id] = u.full_name; });
  D.done.forEach(function (s) { tot[s.user_id] = (tot[s.user_id] || 0) + s.events.end_hour - s.events.start_hour; });

  D.users.forEach(function (u) {
    var curRole = u.role || "student";
    var isSelf = me && String(me.id) === String(u.id);
    var contactText = u.contact_info || u.phone || "-";
    uRows +=
      "<tr>" +
      "<td><div><strong>" + esc(u.full_name || "-") + "</strong>" + (isSelf ? ' <span class="tag pay">บัญชีคุณ</span>' : "") + '</div><div class="meta">ติดต่อ: ' + esc(contactText) + (u.fav_sport ? ' • ถนัด: ' + esc(u.fav_sport) : '') + "</div></td>" +
      "<td>" + esc(u.student_id || "-") + "</td>" +
      '<td><span class="tag' + (curRole === "admin" ? " pay" : "") + '">' + esc(roleName(curRole)) + "</span></td>" +
      '<td style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
        (typeof openRefereeProfile === "function"
          ? '<button type="button" class="btn gold" style="padding:4px 10px;font-size:0.82rem" onclick="openRefereeProfile(\'' + esc(u.id) + '\',\'' + esc(u.full_name || "").replace(/'/g, "\\'") + '\')">ดูโปรไฟล์</button>'
          : '') +
        '<select aria-label="สิทธิ์ของ ' + esc(u.full_name || "") + '" onchange="setAdminUserRole(\'' + esc(u.id) + '\', this.value)">' +
        '<option value="student"' + (curRole === "student" ? " selected" : "") + ">นิสิต (student)</option>" +
        '<option value="organizer"' + (curRole === "organizer" ? " selected" : "") + ">ผู้จัดโครงการ (organizer)</option>" +
        '<option value="admin"' + (curRole === "admin" ? " selected" : "") + ">แอดมิน (admin)</option>" +
        "</select>" +
      "</td>" +
      "</tr>";
  });

  D.users.filter(function (u) { return u.role === "student"; }).forEach(function (u) {
    r += "<tr><td>" + esc(u.student_id) + "</td><td>" + esc(u.full_name) + "</td><td>" + (tot[u.id] || 0) + "</td></tr>";
  });

  D.log.forEach(function (x) {
    l += "<tr><td>" + esc(new Date(x.at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + "</td><td>" + esc(name[x.actor] || "-") + "</td><td>" + esc(x.action) + " " + esc(x.detail) + "</td></tr>";
  });

  var modalHtml = (typeof refereeProfileModalHtml === "function") ? refereeProfileModalHtml() : "";

  return (
    modalHtml +
    '<div class="card"><h3>จัดการผู้ใช้และสิทธิ์</h3><div class="meta">เปลี่ยนสิทธิ์นิสิต ผู้จัดโครงการ หรือแอดมินผ่านหน้าเว็บได้ทันที</div><div class="note">เลือกสิทธิ์ใหม่ในช่องด้านขวา ระบบจะอัปเดตลง Supabase ทันทีโดยไม่ต้องรัน SQL</div><div class="scroll"><table><tr><th>ผู้ใช้งาน</th><th>รหัสนิสิต</th><th>สิทธิ์ปัจจุบัน</th><th>จัดการ / เปลี่ยนสิทธิ์</th></tr>' +
    (uRows || '<tr><td colspan="4" class="empty">ยังไม่มีข้อมูลผู้ใช้</td></tr>') +
    '</table></div></div>' +
    '<div class="card"><h3>สรุปชั่วโมงนิสิต</h3><div class="scroll"><table><tr><th>รหัสนิสิต</th><th>ชื่อ</th><th>ชั่วโมงที่นับแล้ว</th></tr>' +
    (r || '<tr><td colspan="3" class="empty">ยังไม่มีนิสิตสมัคร</td></tr>') +
    '</table></div></div>' +
    '<div class="card"><h3>ประวัติการจอง ยกเลิก และเช็กชื่อ</h3><div class="meta">ใครทำอะไรเมื่อไร ย้อนตรวจสอบได้ทุกรายการ</div><div class="scroll"><table><tr><th>เวลา</th><th>ผู้ทำรายการ</th><th>รายการ</th></tr>' +
    (l || '<tr><td colspan="3" class="empty">ยังไม่มีรายการ</td></tr>') +
    "</table></div></div>"
  );
}
