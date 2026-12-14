/* เข้าสู่ระบบ สมัครสมาชิก และโหลดโปรไฟล์ผู้ใช้ */
async function boot() {
  var r = await sb.auth.getSession();
  var s = r.data && r.data.session;
  if (!s) { me = null; return render(); }
  var p = await sb.from("profiles")
    .select("id,student_id,full_name,phone,contact_info,fav_sport,avatar_icon,role")
    .eq("id", s.user.id)
    .single();
  if (p.error) { toast("โหลดโปรไฟล์ไม่สำเร็จ: " + p.error.message); me = null; return render(); }
  me = Object.assign({ email: s.user.email || "" }, p.data);
  await loadData();
  render();
}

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
