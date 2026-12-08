import type { NextFunction, Request, Response } from 'express';
import { createUserClient } from '../supabase.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Missing bearer token.' });

  try {
    const client = createUserClient(token);
    const { data: authData, error: authError } = await client.auth.getUser(token);
    if (authError || !authData.user) return res.status(401).json({ message: 'Invalid or expired session.' });

    const { data: account, error: accountError } = await client
      .from('users')
      .select('role')
      .eq('id', authData.user.id)
      .single();
    if (accountError || !account) return res.status(403).json({ message: 'Application account record not found.' });

    req.authUser = authData.user;
    req.appRole = account.role as 'alumni' | 'admin';
    req.db = client;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.appRole !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
  next();
}
