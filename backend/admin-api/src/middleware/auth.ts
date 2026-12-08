import type { NextFunction, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set in the backend environment.');
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) return res.status(401).json({ message: 'Missing Bearer access token.' });

    // A new request-scoped Supabase client ensures Postgres sees this user's JWT,
    // so Row Level Security remains active for normal API operations.
    const db = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ message: 'Invalid or expired access token.' });

    req.db = db;
    req.authUser = data.user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.db || !req.authUser) return res.status(401).json({ message: 'Authentication required.' });
    const { data, error } = await req.db
      .from('users')
      .select('role,is_active')
      .eq('id', req.authUser.id)
      .single();
    if (error || !data || data.role !== 'admin' || data.is_active !== true) {
      return res.status(403).json({ message: 'Administrator access is required.' });
    }
    next();
  } catch (error) {
    next(error);
  }
}
