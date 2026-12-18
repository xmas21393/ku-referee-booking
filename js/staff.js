/* หน้าผู้จัดโครงการ: สร้างงาน แก้ไข/ยกเลิกงาน แนบ QR Code กลุ่ม LINE แจ้งผู้จอง เช็กชื่อ จ่ายค่าตอบแทน และดูโปรไฟล์ผู้จอง */
var editingEventId = null;
var inspectingProfile = null;

function readQrAsDataUrl(fileInputId) {
  var inp = document.getElementById(fileInputId);
  if (!inp || !inp.files || !inp.files[0]) return Promise.resolve(null);
  return new Promise(function (resolve) {
    var reader = new FileReader();
    reader.onload = function (e) { resolve(e.target.result); };
    reader.onerror = function () { resolve(null); };
    reader.readAsDataURL(inp.files[0]);
  });
}

function findUserProfile(userId) {
  return (D.users || []).find(function (u) { return String(u.id) === String(userId); }) || null;
}

function onOpenProfileBtn(btn) {
  openRefereeProfile(btn.dataset.uid, btn.dataset.name, btn.dataset.sport, btn.dataset.pos);
}

function onCheckinBtn(btn) {
  checkin(+btn.dataset.slotId, btn.dataset.val === "1", btn.dataset.name);
}

function onPaidBtn(btn) {
  togglePaid(+btn.dataset.slotId, btn.dataset.val === "1", btn.dataset.name);
}

function onCopyContactBtn(btn) {
  copyContactText(btn.dataset.contact);
}

function openRefereeProfile(userId, fallbackName, sportName, positionNo) {
  var u = findUserProfile(userId) || {};
  inspectingProfile = {
    id: userId,
    full_name: u.full_name || fallbackName || "ไม่ระบุชื่อ",
    student_id: u.student_id || "",
    contact_info: u.contact_info || u.phone || "",
    fav_sport: u.fav_sport || "",
    avatar_icon: u.avatar_icon || "whistle",
    role: u.role || "student",
    sportName: sportName || "",
    positionNo: positionNo || ""
  };
  render();
}

function closeRefereeProfile() {
  inspectingProfile = null;
  render();
}

function copyContactText(text) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      toast("คัดลอกข้อมูลติดต่อแล้ว: " + text);
    }).catch(function () {
      toast("ข้อมูลติดต่อ: " + text);
    });
  } else {
    toast("ข้อมูลติดต่อ: " + text);
  }
}

function refereeProfileModalHtml() {
  if (!inspectingProfile) return "";
  var p = inspectingProfile;
  var avHtml = (typeof avatarSvgByKey === "function")
    ? '<div class="profile-avatar-preview">' + avatarSvgByKey(p.avatar_icon) + '</div>'
    : "";
  var contactDisplay = p.contact_info
    ? '<strong>' + esc(p.contact_info) + '</strong> <button type="button" class="btn gold" style="padding:3px 10px;font-size:0.8rem;margin-left:6px" data-contact="' + esc(p.contact_info) + '" onclick="onCopyContactBtn(this)">คัดลอก</button>'
    : '<span class="meta">ยังไม่ได้ระบุช่องทางติดต่อในหน้าโปรไฟล์</span>';

  return (
    '<div style="position:fixed;inset:0;background:rgba(0,0,0,0.62);z-index:9000;display:flex;align-items:center;justify-content:center;padding:16px" onclick="if(event.target===this)closeRefereeProfile()">' +
      '<div class="card" style="max-width:440px;width:100%;margin:0;box-shadow:0 16px 40px rgba(0,0,0,0.35);border-top:5px solid var(--gold)">' +
        '<div class="row" style="align-items:center;margin-bottom:12px">' +
          '<div style="display:flex;gap:12px;align-items:center">' +
            avHtml +
            '<div>' +
              '<h3 style="margin:0">' + esc(p.full_name) + '</h3>' +
              '<div class="meta">' + esc(roleName(p.role)) + (p.sportName ? ' &bull; ' + esc(p.sportName) + ' (ตำแหน่ง ' + esc(p.positionNo) + ')' : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn alt" style="padding:4px 10px" onclick="closeRefereeProfile()">ปิด</button>' +
        '</div>' +
        '<div style="display:grid;gap:8px;padding:12px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:0.92rem">' +
          '<div><span class="meta">รหัสนิสิต:</span> <strong>' + esc(p.student_id || "ไม่ได้ระบุ") + '</strong></div>' +
          '<div><span class="meta">เบอร์โทร / LINE ID:</span> ' + contactDisplay + '</div>' +
          '<div><span class="meta">กีฬาที่ถนัดตัดสิน:</span> <strong>' + esc(p.fav_sport || "ไม่ได้ระบุ") + '</strong></div>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function startEditEvent(id) {
  editingEventId = (editingEventId === id) ? null : id;
  render();
}

async function submitEditEvent(e, id) {
  e.preventDefault();
  var f = e.target;
  var s = +f.s.value, en = +f.e.value, n = +f.n.value, pay = +f.pay.value;
  if (en <= s) return toast("เวลาจบต้องหลังเวลาเริ่ม");
  var lineUrlVal = (f.line_group_url ? f.line_group_url.value.trim() : "") || null;

  try {
    var qrData = await readQrAsDataUrl("edit-ev-line-qr-" + id);
    await act("update_event", {
      p_event_id: id,
      p_sport: f.sport.value.trim(),
      p_venue: f.venue.value.trim(),
      p_date: f.date.value,
      p_start: s,
      p_end: en,
      p_pay: pay,
      p_slots: n,
      p_notice: f.notice.value.trim()
    }, "แก้ไขงานแล้ว");

    var patch = { line_group_url: lineUrlVal };
    if (qrData) patch.line_qr_url = qrData;

    var up = await sb.from("events").update(patch).eq("id", id);
    if (up.error) {
      toast("บันทึกรูปไม่สำเร็จ: " + up.error.message);
    } else if (qrData || lineUrlVal) {
      toast("บันทึกรูป QR Code / ลิงก์กลุ่ม LINE สำเร็จ");
    }

    editingEventId = null;
    if (typeof loadData === "function") {
      await loadData();
    }
    render();
  } catch (err) {
    toast("เกิดข้อผิดพลาด: " + err.message);
  }
}

async function saveLineQrForNewEvent(formEl) {
  var lineUrlVal = (formEl.line_group_url ? formEl.line_group_url.value.trim() : "") || null;
  var qrData = await readQrAsDataUrl("ev-line-qr");
  if (!qrData && !lineUrlVal) return;

  var sportVal = formEl.sport.value.trim();
  var dateVal = formEl.date.value;

  setTimeout(async function () {
    var res = await sb.from("events")
      .select("id")
      .eq("sport", sportVal)
      .eq("event_date", dateVal)
      .order("id", { ascending: false })
      .limit(1);

    if (res.error) {
      toast("หางานที่สร้างไม่เจอ: " + res.error.message);
      return;
    }
    if (res.data && res.data[0]) {
      var patch = {};
      if (qrData) patch.line_qr_url = qrData;
      if (lineUrlVal) patch.line_group_url = lineUrlVal;

      var up = await sb.from("events").update(patch).eq("id", res.data[0].id);
      if (up.error) {
        toast("บันทึกรูปไม่สำเร็จ: " + up.error.message);
      } else {
        toast("แนบ QR Code / ลิงก์กลุ่ม LINE สำเร็จ");
      }
      if (typeof loadData === "function") {
        await loadData();
        render();
      }
    }
  }, 1000);
}

function cancelEventJob(id) {
  var reasonInput = $("cancel-reason-" + id);
  var reason = reasonInput ? reasonInput.value.trim() : "";
  showConfirmModal({
    title: "ยืนยันยกเลิกรายการแข่งขัน",
    message: "ยืนยันยกเลิกงานนี้หรือไม่? ระบบจะปิดรับสมัครและส่งแจ้งเตือนไปยังนิสิตที่จองไว้ทุกคนทันที",
    confirmText: "ยืนยันยกเลิกงานนี้",
    tone: "danger",
    onConfirm: function () {
      act("cancel_event", {
        p_event_id: id,
        p_reason: reason || "ผู้จัดโครงการยกเลิกรายการแข่งขัน"
      }, "ยกเลิกงานและแจ้งผู้จองแล้ว");
    }
  });
}

function org() {
  var h = refereeProfileModalHtml() +
    '<div class="card"><h3>สร้างงานใหม่</h3>' +
    '<form class="grid" id="f" onsubmit="saveLineQrForNewEvent(this)">' +
      '<label>กีฬา<input name="sport" required placeholder="เช่น ฟุตซอล"></label>' +
      '<label>สนาม<input name="venue" required></label>' +
      '<label>วันที่<input name="date" type="date" required></label>' +
      '<label>เริ่ม (ชม.)<input name="s" type="number" min="0" max="23" value="16" required></label>' +
      '<label>จบ (ชม.)<input name="e" type="number" min="1" max="24" value="18" required></label>' +
      '<label>จำนวนตำแหน่ง<input name="n" type="number" min="1" max="8" value="2" required></label>' +
      '<label>ค่าตอบแทน<input name="pay" type="number" min="0" value="100" required></label>' +
      '<label style="grid-column:1/-1">ลิงก์เข้ากลุ่ม LINE (ไม่บังคับ)<input id="ev-line-url" name="line_group_url" type="url" placeholder="https://line.me/ti/g/..."></label>' +
      '<label style="grid-column:1/-1">อัปโหลดรูป QR Code กลุ่ม LINE (JPG/PNG)<input id="ev-line-qr" type="file" accept="image/*"></label>' +
      '<label>&nbsp;<button class="btn" type="submit">เปิดรับสมัคร</button></label>' +
    '</form></div>';

  D.events.slice().reverse().forEach(function (ev) {
    var slots = boardOf(ev.id);
    var bookedPeople = slots.filter(function (b) { return b.user_id; });
    var isCancelled = ev.status === "cancelled";
    var isEditing = editingEventId === ev.id;
    var hasQr = Boolean(ev.line_qr_url || ev.line_group_url);

    h += '<div class="card"><div class="row"><div><h3>' + esc(ev.sport) + (isCancelled ? ' <span class="tag" style="background:var(--red-soft);color:var(--red)">ยกเลิกแล้ว</span>' : '') + '</h3><div class="meta">' + dt(ev.event_date) + " " + ev.start_hour + ".00-" + ev.end_hour + '.00 น. ณ ' + esc(ev.venue) + '</div></div>';

    if (!isCancelled) {
      var qrViewBtn = hasQr && typeof showLineQrModal === "function"
        ? '<button type="button" class="btn" style="background:#06c755;border-color:#06c755" onclick="showLineQrModal(' + ev.id + ')">ดู QR กลุ่ม LINE</button>'
        : '';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' + qrViewBtn + '<button type="button" class="btn gold" onclick="startEditEvent(' + ev.id + ')">' + (isEditing ? "ปิดฟอร์มแก้ไข" : "แก้ไขงาน") + '</button><button type="button" class="btn alt" onclick="cancelEventJob(' + ev.id + ')">ยกเลิกงาน</button></div>';
    }
    h += '</div>';

    if (isCancelled && ev.cancel_reason) {
      h += '<div class="note" style="margin-top:10px;background:var(--red-soft);color:var(--red)">เหตุผลที่ยกเลิก: ' + esc(ev.cancel_reason) + '</div>';
    }

    var bookedLinks = bookedPeople.map(function (b) {
      var u = findUserProfile(b.user_id);
      var contactHint = (u && (u.contact_info || u.phone)) ? " &bull; " + esc(u.contact_info || u.phone) : "";
      return '<button type="button" class="tag" style="border:0;cursor:pointer;margin:2px 4px 2px 0" data-uid="' + esc(b.user_id) + '" data-name="' + esc(b.display_name) + '" data-sport="' + esc(ev.sport) + '" data-pos="' + b.position + '" onclick="onOpenProfileBtn(this)">' +
        'ตำแหน่ง ' + b.position + ': ' + esc(b.display_name) + contactHint + ' (ดูโปรไฟล์)</button>';
    }).join(" ");

    h += '<div class="meta" style="margin-top:8px">ผู้ที่จองไว้ (' + bookedPeople.length + ' คน): ' + (bookedPeople.length ? bookedLinks : "ยังไม่มีผู้จอง") + '</div>';

    if (!isCancelled) {
      h += '<div class="row" style="margin-top:8px;gap:8px"><input id="cancel-reason-' + ev.id + '" placeholder="เหตุผลยกเลิก / ข้อความแจ้งผู้จอง (ถ้ามี)" style="flex:1 1 240px"></div>';
    }

    if (isEditing && !isCancelled) {
      h += '<form class="grid" style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--line)" onsubmit="submitEditEvent(event,' + ev.id + ')">' +
        '<label>กีฬา<input name="sport" value="' + esc(ev.sport) + '" required></label>' +
        '<label>สนาม<input name="venue" value="' + esc(ev.venue) + '" required></label>' +
        '<label>วันที่<input name="date" type="date" value="' + esc(ev.event_date) + '" required></label>' +
        '<label>เริ่ม (ชม.)<input name="s" type="number" min="0" max="23" value="' + ev.start_hour + '" required></label>' +
        '<label>จบ (ชม.)<input name="e" type="number" min="1" max="24" value="' + ev.end_hour + '" required></label>' +
        '<label>จำนวนตำแหน่ง<input name="n" type="number" min="1" max="8" value="' + Math.max(slots.length, 1) + '" required></label>' +
        '<label>ค่าตอบแทน<input name="pay" type="number" min="0" value="' + ev.pay_baht + '" required></label>' +
        '<label style="grid-column:1/-1">ลิงก์เข้ากลุ่ม LINE<input name="line_group_url" type="url" value="' + esc(ev.line_group_url || "") + '" placeholder="https://line.me/ti/g/..."></label>' +
        '<label style="grid-column:1/-1">เปลี่ยนรูป QR Code กลุ่ม LINE (เว้นว่างไว้ถ้าใช้รูปเดิม)<input id="edit-ev-line-qr-' + ev.id + '" type="file" accept="image/*"></label>' +
        '<label style="grid-column:1/-1">ข้อความแจ้งผู้ที่จองไว้<input name="notice" placeholder="เช่น เลื่อนเวลาเริ่มเป็น 16.30 น. หรือย้ายไปสนามในร่ม"></label>' +
        '<div style="grid-column:1/-1"><button class="btn" type="submit">บันทึกการแก้ไขและแจ้งผู้จอง</button></div>' +
        '</form>';
    }

    h += '<div class="slots">';
    slots.forEach(function (b) {
      if (b.user_id) {
        var payBadge = b.paid
          ? '<span class="tag" style="margin-top:2px">จ่ายค่าตอบแทนแล้ว (' + ev.pay_baht + ' บ.)</span>'
          : '<span class="tag pay" style="margin-top:2px">ยังไม่จ่าย (' + ev.pay_baht + ' บ.)</span>';
        var payBtn = !isCancelled
          ? '<button type="button" class="btn' + (b.paid ? " alt" : " gold") + '" style="padding:4px 8px;font-size:0.8rem" data-slot-id="' + b.id + '" data-val="' + (b.paid ? "0" : "1") + '" data-name="' + esc(b.display_name) + '" onclick="onPaidBtn(this)">' + (b.paid ? "ยกเลิกสถานะจ่ายเงิน" : "บันทึกจ่ายเงินแล้ว") + '</button>'
          : "";
        var checkinBtn = !isCancelled
          ? '<button type="button" class="btn' + (b.checked_in ? " alt" : "") + '" data-slot-id="' + b.id + '" data-val="' + (b.checked_in ? "0" : "1") + '" data-name="' + esc(b.display_name) + '" onclick="onCheckinBtn(this)">' + (b.checked_in ? "ยกเลิกเช็กชื่อ" : "เช็กชื่อว่ามาจริง") + '</button>'
          : '<span class="meta">ยกเลิกงาน</span>';

        h += '<div class="slot ' + (b.checked_in ? "done" : "taken") + '">' +
          '<span class="no">' + b.position + '</span>' +
          '<span class="who">' + esc(b.display_name) + '</span>' +
          payBadge +
          '<button type="button" class="btn gold" style="padding:4px 8px;font-size:0.8rem" data-uid="' + esc(b.user_id) + '" data-name="' + esc(b.display_name) + '" data-sport="' + esc(ev.sport) + '" data-pos="' + b.position + '" onclick="onOpenProfileBtn(this)">ดูโปรไฟล์ / ติดต่อ</button>' +
          checkinBtn +
          payBtn +
          "</div>";
      } else {
        h += '<div class="slot"><span class="no">' + b.position + '</span><span class="meta">' + (isCancelled ? "ปิดรับ" : "ยังไม่มีคนจอง") + '</span></div>';
      }
    });
    h += "</div></div>";
  });
  return h;
}

function checkin(id, v, whoName) {
  showConfirmModal({
    title: v ? "ยืนยันเช็กชื่อผู้ตัดสิน" : "ยกเลิกการเช็กชื่อ",
    message: (v ? "ยืนยันว่า " : "ต้องการยกเลิกการเช็กชื่อของ ") + (whoName || "นิสิต") + (v ? " มาปฏิบัติหน้าที่จริงใช่หรือไม่?" : " ใช่หรือไม่?"),
    confirmText: v ? "ยืนยันเช็กชื่อมาจริง" : "ยืนยันยกเลิกเช็กชื่อ",
    tone: v ? "ok" : "danger",
    onConfirm: function () {
      act("set_check_in", { p_slot_id: id, p_value: v }, v ? "เช็กชื่อแล้ว" : "ยกเลิกการเช็กชื่อแล้ว");
    }
  });
}

function togglePaid(id, v, whoName) {
  showConfirmModal({
    title: v ? "ยืนยันบันทึกจ่ายค่าตอบแทน" : "ยกเลิกสถานะการจ่ายเงิน",
    message: (v ? "ยืนยันการจ่ายค่าตอบแทนให้ " : "ยกเลิกสถานะจ่ายเงินของ ") + (whoName || "นิสิต") + " ใช่หรือไม่?",
    confirmText: v ? "ยืนยันจ่ายเงินแล้ว" : "ยืนยันยกเลิกสถานะ",
    tone: v ? "warn" : "danger",
    onConfirm: function () {
      act("set_paid", { p_slot_id: id, p_value: v }, v ? "บันทึกการจ่ายค่าตอบแทนแล้ว" : "ยกเลิกสถานะการจ่ายเงินแล้ว");
    }
  });
}
