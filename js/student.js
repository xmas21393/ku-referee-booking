/* หน้าของนิสิต: ช่องค้นหา ปฏิทินตารางงาน จอง(กันเวลาชน) ยกเลิก(ล็อก24ชม.) เพิ่มลงปฏิทินมือถือ ชั่วโมงของฉัน และพิมพ์สรุปชั่วโมง */
var urgentDaysWindow = 3;
var jobSearchQuery = "";
var jobFilterMode = "all";
var showCalendarBox = false;
var calYear = new Date().getFullYear();
var calMonth = new Date().getMonth();
var selectedCalDate = "";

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

function eventStartMs(ev) {
  var p = String(ev.event_date).split("-");
  return new Date(+p[0], +p[1] - 1, +p[2], +(ev.start_hour || 0), 0, 0).getTime();
}

function hoursUntilEvent(ev) {
  return (eventStartMs(ev) - Date.now()) / 3600000;
}

function findTimeConflict(targetEv) {
  if (!targetEv) return null;
  var myActive = (D.mine || []).filter(function (s) {
    return s.events && s.events.status !== "cancelled" && s.events.id !== targetEv.id;
  });
  for (var i = 0; i < myActive.length; i++) {
    var e = myActive[i].events;
    if (e.event_date === targetEv.event_date) {
      if (targetEv.start_hour < e.end_hour && targetEv.end_hour > e.start_hour) {
        return e;
      }
    }
  }
  return null;
}

function pad2(n) { return String(n).padStart(2, "0"); }

function formatCalStamp(isoDate, hourInt) {
  var clean = String(isoDate).replace(/-/g, "");
  return clean + "T" + pad2(hourInt) + "0000";
}

function googleCalUrl(ev, posNo) {
  var title = "ผู้ตัดสินกีฬา: " + ev.sport + (posNo ? " (ตำแหน่ง " + posNo + ")" : "");
  var startStr = formatCalStamp(ev.event_date, ev.start_hour);
  var endStr = formatCalStamp(ev.event_date, ev.end_hour);
  var details = "ปฏิบัติหน้าที่ผู้ตัดสินกีฬา " + ev.sport + " ตำแหน่งที่ " + (posNo || "-") + "\nกรุณารายงานตัวก่อนเวลาแข่งขัน 30 นาที\nระบบจองผู้ตัดสินกีฬา สาขาวิชาพลศึกษา มก.";
  return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(title) +
    "&dates=" + startStr + "/" + endStr +
    "&location=" + encodeURIComponent(ev.venue || "มหาวิทยาลัยเกษตรศาสตร์") +
    "&details=" + encodeURIComponent(details) +
    "&ctz=Asia/Bangkok";
}

function downloadIcsFile(evId, posNo) {
  var ev = D.events.find(function (x) { return x.id === +evId; });
  if (!ev) return;
  var startStr = formatCalStamp(ev.event_date, ev.start_hour);
  var endStr = formatCalStamp(ev.event_date, ev.end_hour);
  var nowStamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  var summary = "ผู้ตัดสินกีฬา: " + ev.sport + (posNo ? " (ตำแหน่ง " + posNo + ")" : "");
  var desc = "ปฏิบัติหน้าที่ผู้ตัดสินกีฬา " + ev.sport + " ตำแหน่งที่ " + (posNo || "-") + " (รายงานตัวก่อนแข่ง 30 นาที)";
  var ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KU Sport Referee//TH",
    "BEGIN:VEVENT",
    "UID:ku-ref-" + ev.id + "-" + (posNo || 0) + "@ku-referee.vercel.app",
    "DTSTAMP:" + nowStamp,
    "DTSTART;TZID=Asia/Bangkok:" + startStr,
    "DTEND;TZID=Asia/Bangkok:" + endStr,
    "SUMMARY:" + summary,
    "LOCATION:" + (ev.venue || "มหาวิทยาลัยเกษตรศาสตร์"),
    "DESCRIPTION:" + desc,
    "BEGIN:VALARM",
    "TRIGGER:-PT60M",
    "ACTION:DISPLAY",
    "DESCRIPTION:แจ้งเตือนลงสนามผู้ตัดสินกีฬาในอีก 1 ชั่วโมง",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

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

function dueBadgeText(diff) {
  if (diff <= 0) return "วันนี้";
  if (diff === 1) return "พรุ่งนี้";
  return "อีก " + diff + " วัน";
}

function setUrgentWindow(days) {
  urgentDaysWindow = +days || 3;
  render();
}

function setJobSearch(val) {
  jobSearchQuery = val || "";
  render();
  var inp = $("job-search-input");
  if (inp) {
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  }
}

function setJobFilter(modeVal) {
  jobFilterMode = modeVal || "all";
  render();
}

function toggleCalendarBox() {
  showCalendarBox = !showCalendarBox;
  render();
}

function shiftCalendarMonth(delta) {
  calMonth += delta;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (calMonth < 0) { calMonth = 11; calYear--; }
  render();
}

function selectCalendarDate(iso) {
  selectedCalDate = (selectedCalDate === iso) ? "" : iso;
  render();
}

function clearCalendarDate() {
  selectedCalDate = "";
  render();
}

function calendarScheduleHtml() {
  if (!showCalendarBox) return "";
  var monthNames = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
  var firstDay = new Date(calYear, calMonth, 1).getDay();
  var daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  var todayIso = today();

  var eventsByDate = {};
  D.events.forEach(function (ev) {
    if (ev.status === "cancelled") return;
    eventsByDate[ev.event_date] = eventsByDate[ev.event_date] || [];
    eventsByDate[ev.event_date].push(ev);
