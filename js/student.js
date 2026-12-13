/* หน้าของนิสิต: งานที่เปิดรับ จอง ยกเลิก ชั่วโมงของฉัน */
function boardOf(eid) { return D.board.filter(function (b) { return b.event_id === eid; }); }

function noticesBox() {
  var list = Array.isArray(D.notices) ? D.notices : [];
  if (!list.length) return "";
  return '<div class="card"><h3>การแจ้งเตือนจากผู้จัดโครงการ</h3>' +
    list.slice(0, 8).map(function (n) {
      var isCancel = n.kind === "cancelled";
      return '<div class="note" style="margin-bottom:8px;' + (isCancel ? 'background:var(--red-soft);color:var(--red)' : '') + '">' +
        '<strong>[' + (isCancel ? "ยกเลิกงาน" : "อัปเดตงาน") + ']</strong> ' + esc(n.message) +
        ' <span class="meta">(' + esc(new Date(n.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + ')</span></div>';
    }).join("") + '</div>';
}

function jobs() {
  var list = D.events.filter(function (e) { return e.event_date >= today(); });
  var h = noticesBox() + '<div class="note">กดจองได้เฉพาะตำแหน่งว่าง ยกเลิกได้เฉพาะของตัวเอง และทุกการจองมีบันทึกว่าใครทำเมื่อไร</div>';
  list.forEach(function (ev) {
    var isCancelled = ev.status === "cancelled";
    h += '<div class="card"><div class="row"><div><h3>' + esc(ev.sport) + (isCancelled ? ' <span class="tag" style="background:var(--red-soft);color:var(--red)">ยกเลิกแล้ว</span>' : '') + '</h3><div class="meta">' + dt(ev.event_date) + " เวลา " + ev.start_hour + ".00-" + ev.end_hour + ".00 น. ณ " + esc(ev.venue) + '</div></div><div><span class="tag">' + (ev.end_hour - ev.start_hour) + ' ชั่วโมง</span> <span class="tag pay">' + ev.pay_baht + ' บาท/วัน</span></div></div>';
    if (isCancelled && ev.cancel_reason) {
      h += '<div class="note" style="margin-top:10px;background:var(--red-soft);color:var(--red)">งานนี้ถูกยกเลิก — เหตุผล: ' + esc(ev.cancel_reason) + '</div>';
    }
    h += '<div class="slots">';
    boardOf(ev.id).forEach(function (b) {
      if (isCancelled) h += '<div class="slot"><span class="no">' + b.position + '</span><span class="meta">ยกเลิกแล้ว</span></div>';
      else if (!b.user_id) h += '<div class="slot free"><span class="no">' + b.position + '</span><span class="meta">ว่าง</span><button class="btn" onclick="book(' + b.id + ')">จองตำแหน่งนี้</button></div>';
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
    var isCancelled = e.status === "cancelled";
    if (!isCancelled) {
      if (s.checked_in) done += h; else wait += h;
    }
    var stBadge = isCancelled
      ? '<span class="tag" style="background:var(--red-soft);color:var(--red)">งานถูกยกเลิก</span>'
      : (s.checked_in ? '<span class="tag">เข้าร่วมแล้ว</span>' : '<span class="tag pay">รอเข้าร่วม</span>');
    rows += "<tr><td>" + dt(e.event_date) + "</td><td>" + esc(e.sport) + "</td><td>ตำแหน่ง " + s.position + "</td><td>" + (isCancelled ? 0 : h) + "</td><td>" + stBadge + "</td></tr>";
  });
  return noticesBox() + '<div class="hours"><div><span class="meta">ชั่วโมงที่นับแล้ว</span><b>' + done + '</b></div><div><span class="meta">รอเข้าร่วม</span><b>' + wait + '</b></div></div><div class="card" style="margin-top:14px"><div class="scroll"><table><tr><th>วันที่</th><th>กีฬา</th><th>ตำแหน่ง</th><th>ชั่วโมง</th><th>สถานะ</th></tr>' + (rows || '<tr><td colspan="5" class="empty">ยังไม่มีประวัติ ไปที่ "งานที่เปิดรับ" เพื่อจองตำแหน่งแรก</td></tr>') + "</table></div></div>";
}

function book(id) { act("book_slot", { p_slot_id: id }, "จองสำเร็จ"); }

function cancelSlot(id) { act("cancel_slot", { p_slot_id: id }, "ยกเลิกแล้ว"); }
