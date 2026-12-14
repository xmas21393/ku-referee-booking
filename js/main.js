/* ตัวแสดงผลหลัก (เมนูตามบทบาท) และจุดเริ่มต้นของโปรแกรม */
function render() {
  if (!me) {
    $("me").innerHTML = "";
    $("nav").innerHTML = "";
    $("view").innerHTML = authView();
    return bindAuth();
  }

  var avSvg = (typeof avatarSvgByKey === "function")
    ? '<span class="me-avatar">' + avatarSvgByKey(me.avatar_icon || "whistle") + "</span>"
    : "";

  $("me").innerHTML =
    '<span style="display:inline-flex;align-items:center;gap:6px">' +
      avSvg + esc(me.full_name || me.display_name || "") + " (" + roleName(me.role) + ")" +
    '</span> <button class="btn gold" id="out">ออกจากระบบ</button>';

  $("out").onclick = async function () {
    await sb.auth.signOut();
    me = null;
    tab = "jobs";
    boot();
  };

  var tabs = [["jobs", "งานที่เปิดรับ"], ["mine", "ชั่วโมงของฉัน"]];
  if (isStaff()) tabs.push(["org", "ผู้จัดโครงการ"]);
  if (me.role === "admin") tabs.push(["admin", "แอดมิน"]);
  if (typeof profileView === "function") tabs.push(["profile", "โปรไฟล์"]);

  if (!tabs.some(function (t) { return t[0] === tab; })) tab = "jobs";

  $("nav").innerHTML = tabs.map(function (t) {
    var active = t[0] === tab ? " on" : "";
    return '<button class="' + active + '" onclick="tab=\'' + t[0] + '\';render()">' + t[1] + "</button>";
  }).join("");

  var viewMap = { jobs: jobs, mine: mine, org: org, admin: admin };
  if (typeof profileView === "function") viewMap.profile = profileView;
  var currentFn = viewMap[tab] || jobs;
  $("view").innerHTML = currentFn();

  var f = $("f");
  if (f) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var d = new FormData(f), s = +d.get("s"), en = +d.get("e");
      if (en <= s) return toast("เวลาจบต้องหลังเวลาเริ่ม");
      act("create_event", {
        p_sport: d.get("sport").trim(),
        p_venue: d.get("venue").trim(),
        p_date: d.get("date"),
        p_start: s,
        p_end: en,
        p_pay: +d.get("pay"),
        p_slots: +d.get("n")
      }, "เปิดรับสมัครแล้ว");
    };
  }
}

boot();
