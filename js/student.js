/* หน้าของนิสิต: งานที่เปิดรับ จอง ยกเลิก ชั่วโมงของฉัน */
var urgentDaysWindow = 3;

function boardOf(eid) { return D.board.filter(function (b) { return b.event_id === eid; }); }

function addDaysIso(baseIso, days) {
  var parts = String(baseIso).split("-");
  var d = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2] + days));
  return d.toISOString().slice(0, 10);
}

function dayDiffFromToday(eventIso) {
  var tParts = today().split("-");
  var eParts = String(eventIso).split("-");
  var tUtc = Date.UTC(+tParts[0], +tParts[1] - 1, +tParts[2]);
  var eUtc = Date.UTC(+eParts[0], +eParts[1] - 1, +eParts[2]);
  return Math.round((eUtc - tUtc) / 86400000);
}

function dueBadgeText(diff) {
  if (diff <= 0) return "วันนี้";
  if (diff === 1) return "พรุ่งนี้";
  return "อีก " + diff + " วัน";
}

function setUrgentWindow(days) {
  urgentDaysWindow = +days || 3;
  render();
}

function urgentUpcomingBox() {
  var maxDate = addDaysIso(today(), urgentDaysWindow);
  var upcoming = D.events.filter(function (e) {
    return e.status !== "cancelled" && e.event_date >= today() && e.event_date <= maxDate;
  });

  if (!upcoming.length) return "";

  var items = upcoming.map(function (ev) {
    var diff = dayDiffFromToday(ev.event_date);
    var slots = boardOf(ev.id);
    var freeCount = slots.filter(function (b) { return !b.user_id; }).length;
    var mineSlot = slots.find(function (b) { return b.user_id === me.id; });
    var statusText = mineSlot
      ? '<span class="tag">คุณจองตำแหน่ง ' + mineSlot.position + ' แล้ว</span>'
      : (freeCount > 0 ? '<span class="tag pay">ว่าง ' + freeCount + ' ตำแหน่ง</span>' : '<span class="tag">เต็มแล้ว</span>');

    return '<div class="urgent-item">' +
      '<div><span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span> <strong>' + esc(ev.sport) + '</strong> ' + statusText +
      '<div class="meta">' + dt(ev.event_date) + ' เวลา ' + ev.start_hour + '.00-' + ev.end_hour + '.00 น. ณ ' + esc(ev.venue) + ' (' + (ev.end_hour - ev.start_hour) + ' ชม. / ' + ev.pay_baht + ' บาท)</div></div>' +
      '</div>';
  }).join("");

  return '<div class="card urgent-box">' +
    '<div class="row"><div><h3>งานใกล้ถึงวันแข่ง (ภายใน ' + urgentDaysWindow + ' วัน)</h3><div class="meta">คัดงานที่กำลังจะถึงมาให้เห็นก่อน จะได้ไม่พลาดลงสนาม</div></div>' +
    '<div style="display:flex;gap:6px;align-items:center">' +
    '<button type="button" class="btn' + (urgentDaysWindow === 3 ? "" : " alt") + '" style="' + (urgentDaysWindow === 3 ? "" : "border-color:var(--green);color:var(--green)") + '" onclick="setUrgentWindow(3)">3 วัน</button>' +
    '<button type="button" class="btn' + (urgentDaysWindow === 7 ? "" : " alt") + '" style="' + (urgentDaysWindow === 7 ? "" : "border-color:var(--green);color:var(--green)") + '" onclick="setUrgentWindow(7)">7 วัน</button>' +
    '</div></div>' +
    '<div class="urgent-list">' + items + '</div></div>';
}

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
  var h = urgentUpcomingBox() + noticesBox() + '<div class="note">กดจองได้เฉพาะตำแหน่งว่าง ยกเลิกได้เฉพาะของตัวเอง และทุกการจองมีบันทึกว่าใครทำเมื่อไร</div>';
  list.forEach(function (ev) {
    var isCancelled = ev.status === "cancelled";
    var diff = dayDiffFromToday(ev.event_date);
    var soonTag = (!isCancelled && diff <= urgentDaysWindow) ? ' <span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span>' : '';

    h += '<div class="card' + (!isCancelled && diff <= urgentDaysWindow ? ' urgent-card' : '') + '"><div class="row"><div><h3><span class="ref-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="6" r="3"/><path d="M7 14c0-2.5 2.2-4 5-4s5 1.5 5 4v2H7z"/><path d="M5 11h14"/><circle cx="17" cy="19" r="3"/><path d="M14 19H6l-2 2h8"/></svg>' + esc(ev.sport) + '</span>' + soonTag + (isCancelled ? ' <span class="tag" style="background:var(--red-soft);color:var(--red)">ยกเลิกแล้ว</span>' : '') + '</h3><div class="meta">' + dt(ev.event_date) + " เวลา " + ev.start_hour + ".00-" + ev.end_hour + ".00 น. ณ " + esc(ev.venue) + '</div></div><div><span class="tag">' + (ev.end_hour - ev.start_hour) + ' ชั่วโมง</span> <span class="tag pay">' + ev.pay_baht + ' บาท/วัน</span></div></div>';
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
  var done = 0, wait = 0, rows = "", upcomingMine = [];
  D.mine.slice().sort(function (a, b) { return a.events.event_date < b.events.event_date ? 1 : -1; }).forEach(function (s) {
    var e = s.events, h = e.end_hour - e.start_hour;
    var isCancelled = e.status === "cancelled";
    var diff = dayDiffFromToday(e.event_date);
    if (!isCancelled) {
      if (s.checked_in) done += h; else wait += h;
      if (!s.checked_in && diff >= 0 && diff <= urgentDaysWindow) {
        upcomingMine.push({ ev: e, pos: s.position, diff: diff });
      }
    }
    var stBadge = isCancelled
      ? '<span class="tag" style="background:var(--red-soft);color:var(--red)">งานถูกยกเลิก</span>'
      : (s.checked_in ? '<span class="tag">เข้าร่วมแล้ว</span>' : '<span class="tag pay">รอเข้าร่วม</span>');
    var dateLabel = dt(e.event_date) + (!isCancelled && diff >= 0 && diff <= urgentDaysWindow ? ' <span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span>' : '');
    rows += "<tr><td>" + dateLabel + "</td><td>" + esc(e.sport) + "</td><td>ตำแหน่ง " + s.position + "</td><td>" + (isCancelled ? 0 : h) + "</td><td>" + stBadge + "</td></tr>";
  });

  var reminderHtml = "";
  if (upcomingMine.length) {
    reminderHtml = '<div class="card urgent-box"><h3>แจ้งเตือนงานที่คุณจองไว้กำลังจะถึงวันลงสนาม</h3>' +
      upcomingMine.map(function (item) {
        return '<div class="urgent-item"><div><span class="urgent-badge">' + esc(dueBadgeText(item.diff)) + '</span> <strong>' + esc(item.ev.sport) + '</strong> (ตำแหน่ง ' + item.pos + ')' +
          '<div class="meta">' + dt(item.ev.event_date) + ' เวลา ' + item.ev.start_hour + '.00-' + item.ev.end_hour + '.00 น.</div></div></div>';
      }).join("") + '</div>';
  }

  return reminderHtml + noticesBox() + '<div class="hours"><div><span class="meta">ชั่วโมงที่นับแล้ว</span><b>' + done + '</b></div><div><span class="meta">รอเข้าร่วม</span><b>' + wait + '</b></div></div><div class="card" style="margin-top:14px"><div class="scroll"><table><tr><th>วันที่</th><th>กีฬา</th><th>ตำแหน่ง</th><th>ชั่วโมง</th><th>สถานะ</th></tr>' + (rows || '<tr><td colspan="5" class="empty">ยังไม่มีประวัติ ไปที่ "งานที่เปิดรับ" เพื่อจองตำแหน่งแรก</td></tr>') + "</table></div></div>";
}

function book(id) { act("book_slot", { p_slot_id: id }, "จองสำเร็จ"); }

function cancelSlot(id) { act("cancel_slot", { p_slot_id: id }, "ยกเลิกแล้ว"); }
