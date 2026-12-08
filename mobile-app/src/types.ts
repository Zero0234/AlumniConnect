export type AlumniProfile = {
  id?: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  gender?: string | null;
  student_number?: string | null;
  education_status?: 'College Graduate' | 'Non-Graduate' | null;
  username?: string | null;
  email?: string;
  contact_number?: string | null;
  batch_year: number;
  degree_program: string;
  employment_status?: 'Employed' | 'Self-Employed' | 'Unemployed' | 'Seeking Opportunities' | null;
  current_company?: string | null;
  job_title?: string | null;
  address?: string | null;
  profile_image_url?: string | null;
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  created_at: string;
  author?: string;
  is_pinned?: boolean;
};

export type AlumniEvent = {
  id: string;
  title: string;
  description: string;
  event_date: string;
  venue: string;
  status: 'upcoming' | 'past' | 'cancelled';
  registered?: boolean;
  registration_enabled?: boolean;
};

export type JobOpportunity = {
  id: string;
  title: string;
  company_name: string;
  location: string;
  job_type: string;
  description: string;
  contact_email?: string;
  application_url?: string;
  tags?: string[];
};

export type Yearbook = {
  id: string;
  batch_year: number;
  title: string;
  is_available: boolean;
  remarks: string;
};

export type Reward = {
  id: string;
  title: string;
  description?: string | null;
  points_cost: number;
  is_active: boolean;
};

export type EngagementSummary = {
  total_points: number;
  achievement_level: string;
  badges: { id: string; badge_name: string; description: string; icon?: string }[];
  rewards: Reward[];
  next_level_points: number | null;
};
