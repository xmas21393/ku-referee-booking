/* โหลดข้อมูลจาก Supabase แบบเรียลไทม์ และเรียกฟังก์ชันในฐานข้อมูล (rpc) */
var rtChannel = null;
var rtReloadTimer = null;
var rtConnected = false;

async function loadData() {
  var q = [
    sb.from("events").select("*").order("event_date").order("start_hour"),
    sb.from("slot_board").select("*").order("position"),
    sb.from("slots").select("id,position,checked_in,paid,events(id,sport,venue,event_date,start_hour,end_hour,pay_baht,status,cancel_reason,line_qr_url,line_group_url)").eq("user_id", me.id),
    sb.from("event_notices").select("*").order("created_at", { ascending: false }).limit(50)
  ];
  if (isStaff()) {
    q.push(sb.from("profiles").select("id,student_id,full_name,email,phone,contact_info,fav_sport,avatar_icon,role"));
  }
  if (me.role === "admin") {
    q.push(sb.from("audit_log").select("at,actor,action,detail").order("at", { ascending: false }).limit(40));
    q.push(sb.from("slots").select("user_id,paid,events(start_hour,end_hour,pay_baht)").eq("checked_in", true));
  }
  var r = await Promise.all(q);
  r.forEach(function (x) { if (x.error) toast("โหลดข้อมูลไม่สำเร็จ: " + x.error.message); });
  D.events = r[0].data || [];
  D.board = r[1].data || [];
  D.mine = r[2].data || [];
  D.notices = r[3].data || [];

  var idx = 4;
  if (isStaff()) {
    D.users = r[idx++].data || [];
  } else {
    D.users = [];
  }
  if (me.role === "admin") {
    D.log = r[idx++].data || [];
    D.done = r[idx++].data || [];
  }
}

function scheduleRealtimeRefresh() {
  clearTimeout(rtReloadTimer);
  rtReloadTimer = setTimeout(async function () {
    if (!me) return;
    await loadData();
    if (typeof render === "function") render();
  }, 300);
}

function startRealtimeSync() {
  if (rtChannel) {
    sb.removeChannel(rtChannel);
    rtChannel = null;
  }
  if (!me) return;

  rtChannel = sb.channel("ku-referee-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "slots" }, scheduleRealtimeRefresh)
    .on("postgres_changes", { event: "*", schema: "public", table: "events" }, scheduleRealtimeRefresh)
    .on("postgres_changes", { event: "*", schema: "public", table: "event_notices" }, scheduleRealtimeRefresh)
    .subscribe(function (status) {
      rtConnected = (status === "SUBSCRIBED");
      if (typeof render === "function") render();
    });
}

function stopRealtimeSync() {
  rtConnected = false;
  if (rtChannel) {
    sb.removeChannel(rtChannel);
    rtChannel = null;
  }
}

async function act(rpc, args, okMsg) {
  if (busy) return; busy = true;
  var r = await sb.rpc(rpc, args);
  busy = false;
  if (r.error) { toast(r.error.message); return; }
  toast(okMsg);
  await loadData(); render();
}
