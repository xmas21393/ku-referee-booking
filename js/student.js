/* หน้าของนิสิต: ช่องค้นหา ปฏิทินตารางงาน จอง(กันเวลาชน) ยกเลิก(ล็อก24ชม.) เพิ่มลงปฏิทินมือถือ + QR Code กลุ่ม LINE */
var urgentDaysWindow = 3;
var jobSearchQuery = "";
var jobFilterMode = "all";
var showCalendarBox = false;
var showAllNotices = false;
var calYear = new Date().getFullYear();
var calMonth = new Date().getMonth();
var selectedCalDate = "";

function safeEvents() { return (typeof D !== "undefined" && Array.isArray(D.events)) ? D.events : []; }
function safeBoard() { return (typeof D !== "undefined" && Array.isArray(D.board)) ? D.board : []; }
function safeMine() { return (typeof D !== "undefined" && Array.isArray(D.mine)) ? D.mine : []; }
function boardOf(eid) { return safeBoard().filter(function (b) { return b.event_id === eid; }); }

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

function eventStartMs(ev) {
  var p = String(ev.event_date).split("-");
  return new Date(+p[0], +p[1] - 1, +p[2], +(ev.start_hour || 0), 0, 0).getTime();
}

function hoursUntilEvent(ev) {
  return (eventStartMs(ev) - Date.now()) / 3600000;
}

function findTimeConflict(targetEv) {
  if (!targetEv) return null;
  var myActive = safeMine().filter(function (s) {
    return s.events && s.events.status !== "cancelled" && s.events.id !== targetEv.id;
  });
  for (var i = 0; i < myActive.length; i++) {
    var e = myActive[i].events;
    if (e.event_date === targetEv.event_date) {
      if (targetEv.start_hour < e.end_hour && targetEv.end_hour > e.start_hour) return e;
    }
  }
  return null;
}

function pad2(n) { return String(n).padStart(2, "0"); }

function formatCalStamp(isoDate, hourInt) {
  return String(isoDate).replace(/-/g, "") + "T" + pad2(hourInt) + "0000";
}

function googleCalUrl(ev, posNo) {
  var title = "ผู้ตัดสินกีฬา: " + ev.sport + (posNo ? " (ตำแหน่ง " + posNo + ")" : "");
  var startStr = formatCalStamp(ev.event_date, ev.start_hour);
  var endStr = formatCalStamp(ev.event_date, ev.end_hour);
  var details = "ปฏิบัติหน้าที่ผู้ตัดสินกีฬา " + ev.sport + " ตำแหน่งที่ " + (posNo || "-") + " | รายงานตัวก่อนเวลาแข่ง 30 นาที | สาขาวิชาพลศึกษา มก.";
  return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(title) +
    "&dates=" + startStr + "/" + endStr +
    "&location=" + encodeURIComponent(ev.venue || "มหาวิทยาลัยเกษตรศาสตร์") +
    "&details=" + encodeURIComponent(details) +
    "&ctz=Asia/Bangkok";
}

function downloadIcsFile(evId, posNo) {
  var ev = safeEvents().find(function (x) { return x.id === +evId; });
  if (!ev) return;
  var startStr = formatCalStamp(ev.event_date, ev.start_hour);
  var endStr = formatCalStamp(ev.event_date, ev.end_hour);
  var nowStamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  var summary = "ผู้ตัดสินกีฬา: " + ev.sport + (posNo ? " (ตำแหน่ง " + posNo + ")" : "");
  var desc = "ปฏิบัติหน้าที่ผู้ตัดสินกีฬา " + ev.sport + " ตำแหน่งที่ " + (posNo || "-") + " (รายงานตัวก่อนแข่ง 30 นาที)";
  var ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//KU Sport Referee//TH\r\nBEGIN:VEVENT\r\n" +
    "UID:ku-ref-" + ev.id + "-" + (posNo || 0) + "@ku-referee.vercel.app\r\n" +
    "DTSTAMP:" + nowStamp + "\r\n" +
    "DTSTART;TZID=Asia/Bangkok:" + startStr + "\r\n" +
    "DTEND;TZID=Asia/Bangkok:" + endStr + "\r\n" +
    "SUMMARY:" + summary + "\r\n" +
    "LOCATION:" + (ev.venue || "มหาวิทยาลัยเกษตรศาสตร์") + "\r\n" +
    "DESCRIPTION:" + desc + "\r\n" +
    "BEGIN:VALARM\r\nTRIGGER:-PT60M\r\nACTION:DISPLAY\r\nDESCRIPTION:แจ้งเตือนลงสนามผู้ตัดสินกีฬาในอีก 1 ชั่วโมง\r\nEND:VALARM\r\n" +
    "END:VEVENT\r\nEND:VCALENDAR";

  var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "referee-" + ev.event_date + ".ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast("ดาวน์โหลดไฟล์ปฏิทิน (.ics) แล้ว กดเปิดเพื่อเพิ่มลงปฏิทินมือถือ");
}

function showLineQrModal(eventId) {
  var ev = safeEvents().find(function (x) { return x.id === +eventId; });
  if (!ev) return;
  if (!ev.line_qr_url && !ev.line_group_url) {
    toast("งานนี้ผู้จัดโครงการยังไม่ได้แนบ QR Code หรือลิงก์กลุ่ม LINE");
    return;
  }

  var root = document.getElementById("line-qr-modal-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "line-qr-modal-root";
    document.body.appendChild(root);
  }

  var qrImg = ev.line_qr_url
    ? '<img src="' + ev.line_qr_url + '" alt="LINE Group QR Code" style="width:220px;height:220px;object-fit:contain;border:1px solid var(--line,#dce5df);border-radius:12px;margin:12px auto;display:block;background:#fff;padding:8px">'
    : '';
  var linkBtn = ev.line_group_url
    ? '<a href="' + esc(ev.line_group_url) + '" target="_blank" rel="noopener" class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:8px;background:#06c755;border-color:#06c755">กดเข้ากลุ่ม LINE ทันที</a>'
    : '';

  root.innerHTML =
    '<div class="drawer-backdrop" style="justify-content:center;align-items:center;padding:16px" onclick="document.getElementById(\'line-qr-modal-root\').innerHTML=\'\'">' +
      '<div class="card" style="width:min(360px,92vw);margin:0;text-align:center" onclick="event.stopPropagation()">' +
        '<h3 style="margin:0 0 4px">เข้ากลุ่ม LINE ประจำงาน</h3>' +
        '<div class="meta">' + esc(ev.sport) + ' (' + dt(ev.event_date) + ')</div>' +
        qrImg +
        linkBtn +
        '<button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="document.getElementById(\'line-qr-modal-root\').innerHTML=\'\'">ปิดหน้าต่าง</button>' +
      '</div>' +
    '</div>';
}

function dueBadgeText(diff) {
  if (diff <= 0) return "วันนี้";
  if (diff === 1) return "พรุ่งนี้";
  return "อีก " + diff + " วัน";
}

function setUrgentWindow(days) { urgentDaysWindow = +days || 3; render(); }

function setJobSearch(val) {
  jobSearchQuery = val || "";
  render();
  var inp = $("job-search-input");
  if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}

function setJobFilter(modeVal) { jobFilterMode = modeVal || "all"; render(); }
function toggleCalendarBox() { showCalendarBox = !showCalendarBox; render(); }
function toggleAllNotices() { showAllNotices = !showAllNotices; render(); }
function shiftCalendarMonth(delta) {
  calMonth += delta;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (calMonth < 0) { calMonth = 11; calYear--; }
  render();
}
function selectCalendarDate(iso) { selectedCalDate = (selectedCalDate === iso) ? "" : iso; render(); }
function clearCalendarDate() { selectedCalDate = ""; render(); }

function calendarScheduleHtml() {
  if (!showCalendarBox) return "";
  var monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
  var firstDay = new Date(calYear, calMonth, 1).getDay();
  var daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  var todayIso = today();

  var eventsByDate = {};
  safeEvents().forEach(function (ev) {
    if (ev.status === "cancelled") return;
    eventsByDate[ev.event_date] = eventsByDate[ev.event_date] || [];
    eventsByDate[ev.event_date].push(ev);
  });

  var heads = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."].map(function (d) { return '<div class="cal-head">' + d + '</div>'; }).join("");
  var cells = "";
  for (var i = 0; i < firstDay; i++) cells += '<div class="cal-cell empty-day"></div>';
  for (var day = 1; day <= daysInMonth; day++) {
    var iso = calYear + "-" + pad2(calMonth + 1) + "-" + pad2(day);
    var dayEvents = eventsByDate[iso] || [];
    var isToday = (iso === todayIso);
    var isSelected = (iso === selectedCalDate);
    var dots = dayEvents.map(function (ev) {
      var isMine = boardOf(ev.id).some(function (b) { return me && b.user_id === me.id; });
      return '<span class="cal-dot' + (isMine ? ' mine' : '') + '" title="' + esc(ev.sport) + '"></span>';
    }).join("");
    cells += '<button type="button" class="cal-cell' + (isToday ? ' today' : '') + (isSelected ? ' selected' : '') + '" data-date="' + iso + '" onclick="selectCalendarDate(this.dataset.date)">' +
      '<span style="font-weight:700;font-size:0.85rem">' + day + '</span><div class="cal-dots">' + dots + '</div></button>';
  }

  var clearBar = selectedCalDate
    ? '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center"><span class="tag">กำลังแสดงงานวันที่ ' + dt(selectedCalDate) + '</span><button type="button" class="btn alt" style="padding:3px 10px;font-size:0.8rem" onclick="clearCalendarDate()">ล้างตัวกรองวันที่</button></div>'
    : "";

  return '<div class="card"><div class="row" style="align-items:center">' +
    '<div><h3>ปฏิทินตารางงานผู้ตัดสิน</h3><div class="meta">จุดสีเขียว = มีงานแข่ง &bull; จุดสีส้ม = งานที่คุณจองไว้</div></div>' +
    '<div style="display:flex;gap:6px;align-items:center"><button type="button" class="btn gold" style="padding:4px 10px" onclick="shiftCalendarMonth(-1)">&lt;</button><strong>' + monthNames[calMonth] + ' ' + (calYear + 543) + '</strong><button type="button" class="btn gold" style="padding:4px 10px" onclick="shiftCalendarMonth(1)">&gt;</button></div></div>' +
    '<div class="cal-grid">' + heads + cells + '</div>' + clearBar + '</div>';
}

function searchAndFilterBarHtml() {
  var modes = [["all", "ทั้งหมด"], ["free", "เฉพาะที่ว่าง"], ["mine", "ที่ฉันจอง"]];
  var modeBtns = modes.map(function (m) {
    var on = (jobFilterMode === m[0]);
    return '<button type="button" class="btn' + (on ? "" : " alt") + '" style="' + (on ? "" : "border-color:var(--green);color:var(--green)") + '" data-mode="' + m[0] + '" onclick="setJobFilter(this.dataset.mode)">' + m[1] + '</button>';
  }).join("");

  return '<div class="card" style="padding:12px 16px"><div class="row" style="align-items:center;gap:8px">' +
    '<input id="job-search-input" type="search" value="' + esc(jobSearchQuery) + '" oninput="setJobSearch(this.value)" placeholder="ค้นหาชื่อกีฬา, สนาม, หรือชื่อผู้ตัดสิน..." style="flex:1 1 220px">' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap">' + modeBtns +
    '<button type="button" class="btn gold" onclick="toggleCalendarBox()">' + (showCalendarBox ? "ซ่อนปฏิทิน" : "ปฏิทินตารางงาน") + '</button></div></div></div>';
}

function urgentUpcomingBox() {
  var maxDate = addDaysIso(today(), urgentDaysWindow);
  var upcoming = safeEvents().filter(function (e) {
    return e.status !== "cancelled" && e.event_date >= today() && e.event_date <= maxDate;
  });
  if (!upcoming.length) return "";

  var items = upcoming.map(function (ev) {
    var diff = dayDiffFromToday(ev.event_date);
    var slots = boardOf(ev.id);
    var freeCount = slots.filter(function (b) { return !b.user_id; }).length;
    var mineSlot = slots.find(function (b) { return me && b.user_id === me.id; });
    var statusText = mineSlot
      ? '<span class="tag">คุณจองตำแหน่ง ' + mineSlot.position + ' แล้ว</span>'
      : (freeCount > 0 ? '<span class="tag pay">ว่าง ' + freeCount + ' ตำแหน่ง</span>' : '<span class="tag">เต็มแล้ว</span>');

    return '<div class="urgent-item"><div><span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span> <strong>' + esc(ev.sport) + '</strong> ' + statusText +
      '<div class="meta">' + dt(ev.event_date) + ' เวลา ' + ev.start_hour + '.00-' + ev.end_hour + '.00 น. ณ ' + esc(ev.venue) + ' (' + (ev.end_hour - ev.start_hour) + ' ชม. / ' + ev.pay_baht + ' บาท)</div></div></div>';
  }).join("");

  return '<div class="card urgent-box"><div class="row"><div><h3>งานใกล้ถึงวันแข่ง (ภายใน ' + urgentDaysWindow + ' วัน)</h3><div class="meta">คัดงานที่กำลังจะถึงมาให้เห็นก่อน จะได้ไม่พลาดลงสนาม</div></div>' +
    '<div style="display:flex;gap:6px;align-items:center">' +
    '<button type="button" class="btn' + (urgentDaysWindow === 3 ? "" : " alt") + '" style="' + (urgentDaysWindow === 3 ? "" : "border-color:var(--green);color:var(--green)") + '" onclick="setUrgentWindow(3)">3 วัน</button>' +
    '<button type="button" class="btn' + (urgentDaysWindow === 7 ? "" : " alt") + '" style="' + (urgentDaysWindow === 7 ? "" : "border-color:var(--green);color:var(--green)") + '" onclick="setUrgentWindow(7)">7 วัน</button></div></div>' +
    '<div class="urgent-list">' + items + '</div></div>';
}

function noticesBox() {
  var list = (typeof D !== "undefined" && Array.isArray(D.notices)) ? D.notices : [];
  if (!list.length) return "";
  var limit = showAllNotices ? list.length : 3;
  var visible = list.slice(0, limit);
  var toggleBtn = list.length > 3
    ? '<button type="button" class="btn alt" style="padding:3px 10px;font-size:0.8rem" onclick="toggleAllNotices()">' + (showAllNotices ? "ซ่อน" : "ดูทั้งหมด (" + list.length + ")") + '</button>'
    : "";

  return '<div class="card"><div class="row" style="align-items:center;margin-bottom:8px"><h3 style="margin:0">การแจ้งเตือนจากผู้จัดโครงการ</h3>' + toggleBtn + '</div>' +
    visible.map(function (n) {
      var isCancel = n.kind === "cancelled";
      return '<div class="note" style="margin-bottom:8px;' + (isCancel ? 'background:var(--red-soft);color:var(--red)' : '') + '">' +
        '<strong>[' + (isCancel ? "ยกเลิกงาน" : "อัปเดตงาน") + ']</strong> ' + esc(n.message) +
        ' <span class="meta">(' + esc(new Date(n.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })) + ')</span></div>';
    }).join("") + '</div>';
}

function onBookBtnClick(btn) { book(+btn.dataset.slotId, btn.dataset.sport, btn.dataset.pos, +btn.dataset.eventId); }
function onCancelBtnClick(btn) { cancelSlot(+btn.dataset.slotId, btn.dataset.sport, btn.dataset.pos, +btn.dataset.eventId); }

function jobs() {
  try {
    var q = jobSearchQuery.trim().toLowerCase();
    var list = safeEvents().filter(function (e) {
      if (e.status === "cancelled") return false;
      if (!selectedCalDate && e.event_date < today()) return false;
      if (selectedCalDate && e.event_date !== selectedCalDate) return false;

      var slots = boardOf(e.id);
      if (jobFilterMode === "free") {
        if (!slots.some(function (b) { return !b.user_id; })) return false;
      } else if (jobFilterMode === "mine") {
        if (!slots.some(function (b) { return me && b.user_id === me.id; })) return false;
      }

      if (q) {
        var refNames = slots.map(function (b) { return b.display_name || ""; }).join(" ").toLowerCase();
        var hay = (e.sport + " " + e.venue + " " + e.event_date + " " + refNames).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var h = urgentUpcomingBox() + noticesBox() + searchAndFilterBarHtml() + calendarScheduleHtml() +
      '<div class="note">กดจองได้เฉพาะตำแหน่งว่าง (ระบบตรวจสอบเวลาชนอัตโนมัติ) &bull; ยกเลิกได้ล่วงหน้าอย่างน้อย 24 ชม. ก่อนแข่ง</div>';

    list.forEach(function (ev) {
      var diff = dayDiffFromToday(ev.event_date);
      var soonTag = (diff >= 0 && diff <= urgentDaysWindow) ? ' <span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span>' : '';
      var hrsLeft = hoursUntilEvent(ev);
      var canSelfCancel = ((me && me.role === "admin") || hrsLeft >= 24);

      h += '<div class="card' + (diff >= 0 && diff <= urgentDaysWindow ? ' urgent-card' : '') + '"><div class="row"><div><h3>' + esc(ev.sport) + soonTag + '</h3><div class="meta">' + dt(ev.event_date) + " เวลา " + ev.start_hour + ".00-" + ev.end_hour + ".00 น. ณ " + esc(ev.venue) + '</div></div><div><span class="tag">' + (ev.end_hour - ev.start_hour) + ' ชั่วโมง</span> <span class="tag pay">' + ev.pay_baht + ' บาท/วัน</span></div></div>';
      h += '<div class="slots">';
      boardOf(ev.id).forEach(function (b) {
        if (!b.user_id) {
          h += '<div class="slot free"><span class="no">' + b.position + '</span><span class="meta">ว่าง</span>' +
            '<button type="button" class="btn" data-slot-id="' + b.id + '" data-event-id="' + ev.id + '" data-sport="' + esc(ev.sport) + '" data-pos="' + b.position + '" onclick="onBookBtnClick(this)">จองตำแหน่งนี้</button></div>';
        } else if (me && b.user_id === me.id) {
          var qrBtn = (ev.line_qr_url || ev.line_group_url)
            ? '<button type="button" class="tag" style="background:#06c755;color:#fff;border:none;cursor:pointer;font-size:0.72rem;padding:2px 6px" onclick="showLineQrModal(' + ev.id + ')">กลุ่ม LINE</button>'
            : '';
          var calBtns = '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-top:4px">' +
            qrBtn +
            '<a href="' + googleCalUrl(ev, b.position) + '" target="_blank" rel="noopener" class="tag" style="text-decoration:none;font-size:0.72rem;padding:2px 6px">+Google Cal</a>' +
            '<button type="button" class="tag pay" style="border:none;cursor:pointer;font-size:0.72rem;padding:2px 6px" onclick="downloadIcsFile(' + ev.id + ',' + b.position + ')">.ics</button></div>';
          var actionHtml = b.checked_in
            ? '<span class="meta">เข้าร่วมแล้ว</span>'
            : (canSelfCancel
                ? '<button type="button" class="btn alt" data-slot-id="' + b.id + '" data-event-id="' + ev.id + '" data-sport="' + esc(ev.sport) + '" data-pos="' + b.position + '" onclick="onCancelBtnClick(this)">ยกเลิก</button>'
                : '<span class="meta" style="color:var(--red);font-size:0.74rem">ล็อกยกเลิก (&lt;24ชม.)</span>');
          h += '<div class="slot mine"><span class="no">' + b.position + '</span><span class="who">คุณ</span>' + actionHtml + calBtns + '</div>';
        } else {
          h += '<div class="slot taken"><span class="no">' + b.position + '</span><span class="who">' + esc(b.display_name) + '</span><span class="meta">จองแล้ว</span></div>';
        }
      });
      h += "</div></div>";
    });
    return list.length ? h : h + '<div class="empty">ไม่พบรายการงานที่ตรงกับเงื่อนไข</div>';
  } catch (err) {
    return '<div class="card"><div class="note" style="background:var(--red-soft);color:var(--red)">เกิดข้อผิดพลาดในการแสดงตารางงาน: ' + esc(err.message) + '</div></div>';
  }
}

function printMyHours() {
  var rowsHtml = "";
  var totalHours = 0;
  var totalPay = 0;
  var sorted = safeMine().slice()
    .filter(function (s) { return s.checked_in && s.events && s.events.status !== "cancelled"; })
    .sort(function (a, b) { return a.events.event_date > b.events.event_date ? 1 : -1; });

  sorted.forEach(function (s, idx) {
    var e = s.events;
    var h = e.end_hour - e.start_hour;
    totalHours += h;
    totalPay += (e.pay_baht || 0);
    rowsHtml += "<tr><td style='text-align:center'>" + (idx + 1) + "</td><td>" + esc(dt(e.event_date)) + "</td><td>" + esc(e.sport) + " (" + esc(e.venue || "-") + ")</td><td style='text-align:center'>" + e.start_hour + ".00 - " + e.end_hour + ".00 น.</td><td style='text-align:center'>ตำแหน่ง " + s.position + "</td><td style='text-align:center'>" + h + "</td><td style='text-align:center'>" + (s.paid ? "จ่ายแล้ว" : "รอจ่าย") + "</td></tr>";
  });

  var w = window.open("", "_blank");
  if (!w) return toast("เบราว์เซอร์บล็อกหน้าต่างพิมพ์ กรุณาอนุญาต Pop-up");
  w.document.write(
    '<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>ใบสรุปชั่วโมงปฏิบัติหน้าที่ผู้ตัดสินกีฬา</title>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&display=swap">' +
    '<style>body{font-family:"Sarabun",sans-serif;color:#111;padding:32px;max-width:820px;margin:auto;line-height:1.6}h2{margin:0;text-align:center}.sub{text-align:center;color:#444;margin-bottom:20px}.info{border:1px solid #ccc;border-radius:8px;padding:12px 16px;margin-bottom:18px;display:grid;grid-template-columns:1fr 1fr;gap:8px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{border:1px solid #999;padding:7px 8px}th{background:#f2f2f2}.sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:48px;text-align:center}@media print{.no-print{display:none}}</style></head><body>' +
    '<div class="no-print" style="text-align:right;margin-bottom:16px"><button onclick="window.print()" style="padding:8px 16px;font-size:15px;cursor:pointer">สั่งพิมพ์ / บันทึกเป็น PDF</button></div>' +
    '<h2>แบบสรุปชั่วโมงการปฏิบัติหน้าที่ผู้ตัดสินกีฬา</h2><div class="sub">สาขาวิชาพลศึกษา คณะศึกษาศาสตร์ มหาวิทยาลัยเกษตรศาสตร์</div>' +
    '<div class="info"><div><strong>ชื่อ-นามสกุล:</strong> ' + esc((me && me.full_name) || "-") + '</div><div><strong>รหัสนิสิต:</strong> ' + esc((me && me.student_id) || "-") + '</div><div><strong>กีฬาที่ถนัด:</strong> ' + esc((me && me.fav_sport) || "-") + '</div><div><strong>วันที่พิมพ์เอกสาร:</strong> ' + new Date().toLocaleDateString("th-TH", { dateStyle: "long" }) + '</div></div>' +
    '<table><thead><tr><th>ลำดับ</th><th>วันที่</th><th>รายการแข่งขัน / สนาม</th><th>เวลา</th><th>ตำแหน่ง</th><th>จำนวน ชม.</th><th>ค่าตอบแทน</th></tr></thead><tbody>' +
    (rowsHtml || '<tr><td colspan="7" style="text-align:center;padding:20px">ยังไม่มีรายการที่ผ่านการเช็กชื่อ</td></tr>') +
    '</tbody><tfoot><tr><th colspan="5" style="text-align:right">รวมชั่วโมงปฏิบัติหน้าที่ทั้งหมด</th><th>' + totalHours + ' ชม.</th><th>' + totalPay + ' บ.</th></tr></tfoot></table>' +
    '<div class="sign"><div>ลงชื่อ......................................................<br>(' + esc((me && me.full_name) || "........................................") + ')<br>นิสิตผู้ปฏิบัติหน้าที่</div><div>ลงชื่อ......................................................<br>(......................................................)<br>อาจารย์ / ผู้รับผิดชอบโครงการ</div></div></body></html>'
  );
  w.document.close();
}

function mine() {
  try {
    var done = 0, wait = 0, paidTotal = 0, unpaidTotal = 0, rows = "", upcomingMine = [];
    safeMine().slice().filter(function (s) { return s.events; }).sort(function (a, b) { return a.events.event_date < b.events.event_date ? 1 : -1; }).forEach(function (s) {
      var e = s.events, h = e.end_hour - e.start_hour;
      var isCancelled = e.status === "cancelled";
      var diff = dayDiffFromToday(e.event_date);
      if (!isCancelled) {
        if (s.checked_in) {
          done += h;
          if (s.paid) paidTotal += (e.pay_baht || 0);
          else unpaidTotal += (e.pay_baht || 0);
        } else {
          wait += h;
        }
        if (!s.checked_in && diff >= 0 && diff <= urgentDaysWindow) upcomingMine.push({ ev: e, pos: s.position, diff: diff });
      }
      var stBadge = isCancelled ? '<span class="tag" style="background:var(--red-soft);color:var(--red)">งานถูกยกเลิก</span>' : (s.checked_in ? '<span class="tag">เข้าร่วมแล้ว</span>' : '<span class="tag pay">รอเข้าร่วม</span>');
      var payBadge = isCancelled ? "-" : (s.paid ? '<span class="tag">จ่ายแล้ว (' + (e.pay_baht || 0) + ' บ.)</span>' : '<span class="meta">รอจ่าย (' + (e.pay_baht || 0) + ' บ.)</span>');
      var dateLabel = dt(e.event_date) + (!isCancelled && diff >= 0 && diff <= urgentDaysWindow ? ' <span class="urgent-badge">' + esc(dueBadgeText(diff)) + '</span>' : '');
      var lineLink = (!isCancelled && (e.line_qr_url || e.line_group_url))
        ? ' <button type="button" class="tag" style="background:#06c755;color:#fff;border:none;cursor:pointer;font-size:0.72rem;padding:2px 6px" onclick="showLineQrModal(' + e.id + ')">QR กลุ่ม</button>'
        : '';
      rows += "<tr><td>" + dateLabel + "</td><td>" + esc(e.sport) + lineLink + "</td><td>ตำแหน่ง " + s.position + "</td><td>" + (isCancelled ? 0 : h) + "</td><td>" + stBadge + "</td><td>" + payBadge + "</td></tr>";
    });

    var reminderHtml = upcomingMine.length
      ? '<div class="card urgent-box"><h3>แจ้งเตือนงานที่คุณจองไว้กำลังจะถึงวันลงสนาม</h3>' +
        upcomingMine.map(function (item) {
          return '<div class="urgent-item"><div><span class="urgent-badge">' + esc(dueBadgeText(item.diff)) + '</span> <strong>' + esc(item.ev.sport) + '</strong> (ตำแหน่ง ' + item.pos + ')<div class="meta">' + dt(item.ev.event_date) + ' เวลา ' + item.ev.start_hour + '.00-' + item.ev.end_hour + '.00 น.</div></div></div>';
        }).join("") + '</div>'
      : "";

    return reminderHtml + noticesBox() +
      '<div class="hours"><div><span class="meta">ชั่วโมงที่นับแล้ว</span><b>' + done + '</b></div><div><span class="meta">รอเข้าร่วม</span><b>' + wait + '</b></div><div><span class="meta">ค่าตอบแทนที่ได้รับแล้ว</span><b>' + paidTotal + ' บ.</b></div><div><span class="meta">ค่าตอบแทนค้างจ่าย</span><b>' + unpaidTotal + ' บ.</b></div></div>' +
      '<div class="card" style="margin-top:14px"><div class="row" style="margin-bottom:10px;align-items:center"><div><h3>ประวัติการปฏิบัติหน้าที่และค่าตอบแทน</h3></div><button type="button" class="btn gold" onclick="printMyHours()">พิมพ์ใบสรุปชั่วโมง (PDF)</button></div>' +
      '<div class="scroll"><table><tr><th>วันที่</th><th>กีฬา</th><th>ตำแหน่ง</th><th>ชั่วโมง</th><th>สถานะ</th><th>ค่าตอบแทน</th></tr>' +
      (rows || '<tr><td colspan="6" class="empty">ยังไม่มีประวัติ ไปที่ "งานที่เปิดรับ" เพื่อจองตำแหน่งแรก</td></tr>') +
      "</table></div></div>";
  } catch (err) {
    return '<div class="card"><div class="note" style="background:var(--red-soft);color:var(--red)">เกิดข้อผิดพลาดในการโหลดประวัติ: ' + esc(err.message) + '</div></div>';
  }
}

function book(id, sportName, posNo, eventId) {
  var targetEv = safeEvents().find(function (x) { return x.id === +eventId; });
  var conflict = findTimeConflict(targetEv);
  if (conflict) {
    showConfirmModal({
      title: "ไม่สามารถจองได้ — เวลาแข่งขันชนกัน",
      message: "คุณจองรายการ \"" + conflict.sport + "\" ในวันที่ " + dt(conflict.event_date) + " เวลา " + conflict.start_hour + ".00-" + conflict.end_hour + ".00 น. ไว้แล้ว กรุณาตรวจสอบตารางเวลาของท่าน",
      confirmText: "รับทราบ",
      tone: "danger",
      onConfirm: function () {}
    });
    return;
  }

  showConfirmModal({
    title: "ยืนยันการจองตำแหน่งผู้ตัดสิน",
    message: "คุณต้องการลงทะเบียนจองตำแหน่งที่ " + (posNo || "") + (sportName ? " (" + sportName + ")" : "") + " ใช่หรือไม่? (โปรดรายงานตัวก่อนแข่ง 30 นาที)",
    confirmText: "ยืนยันจองตำแหน่งนี้",
    tone: "ok",
    onConfirm: function () {
      act("book_slot", { p_slot_id: id }, "จองสำเร็จ สามารถเข้ากลุ่ม LINE และเพิ่มลงปฏิทินมือถือได้ทันที");
      if (targetEv && (targetEv.line_qr_url || targetEv.line_group_url)) {
        setTimeout(function () { showLineQrModal(targetEv.id); }, 450);
      }
    }
  });
}

function cancelSlot(id, sportName, posNo, eventId) {
  var targetEv = safeEvents().find(function (x) { return x.id === +eventId; });
  if (targetEv && (!me || me.role !== "admin") && hoursUntilEvent(targetEv) < 24) {
    showConfirmModal({
      title: "ไม่สามารถยกเลิกด้วยตนเองได้",
      message: "เหลือเวลาไม่ถึง 24 ชั่วโมงก่อนการแข่งขันเริ่ม ระบบล็อกการยกเลิกอัตโนมัติเพื่อป้องกันผู้ตัดสินขาดสนาม กรุณาติดต่อผู้จัดโครงการโดยตรง",
      confirmText: "รับทราบ",
      tone: "danger",
      onConfirm: function () {}
    });
    return;
  }

  showConfirmModal({
    title: "ยืนยันยกเลิกการจอง",
    message: "คุณต้องการยกเลิกตำแหน่งที่ " + (posNo || "") + (sportName ? " (" + sportName + ")" : "") + " ใช่หรือไม่?",
    confirmText: "ยืนยันยกเลิกการจอง",
    tone: "danger",
    onConfirm: function () { act("cancel_slot", { p_slot_id: id }, "ยกเลิกแล้ว"); }
  });
}
