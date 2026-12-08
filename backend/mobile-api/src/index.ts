import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { requireAdmin, requireAuth } from './middleware/auth.js';
import { notifyActiveAlumni } from './services/firebase.js';
import { supabaseAuth, supabaseAdmin } from './supabase.js';
import './types.js';

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'AlumniConnect API' }));

// Username/name sign-in resolves the identifier server-side, then delegates
// password verification to Supabase Auth. The API never returns an email mapping.
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const identifier = String(req.body?.identifier || '').trim();
    const password = String(req.body?.password || '');
    if (!identifier || password.length < 6) {
      return res.status(400).json({ message: 'Name/username/email and password are required.' });
    }

    let email = identifier;
    if (!identifier.includes('@')) {
      if (!supabaseAdmin) {
        return res.status(503).json({ message: 'Name/username sign-in is not configured on the API server.' });
      }

      // First try the unique username, which is the preferred identifier.
      const { data: usernameAccount, error: usernameError } = await supabaseAdmin
        .from('users')
        .select('email')
        .eq('username', identifier.toLowerCase())
        .maybeSingle();
      if (usernameError) throw usernameError;
      email = usernameAccount?.email || '';

      // The supplied Figma includes a "Login with Name" path. Resolve an exact
      // first + optional middle + last name only when exactly one profile matches.
      // Shared names remain ambiguous; those users should use username or email.
      if (!email) {
        const nameParts = identifier.split(/\s+/).filter(Boolean);
        if (nameParts.length >= 2) {
          const firstName = nameParts[0];
          const lastName = nameParts[nameParts.length - 1];
          const middleName = nameParts.slice(1, -1).join(' ');
          let profileQuery = supabaseAdmin.from('alumni_profiles').select('id')
            .ilike('first_name', firstName).ilike('last_name', lastName);
          profileQuery = middleName
            ? profileQuery.ilike('middle_name', middleName)
            : profileQuery.is('middle_name', null);
          const { data: matches, error: profileError } = await profileQuery.limit(2);
          if (profileError) throw profileError;
          if (matches?.length === 1) {
            const { data: account, error: accountError } = await supabaseAdmin
              .from('users').select('email').eq('id', matches[0].id).maybeSingle();
            if (accountError) throw accountError;
            email = account?.email || '';
          }
        }
      }

      // A fixed invalid address avoids disclosing whether a name/username exists.
      email = email || 'invalid-alumniconnect-login@invalid.example';
    }

    const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      return res.status(401).json({ message: 'Invalid name/username/email or password. If your name is shared, use your username or email.' });
    }
    return res.json({ data: { session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } } });
  } catch (error) { next(error); }
});


app.get('/api/me/profile', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.db!
      .from('alumni_profiles')
      .select('*')
      .eq('id', req.authUser!.id)
      .single();
    if (error) throw error;
    res.json({ data: { ...data, email: req.authUser!.email } });
  } catch (error) { next(error); }
});

app.patch('/api/me/profile', requireAuth, async (req, res, next) => {
  try {
    const allowed = [
      'first_name', 'middle_name', 'last_name', 'gender', 'student_number', 'contact_number',
      'employment_status', 'current_company', 'job_title', 'address', 'profile_image_url',
    ];
    const patch: Record<string, unknown> = {};
    for (const key of allowed) if (req.body?.[key] !== undefined) patch[key] = req.body[key];
    const { data, error } = await req.db!
      .from('alumni_profiles')
      .update(patch)
      .eq('id', req.authUser!.id)
      .select('*')
      .single();
    if (error) throw error;
    res.json({ data: { ...data, email: req.authUser!.email } });
  } catch (error) { next(error); }
});

app.get('/api/announcements', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.db!
      .from('announcements')
      .select('id,title,content,is_pinned,published_at,created_at,author:users!announcements_author_id_fkey(email)')
      .eq('is_published', true)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false });
    if (error) throw error;
    res.json({ data: (data || []).map((row: any) => ({ ...row, author: row.author?.email || 'Alumni Office', created_at: row.published_at || row.created_at })) });
  } catch (error) { next(error); }
});

app.get('/api/events', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.db!
      .from('events')
      .select('id,title,description,event_date,end_date,venue,status,registration_enabled')
      .eq('status', 'published')
      .order('event_date', { ascending: true });
    if (error) throw error;
    const ids = (data || []).map((row) => row.id);
    const { data: registrations, error: registrationError } = ids.length
      ? await req.db!.from('event_registrations').select('event_id,status').eq('user_id', req.authUser!.id).in('event_id', ids)
      : { data: [], error: null };
    if (registrationError) throw registrationError;
    const registeredIds = new Set((registrations || []).filter((r) => r.status !== 'cancelled').map((r) => r.event_id));
    res.json({ data: (data || []).map((row) => ({
      ...row,
      status: new Date(row.event_date).getTime() >= Date.now() ? 'upcoming' : 'past',
      registered: registeredIds.has(row.id),
    })) });
  } catch (error) { next(error); }
});

app.post('/api/events/:id/register', requireAuth, async (req, res, next) => {
  try {
    const { error } = await req.db!.from('event_registrations').insert({
      event_id: String(req.params.id),
      user_id: req.authUser!.id,
      status: 'registered',
    });
    if (error && error.code !== '23505') throw error;
    res.status(201).json({ data: { registered: true } });
  } catch (error) { next(error); }
});

app.get('/api/jobs', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.db!
      .from('job_opportunities')
      .select('id,title,company_name,location,job_type,description,contact_email,application_url')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ data: data || [] });
  } catch (error) { next(error); }
});

app.get('/api/yearbooks', requireAuth, async (req, res, next) => {
  try {
    const { data, error } = await req.db!
      .from('yearbooks')
      .select('id,batch_year,title,is_available,remarks')
      .order('batch_year', { ascending: false });
    if (error) throw error;
    res.json({ data: data || [] });
  } catch (error) { next(error); }
});

app.get('/api/me/engagement', requireAuth, async (req, res, next) => {
  try {
    const [pointsResult, badgesResult, rewardsResult] = await Promise.all([
      req.db!.from('user_points').select('total_points,achievement_level').eq('user_id', req.authUser!.id).maybeSingle(),
      req.db!.from('user_badges').select('badge:badges(id,badge_name,description,icon_name)').eq('user_id', req.authUser!.id),
      req.db!.from('rewards').select('id,title,description,points_cost,is_active').eq('is_active', true).order('points_cost', { ascending: true }),
    ]);
    if (pointsResult.error) throw pointsResult.error;
    if (badgesResult.error) throw badgesResult.error;
    if (rewardsResult.error) throw rewardsResult.error;
    const points = pointsResult.data?.total_points || 0;
    const { data: nextLevel, error: nextLevelError } = await req.db!
      .from('achievement_levels')
      .select('points_required')
      .eq('is_active', true)
      .gt('points_required', points)
      .order('points_required', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (nextLevelError) throw nextLevelError;
    res.json({ data: {
      total_points: points,
      achievement_level: pointsResult.data?.achievement_level || 'Unassigned',
      next_level_points: nextLevel?.points_required ?? null,
      badges: (badgesResult.data || []).map((item: any) => item.badge).filter(Boolean),
      rewards: rewardsResult.data || [],
    } });
  } catch (error) { next(error); }
});

app.post('/api/me/reward-redemptions', requireAuth, async (req, res, next) => {
  try {
    const rewardId = String(req.body?.reward_id || '').trim();
    if (!rewardId) return res.status(400).json({ message: 'reward_id is required.' });
    const { data, error } = await req.db!.from('reward_redemptions').insert({
      user_id: req.authUser!.id,
      reward_id: rewardId,
      status: 'pending',
    }).select('id,status,requested_at').single();
    if (error) throw error;
    res.status(201).json({ data });
  } catch (error) { next(error); }
});

app.get('/api/me/messages', requireAuth, async (req, res, next) => {
  try {
    const { data: conversations, error: conversationError } = await req.db!
      .from('conversations')
      .select('id')
      .eq('alumni_id', req.authUser!.id)
      .order('updated_at', { ascending: false });
    if (conversationError) throw conversationError;
    const ids = (conversations || []).map((item) => item.id);
    if (!ids.length) return res.json({ data: [] });
    const { data, error } = await req.db!
      .from('messages')
      .select('id,body,sender_id,created_at')
      .in('conversation_id', ids)
      .order('created_at', { ascending: true });
    if (error) throw error;
    res.json({ data: (data || []).map((item) => ({
      id: item.id,
      body: item.body,
      sender: item.sender_id === req.authUser!.id ? 'alumni' : 'office',
      created_at: item.created_at,
    })) });
  } catch (error) { next(error); }
});

app.post('/api/me/messages', requireAuth, async (req, res, next) => {
  try {
    const body = String(req.body?.body || '').trim();
    if (!body) return res.status(400).json({ message: 'Message body is required.' });
    const { data: existing, error: findError } = await req.db!
      .from('conversations')
      .select('id')
      .eq('alumni_id', req.authUser!.id)
      .neq('status', 'closed')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (findError) throw findError;
    let conversationId = existing?.id;
    if (!conversationId) {
      const { data: created, error: createError } = await req.db!
        .from('conversations')
        .insert({ alumni_id: req.authUser!.id, subject: 'Alumni Office inquiry' })
        .select('id')
        .single();
      if (createError) throw createError;
      conversationId = created.id;
    }
    const { data, error } = await req.db!
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: req.authUser!.id, body })
      .select('id,body,created_at')
      .single();
    if (error) throw error;
    res.status(201).json({ data: { ...data, sender: 'alumni' } });
  } catch (error) { next(error); }
});

app.post('/api/me/device-token', requireAuth, async (req, res, next) => {
  try {
    const { device_token, platform, device_name } = req.body || {};
    if (!device_token || !['android', 'ios', 'web'].includes(platform)) {
      return res.status(400).json({ message: 'A device_token and supported platform are required.' });
    }
    const { data, error } = await req.db!.from('device_tokens').upsert({
      user_id: req.authUser!.id,
      device_token,
      platform,
      device_name: device_name || null,
      is_active: true,
      last_seen_at: new Date().toISOString(),
    }, { onConflict: 'device_token' }).select('id').single();
    if (error) throw error;
    res.status(201).json({ data });
  } catch (error) { next(error); }
});

// Admin endpoints used by the separate React web administration portal.
app.post('/api/admin/announcements', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { title, content, is_pinned = false } = req.body || {};
    if (!title || !content) return res.status(400).json({ message: 'Title and content are required.' });
    const { data, error } = await req.db!.from('announcements').insert({
      title, content, is_pinned, is_published: true,
      published_at: new Date().toISOString(), author_id: req.authUser!.id,
    }).select('*').single();
    if (error) throw error;
    await notifyActiveAlumni(req.db!, { title, body: String(content).slice(0, 160), data: { type: 'announcement', id: data.id } });
    res.status(201).json({ data });
  } catch (error) { next(error); }
});

app.post('/api/admin/events', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { title, description, event_date, end_date, venue, registration_enabled = false, capacity = null } = req.body || {};
    if (!title || !event_date || !venue) return res.status(400).json({ message: 'Title, event date, and venue are required.' });
    const { data, error } = await req.db!.from('events').insert({
      title, description, event_date, end_date, venue, registration_enabled, capacity,
      status: 'published', created_by: req.authUser!.id,
    }).select('*').single();
    if (error) throw error;
    await notifyActiveAlumni(req.db!, { title: 'New Alumni Event', body: `${title} · ${venue}`, data: { type: 'event', id: data.id } });
    res.status(201).json({ data });
  } catch (error) { next(error); }
});

app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  const status = error?.status || 500;
  res.status(status).json({ message: error?.message || 'Unexpected server error.' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '0.0.0.0', () => {
  console.log(`AlumniConnect API listening on http://localhost:${port}/api`);
});
