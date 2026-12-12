/* หน้าผู้จัดโครงการ: สร้างงาน เช็กชื่อ */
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

function checkin(id, v) { act("set_check_in", { p_slot_id: id, p_value: v }, v ? "เช็กชื่อแล้ว" : "ยกเลิกการเช็กชื่อแล้ว"); }

