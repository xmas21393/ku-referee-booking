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
  for (var i = 0; i < firstDay; i++) cells +=
