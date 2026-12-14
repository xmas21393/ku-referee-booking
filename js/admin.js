/* หน้าแอดมิน: จัดการผู้ใช้และสิทธิ์ ส่งรีเซ็ตรหัสผ่าน ดูข้อมูลติดต่อ ส่งออก Excel/CSV และประวัติ */
function onAdminRoleSelect(sel) {
  setAdminUserRole(sel.dataset.uid, sel.value);
}

function onAdminProfileBtn(btn) {
  if (typeof openRefereeProfile === "function") {
    openRefereeProfile(btn.dataset.uid, btn.dataset.name);
  }
}

function onAdminResetBtn(btn) {
  sendMemberPasswordReset(btn.dataset.email, btn.dataset.name);
}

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

function sendMemberPasswordReset(email, fullName) {
  if (!email) {
    toast("ไม่พบอีเมลของบัญชีนี้ กรุณารันไฟล์ SQL 003-profile-email.sql ก่อน");
    return;
  }
  showConfirmModal({
    title: "ส่งอีเมลรีเซ็ตรหัสผ่าน",
    message: "ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมล " + email + " ของ " + (fullName || "สมาชิก") + " ใช่หรือไม่?",
    confirmText: "ส่งอีเมลรีเซ็ตรหัส",
    tone: "warn",
    onConfirm: async function () {
      var redirectUrl = window.location.origin + window.location.pathname;
      var res = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
      if (res && res.error) {
        toast("ส่งอีเมลไม่สำเร็จ: " + res.error.message);
        return;
      }
      toast("ส่งลิงก์รีเซ็ตรหัสผ่านไปที่ " + email + " เรียบร้อยแล้ว");
    }
  });
}

function exportHoursCsv() {
  var tot = {}, paidSum = {}, unpaidSum = {};
  D.done.forEach(function (s) {
    var h = s.events.end_hour - s.events.start_hour;
    var pay = s.events.pay_baht || 0;
    tot[s.user_id] = (tot[s.user_id] || 0) + h;
    if (s.paid) paidSum[s.user_id] = (paidSum[s.user_id] || 0) + pay;
    else unpaidSum[s.user_id] = (unpaidSum[s.user_id] || 0) + pay;
  });

  var lines = [
    ["รหัสนิสิต", "ชื่อ-นามสกุล", "อีเมล", "ช่องทางติดต่อ", "กีฬาที่ถนัด", "ชั่วโมงที่นับแล้ว", "ค่าตอบแทนที่จ่ายแล้ว (บาท)", "ค่าตอบแทนค้างจ่าย (บาท)"].join(",")
  ];

  D.users.filter(function (u) { return (u.role || "student") === "student"; }).forEach(function (u) {
    var row = [
      '"' + String(u.student_id || "-").replace(/"/g, '""') + '"',
      '"' + String(u.full_name || "-").replace(/"/g, '""') + '"',
      '"' + String(u.email || "-").replace(/"/g, '""') + '"',
      '"' + String(u.contact_info || u.phone || "-").replace(/"/g, '""') + '"',
      '"' + String(u.fav_sport || "-").replace(/"/g, '""') + '"',
      tot[u.id] || 0,
      paidSum[u.id] || 0,
      unpaidSum[u.id] || 0
    ];
    lines.push(row.join(","));
  });

  var csvContent = "\uFEFF" + lines.join("\r\n");
  var blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "สรุปชั่วโมงผู้ตัดสิน_พลศึกษา_มก_" + today() + ".csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast("ดาวน์โหลดไฟล์สรุปชั่วโมง (Excel/CSV) แล้ว");
}

function admin() {
  var name = {}, tot = {}, paidSum = {}, unpaidSum = {}, r = "", l = "", uRows = "";
  D.users.forEach(function (u) { name[u.id] = u.full_name; });
  D.done.forEach(function (s) {
    var h = s.events.end_hour - s.events.start_hour;
    var pay = s.events.pay_baht || 0;
    tot[s.user_id] = (tot[s.user_id] || 0) + h;
    if (s.paid) paidSum[s.user_id] = (paidSum[s.user_id] || 0) + pay;
    else unpaidSum[s.user_id] = (unpaidSum[s.user_id] || 0) + pay;
  });

  D.users.forEach(function (u) {
    var curRole = u.role || "student";
    var isSelf = me && String(me.id) === String(u.id);
    var contactText = u.contact_info || u.phone || "-";

    uRows +=
      "<tr>" +
      "<td><div><strong>" + esc(u.full_name || "-") + "</strong>" + (isSelf ? ' <span class="tag pay">บัญชีคุณ</span>' : "") + "</div>" +
        '<div class="meta">อีเมล: ' + esc(u.email || "-") + "</div>" +
        '<div class="meta">ติดต่อ: ' + esc(contactText) + (u.fav_sport ? ' &bull; ถนัด: ' + esc(u.fav_sport) : '') + "</div></td>" +
      "<td>" + esc(u.student_id || "-") + "</td>" +
      '<td><span class="tag' + (curRole === "admin" ? " pay" : "") + '">' + esc(roleName(curRole)) + "</span></td>" +
      '<td style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
        (typeof openRefereeProfile === "function"
          ? '<button type="button" class="btn gold" style="padding:4px 10px;font-size:0.82rem" data-uid="' + esc(u.id) + '" data-name="' + esc(u.full_name || "") + '" onclick="onAdminProfileBtn(this)">ดูโปรไฟล์</button>'
          : '') +
        '<button type="button" class="btn alt" style="padding:4px 10px;font-size:0.82rem" data-email="' + esc(u.email || "") + '" data-name="' + esc(u.full_name || "") + '" onclick="onAdminResetBtn(this)">ส่งรีเซ็ตรหัส</button>' +
        '<select aria-label="สิทธิ์ของ ' + esc(u.full_name || "") + '" data-uid="' + esc(u.id) + '" onchange="onAdminRoleSelect(this)">' +
        '<option value="student"' + (curRole === "student" ? " selected" : "") + ">นิสิต (student)</option>" +
        '<option value="organizer"' + (curRole === "organizer" ? " selected" : "") + ">ผู้จัดโครงการ (organizer)</option>" +
        '<option value="admin"' + (curRole === "admin" ? " selected" : "") + ">แอดมิน (admin)</option>" +
        "</select>" +
      "</td>" +
      "</tr>";
  });

  D.users.filter(function (u) { return u.role === "student"; }).forEach(function (u) {
    r += "<tr><td>" + esc(u.student_id) + "</td><td>" + esc(u.full_name) + "</td><td>" + (tot[u.id] || 0) + "</td><td>" + (paidSum[u.id] || 0) + "</td><td>" + (unpaidSum[u.id] || 0) + "</td></tr>";
  });

  D.log.forEach(function (x) {
    l += "<tr><td>" + esc(new Date(x.at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + "</td><td>" + esc(name[x.actor] || "-") + "</td><td>" + esc(x.action) + " " + esc(x.detail) + "</td></tr>";
  });

  var modalHtml = (typeof refereeProfileModalHtml === "function") ? refereeProfileModalHtml() : "";

  return (
    modalHtml +
    '<div class="card"><h3>จัดการผู้ใช้และสิทธิ์</h3><div class="meta">เปลี่ยนสิทธิ์นิสิต ผู้จัดโครงการ หรือแอดมิน และส่งอีเมลรีเซ็ตรหัสผ่านได้ทันที</div><div class="note">กดปุ่ม "ส่งรีเซ็ตรหัส" ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลของสมาชิกคนนั้น</div><div class="scroll"><table><tr><th>ผู้ใช้งาน</th><th>รหัสนิสิต</th><th>สิทธิ์ปัจจุบัน</th><th>จัดการ / เปลี่ยนสิทธิ์</th></tr>' +
    (uRows || '<tr><td colspan="4" class="empty">ยังไม่มีข้อมูลผู้ใช้</td></tr>') +
    '</table></div></div>' +
    '<div class="card">' +
      '<div class="row" style="margin-bottom:10px;align-items:center">' +
        '<div><h3>สรุปชั่วโมงนิสิตและค่าตอบแทน</h3><div class="meta">รวมเฉพาะรายการที่เช็กชื่อเข้าร่วมแล้ว</div></div>' +
        '<button type="button" class="btn gold" onclick="exportHoursCsv()">ส่งออก Excel / CSV</button>' +
      '</div>' +
      '<div class="scroll"><table><tr><th>รหัสนิสิต</th><th>ชื่อ</th><th>ชั่วโมงที่นับแล้ว</th><th>จ่ายแล้ว (บาท)</th><th>ค้างจ่าย (บาท)</th></tr>' +
      (r || '<tr><td colspan="5" class="empty">ยังไม่มีนิสิตสมัคร</td></tr>') +
      '</table></div></div>' +
    '<div class="card"><h3>ประวัติการจอง ยกเลิก และเช็กชื่อ</h3><div class="meta">ใครทำอะไรเมื่อไร ย้อนตรวจสอบได้ทุกรายการ</div><div class="scroll"><table><tr><th>เวลา</th><th>ผู้ทำรายการ</th><th>รายการ</th></tr>' +
    (l || '<tr><td colspan="3" class="empty">ยังไม่มีรายการ</td></tr>') +
    "</table></div></div>"
  );
}
