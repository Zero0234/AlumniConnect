-- ============================================================================
-- ALUMNICONNECT DATABASE v2 — ROW LEVEL SECURITY / GRANTS
-- Run after 01_schema.sql and 02_functions_triggers.sql.
-- ============================================================================

-- Enable RLS for every app table.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'alumni_profiles', 'announcements', 'events', 'event_registrations',
    'job_opportunities', 'yearbooks', 'achievement_levels', 'user_points',
    'point_transactions', 'badges', 'user_badges', 'rewards', 'reward_redemptions',
    'conversations', 'messages', 'device_tokens', 'visit_logs', 'app_settings',
    'admin_audit_logs'
  ] LOOP
    EXECUTE format('alter table public.%I enable row level security', t);
  END LOOP;
END;
$$;

-- Revoke direct privileges only on the AlumniConnect tables. Do not change
-- privileges on unrelated public-schema tables in an existing Supabase project.
revoke all on public.users, public.alumni_profiles, public.announcements,
  public.events, public.event_registrations, public.job_opportunities,
  public.yearbooks, public.achievement_levels, public.user_points,
  public.point_transactions, public.badges, public.user_badges, public.rewards,
  public.reward_redemptions, public.conversations, public.messages,
  public.device_tokens, public.visit_logs, public.app_settings,
  public.admin_audit_logs from anon, authenticated;
grant usage on schema public to authenticated;

grant select, update on public.users to authenticated;
grant select, insert, update on public.alumni_profiles to authenticated;
grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update on public.event_registrations to authenticated;
grant select, insert, update, delete on public.job_opportunities to authenticated;
grant select, insert, update, delete on public.yearbooks to authenticated;
grant select, insert, update, delete on public.achievement_levels to authenticated;
grant select on public.user_points to authenticated;
grant select, insert on public.point_transactions to authenticated;
grant select, insert, update, delete on public.badges to authenticated;
grant select, insert, update, delete on public.user_badges to authenticated;
grant select, insert, update, delete on public.rewards to authenticated;
grant select, update on public.reward_redemptions to authenticated;
grant insert (user_id, reward_id, status) on public.reward_redemptions to authenticated;
grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
grant select, insert, update on public.device_tokens to authenticated;
grant select, insert, update, delete on public.visit_logs to authenticated;
grant select, insert, update, delete on public.app_settings to authenticated;
grant select, insert on public.admin_audit_logs to authenticated;

-- Reset existing policies only on the AlumniConnect tables below before
-- installing the v2 set. Policies are OR-combined in PostgreSQL; retaining a
-- permissive older policy could widen access unexpectedly after an upgrade.
DO $$
DECLARE p record;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = ANY (ARRAY[
        'users', 'alumni_profiles', 'announcements', 'events', 'event_registrations',
        'job_opportunities', 'yearbooks', 'achievement_levels', 'user_points',
        'point_transactions', 'badges', 'user_badges', 'rewards', 'reward_redemptions',
        'conversations', 'messages', 'device_tokens', 'visit_logs', 'app_settings',
        'admin_audit_logs'
      ])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END;
$$;

-- USER / ROLE
DROP POLICY IF EXISTS users_read_self_or_admin ON public.users;
CREATE POLICY users_read_self_or_admin ON public.users
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS users_admin_manage ON public.users;
CREATE POLICY users_admin_manage ON public.users
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ALUMNI PROFILE: a graduate sees/updates their own row; admins see/manage all.
DROP POLICY IF EXISTS alumni_profiles_read_self_or_admin ON public.alumni_profiles;
CREATE POLICY alumni_profiles_read_self_or_admin ON public.alumni_profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS alumni_profiles_insert_self_or_admin ON public.alumni_profiles;
CREATE POLICY alumni_profiles_insert_self_or_admin ON public.alumni_profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS alumni_profiles_update_self_or_admin ON public.alumni_profiles;
CREATE POLICY alumni_profiles_update_self_or_admin ON public.alumni_profiles
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()) OR public.is_admin())
  WITH CHECK (id = (select auth.uid()) OR public.is_admin());

-- ANNOUNCEMENTS / EVENTS
DROP POLICY IF EXISTS announcements_read_published_or_admin ON public.announcements;
CREATE POLICY announcements_read_published_or_admin ON public.announcements
  FOR SELECT TO authenticated
  USING (is_published = true OR public.is_admin());
DROP POLICY IF EXISTS announcements_admin_manage ON public.announcements;
CREATE POLICY announcements_admin_manage ON public.announcements
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS events_read_published_or_admin ON public.events;
CREATE POLICY events_read_published_or_admin ON public.events
  FOR SELECT TO authenticated
  USING (status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS events_admin_manage ON public.events;
CREATE POLICY events_admin_manage ON public.events
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- EVENT REGISTRATIONS: alumni register/cancel themselves; admins manage attendance.
DROP POLICY IF EXISTS event_registrations_read_own_or_admin ON public.event_registrations;
CREATE POLICY event_registrations_read_own_or_admin ON public.event_registrations
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS event_registrations_insert_self ON public.event_registrations;
CREATE POLICY event_registrations_insert_self ON public.event_registrations
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status IN ('registered', 'waitlisted')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status = 'published' AND e.registration_enabled = true
    )
  );
DROP POLICY IF EXISTS event_registrations_update_own_cancel_or_admin ON public.event_registrations;
CREATE POLICY event_registrations_update_own_cancel_or_admin ON public.event_registrations
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (user_id = (select auth.uid()) AND status = 'cancelled')
  );

-- JOBS / YEARBOOKS
DROP POLICY IF EXISTS jobs_read_active_or_admin ON public.job_opportunities;
CREATE POLICY jobs_read_active_or_admin ON public.job_opportunities
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS jobs_admin_manage ON public.job_opportunities;
CREATE POLICY jobs_admin_manage ON public.job_opportunities
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS yearbooks_read_authenticated ON public.yearbooks;
CREATE POLICY yearbooks_read_authenticated ON public.yearbooks
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS yearbooks_admin_manage ON public.yearbooks;
CREATE POLICY yearbooks_admin_manage ON public.yearbooks
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ENGAGEMENT: alumni read their totals/history; only admins award points or badges.
DROP POLICY IF EXISTS achievement_levels_read_active_or_admin ON public.achievement_levels;
CREATE POLICY achievement_levels_read_active_or_admin ON public.achievement_levels
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS achievement_levels_admin_manage ON public.achievement_levels;
CREATE POLICY achievement_levels_admin_manage ON public.achievement_levels
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_points_read_own_or_admin ON public.user_points;
CREATE POLICY user_points_read_own_or_admin ON public.user_points
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS point_transactions_read_own_or_admin ON public.point_transactions;
CREATE POLICY point_transactions_read_own_or_admin ON public.point_transactions
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS point_transactions_admin_insert ON public.point_transactions;
CREATE POLICY point_transactions_admin_insert ON public.point_transactions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS badges_read_active_or_admin ON public.badges;
CREATE POLICY badges_read_active_or_admin ON public.badges
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS badges_admin_manage ON public.badges;
CREATE POLICY badges_admin_manage ON public.badges
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS user_badges_read_own_or_admin ON public.user_badges;
CREATE POLICY user_badges_read_own_or_admin ON public.user_badges
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS user_badges_admin_manage ON public.user_badges;
CREATE POLICY user_badges_admin_manage ON public.user_badges
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS rewards_read_active_or_admin ON public.rewards;
CREATE POLICY rewards_read_active_or_admin ON public.rewards
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS rewards_admin_manage ON public.rewards;
CREATE POLICY rewards_admin_manage ON public.rewards
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS reward_redemptions_read_own_or_admin ON public.reward_redemptions;
CREATE POLICY reward_redemptions_read_own_or_admin ON public.reward_redemptions
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS reward_redemptions_insert_self ON public.reward_redemptions;
CREATE POLICY reward_redemptions_insert_self ON public.reward_redemptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'pending');
DROP POLICY IF EXISTS reward_redemptions_admin_update ON public.reward_redemptions;
CREATE POLICY reward_redemptions_admin_update ON public.reward_redemptions
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MESSAGES: each alumni sees their own conversations; authorized staff can reply.
DROP POLICY IF EXISTS conversations_read_participants_or_admin ON public.conversations;
CREATE POLICY conversations_read_participants_or_admin ON public.conversations
  FOR SELECT TO authenticated
  USING (alumni_id = (select auth.uid()) OR assigned_admin_id = (select auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS conversations_insert_self ON public.conversations;
CREATE POLICY conversations_insert_self ON public.conversations
  FOR INSERT TO authenticated
  WITH CHECK (alumni_id = (select auth.uid()));
DROP POLICY IF EXISTS conversations_admin_update ON public.conversations;
CREATE POLICY conversations_admin_update ON public.conversations
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS messages_read_participants_or_admin ON public.messages;
CREATE POLICY messages_read_participants_or_admin ON public.messages
  FOR SELECT TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.alumni_id = (select auth.uid()) OR c.assigned_admin_id = (select auth.uid()))
    )
  );
DROP POLICY IF EXISTS messages_insert_participants ON public.messages;
CREATE POLICY messages_insert_participants ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.alumni_id = (select auth.uid()) OR c.assigned_admin_id = (select auth.uid()) OR public.is_admin())
    )
  );
DROP POLICY IF EXISTS messages_update_read_by_participants ON public.messages;
CREATE POLICY messages_update_read_by_participants ON public.messages
  FOR UPDATE TO authenticated
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.alumni_id = (select auth.uid()) OR c.assigned_admin_id = (select auth.uid()))
    )
  ) WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.alumni_id = (select auth.uid()) OR c.assigned_admin_id = (select auth.uid()))
    )
  );

-- DEVICE TOKENS / VISITS / SETTINGS / AUDIT
DROP POLICY IF EXISTS device_tokens_manage_own_or_admin ON public.device_tokens;
CREATE POLICY device_tokens_manage_own_or_admin ON public.device_tokens
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()) OR public.is_admin())
  WITH CHECK (user_id = (select auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS visit_logs_admin_only ON public.visit_logs;
CREATE POLICY visit_logs_admin_only ON public.visit_logs
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS app_settings_admin_only ON public.app_settings;
CREATE POLICY app_settings_admin_only ON public.app_settings
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS audit_logs_admin_read ON public.admin_audit_logs;
CREATE POLICY audit_logs_admin_read ON public.admin_audit_logs
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS audit_logs_admin_insert ON public.admin_audit_logs;
CREATE POLICY audit_logs_admin_insert ON public.admin_audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_admin() AND admin_id = (select auth.uid()));

-- Explicit grants for helper function; internal trigger functions stay revoked.
grant execute on function public.is_admin() to authenticated;
