-- ระบบจองผู้ตัดสินกีฬา คณะสังคมศาสตร์ มก. : โครงสร้างฐานข้อมูลชุดแรก
-- วางทั้งไฟล์ใน Supabase > SQL Editor แล้วกด Run (รันซ้ำได้ ไม่พัง)

-- ========== 1) ตาราง ==========
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  student_id  text unique,
  full_name   text not null,
  phone       text,
  role        text not null default 'student' check (role in ('student','organizer','admin')),
  created_at  timestamptz not null default now()
);

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  sport       text not null,
  venue       text not null,
  event_date  date not null,
  start_hour  smallint not null check (start_hour between 0 and 23),
  end_hour    smallint not null check (end_hour between 1 and 24),
  pay_baht    int not null default 0 check (pay_baht >= 0),
  created_by  uuid references public.profiles(id),
  created_at  timestamptz not null default now(),
  check (end_hour > start_hour)
);

create table if not exists public.slots (
  id          bigint generated always as identity primary key,
  event_id    bigint not null references public.events(id) on delete cascade,
  position    smallint not null,
  user_id     uuid references public.profiles(id),
  checked_in  boolean not null default false,
  booked_at   timestamptz,
  unique (event_id, position),
  unique (event_id, user_id)        -- หนึ่งคนจองได้หนึ่งตำแหน่งต่อหนึ่งงาน
);

create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor       uuid,
  action      text not null,
  detail      text
);

alter table public.profiles  enable row level security;
alter table public.events    enable row level security;
alter table public.slots     enable row level security;
alter table public.audit_log enable row level security;

-- ========== 2) ฟังก์ชันช่วย ==========
create or replace function public.app_role() returns text
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;

-- สร้างโปรไฟล์อัตโนมัติเมื่อมีคนสมัคร (role เริ่มต้นเป็น student เสมอ)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, student_id, full_name, phone)
  values (new.id,
          new.raw_user_meta_data->>'student_id',
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          new.raw_user_meta_data->>'phone');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== 3) กฎสิทธิ์ (Row Level Security) ==========
drop policy if exists "profiles: own or staff" on public.profiles;
create policy "profiles: own or staff" on public.profiles for select to authenticated
  using (id = auth.uid() or coalesce(public.app_role(),'') in ('organizer','admin'));

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "events: read all" on public.events;
create policy "events: read all" on public.events for select to authenticated using (true);

drop policy if exists "slots: own or staff" on public.slots;
create policy "slots: own or staff" on public.slots for select to authenticated
  using (user_id = auth.uid() or coalesce(public.app_role(),'') in ('organizer','admin'));

drop policy if exists "audit: admin only" on public.audit_log;
create policy "audit: admin only" on public.audit_log for select to authenticated
  using (coalesce(public.app_role(),'') = 'admin');

-- มุมมองกระดานตำแหน่ง: ให้ทุกคนเห็น "ชื่อ" ผู้จอง แต่ไม่เห็นรหัสนิสิตหรือเบอร์โทร
create or replace view public.slot_board as
  select s.id, s.event_id, s.position, s.user_id, p.full_name as display_name, s.checked_in
  from public.slots s left join public.profiles p on p.id = s.user_id;

-- ========== 4) การกระทำที่ทำได้ (ผ่านฟังก์ชันเท่านั้น ตรวจกติกาครบ) ==========
create or replace function public.book_slot(p_slot_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.slots; ev public.events; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  select * into s from public.slots where id = p_slot_id for update;
  if not found then raise exception 'ไม่พบตำแหน่งนี้'; end if;
  if s.user_id is not null then raise exception 'ตำแหน่งนี้มีคนจองแล้ว'; end if;
  select * into ev from public.events where id = s.event_id;
  if exists (select 1 from public.slots x where x.event_id = s.event_id and x.user_id = uid) then
    raise exception 'คุณจองงานนี้ไว้แล้ว'; end if;
  if exists (select 1 from public.slots x join public.events e on e.id = x.event_id
             where x.user_id = uid and e.id <> ev.id and e.event_date = ev.event_date
               and e.start_hour < ev.end_hour and ev.start_hour < e.end_hour) then
    raise exception 'เวลาชนกับงานอื่นที่คุณจองไว้'; end if;
  update public.slots set user_id = uid, booked_at = now() where id = p_slot_id;
  insert into public.audit_log (actor, action, detail)
    values (uid, 'book', ev.sport || ' ' || ev.event_date || ' ตำแหน่ง ' || s.position);
end $$;

create or replace function public.cancel_slot(p_slot_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.slots; ev public.events; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  select * into s from public.slots where id = p_slot_id for update;
  if not found then raise exception 'ไม่พบตำแหน่งนี้'; end if;
  if s.user_id is distinct from uid and coalesce(public.app_role(),'') <> 'admin' then
    raise exception 'ยกเลิกได้เฉพาะตำแหน่งของตัวเอง'; end if;
  if s.checked_in then raise exception 'เช็กชื่อแล้ว ยกเลิกไม่ได้'; end if;
  select * into ev from public.events where id = s.event_id;
  update public.slots set user_id = null, booked_at = null where id = p_slot_id;
  insert into public.audit_log (actor, action, detail)
    values (uid, 'cancel', ev.sport || ' ' || ev.event_date || ' ตำแหน่ง ' || s.position);
end $$;

create or replace function public.set_check_in(p_slot_id bigint, p_value boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.slots; ev public.events; uid uuid := auth.uid();
begin
  if coalesce(public.app_role(),'') not in ('organizer','admin') then
    raise exception 'เฉพาะผู้จัดโครงการหรือแอดมิน'; end if;
  select * into s from public.slots where id = p_slot_id for update;
  if not found or s.user_id is null then raise exception 'ตำแหน่งนี้ยังไม่มีคนจอง'; end if;
  select * into ev from public.events where id = s.event_id;
  update public.slots set checked_in = p_value where id = p_slot_id;
  insert into public.audit_log (actor, action, detail)
    values (uid, case when p_value then 'check_in' else 'undo_check_in' end,
            ev.sport || ' ' || ev.event_date || ' ตำแหน่ง ' || s.position);
end $$;

create or replace function public.create_event(
  p_sport text, p_venue text, p_date date, p_start int, p_end int, p_pay int, p_slots int
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  if coalesce(public.app_role(),'') not in ('organizer','admin') then
    raise exception 'เฉพาะผู้จัดโครงการหรือแอดมิน'; end if;
  if p_slots < 1 or p_slots > 8 then raise exception 'จำนวนตำแหน่งต้องอยู่ระหว่าง 1-8'; end if;
  insert into public.events (sport, venue, event_date, start_hour, end_hour, pay_baht, created_by)
    values (p_sport, p_venue, p_date, p_start, p_end, p_pay, auth.uid()) returning id into v_id;
  insert into public.slots (event_id, position) select v_id, g from generate_series(1, p_slots) g;
  insert into public.audit_log (actor, action, detail)
    values (auth.uid(), 'create_event', p_sport || ' ' || p_date);
  return v_id;
end $$;

-- ========== 5) เปิดสิทธิ์ให้เฉพาะสิ่งที่ตั้งใจ ==========
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles, public.events, public.slots, public.audit_log, public.slot_board to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;   -- แก้ role ตัวเองไม่ได้
grant execute on function public.app_role(), public.book_slot(bigint), public.cancel_slot(bigint),
  public.set_check_in(bigint, boolean),
  public.create_event(text, text, date, int, int, int, int) to authenticated;
