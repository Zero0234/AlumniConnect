import { AlumniEvent, AlumniProfile, Announcement, EngagementSummary, JobOpportunity, Yearbook } from '../types';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_ENGAGEMENT,
  DEMO_EVENTS,
  DEMO_JOBS,
  DEMO_PROFILE,
  DEMO_YEARBOOKS,
} from './mockData';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
export const isApiConfigured = Boolean(API_URL && !API_URL.includes('localhost:0000'));

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error('Node.js API URL is not configured.');
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || `Request failed (${response.status})`);
  return (json.data ?? json) as T;
}


export async function loginUsingIdentifier(identifier: string, password: string): Promise<{ access_token: string; refresh_token: string }> {
  if (!API_URL) throw new Error('Username or name login requires the Node.js API. Configure EXPO_PUBLIC_API_URL.');
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.message || 'Unable to sign in. Check your username and password.');
  const session = json.data?.session || json.session || json.data || json;
  if (!session.access_token || !session.refresh_token) throw new Error('The login service returned an incomplete session.');
  return { access_token: session.access_token, refresh_token: session.refresh_token };
}

export async function loadProfile(token?: string): Promise<AlumniProfile> {
  if (!isApiConfigured || !token) return DEMO_PROFILE;
  return request<AlumniProfile>('/me/profile', token);
}

export async function saveProfile(profile: Partial<AlumniProfile>, token?: string): Promise<AlumniProfile> {
  if (!isApiConfigured || !token) return { ...DEMO_PROFILE, ...profile };
  return request<AlumniProfile>('/me/profile', token, { method: 'PATCH', body: JSON.stringify(profile) });
}

export async function loadAnnouncements(token?: string): Promise<Announcement[]> {
  if (!isApiConfigured || !token) return DEMO_ANNOUNCEMENTS;
  return request<Announcement[]>('/announcements', token);
}

export async function loadEvents(token?: string): Promise<AlumniEvent[]> {
  if (!isApiConfigured || !token) return DEMO_EVENTS;
  return request<AlumniEvent[]>('/events', token);
}

export async function registerForEvent(eventId: string, token?: string): Promise<void> {
  if (!isApiConfigured || !token) return;
  await request(`/events/${eventId}/register`, token, { method: 'POST' });
}

export async function loadJobs(token?: string): Promise<JobOpportunity[]> {
  if (!isApiConfigured || !token) return DEMO_JOBS;
  return request<JobOpportunity[]>('/jobs', token);
}

export async function loadYearbooks(token?: string): Promise<Yearbook[]> {
  if (!isApiConfigured || !token) return DEMO_YEARBOOKS;
  return request<Yearbook[]>('/yearbooks', token);
}

export async function loadEngagement(token?: string): Promise<EngagementSummary> {
  if (!isApiConfigured || !token) return DEMO_ENGAGEMENT;
  return request<EngagementSummary>('/me/engagement', token);
}

export async function requestRewardRedemption(rewardId: string, token?: string): Promise<void> {
  if (!isApiConfigured || !token) return;
  await request('/me/reward-redemptions', token, { method: 'POST', body: JSON.stringify({ reward_id: rewardId }) });
}

export async function loadMessages(token?: string): Promise<{ id: string; body: string; sender: 'alumni' | 'office'; created_at: string }[]> {
  if (!isApiConfigured || !token) {
    return [
      { id: 'm1', body: 'Good day! How can we help you?', sender: 'office', created_at: '2027-03-28T09:00:00Z' },
      { id: 'm2', body: 'I would like to ask about claiming my yearbook.', sender: 'alumni', created_at: '2027-03-28T09:12:00Z' },
      { id: 'm3', body: 'Certainly. Please bring your alumni ID to the Alumni Office from Monday to Friday.', sender: 'office', created_at: '2027-03-28T09:18:00Z' },
    ];
  }
  return request<{ id: string; body: string; sender: 'alumni' | 'office'; created_at: string }[]>('/me/messages', token);
}

export async function sendMessage(body: string, token?: string): Promise<void> {
  if (!isApiConfigured || !token) return;
  await request('/me/messages', token, { method: 'POST', body: JSON.stringify({ body }) });
}
