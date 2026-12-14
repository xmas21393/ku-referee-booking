/* ตัวแสดงผลหลัก (เมนูตามบทบาท ปรับสไตล์ ป๊อปอัปยืนยัน) และจุดเริ่มต้นของโปรแกรม */
var currentThemeStyle = localStorage.getItem("ku_ref_theme") || "ku";
var pendingConfirmModal = null;

function applyThemeStyle(themeName) {
  currentThemeStyle = themeName || "ku";
  localStorage.setItem("ku_ref_theme", currentThemeStyle);
  document.documentElement.setAttribute("data-theme", currentThemeStyle);
  var snowCanvas = $("xmas-snow-canvas");
  if (snowCanvas) {
    snowCanvas.style.display = (currentThemeStyle === "christmas") ? "block" : "none";
  }
}

function onStyleBtnClick(btn) {
  applyThemeStyle(btn.dataset.theme);
  renderStyleSwitcher();
}

function onNavBtnClick(btn) {
  tab = btn.dataset.tab;
  render();
}

function renderStyleSwitcher() {
  var box = $("style-switcher");
  if (!box) return;
  var styles = [
    ["ku", "ธีมพลศึกษา"],
    ["dark", "โหมดมืด"],
    ["christmas", "คริสต์มาส"]
  ];
  box.innerHTML = styles.map(function (st) {
    var active = (currentThemeStyle === st[0]);
    return '<button type="button" class="btn' + (active ? ' gold' : '') + '" style="padding:3px 9px;font-size:0.76rem;' + (active ? '' : 'background:rgba(255,255,255,0.16);color:#fff') + '" data-theme="' + st[0] + '" onclick="onStyleBtnClick(this)">' + st[1] + '</button>';
  }).join("");
}

function showConfirmModal(opts) {
  pendingConfirmModal = opts || null;
  renderConfirmModal();
}

function closeConfirmModal() {
  pendingConfirmModal = null;
  renderConfirmModal();
}

function runConfirmedAction() {
  var fn = pendingConfirmModal && pendingConfirmModal.onConfirm;
  pendingConfirmModal = null;
  renderConfirmModal();
  if (typeof fn === "function") fn();
}

function renderConfirmModal() {
  var root = $("confirm-root");
  if (!root) return;
  if (!pendingConfirmModal) {
    root.innerHTML = "";
    return;
  }
  var m = pendingConfirmModal;
  var tone = m.tone || "ok";
  var btnClass = tone === "danger" ? "btn-confirm-danger" : (tone === "warn" ? "btn-confirm-warn" : "btn-confirm-ok");

  root.innerHTML =
    '<div class="confirm-backdrop" onclick="if(event.target===this)closeConfirmModal()">' +
      '<div class="confirm-box tone-' + esc(tone) + '">' +
        '<h3 style="margin:0 0 8px;font-size:1.12rem">' + esc(m.title || "ยืนยันการทำรายการ") + '</h3>' +
        '<div style="font-size:0.95rem;line-height:1.55">' + esc(m.message || "") + '</div>' +
        '<div class="confirm-actions">' +
          '<button type="button" class="btn btn-confirm-cancel" onclick="closeConfirmModal()">ยกเลิก</button>' +
          '<button type="button" class="btn ' + btnClass + '" onclick="runConfirmedAction()">' + esc(m.confirmText || "ยืนยัน") + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function render() {
  applyThemeStyle(currentThemeStyle);
  renderStyleSwitcher();

  if (!me) {
    $("me").innerHTML = "";
    $("nav").innerHTML = "";
    $("view").innerHTML = authView();
    return bindAuth();
  }

  var avSvg = (typeof avatarSvgByKey === "function")
    ? '<span class="me-avatar">' + avatarSvgByKey(me.avatar_icon || "whistle") + "</span>"
    : "";

  var rtBadge = (typeof rtConnected !== "undefined" && rtConnected)
    ? '<span class="rt-pill" title="ข้อมูลอัปเดตอัตโนมัติแบบเรียลไทม์"><span class="rt-dot"></span>เรียลไทม์</span>'
    : "";

  $("me").innerHTML =
    '<span style="display:inline-flex;align-items:center;gap:6px">' +
      avSvg + esc(me.full_name || me.display_name || "") + " (" + roleName(me.role) + ")" +
    '</span> ' + rtBadge + ' <button class="btn gold" id="out">ออกจากระบบ</button>';

  $("out").onclick = async function () {
    if (typeof stopRealtimeSync === "function") stopRealtimeSync();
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
    return '<button type="button" class="' + active + '" data-tab="' + t[0] + '" onclick="onNavBtnClick(this)">' + t[1] + "</button>";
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

applyThemeStyle(currentThemeStyle);
boot();
