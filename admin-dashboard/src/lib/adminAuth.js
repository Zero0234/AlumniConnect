import { requireSupabase } from './supabaseClient.js';
import { apiGet } from './apiClient.js';

export async function loginAdmin(email, password) {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;

  try {
    const { data: admin } = await apiGet('/admin/me');
    if (admin?.role !== 'admin' || admin?.is_active !== true) {
      await client.auth.signOut();
      throw new Error('This account does not have active administrator access.');
    }
    return admin;
  } catch (error) {
    await client.auth.signOut();
    throw error;
  }
}

export async function logoutAdmin() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function getCurrentAdmin() {
  const client = requireSupabase();
  const { data: { session }, error } = await client.auth.getSession();
  if (error) throw error;
  if (!session) return null;
  const { data: admin } = await apiGet('/admin/me');
  if (admin?.role !== 'admin' || admin?.is_active !== true) {
    await client.auth.signOut();
    return null;
  }
  return admin;
}
