import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import type { SupabaseClient } from '@supabase/supabase-js';

function initFirebase() {
  if (getApps().length) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return false;
  try {
    const serviceAccount = JSON.parse(raw);
    initializeApp({ credential: cert(serviceAccount) });
    return true;
  } catch (error) {
    console.error('Firebase service account JSON could not be loaded:', error);
    return false;
  }
}

export async function notifyActiveAlumni(
  db: SupabaseClient,
  payload: { title: string; body: string; data?: Record<string, string> },
) {
  if (!initFirebase()) {
    console.info('FCM is not configured; database content was saved without sending a push notification.');
    return;
  }
  const { data: devices, error } = await db
    .from('device_tokens')
    .select('device_token')
    .eq('is_active', true);
  if (error) throw error;
  const tokens = (devices || []).map((row) => row.device_token).filter(Boolean);
  if (!tokens.length) return;
  const messaging = getMessaging();
  // FCM multicast batches support up to 500 tokens.
  for (let i = 0; i < tokens.length; i += 500) {
    await messaging.sendEachForMulticast({
      tokens: tokens.slice(i, i + 500),
      notification: { title: payload.title, body: payload.body },
      data: payload.data || {},
    });
  }
}
