/* หน้าโปรไฟล์ส่วนตัว: แก้ไขชื่อ รหัสนิสิต ช่องทางติดต่อ กีฬาที่ถนัด และเลือกอวาตาร์ */
var AVATAR_CHOICES = [
  { key: "whistle", label: "ผู้ตัดสิน", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"/><path d="M7 14c0-2.5 2.2-4 5-4s5 1.5 5 4v2H7z"/><path d="M5 11h14"/><circle cx="17" cy="19" r="3"/><path d="M14 19H6l-2 2h8"/></svg>' },
  { key: "football", label: "ฟุตบอล/ฟุตซอล", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="12 7 16 10 14.5 15 9.5 15 8 10"/><path d="M12 3v4M20.5 9.5L16 10M17.5 19L14.5 15M6.5 19L9.5 15M3.5 9.5L8 10"/></svg>' },
  { key: "basketball", label: "บาสเกตบอล", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/><path d="M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8"/></svg>' },
  { key: "volleyball", label: "วอลเลย์บอล", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 12c0-4.5 3-7.5 7.5-7.5M12 12c-4 2.2-5 6.5-2.8 10.2M12 12c4 2.2 8.2 1 10.2-2.8"/></svg>' },
  { key: "badminton", label: "แบดมินตัน", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4l6 6-8 8-6-6z"/><path d="M6 18l-2 2"/><path d="M15 5l4 4"/></svg>' },
  { key: "running", label: "กรีฑา/งานวิ่ง", svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="5" r="2"/><path d="M9 20l2-5 4 2v4"/><path d="M7 12l4-3 4 2 3-2"/></svg>' }
];

var selectedAvatarKey = "";

function avatarSvgByKey(key) {
  var found = AVATAR_CHOICES.find(function (a) { return a.key === key; });
  return (found || AVATAR_CHOICES[0]).svg;
}

function selectAvatar(key) {
  selectedAvatarKey = key;
  document.querySelectorAll(".avatar-opt").forEach(function (el) {
    el.classList.toggle("on", el.getAttribute("data-key") === key);
  });
  var prev = document.querySelector(".profile-avatar-preview");
  if (prev) prev.innerHTML = avatarSvgByKey(key);
}

function profileView() {
  if (!me) return '<div class="card empty">กรุณาเข้าสู่ระบบก่อน</div>';

  var currentKey = selectedAvatarKey || me.avatar_icon || "whistle";
  selectedAvatarKey = currentKey;

  var displayName = me.full_name || me.display_name || "";
  var avatarGrid = AVATAR_CHOICES.map(function (a) {
    var active = a.key === currentKey ? " on" : "";
    return '<button type="button" class="avatar-opt' + active + '" data-key="' + a.key + '" onclick="selectAvatar(\'' + a.key + '\')">' +
      a.svg + "<span>" + esc(a.label) + "</span></button>";
  }).join("");

  return '<div class="card">' +
    '<div class="row">' +
      '<div style="display:flex;gap:12px;align-items:center">' +
        '<div class="profile-avatar-preview">' + avatarSvgByKey(currentKey) + "</div>" +
        "<div><h3>" + esc(displayName) + ' <span class="tag">' + esc(roleName(me.role)) + "</span></h3>" +
        '<div class="meta">' + esc(me.email || "") + (me.student_id ? " • รหัสนิสิต " + esc(me.student_id) : "") + "</div></div>" +
      "</div>" +
    "</div>" +
  "</div>" +

  '<div class="card">' +
    "<h3>ปรับแต่งข้อมูลโปรไฟล์</h3>" +
    '<div class="meta" style="margin-bottom:12px">ชื่อที่ตั้งไว้จะแสดงในตารางจองตำแหน่งผู้ตัดสิน และข้อมูลติดต่อช่วยให้ผู้จัดประสานงานได้สะดวกขึ้น</div>' +
    '<form onsubmit="saveMyProfile(event)">' +
      '<label style="margin-bottom:12px">เลือกไอคอนประจำตัว<div class="avatar-grid">' + avatarGrid + "</div></label>" +
      '<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">' +
        '<label>ชื่อ-นามสกุลที่แสดงในระบบ *<input id="pf_name" required maxlength="60" value="' + esc(displayName) + '" placeholder="เช่น คริสต์มาส เหลือสุข"></label>' +
        '<label>รหัสนิสิต (ถ้ามี)<input id="pf_sid" maxlength="20" value="' + esc(me.student_id || "") + '" placeholder="เช่น 6710xxxxxx"></label>' +
        '<label>เบอร์โทร / LINE ID สำหรับติดต่อ<input id="pf_contact" maxlength="80" value="' + esc(me.contact_info || "") + '" placeholder="เช่น 08x-xxx-xxxx / line: chris"></label>' +
        '<label>ชนิดกีฬาที่ถนัดตัดสิน<input id="pf_sport" maxlength="80" value="' + esc(me.fav_sport || "") + '" placeholder="เช่น ฟุตซอล, บาสเกตบอล, กรีฑา"></label>' +
      "</div>" +
      '<div style="margin-top:14px;display:flex;gap:8px;align-items:center">' +
        '<button type="submit" class="btn gold">บันทึกการเปลี่ยนแปลง</button>' +
      "</div>" +
    "</form>" +
  "</div>";
}

async function saveMyProfile(ev) {
  ev.preventDefault();
  try {
    var payload = {
      p_full_name: $("pf_name").value,
      p_student_id: $("pf_sid").value,
      p_contact_info: $("pf_contact").value,
      p_fav_sport: $("pf_sport").value,
      p_avatar_icon: selectedAvatarKey || "whistle"
    };

    var res = await sb.rpc("update_my_profile", payload);
    if (res && res.error) {
      toast(res.error.message || "บันทึกโปรไฟล์ไม่สำเร็จ");
      return;
    }

    me.full_name = payload.p_full_name.trim();
    me.student_id = payload.p_student_id.trim();
    me.contact_info = payload.p_contact_info.trim();
    me.fav_sport = payload.p_fav_sport.trim();
    me.avatar_icon = payload.p_avatar_icon;

    toast("บันทึกโปรไฟล์เรียบร้อยแล้ว");
    if (typeof render === "function") render();
  } catch (err) {
    toast((err && err.message) ? err.message : "เกิดข้อผิดพลาดระหว่างบันทึก");
  }
}
