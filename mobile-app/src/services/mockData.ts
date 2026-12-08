import {
  AlumniEvent,
  AlumniProfile,
  Announcement,
  EngagementSummary,
  JobOpportunity,
  Yearbook,
} from '../types';

export const DEMO_PROFILE: AlumniProfile = {
  first_name: 'Juan',
  middle_name: 'Dela',
  last_name: 'Cruz',
  email: 'juan.delacruz@gmail.com',
  contact_number: '0912 456 6789',
  batch_year: 2024,
  degree_program: 'BS Information Technology',
  employment_status: 'Employed',
  current_company: 'Columban Alumni Network',
  job_title: 'Alumni Member',
  address: 'Olongapo City, Zambales',
};

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-101',
    title: 'Annual Meeting',
    content: 'Join the Alumni Office for the annual alumni meeting. Reconnect with fellow Columban graduates and hear the latest community updates.',
    created_at: '2026-11-18T08:00:00+08:00',
    author: 'Columban Alumni Office',
    is_pinned: true,
  },
  {
    id: 'ann-102',
    title: 'Meet and Greet',
    content: 'The Alumni Office invites graduates to a friendly meet and greet. Share your stories, meet fellow alumni, and strengthen your Columban connection.',
    created_at: '2026-11-12T09:30:00+08:00',
    author: 'Columban Alumni Office',
  },
  {
    id: 'ann-103',
    title: 'World Teachers Celebration',
    content: 'Celebrate the teachers and mentors who helped shape our alumni community. Thank you for being part of the Columban story.',
    created_at: '2026-10-05T10:00:00+08:00',
    author: 'Columban Alumni Office',
  },
];

export const DEMO_EVENTS: AlumniEvent[] = [
  {
    id: 'evt-201',
    title: '65th Alumni Night',
    description: 'Reconnect with classmates, faculty members, and the Columban community for an evening of fellowship and celebration.',
    event_date: '2026-11-21T17:00:00+08:00',
    venue: 'Columban College Inc. Gymnasium',
    status: 'upcoming',
    registration_enabled: true,
  },
  {
    id: 'evt-202',
    title: 'CCI Grand Motorcade',
    description: 'Join fellow alumni for the Columban College Inc. Grand Motorcade and community celebration.',
    event_date: '2026-10-17T08:00:00+08:00',
    venue: 'Columban College Inc. Grounds',
    status: 'upcoming',
    registered: true,
    registration_enabled: true,
  },
  {
    id: 'evt-203',
    title: 'Batch 2023 Fellowship Night',
    description: 'An alumni gathering for the Batch 2023 community.',
    event_date: '2026-02-10T18:00:00+08:00',
    venue: 'Subic Bay Travelers Hotel',
    status: 'past',
  },
];

export const DEMO_JOBS: JobOpportunity[] = [
  {
    id: 'job-301',
    title: 'Sales Engineer',
    company_name: 'TICQ Group',
    location: 'Subic Bay Freeport Zone, Zambales',
    job_type: 'Full-time',
    tags: ['Civil Engineering'],
    description: 'A full-time opportunity for a sales engineer to support technical products, customer relationships, and business development.',
  },
  {
    id: 'job-302',
    title: 'IT Support Specialist',
    company_name: 'Columban College Inc.',
    location: 'Olongapo City, Zambales',
    job_type: 'Full-time',
    tags: ['CCI Employee Qualified'],
    description: 'Provide technical assistance, maintain computer systems, and support the College community with day-to-day IT concerns.',
  },
  {
    id: 'job-303',
    title: 'Junior Web Developer',
    company_name: 'Subic Tech Solutions',
    location: 'Subic Bay Freeport Zone, Zambales',
    job_type: 'Full-time',
    tags: ['Remote-friendly', 'CCI'],
    description: 'Assist in building and maintaining web applications. Suitable for early-career developers with knowledge of modern web technologies.',
  },
];

export const DEMO_YEARBOOKS: Yearbook[] = [
  {
    id: 'yb-401',
    batch_year: 2024,
    title: 'Columban College Inc. Institutional Yearbook 2024',
    is_available: false,
    remarks: 'Currently in production. The Alumni Office will announce when copies are ready for pickup.',
  },
  {
    id: 'yb-402',
    batch_year: 2023,
    title: 'Columban College Inc. Institutional Yearbook 2023',
    is_available: true,
    remarks: 'Ready for physical pickup at the Alumni Office during office hours. Please present your alumni ID.',
  },
  {
    id: 'yb-403',
    batch_year: 2020,
    title: 'Columban College Inc. Institutional Yearbook 2020',
    is_available: false,
    remarks: 'Currently unavailable. Please coordinate directly with the Alumni Office.',
  },
];

export const DEMO_ENGAGEMENT: EngagementSummary = {
  total_points: 2450,
  achievement_level: 'Gold Alumni',
  next_level_points: 3000,
  badges: [
    { id: 'badge-1', badge_name: 'Active Alumni', description: 'Participated in alumni community activities', icon: 'ribbon' },
    { id: 'badge-2', badge_name: 'Profile Champion', description: 'Maintained an updated alumni profile', icon: 'person' },
  ],
  rewards: [
    { id: 'reward-1', title: 'Alumni Merchandise', description: 'Official AlumniConnect merchandise', points_cost: 500, is_active: true },
    { id: 'reward-2', title: 'Event Priority Access', description: 'Priority access to selected alumni activities', points_cost: 800, is_active: true },
  ],
};
