/* เมนูขีดสามขีด (Hamburger Drawer): โปรไฟล์ย่อ + คู่มือ/กติกา + เกี่ยวกับระบบ (About) */
(function () {
  var drawerOpen = false;
  var drawerTab = "profile";

  function roleLabel(r) {
    if (r === "admin") return "ผู้ดูแลระบบ (แอดมิน)";
    if (r === "organizer") return "ผู้จัดโครงการ";
    return "นิสิตผู้ตัดสิน";
  }

  function ensureDrawerRoot() {
    var root = document.getElementById("menu-drawer-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "menu-drawer-root";
      document.body.appendChild(root);
    }
    return root;
  }

  function renderDrawer() {
    var root = ensureDrawerRoot();
    if (!drawerOpen) {
      root.innerHTML = "";
      return;
    }

    var hasUser = (typeof me !== "undefined" && me);
    if (!hasUser && drawerTab === "profile") drawerTab = "rules";
    var bodyHtml = "";

    if (drawerTab === "profile" && hasUser) {
      bodyHtml =
        '<div class="drawer-profile-card">' +
          '<div class="drawer-avatar">' + esc((me.full_name || "U").charAt(0).toUpperCase()) + '</div>' +
          '<div>' +
            '<div style="font-weight:700;font-size:1.05rem">' + esc(me.full_name || "-") + '</div>' +
            '<div class="meta">' + esc(roleLabel(me.role)) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="drawer-info-list">' +
          '<div><span class="meta">รหัสนิสิต</span><strong>' + esc(me.student_id || "ไม่ได้ระบุ") + '</strong></div>' +
          '<div><span class="meta">อีเมล</span><strong>' + esc(me.email || "-") + '</strong></div>' +
          '<div><span class="meta">เบอร์โทรศัพท์</span><strong>' + esc(me.phone || "ไม่ได้ระบุ") + '</strong></div>' +
          '<div><span class="meta">กีฬาที่ถนัด</span><strong>' + esc(me.fav_sport || "ไม่ได้ระบุ") + '</strong></div>' +
        '</div>' +
        '<div style="display:grid;gap:8px;margin-top:16px">' +
          '<button type="button" class="btn" onclick="goProfileFromDrawer()">แก้ไขข้อมูลโปรไฟล์</button>' +
          '<button type="button" class="btn alt" style="border-color:var(--red);color:var(--red)" onclick="logoutFromDrawer()">ออกจากระบบ</button>' +
        '</div>';
    } else if (drawerTab === "rules") {
      bodyHtml =
        '<div class="drawer-about">' +
          '<h4>คู่มือและกติกาการปฏิบัติหน้าที่ผู้ตัดสิน</h4>' +
          '<h5>1. การจองคิวตัดสิน</h5>' +
          '<ul>' +
            '<li>กดจองได้เฉพาะตำแหน่งที่ขึ้นสถานะ <strong>ว่าง</strong></li>' +
            '<li>ระบบไม่อนุญาตให้จองงานที่มีวันและเวลาทับซ้อนกัน</li>' +
            '<li>หลังจองสำเร็จ แนะนำกดปุ่ม <strong>+Google Cal</strong> หรือ <strong>.ics</strong> เพื่อตั้งเตือนในปฏิทินมือถือ</li>' +
          '</ul>' +
          '<h5>2. การยกเลิกคิวตัดสิน</h5>' +
          '<ul>' +
            '<li>สามารถกดยกเลิกด้วยตนเองได้ล่วงหน้า <strong>อย่างน้อย 24 ชั่วโมง</strong> ก่อนเวลาแข่งขัน</li>' +
            '<li>หากเหลือเวลาไม่ถึง 24 ชั่วโมง ระบบจะล็อกการยกเลิก กรุณาติดต่อผู้จัดโครงการโดยตรงเพื่อหาผู้ตัดสินทดแทน</li>' +
          '</ul>' +
          '<h5>3. การรายงานตัวและการแต่งกาย</h5>' +
          '<ul>' +
            '<li>รายงานตัวต่อผู้จัดโครงการ ณ สนามแข่งขัน <strong>ก่อนเวลาแข่งอย่างน้อย 30 นาที</strong></li>' +
            '<li>แต่งกายชุดผู้ตัดสินหรือชุดพลศึกษาที่สุภาพเรียบร้อย พร้อมอุปกรณ์ประจำตัว (นกหวีด/นาฬิกา)</li>' +
          '</ul>' +
          '<h5>4. การนับชั่วโมงและเบิกค่าตอบแทน</h5>' +
          '<ul>' +
            '<li>ชั่วโมงจะถูกบันทึกเมื่อผู้จัดโครงการกด <strong>เช็กชื่อเข้าร่วม</strong> หลังจบการแข่งขัน</li>' +
            '<li>สามารถพิมพ์เอกสารรับรองชั่วโมง (PDF) ได้ที่แท็บ <strong>ชั่วโมงของฉัน</strong></li>' +
          '</ul>' +
        '</div>';
    } else {
      bodyHtml =
        '<div class="drawer-about">' +
          '<h4>ระบบจองผู้ตัดสินกีฬา (KU Sport Referee)</h4>' +
          '<p>เว็บแอปพลิเคชันสำหรับบริหารจัดการและลงทะเบียนจองปฏิบัติหน้าที่ผู้ตัดสินกีฬา รวมถึงบันทึกสะสมชั่วโมงปฏิบัติงานของนิสิต</p>' +
          '<h5>ผู้จัดทำ</h5>' +
          '<p>จัดทำและพัฒนาโดย <strong>นิสิตสาขาวิชาพลศึกษา คณะศึกษาศาสตร์ มหาวิทยาลัยเกษตรศาสตร์</strong></p>' +
          '<h5>วัตถุประสงค์ของระบบ</h5>' +
          '<ul>' +
            '<li><strong>ความโปร่งใสและรวดเร็ว:</strong> นิสิตสามารถตรวจสอบตารางแข่งขัน ตำแหน่งที่ว่าง และกดจองคิวตัดสินได้แบบเรียลไทม์</li>' +
            '<li><strong>ลดความซ้ำซ้อน:</strong> ป้องกันการจองชนกันและแจ้งเตือนวันลงสนามล่วงหน้า</li>' +
            '<li><strong>บันทึกชั่วโมงอัตโนมัติ:</strong> เก็บประวัติการปฏิบัติหน้าที่ สถานะค่าตอบแทน และออกใบสรุปชั่วโมงเป็นเอกสาร PDF ได้ทันที</li>' +
          '</ul>' +
          '<div class="note" style="margin-top:14px">เวอร์ชัน 1.0 &bull; สาขาวิชาพลศึกษา คณะศึกษาศาสตร์ มก.</div>' +
        '</div>';
    }

    var tabsHtml = hasUser
      ? '<div class="drawer-tabs" style="grid-template-columns:repeat(3,1fr)">' +
          '<button type="button" class="btn' + (drawerTab === "profile" ? "" : " alt") + '" style="padding:6px 4px;font-size:0.82rem" onclick="switchDrawerTab(\'profile\')">โปรไฟล์</button>' +
          '<button type="button" class="btn' + (drawerTab === "rules" ? "" : " alt") + '" style="padding:6px 4px;font-size:0.82rem" onclick="switchDrawerTab(\'rules\')">คู่มือ/กติกา</button>' +
          '<button type="button" class="btn' + (drawerTab === "about" ? "" : " alt") + '" style="padding:6px 4px;font-size:0.82rem" onclick="switchDrawerTab(\'about\')">เกี่ยวกับ</button>' +
        '</div>'
      : '<div class="drawer-tabs">' +
          '<button type="button" class="btn' + (drawerTab === "rules" ? "" : " alt") + '" onclick="switchDrawerTab(\'rules\')">คู่มือ/กติกา</button>' +
          '<button type="button" class="btn' + (drawerTab === "about" ? "" : " alt") + '" onclick="switchDrawerTab(\'about\')">เกี่ยวกับระบบ</button>' +
        '</div>';

    root.innerHTML =
      '<div class="drawer-backdrop" onclick="closeMenuDrawer()">' +
        '<aside class="drawer-panel" onclick="event.stopPropagation()">' +
          '<div class="drawer-head">' +
            '<strong>เมนูเพิ่มเติม</strong>' +
            '<button type="button" class="drawer-close" aria-label="ปิดเมนู" onclick="closeMenuDrawer()">&times;</button>' +
          '</div>' +
          tabsHtml +
          '<div class="drawer-body">' + bodyHtml + '</div>' +
        '</aside>' +
      '</div>';
  }

  window.openMenuDrawer = function (defaultTab) {
    var hasUser = (typeof me !== "undefined" && me);
    drawerTab = defaultTab || (hasUser ? "profile" : "rules");
    drawerOpen = true;
    renderDrawer();
  };

  window.closeMenuDrawer = function () {
    drawerOpen = false;
    renderDrawer();
  };

  window.switchDrawerTab = function (t) {
    drawerTab = t;
    renderDrawer();
  };

  window.goProfileFromDrawer = function () {
    drawerOpen = false;
    renderDrawer();
    if (typeof tab !== "undefined") tab = "profile";
    if (typeof render === "function") render();
  };

  window.logoutFromDrawer = function () {
    drawerOpen = false;
    renderDrawer();
    if (typeof sb !== "undefined" && sb.auth) sb.auth.signOut();
  };

  function injectHamburgerBtn() {
    var slot = document.getElementById("hamburger-slot") || document.getElementById("style-switcher");
    if (!slot || document.getElementById("hamburger-menu-btn")) return;
    var btn = document.createElement("button");
    btn.id = "hamburger-menu-btn";
    btn.type = "button";
    btn.className = "hamburger-btn";
    btn.setAttribute("aria-label", "เปิดเมนูโปรไฟล์ คู่มือ และเกี่ยวกับระบบ");
    btn.title = "โปรไฟล์ คู่มือ และเกี่ยวกับระบบ";
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">' +
        '<line x1="3" y1="6" x2="21" y2="6"></line>' +
        '<line x1="3" y1="12" x2="21" y2="12"></line>' +
        '<line x1="3" y1="18" x2="21" y2="18"></line>' +
      '</svg>';
    btn.onclick = function () { window.openMenuDrawer(); };
    slot.appendChild(btn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectHamburgerBtn);
  } else {
    injectHamburgerBtn();
  }
})();
