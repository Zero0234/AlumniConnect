-- ============================================================================
-- ALUMNICONNECT DATABASE v2 — FUNCTIONS / TRIGGERS
-- Run after 01_schema.sql.
-- ============================================================================

-- Helper: the currently authenticated application user is an administrator.
-- SECURITY DEFINER allows the lookup to work even when users RLS is enabled.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role = 'admin'
      and u.is_active = true
  );
$$;

-- Keep updated_at consistent.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- New Auth accounts get an application user row and an initial points row.
-- The role is ALWAYS 'alumni' on signup; never trust a role from user metadata.
-- If registration metadata contains sufficient profile fields, create the
-- alumni profile as well. Otherwise the alumni can complete it after login.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  batch_text text := nullif(meta ->> 'batch_year', '');
begin
  insert into public.users (id, email, role, is_active)
  values (new.id, coalesce(new.email, ''), 'alumni', true)
  on conflict (id) do update
    set email = excluded.email;

  insert into public.user_points (user_id, total_points)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  if nullif(meta ->> 'first_name', '') is not null
     and nullif(meta ->> 'last_name', '') is not null
     and nullif(meta ->> 'degree_program', '') is not null
     and batch_text ~ '^\d{4}$'
     and batch_text::integer between 1900 and 2100 then
    insert into public.alumni_profiles (
      id, first_name, middle_name, last_name,
      batch_year, degree_program, college_department
    ) values (
      new.id,
      meta ->> 'first_name',
      nullif(meta ->> 'middle_name', ''),
      meta ->> 'last_name',
      batch_text::integer,
      meta ->> 'degree_program',
      nullif(meta ->> 'college_department', '')
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

create or replace function public.handle_auth_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.users set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

-- Do not allow alumni to change administrator-controlled verification and
-- institutional identifiers through their self-service profile editor.
create or replace function public.guard_alumni_profile_admin_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select auth.uid()) = new.id and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.alumni_number is not null or new.is_profile_verified = true
        or new.verified_by is not null or new.verified_at is not null then
        raise exception 'Only the Alumni Office can assign alumni numbers and verification.'
          using errcode = '42501';
      end if;
    else
      if new.alumni_number is distinct from old.alumni_number
        or new.batch_year is distinct from old.batch_year
        or new.degree_program is distinct from old.degree_program
        or new.college_department is distinct from old.college_department
        or new.is_profile_verified is distinct from old.is_profile_verified
        or new.verified_by is distinct from old.verified_by
        or new.verified_at is distinct from old.verified_at then
        raise exception 'Only the Alumni Office can change alumni verification and institutional record fields.'
          using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Recalculate a balance from the immutable transaction ledger, then find the
-- highest configured active achievement level whose threshold is met.
create or replace function public.refresh_user_points(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_total integer;
  new_level_id uuid;
  new_level_name text;
begin
  select coalesce(sum(points_delta), 0)::integer
    into new_total
    from public.point_transactions
   where user_id = target_user_id;

  if new_total < 0 then
    raise exception 'Point transaction would create a negative balance for user %.', target_user_id
      using errcode = '23514';
  end if;

  select id, level_name into new_level_id, new_level_name
    from public.achievement_levels
   where is_active = true and points_required <= new_total
   order by points_required desc, sort_order desc
   limit 1;

  insert into public.user_points (user_id, total_points, achievement_level_id, achievement_level, updated_at)
  values (target_user_id, new_total, new_level_id, coalesce(new_level_name, 'Unassigned'), now())
  on conflict (user_id) do update
    set total_points = excluded.total_points,
        achievement_level_id = excluded.achievement_level_id,
        achievement_level = excluded.achievement_level,
        updated_at = now();
end;
$$;

create or replace function public.recalculate_points_from_ledger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform public.refresh_user_points(new.user_id);
    return new;
  elsif tg_op = 'DELETE' then
    perform public.refresh_user_points(old.user_id);
    return old;
  else
    perform public.refresh_user_points(old.user_id);
    if new.user_id is distinct from old.user_id then
      perform public.refresh_user_points(new.user_id);
    end if;
    return new;
  end if;
end;
$$;

create or replace function public.refresh_all_user_levels()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare r record;
begin
  for r in select user_id from public.user_points loop
    perform public.refresh_user_points(r.user_id);
  end loop;
  return null;
end;
$$;

-- When an administrator approves a redemption, atomically deduct its configured
-- point cost once. A rejected/cancelled pending request does not deduct points.
create or replace function public.process_reward_redemption()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cost integer;
  balance integer;
begin
  if new.status in ('approved', 'fulfilled') and not new.points_deducted then
    select points_cost into cost
      from public.rewards
     where id = new.reward_id and is_active = true;
    if cost is null then
      raise exception 'Reward is missing or inactive.' using errcode = '23514';
    end if;

    select total_points into balance
      from public.user_points
     where user_id = new.user_id
     for update;
    if coalesce(balance, 0) < cost then
      raise exception 'Insufficient engagement points. Required %, available %.', cost, coalesce(balance, 0)
        using errcode = '23514';
    end if;

    insert into public.point_transactions (
      user_id, points_delta, activity_type, description,
      reference_type, reference_id, awarded_by
    ) values (
      new.user_id, -cost, 'reward_redemption',
      'Points redeemed for reward: ' || (select title from public.rewards where id = new.reward_id),
      'reward_redemption', new.id, (select auth.uid())
    );

    new.points_deducted := true;
    new.processed_at := coalesce(new.processed_at, now());
    new.processed_by := coalesce(new.processed_by, (select auth.uid()));
  end if;
  return new;
end;
$$;

create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set updated_at = now() where id = new.conversation_id;
  return new;
end;
$$;

-- Install/reinstall the triggers safely.
-- Remove trigger names from the earlier generated schema if this database is upgraded.
drop trigger if exists on_auth_user_created_alumniconnect on auth.users;
drop trigger if exists on_auth_user_email_updated_alumniconnect on auth.users;
drop trigger if exists point_transactions_recalculate on public.point_transactions;
drop trigger if exists achievement_level_refresh on public.achievement_levels;
drop trigger if exists reward_redemption_process on public.reward_redemptions;
drop trigger if exists message_touch_conversation on public.messages;

drop trigger if exists on_auth_user_created_alumniconnect_v2 on auth.users;
create trigger on_auth_user_created_alumniconnect_v2
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

drop trigger if exists on_auth_user_email_updated_alumniconnect_v2 on auth.users;
create trigger on_auth_user_email_updated_alumniconnect_v2
  after update of email on auth.users
  for each row execute function public.handle_auth_user_email_update();

drop trigger if exists alumni_profile_guard_admin_fields on public.alumni_profiles;
create trigger alumni_profile_guard_admin_fields
  before insert or update on public.alumni_profiles
  for each row execute function public.guard_alumni_profile_admin_fields();

drop trigger if exists point_transactions_refresh_balance on public.point_transactions;
create trigger point_transactions_refresh_balance
  after insert or update or delete on public.point_transactions
  for each row execute function public.recalculate_points_from_ledger();

drop trigger if exists achievement_levels_refresh_balances on public.achievement_levels;
create trigger achievement_levels_refresh_balances
  after insert or update or delete on public.achievement_levels
  for each statement execute function public.refresh_all_user_levels();

drop trigger if exists reward_redemption_deduct_points on public.reward_redemptions;
create trigger reward_redemption_deduct_points
  before update on public.reward_redemptions
  for each row execute function public.process_reward_redemption();

drop trigger if exists message_touch_parent_conversation on public.messages;
create trigger message_touch_parent_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

-- updated_at triggers
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'alumni_profiles', 'announcements', 'events', 'event_registrations',
    'job_opportunities', 'yearbooks', 'achievement_levels', 'user_points',
    'badges', 'rewards', 'conversations', 'device_tokens', 'app_settings'
  ] LOOP
    EXECUTE format('drop trigger if exists set_updated_at on public.%I', t);
    EXECUTE format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  END LOOP;
END;
$$;

-- Backfill accounts which existed before this migration. ON CONFLICT does not
-- overwrite a previously assigned admin role.
insert into public.users (id, email, role, is_active)
select id, coalesce(email, ''), 'alumni', true
from auth.users
on conflict (id) do update set email = excluded.email;

insert into public.user_points (user_id, total_points)
select id, 0 from public.users
on conflict (user_id) do nothing;

-- Grant execute only where needed. Internal trigger functions remain private.
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.handle_auth_user_email_update() from public, anon, authenticated;
revoke all on function public.guard_alumni_profile_admin_fields() from public, anon, authenticated;
revoke all on function public.refresh_user_points(uuid) from public, anon, authenticated;
revoke all on function public.recalculate_points_from_ledger() from public, anon, authenticated;
revoke all on function public.refresh_all_user_levels() from public, anon, authenticated;
revoke all on function public.process_reward_redemption() from public, anon, authenticated;
revoke all on function public.touch_conversation_on_message() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
