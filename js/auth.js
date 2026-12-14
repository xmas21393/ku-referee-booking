/* เข้าสู่ระบบ สมัครสมาชิก รีเซ็ตรหัสผ่าน และโหลดโปรไฟล์ผู้ใช้ */
var resettingPassword = false;

sb.auth.onAuthStateChange(function (event) {
  if (event === "PASSWORD_RECOVERY") {
    resettingPassword = true;
    render();
  }
});

async function boot() {
  if (window.location.hash && window.location.hash.indexOf("type=recovery") !== -1) {
    resettingPassword = true;
  }
  var r = await sb.auth.getSession();
  var s = r.data && r.data.session;
  if (!s) {
    me = null;
    if (typeof stopRealtimeSync === "function") stopRealtimeSync();
    return render();
  }
  if (resettingPassword) { return render(); }
  var p = await sb.from("profiles")
    .select("id,student_id,full_name,email,phone,contact_info,fav_sport,avatar_icon,role")
    .eq("id", s.user.id)
    .single();
  if (p.error) { toast("โหลดโปรไฟล์ไม่สำเร็จ: " + p.error.message); me = null; return render(); }
  me = Object.assign({ email: s.user.email || "" }, p.data);
  await loadData();
  if (typeof startRealtimeSync === "function") startRealtimeSync();
  render();
}

function authView() {
  if (resettingPassword) {
    return '<div class="card auth"><h3>ตั้งรหัสผ่านใหม่</h3>' +
      '<div class="meta" style="margin-bottom:10px">กรุณากรอกรหัสผ่านใหม่ที่ต้องการใช้งาน (อย่างน้อย 6 ตัวอักษร)</div>' +
      '<form id="rf" class="grid">' +
      '<label>รหัสผ่านใหม่<input name="new_password" type="password" minlength="6" required autocomplete="new-password"></label>' +
      '<button class="btn btn-confirm-ok" type="submit">บันทึกรหัสผ่านใหม่</button></form></div>';
  }

  var up = mode === "signup";
  return '<div class="card auth"><h3>' + (up ? "สมัครใช้งาน" : "เข้าสู่ระบบ") + '</h3>' +
    '<form id="af" class="grid">' +
    '<label>อีเมล (แนะนำ @ku.th)<input name="email" type="email" required autocomplete="email"></label>' +
    '<label>รหัสผ่าน (อย่างน้อย 6 ตัว)<input name="password" type="password" minlength="6" required autocomplete="' + (up ? "new-password" : "current-password") + '"></label>' +
    (up ? '<label>ชื่อ-นามสกุล<input name="full_name" required></label><label>รหัสนิสิต (10 หลัก)<input name="student_id" required pattern="[0-9]{10}" inputmode="numeric"></label><label>เบอร์โทร<input name="phone" inputmode="tel"></label>' : '') +
    '<button class="btn" type="submit">' + (up ? "สมัคร" : "เข้าสู่ระบบ") + '</button></form>' +
    '<p class="meta">' + (up ? 'มีบัญชีแล้ว? <a href="#" id="sw">เข้าสู่ระบบ</a>' : 'ยังไม่มีบัญชี? <a href="#" id="sw">สมัครใช้งาน</a> &bull; <a href="#" id="forgot">ลืมรหัสผ่าน?</a>') + '</p></div>';
}

function bindAuth() {
  var rf = $("rf");
  if (rf) {
    rf.onsubmit = async function (e) {
      e.preventDefault();
      var pw = new FormData(rf).get("new_password");
      var res = await sb.auth.updateUser({ password: pw });
      if (res.error) return toast("เปลี่ยนรหัสผ่านไม่สำเร็จ: " + res.error.message);
      resettingPassword = false;
      window.history.replaceState(null, "", window.location.pathname);
      toast("เปลี่ยนรหัสผ่านเรียบร้อยแล้ว");
      boot();
    };
    return;
  }

  var f = $("af"); if (!f) return;
  $("sw").onclick = function (e) { e.preventDefault(); mode = mode === "login" ? "signup" : "login"; render(); };

  var forgotBtn = $("forgot");
  if (forgotBtn) {
    forgotBtn.onclick = async function (e) {
      e.preventDefault();
      var emailVal = (f.email && f.email.value || "").trim();
      if (!emailVal) return toast("กรุณากรอกอีเมลในช่องด้านบนก่อน แล้วกดลืมรหัสผ่าน");
      var redirectUrl = window.location.origin + window.location.pathname;
      var res = await sb.auth.resetPasswordForEmail(emailVal, { redirectTo: redirectUrl });
      if (res.error) return toast("ส่งอีเมลไม่สำเร็จ: " + res.error.message);
      toast("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ " + emailVal + " แล้ว");
    };
  }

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
