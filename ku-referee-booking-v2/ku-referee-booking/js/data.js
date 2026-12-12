/* โหลดข้อมูลจาก Supabase และเรียกฟังก์ชันในฐานข้อมูล (rpc) */
async function loadData() {
  var q = [
    sb.from("events").select("*").order("event_date").order("start_hour"),
    sb.from("slot_board").select("*").order("position"),
    sb.from("slots").select("id,position,checked_in,events(sport,event_date,start_hour,end_hour)").eq("user_id", me.id)
  ];
  if (me.role === "admin") {
    q.push(sb.from("profiles").select("id,student_id,full_name,role"));
    q.push(sb.from("audit_log").select("at,actor,action,detail").order("at", { ascending: false }).limit(40));
    q.push(sb.from("slots").select("user_id,events(start_hour,end_hour)").eq("checked_in", true));
  }
  var r = await Promise.all(q);
  r.forEach(function (x) { if (x.error) toast("โหลดข้อมูลไม่สำเร็จ: " + x.error.message); });
  D.events = r[0].data || []; D.board = r[1].data || []; D.mine = r[2].data || [];
  if (me.role === "admin") { D.users = r[3].data || []; D.log = r[4].data || []; D.done = r[5].data || []; }
}

async function act(rpc, args, okMsg) {
  if (busy) return; busy = true;
  var r = await sb.rpc(rpc, args);
  busy = false;
  if (r.error) { toast(r.error.message); return; }
  toast(okMsg);
  await loadData(); render();
}

