var USERS=[
{id:"6710600001",name:"สมชาย ใจดี",role:"student"},
{id:"6710600002",name:"มานี รักกีฬา",role:"student"},
{id:"6710600003",name:"ปิยะ ตัดสินธรรม",role:"student"},
{id:"org01",name:"คุณพรชิตา (ผู้ประสานงาน)",role:"organizer"},
{id:"adm01",name:"อาจารย์ (แอดมิน)",role:"admin"}];
var KEY="ref-prototype-v1";
function seed(){return{events:[
{id:1,sport:"บาสเกตบอล",venue:"สนามบาสเกตบอล",date:"2026-12-15",s:16,e:19,pay:100,slots:[{by:"6710600001",in:false},{by:null,in:false},{by:null,in:false},{by:null,in:false}]},
{id:2,sport:"แชร์บอล",venue:"สนามบาสเกตบอล",date:"2026-12-16",s:16,e:18,pay:100,slots:[{by:null,in:false},{by:null,in:false}]},
{id:3,sport:"วอลเลย์บอล",venue:"สนามวอลเลย์บอล",date:"2026-12-17",s:13,e:18,pay:100,slots:[{by:"6710600002",in:false},{by:null,in:false},{by:null,in:false}]},
{id:4,sport:"บาสเกตบอล (จบแล้ว)",venue:"สนามบาสเกตบอล",date:"2026-12-08",s:16,e:19,pay:100,slots:[{by:"6710600001",in:true},{by:"6710600003",in:true}]}],
log:[{t:"08 ธ.ค. 16:05",who:"org01",act:"เช็คชื่อ สมชาย ใจดี ในงานบาสเกตบอล (จบแล้ว)"}],nid:5}}
var S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(x){}
if(!S||!S.events)S=seed();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(x){}}
var cur=USERS[0],tab="jobs";
var $=function(i){return document.getElementById(i)};
function name(id){var u=USERS.filter(function(u){return u.id===id})[0];return u?u.name:id}
function now(){var d=new Date();return d.toLocaleDateString("th-TH",{day:"2-digit",month:"short"})+" "+d.toTimeString().slice(0,5)}
function logit(a){S.log.unshift({t:now(),who:cur.id,act:a});save()}
function dt(s){return new Date(s+"T00:00").toLocaleDateString("th-TH",{weekday:"short",day:"numeric",month:"short",year:"numeric"})}
function toast(m){var t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(function(){t.hidden=true},2600)}
function clash(ev,uid){return S.events.some(function(o){return o.id!==ev.id&&o.date===ev.date&&o.s<ev.e&&ev.s<o.e&&o.slots.some(function(x){return x.by===uid})})}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

function book(id,i){var ev=S.events.filter(function(e){return e.id===id})[0],sl=ev.slots[i];
 if(sl.by)return toast("ตำแหน่งนี้มีคนจองแล้ว");
 if(ev.slots.some(function(x){return x.by===cur.id}))return toast("คุณจองงานนี้ไว้แล้ว");
 if(clash(ev,cur.id))return toast("เวลาชนกับงานอื่นที่คุณจองไว้");
 sl.by=cur.id;logit(cur.name+" จองตำแหน่ง "+(i+1)+" ใน"+ev.sport+" "+ev.date);render();toast("จองสำเร็จ")}
function cancel(id,i){var ev=S.events.filter(function(e){return e.id===id})[0],sl=ev.slots[i];
 if(sl.by!==cur.id)return toast("ยกเลิกได้เฉพาะตำแหน่งของตัวเอง");
 sl.by=null;logit(cur.name+" ยกเลิกตำแหน่ง "+(i+1)+" ใน"+ev.sport+" "+ev.date);render();toast("ยกเลิกแล้ว")}
function checkin(id,i){var ev=S.events.filter(function(e){return e.id===id})[0],sl=ev.slots[i];
 sl.in=!sl.in;logit((sl.in?"เช็คชื่อ ":"ยกเลิกเช็คชื่อ ")+name(sl.by)+" ใน"+ev.sport+" "+ev.date);render()}

function jobs(){var h='<div class="note">กดจองได้เฉพาะตำแหน่งว่าง ยกเลิกได้เฉพาะของตัวเอง และทุกการจองมีบันทึกว่าใครทำเมื่อไร</div>';
 S.events.filter(function(e){return !e.slots.every(function(s){return s.in})}).forEach(function(ev){
  h+='<div class="card"><div class="row"><div><h3>'+esc(ev.sport)+'</h3><div class="meta">'+dt(ev.date)+' เวลา '+ev.s+'.00-'+ev.e+'.00 น. ณ '+esc(ev.venue)+'</div></div><div><span class="tag">'+(ev.e-ev.s)+' ชั่วโมง</span> <span class="tag pay">'+ev.pay+' บาท/วัน</span></div></div><div class="slots">';
  ev.slots.forEach(function(sl,i){
   if(!sl.by)h+='<div class="slot free"><span class="no">'+(i+1)+'</span><span class="meta">ว่าง</span><button class="btn" onclick="book('+ev.id+','+i+')">จองตำแหน่งนี้</button></div>';
   else if(sl.by===cur.id)h+='<div class="slot mine"><span class="no">'+(i+1)+'</span><span class="who">คุณ</span><button class="btn alt" onclick="cancel('+ev.id+','+i+')">ยกเลิก</button></div>';
   else h+='<div class="slot taken"><span class="no">'+(i+1)+'</span><span class="who">'+esc(name(sl.by))+'</span><span class="meta">จองแล้ว</span></div>'});
  h+='</div></div>'});
 return h||'<div class="empty">ยังไม่มีงานที่เปิดรับ</div>'}

function mine(){var done=0,wait=0,rows="";
 S.events.forEach(function(ev){ev.slots.forEach(function(sl,i){if(sl.by===cur.id){var h=ev.e-ev.s;if(sl.in)done+=h;else wait+=h;
  rows+='<tr><td>'+dt(ev.date)+'</td><td>'+esc(ev.sport)+'</td><td>ตำแหน่ง '+(i+1)+'</td><td>'+h+'</td><td>'+(sl.in?'<span class="tag">เข้าร่วมแล้ว</span>':'<span class="tag pay">รอเข้าร่วม</span>')+'</td></tr>'}})});
 return '<div class="hours"><div><span class="meta">ชั่วโมงที่นับแล้ว</span><b>'+done+'</b></div><div><span class="meta">รอเข้าร่วม</span><b>'+wait+'</b></div></div><div class="card" style="margin-top:14px"><div class="scroll"><table><tr><th>วันที่</th><th>กีฬา</th><th>ตำแหน่ง</th><th>ชั่วโมง</th><th>สถานะ</th></tr>'+(rows||'<tr><td colspan="5" class="empty">ยังไม่มีประวัติ ไปที่ "งานที่เปิดรับ" เพื่อจองตำแหน่งแรก</td></tr>')+'</table></div></div><button class="btn" onclick="window.print()" disabled title="เวอร์ชันจริงจะมีปุ่มพิมพ์สรุปให้">พิมพ์สรุปชั่วโมง (เวอร์ชันจริง)</button>'}

function org(){if(cur.role==="student")return '<div class="empty">หน้านี้สำหรับผู้จัดโครงการและแอดมิน ลองเปลี่ยนผู้ใช้ด้านบน</div>';
 var h='<div class="card"><h3>สร้างงานใหม่</h3><form class="grid" id="f"><label>กีฬา<input name="sport" required placeholder="เช่น ฟุตซอล"></label><label>สนาม<input name="venue" required></label><label>วันที่<input name="date" type="date" required></label><label>เริ่ม (ชม.)<input name="s" type="number" min="6" max="22" value="16" required></label><label>จบ (ชม.)<input name="e" type="number" min="7" max="23" value="18" required></label><label>จำนวนตำแหน่ง<input name="n" type="number" min="1" max="8" value="2" required></label><label>ค่าตอบแทน<input name="pay" type="number" min="0" value="100" required></label><label>&nbsp;<button class="btn" type="submit">เปิดรับสมัคร</button></label></form></div>';
 S.events.forEach(function(ev){h+='<div class="card"><h3>'+esc(ev.sport)+'</h3><div class="meta">'+dt(ev.date)+' '+ev.s+'.00-'+ev.e+'.00 น.</div><div class="slots">';
  ev.slots.forEach(function(sl,i){h+=sl.by?'<div class="slot '+(sl.in?'done':'taken')+'"><span class="no">'+(i+1)+'</span><span class="who">'+esc(name(sl.by))+'</span><button class="btn'+(sl.in?' alt':'')+'" onclick="checkin('+ev.id+','+i+')">'+(sl.in?'ยกเลิกเช็คชื่อ':'เช็คชื่อว่ามาจริง')+'</button></div>':'<div class="slot"><span class="no">'+(i+1)+'</span><span class="meta">ยังไม่มีคนจอง</span></div>'});h+='</div></div>'});
 return h}

function admin(){if(cur.role!=="admin")return '<div class="empty">หน้านี้สำหรับแอดมินเท่านั้น ลองเลือก "อาจารย์ (แอดมิน)" ด้านบน</div>';
 var tot={};S.events.forEach(function(ev){ev.slots.forEach(function(sl){if(sl.by&&sl.in)tot[sl.by]=(tot[sl.by]||0)+ev.e-ev.s})});
 var r="";USERS.filter(function(u){return u.role==="student"}).forEach(function(u){r+='<tr><td>'+u.id+'</td><td>'+esc(u.name)+'</td><td>'+(tot[u.id]||0)+'</td></tr>'});
 var l="";S.log.slice(0,30).forEach(function(x){l+='<tr><td>'+esc(x.t)+'</td><td>'+esc(name(x.who))+'</td><td>'+esc(x.act)+'</td></tr>'});
 return '<div class="card"><h3>สรุปชั่วโมงนิสิต</h3><div class="scroll"><table><tr><th>รหัสนิสิต</th><th>ชื่อ</th><th>ชั่วโมงที่นับแล้ว</th></tr>'+r+'</table></div></div><div class="card"><h3>ประวัติการจอง ยกเลิก และเช็คชื่อ</h3><div class="meta">ใครทำอะไรเมื่อไร ย้อนตรวจสอบได้ทุกรายการ</div><div class="scroll"><table><tr><th>เวลา</th><th>ผู้ทำรายการ</th><th>รายการ</th></tr>'+l+'</table></div></div>'}

function render(){
 var tabs=[["jobs","งานที่เปิดรับ"],["mine","ชั่วโมงของฉัน"],["org","ผู้จัดโครงการ"],["admin","แอดมิน"]];
 $("nav").innerHTML=tabs.map(function(t){return '<button class="'+(t[0]===tab?'on':'')+'" onclick="tab=\''+t[0]+'\';render()">'+t[1]+'</button>'}).join("");
 $("view").innerHTML={jobs:jobs,mine:mine,org:org,admin:admin}[tab]();
 var f=$("f");if(f)f.onsubmit=function(e){e.preventDefault();var d=new FormData(f),s=+d.get("s"),en=+d.get("e"),n=+d.get("n");
  if(en<=s)return toast("เวลาจบต้องหลังเวลาเริ่ม");
  var sl=[];for(var i=0;i<n;i++)sl.push({by:null,in:false});
  S.events.unshift({id:S.nid++,sport:d.get("sport"),venue:d.get("venue"),date:d.get("date"),s:s,e:en,pay:+d.get("pay"),slots:sl});
  logit("สร้างงาน "+d.get("sport")+" "+d.get("date"));render();toast("เปิดรับสมัครแล้ว")}}

$("user").innerHTML=USERS.map(function(u){return '<option value="'+u.id+'">'+u.name+'</option>'}).join("");
$("user").onchange=function(){var v=this.value;cur=USERS.filter(function(u){return u.id===v})[0];render()};
$("reset").onclick=function(){S=seed();save();render();toast("รีเซ็ตแล้ว")};
render();
