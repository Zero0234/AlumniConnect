import { Router, type Request, type Response, type NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { notifyActiveAlumni } from '../services/firebase.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// The service-role client is used only for Supabase Auth invitations. It is
// never returned to the browser and is created only after requireAdmin passes.
const authAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_URL
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

type AdminRequest = Request & { db?: SupabaseClient; authUser?: { id: string; email?: string } };
const dbOf = (req: AdminRequest) => {
  if (!req.db) throw new Error('Request-scoped Supabase client was not initialized.');
  return req.db;
};
const adminIdOf = (req: AdminRequest) => {
  if (!req.authUser?.id) throw new Error('Authenticated user was not initialized.');
  return req.authUser.id;
};
const asyncRoute = (handler: (req: AdminRequest, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => handler(req as AdminRequest, res, next).catch(next);

async function audit(db: SupabaseClient, adminId: string, action: string, entityType: string, entityId: string | null, details: object = {}) {
  const { error } = await db.from('admin_audit_logs').insert({
    admin_id: adminId, action, entity_type: entityType, entity_id: entityId, details,
  });
  if (error) throw error;
}

router.get('/me', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('users').select('id,email,role,is_active').eq('id', adminIdOf(req)).single();
  if (error) throw error;
  res.json({ data });
}));

router.get('/dashboard', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const [{ data: summary, error: summaryError }, { data: events, error: eventsError }, { data: recent, error: recentError }] = await Promise.all([
    db.from('admin_dashboard_summary').select('*').single(),
    db.from('admin_event_summary').select('id,title,event_date,venue,status,registration_count,attendance_count').eq('status', 'published').order('event_date', { ascending: true }).limit(5),
    db.from('admin_alumni_directory').select('id,alumni_number,first_name,middle_name,last_name,batch_year,degree_program,employment_status,created_at').order('created_at', { ascending: false }).limit(6),
  ]);
  if (summaryError) throw summaryError;
  if (eventsError) throw eventsError;
  if (recentError) throw recentError;
  res.json({ data: { summary, upcoming_events: events || [], recent_alumni: recent || [] } });
}));

router.get('/alumni', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.page_size || 20)));
  const from = (page - 1) * pageSize;
  let query = db.from('admin_alumni_directory').select('*', { count: 'exact' }).order('created_at', { ascending: false });
  if (req.query.batch_year) query = query.eq('batch_year', Number(req.query.batch_year));
  if (req.query.employment_status) query = query.eq('employment_status', String(req.query.employment_status));
  if (req.query.verified === 'true') query = query.eq('is_profile_verified', true);
  if (req.query.verified === 'false') query = query.eq('is_profile_verified', false);
  const search = String(req.query.search || '').replace(/[,%()]/g, ' ').trim();
  if (search) query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,alumni_number.ilike.%${search}%,degree_program.ilike.%${search}%`);
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  res.json({ data: data || [], meta: { page, page_size: pageSize, total: count || 0 } });
}));

router.post('/alumni/invite', asyncRoute(async (req, res) => {
  if (!authAdmin) return res.status(500).json({ message: 'SUPABASE_SERVICE_ROLE_KEY is missing on the backend.' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const first_name = String(req.body?.first_name || '').trim();
  const last_name = String(req.body?.last_name || '').trim();
  const batch_year = Number(req.body?.batch_year);
  const degree_program = String(req.body?.degree_program || '').trim();
  const college_department = String(req.body?.college_department || '').trim() || null;
  if (!email || !first_name || !last_name || !degree_program || !Number.isInteger(batch_year) || batch_year < 1900 || batch_year > 2100) {
    return res.status(400).json({ message: 'Email, first name, last name, valid batch year, and degree program are required.' });
  }
  const { data, error } = await authAdmin.auth.admin.inviteUserByEmail(email, {
    data: { first_name, last_name, batch_year: String(batch_year), degree_program, college_department },
    redirectTo: process.env.ALUMNI_INVITE_REDIRECT_URL,
  });
  if (error) throw error;
  const db = dbOf(req);
  await audit(db, adminIdOf(req), 'invite_alumni', 'users', data.user?.id || null, { email, batch_year, degree_program });
  res.status(201).json({ data: { id: data.user?.id, email, invitation_sent: true } });
}));

router.patch('/alumni/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const allowed = [
    'alumni_number', 'first_name', 'middle_name', 'last_name', 'suffix', 'contact_number',
    'batch_year', 'degree_program', 'college_department', 'employment_status', 'current_company',
    'job_title', 'address', 'profile_image_url', 'is_profile_verified',
  ];
  const patch: Record<string, unknown> = {};
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
  if (Object.keys(patch).length === 0) return res.status(400).json({ message: 'No editable fields were supplied.' });
  if (patch.is_profile_verified === true) {
    patch.verified_by = adminIdOf(req);
    patch.verified_at = new Date().toISOString();
  }
  const { data, error } = await db.from('alumni_profiles').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_alumni_profile', 'alumni_profiles', data.id, patch);
  res.json({ data });
}));

router.get('/events', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  let query = db.from('admin_event_summary').select('*').order('event_date', { ascending: true });
  if (req.query.status) query = query.eq('status', String(req.query.status));
  const { data, error } = await query;
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.post('/events', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { title, description, event_type = 'Alumni Event', event_date, end_date, venue, capacity = null, registration_enabled = false, status = 'draft' } = req.body || {};
  if (!title || !event_date || !venue) return res.status(400).json({ message: 'Title, event date, and venue are required.' });
  const { data, error } = await db.from('events').insert({
    title, description, event_type, event_date, end_date, venue, capacity,
    registration_enabled, status, created_by: adminIdOf(req),
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'create_event', 'events', data.id, { title, status });
  const push = status === 'published' ? await notifyActiveAlumni(db, { title: 'New Alumni Event', body: `${title} · ${venue}`, data: { type: 'event', id: data.id } }) : { skipped: true, sent: 0 };
  res.status(201).json({ data, push });
}));

router.patch('/events/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const allowed = ['title', 'description', 'event_type', 'event_date', 'end_date', 'venue', 'capacity', 'cover_image_url', 'status', 'registration_enabled'];
  const patch: Record<string, unknown> = {};
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
  const { data, error } = await db.from('events').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_event', 'events', data.id, patch);
  const push = patch.status === 'published' ? await notifyActiveAlumni(db, { title: 'Alumni Event Update', body: `${data.title} · ${data.venue}`, data: { type: 'event', id: data.id } }) : { skipped: true, sent: 0 };
  res.json({ data, push });
}));

router.get('/visit-logs', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('visit_logs')
    .select('*,user:users!visit_logs_user_id_fkey(email,alumni_profiles(first_name,middle_name,last_name,batch_year,degree_program))')
    .order('visit_time', { ascending: false }).limit(500);
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.post('/visit-logs', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { user_id = null, visitor_name = null, purpose, office = null, visit_time, status = 'completed', notes = null } = req.body || {};
  if (!purpose || (!user_id && !visitor_name)) return res.status(400).json({ message: 'Purpose and an alumni account or visitor name are required.' });
  const { data, error } = await db.from('visit_logs').insert({
    user_id, visitor_name, purpose, office, visit_time: visit_time || new Date().toISOString(),
    status, notes, logged_by: adminIdOf(req),
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'create_visit_log', 'visit_logs', data.id, { purpose, status });
  res.status(201).json({ data });
}));

router.patch('/visit-logs/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const patch: Record<string, unknown> = {};
  for (const key of ['purpose', 'office', 'visit_time', 'status', 'notes']) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
  const { data, error } = await db.from('visit_logs').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_visit_log', 'visit_logs', data.id, patch);
  res.json({ data });
}));

router.get('/engagement', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const [points, transactions, badges, userBadges, levels, rewards, redemptions] = await Promise.all([
    db.from('admin_alumni_directory').select('id,first_name,middle_name,last_name,batch_year,degree_program,college_department,total_points,achievement_level').order('total_points', { ascending: false }).limit(100),
    db.from('point_transactions').select('id,user_id,points_delta,activity_type,description,awarded_by,created_at').order('created_at', { ascending: false }).limit(300),
    db.from('badges').select('*').order('badge_name'),
    db.from('user_badges').select('id,user_id,badge_id,date_earned,badge:badges(badge_name)').order('date_earned', { ascending: false }).limit(300),
    db.from('achievement_levels').select('*').order('points_required'),
    db.from('rewards').select('*').order('points_cost'),
    db.from('reward_redemptions').select('*,reward:rewards(title,points_cost),user:users(email,alumni_profiles(first_name,last_name))').order('requested_at', { ascending: false }).limit(200),
  ]);
  for (const r of [points, transactions, badges, userBadges, levels, rewards, redemptions]) if (r.error) throw r.error;
  res.json({ data: { leaderboard: points.data || [], transactions: transactions.data || [], badges: badges.data || [], user_badges: userBadges.data || [], levels: levels.data || [], rewards: rewards.data || [], redemptions: redemptions.data || [] } });
}));

router.post('/points', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const user_id = String(req.body?.user_id || '');
  const points_delta = Number(req.body?.points_delta);
  const activity_type = String(req.body?.activity_type || '').trim();
  if (!user_id || !Number.isInteger(points_delta) || points_delta === 0 || !activity_type) {
    return res.status(400).json({ message: 'user_id, non-zero integer points_delta, and activity_type are required.' });
  }
  const { data, error } = await db.from('point_transactions').insert({
    user_id, points_delta, activity_type,
    description: req.body?.description || null,
    reference_type: req.body?.reference_type || null,
    reference_id: req.body?.reference_id || null,
    awarded_by: adminIdOf(req),
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'award_points', 'point_transactions', data.id, { user_id, points_delta, activity_type });
  res.status(201).json({ data });
}));

router.patch('/reward-redemptions/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const status = String(req.body?.status || '');
  if (!['approved', 'fulfilled', 'rejected', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Unsupported redemption status.' });
  const patch = { status, processed_by: adminIdOf(req), processed_at: new Date().toISOString(), remarks: req.body?.remarks || null };
  const { data, error } = await db.from('reward_redemptions').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'process_reward_redemption', 'reward_redemptions', data.id, { status });
  res.json({ data });
}));

router.get('/announcements', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('announcements').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.post('/announcements', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { title, content, category = 'General', is_pinned = false, is_published = false, cover_image_url = null } = req.body || {};
  if (!title || !content) return res.status(400).json({ message: 'Title and content are required.' });
  const { data, error } = await db.from('announcements').insert({
    title, content, category, is_pinned, is_published, cover_image_url,
    author_id: adminIdOf(req), published_at: is_published ? new Date().toISOString() : null,
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'create_announcement', 'announcements', data.id, { title, is_published });
  const push = is_published ? await notifyActiveAlumni(db, { title, body: String(content).slice(0, 160), data: { type: 'announcement', id: data.id } }) : { skipped: true, sent: 0 };
  res.status(201).json({ data, push });
}));

router.patch('/announcements/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const allowed = ['title', 'content', 'category', 'cover_image_url', 'is_pinned', 'is_published'];
  const patch: Record<string, unknown> = {};
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
  if (patch.is_published === true) patch.published_at = new Date().toISOString();
  const { data, error } = await db.from('announcements').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_announcement', 'announcements', data.id, patch);
  const push = patch.is_published === true ? await notifyActiveAlumni(db, { title: data.title, body: String(data.content).slice(0, 160), data: { type: 'announcement', id: data.id } }) : { skipped: true, sent: 0 };
  res.json({ data, push });
}));

router.get('/yearbooks', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('yearbooks').select('*').order('batch_year', { ascending: false });
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.put('/yearbooks/:batchYear', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const batch_year = Number(req.params.batchYear);
  const { title, is_available = false, copies_available = null, remarks = null, pickup_instructions = null } = req.body || {};
  if (!Number.isInteger(batch_year) || !title) return res.status(400).json({ message: 'A valid batch year and title are required.' });
  const { data, error } = await db.from('yearbooks').upsert({
    batch_year, title, is_available, copies_available, remarks, pickup_instructions, updated_by: adminIdOf(req),
  }, { onConflict: 'batch_year' }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'upsert_yearbook', 'yearbooks', data.id, { batch_year, is_available });
  res.json({ data });
}));

router.get('/jobs', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('job_opportunities').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.post('/jobs', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { title, company_name, location = null, job_type, description, requirements = null, salary_range = null, contact_email = null, application_url = null, expires_at = null, is_active = true } = req.body || {};
  if (!title || !company_name || !job_type || !description) return res.status(400).json({ message: 'Title, company, job type, and description are required.' });
  const { data, error } = await db.from('job_opportunities').insert({
    title, company_name, location, job_type, description, requirements, salary_range,
    contact_email, application_url, expires_at, is_active, posted_by: adminIdOf(req),
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'create_job', 'job_opportunities', data.id, { title, company_name });
  res.status(201).json({ data });
}));

router.patch('/jobs/:id', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const allowed = ['title', 'company_name', 'location', 'job_type', 'description', 'requirements', 'salary_range', 'contact_email', 'application_url', 'expires_at', 'is_active'];
  const patch: Record<string, unknown> = {};
  for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
  const { data, error } = await db.from('job_opportunities').update(patch).eq('id', String(req.params.id)).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_job', 'job_opportunities', data.id, patch);
  res.json({ data });
}));

router.get('/reports/overview', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const [summary, departments, visits, levels] = await Promise.all([
    db.from('admin_dashboard_summary').select('*').single(),
    db.from('admin_department_summary').select('*').order('total_alumni', { ascending: false }),
    db.from('visit_logs').select('id,status,visit_time,purpose').order('visit_time', { ascending: false }).limit(1000),
    db.from('achievement_levels').select('id,level_name,points_required').eq('is_active', true).order('points_required'),
  ]);
  for (const r of [summary, departments, visits, levels]) if (r.error) throw r.error;
  res.json({ data: { summary: summary.data, departments: departments.data || [], visits: visits.data || [], achievement_levels: levels.data || [] } });
}));

router.get('/conversations', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('conversations')
    .select('id,subject,status,created_at,updated_at,alumni:users!conversations_alumni_id_fkey(email,alumni_profiles(first_name,last_name,batch_year)),assigned_admin_id')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.get('/conversations/:id/messages', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('messages')
    .select('id,conversation_id,sender_id,body,read_at,created_at,sender:users!messages_sender_id_fkey(email)')
    .eq('conversation_id', String(req.params.id)).order('created_at', { ascending: true });
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.post('/conversations/:id/messages', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ message: 'Message body is required.' });
  const { data, error } = await db.from('messages').insert({
    conversation_id: String(req.params.id), sender_id: adminIdOf(req), body,
  }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'send_message', 'messages', data.id, { conversation_id: data.conversation_id });
  res.status(201).json({ data });
}));

router.get('/settings', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('app_settings').select('*').order('setting_key');
  if (error) throw error;
  res.json({ data: data || [] });
}));

router.put('/settings/:key', asyncRoute(async (req, res) => {
  const db = dbOf(req);
  const { data, error } = await db.from('app_settings').upsert({
    setting_key: String(req.params.key),
    setting_value: req.body?.setting_value ?? {},
    description: req.body?.description ?? null,
    updated_by: adminIdOf(req),
  }, { onConflict: 'setting_key' }).select('*').single();
  if (error) throw error;
  await audit(db, adminIdOf(req), 'update_setting', 'app_settings', null, { setting_key: data.setting_key });
  res.json({ data });
}));

export default router;
