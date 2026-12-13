/* หน้าผู้จัดโครงการ: สร้างงาน แก้ไข/ยกเลิกงาน แจ้งผู้จอง เช็กชื่อ */
var editingEventId = null;

function startEditEvent(id) {
  editingEventId = (editingEventId === id) ? null : id;
  render();
}

function submitEditEvent(e, id) {
  e.preventDefault();
  var f = e.target;
  var s = +f.s.value, en = +f.e.value, n = +f.n.value, pay = +f.pay.value;
  if (en <= s) return toast("เวลาจบต้องหลังเวลาเริ่ม");
  act("update_event", {
    p_event_id: id,
    p_sport: f.sport.value.trim(),
    p_venue: f.venue.value.trim(),
    p_date: f.date.value,
    p_start: s,
    p_end: en,
    p_pay: pay,
    p_slots: n,
    p_notice: f.notice.value.trim()
  }, "แก้ไขงานและบันทึกแจ้งผู้จองแล้ว").then(function () {
    editingEventId = null;
    render();
  });
}

function cancelEventJob(id) {
  var reasonInput = $("cancel-reason-" + id);
  var reason = reasonInput ? reasonInput.value.trim() : "";
  if (!confirm("ยืนยันยกเลิกงานนี้หรือไม่? ระบบจะบันทึกแจ้งผู้ที่จองไว้ทันที")) return;
  act("cancel_event", {
    p_event_id: id,
    p_reason: reason || "ผู้จัดโครงการยกเลิกรายการแข่งขัน"
  }, "ยกเลิกงานและแจ้งผู้จองแล้ว");
}

function org() {
  var h = '<div class="card"><h3>สร้างงานใหม่</h3><form class="grid" id="f"><label>กีฬา<input name="sport" required placeholder="เช่น ฟุตซอล"></label><label>สนาม<input name="venue" required></label><label>วันที่<input name="date" type="date" required></label><label>เริ่ม (ชม.)<input name="s" type="number" min="0" max="23" value="16" required></label><label>จบ (ชม.)<input name="e" type="number" min="1" max="24" value="18" required></label><label>จำนวนตำแหน่ง<input name="n" type="number" min="1" max="8" value="2" required></label><label>ค่าตอบแทน<input name="pay" type="number" min="0" value="100" required></label><label>&nbsp;<button class="btn" type="submit">เปิดรับสมัคร</button></label></form></div>';

  D.events.slice().reverse().forEach(function (ev) {
    var slots = boardOf(ev.id);
    var bookedPeople = slots.filter(function (b) { return b.user_id; });
    var isCancelled = ev.status === "cancelled";
    var isEditing = editingEventId === ev.id;

    h += '<div class="card"><div class="row"><div><h3>' + esc(ev.sport) + (isCancelled ? ' <span class="tag" style="background:var(--red-soft);color:var(--red)">ยกเลิกแล้ว</span>' : '') + '</h3><div class="meta">' + dt(ev.event_date) + " " + ev.start_hour + ".00-" + ev.end_hour + '.00 น. ณ ' + esc(ev.venue) + '</div></div>';

    if (!isCancelled) {
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn gold" onclick="startEditEvent(' + ev.id + ')">' + (isEditing ? "ปิดฟอร์มแก้ไข" : "แก้ไขงาน") + '</button><button type="button" class="btn alt" onclick="cancelEventJob(' + ev.id + ')">ยกเลิกงาน</button></div>';
    }
    h += '</div>';

    if (isCancelled && ev.cancel_reason) {
      h += '<div class="note" style="margin-top:10px;background:var(--red-soft);color:var(--red)">เหตุผลที่ยกเลิก: ' + esc(ev.cancel_reason) + '</div>';
    }

    h += '<div class="meta" style="margin-top:8px">ผู้ที่จองไว้ (' + bookedPeople.length + ' คน): ' + (bookedPeople.length ? bookedPeople.map(function (b) { return "ตำแหน่ง " + b.position + " (" + esc(b.display_name) + ")"; }).join(", ") : "ยังไม่มีผู้จอง") + '</div>';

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
        '<label style="grid-column:1/-1">ข้อความแจ้งผู้ที่จองไว้<input name="notice" placeholder="เช่น เลื่อนเวลาเริ่มเป็น 16.30 น. หรือย้ายไปสนามในร่ม"></label>' +
        '<div style="grid-column:1/-1"><button class="btn" type="submit">บันทึกการแก้ไขและแจ้งผู้จอง</button></div>' +
        '</form>';
    }

    h += '<div class="slots">';
    slots.forEach(function (b) {
      h += b.user_id ? '<div class="slot ' + (b.checked_in ? "done" : "taken") + '"><span class="no">' + b.position + '</span><span class="who">' + esc(b.display_name) + '</span>' + (!isCancelled ? '<button class="btn' + (b.checked_in ? " alt" : "") + '" onclick="checkin(' + b.id + "," + !b.checked_in + ')">' + (b.checked_in ? "ยกเลิกเช็กชื่อ" : "เช็กชื่อว่ามาจริง") + "</button>" : '<span class="meta">ยกเลิกงาน</span>') + "</div>"
        : '<div class="slot"><span class="no">' + b.position + '</span><span class="meta">' + (isCancelled ? "ปิดรับ" : "ยังไม่มีคนจอง") + '</span></div>';
    });
    h += "</div></div>";
  });
  return h;
}

function checkin(id, v) { act("set_check_in", { p_slot_id: id, p_value: v }, v ? "เช็กชื่อแล้ว" : "ยกเลิกการเช็กชื่อแล้ว"); }
