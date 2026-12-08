import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import type { SupabaseClient } from '@supabase/supabase-js';

type PushPayload = {
  title: string;
  body: string;
  data?: Record<string, string>;
};

function messagingOrNull() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  const serviceAccount = JSON.parse(raw);
  const app = getApps()[0] || initializeApp({ credential: cert(serviceAccount) });
  return getMessaging(app);
}

export async function notifyActiveAlumni(db: SupabaseClient, payload: PushPayload) {
  const messaging = messagingOrNull();
  if (!messaging) return { skipped: true, sent: 0, reason: 'FCM is not configured.' };

  const { data: rows, error } = await db
    .from('device_tokens')
    .select('device_token')
    .eq('is_active', true);
  if (error) throw error;

  const tokens = [...new Set((rows || []).map((row) => row.device_token).filter(Boolean))];
  if (!tokens.length) return { skipped: false, sent: 0, reason: 'No active device tokens.' };

  let sent = 0;
  // FCM multicast accepts up to 500 registration tokens per request.
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const result = await messaging.sendEachForMulticast({
      tokens: chunk,
      notification: { title: payload.title, body: payload.body },
      data: payload.data || {},
    });
    sent += result.successCount;

    const invalidTokens = result.responses
      .map((response, index) => ({ response, token: chunk[index] }))
      .filter(({ response }) => !response.success && (
        response.error?.code === 'messaging/registration-token-not-registered' ||
        response.error?.code === 'messaging/invalid-registration-token'
      ))
      .map(({ token }) => token);

    if (invalidTokens.length) {
      await db.from('device_tokens').update({ is_active: false }).in('device_token', invalidTokens);
    }
  }

  return { skipped: false, sent, total: tokens.length };
}
