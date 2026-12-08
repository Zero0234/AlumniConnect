// Convert normalized API rows into the display shapes used by the supplied UI.
// Prefer keeping API data normalized in React state and adapting only at render.
export function toAlumniRow(profile) {
  const name = [profile.first_name, profile.middle_name, profile.last_name, profile.suffix].filter(Boolean).join(' ');
  return [
    profile.alumni_number || profile.id,
    name,
    String(profile.batch_year),
    profile.degree_program || 'Not specified',
    profile.college_department || 'Not specified',
    profile.employment_status || 'Not Provided',
  ];
}

export function toEventCard(event) {
  const date = new Date(event.event_date);
  return {
    id: event.id,
    title: event.title,
    date: date.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }),
    time: date.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }),
    place: event.venue,
    type: event.event_type,
    status: event.status,
    attendees: Number(event.registration_count || 0),
    capacity: event.capacity || 0,
    accent: 'navy',
  };
}

export function toVisitRow(log) {
  const profile = log.user?.alumni_profiles;
  const name = log.visitor_name || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || log.user?.email || 'Unidentified visitor';
  const date = new Date(log.visit_time);
  return [
    log.visit_code || log.id,
    name,
    log.purpose,
    date.toLocaleDateString('en-PH'),
    date.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }),
    log.office || 'Alumni Office',
    log.status,
  ];
}

export function toJobCard(job) {
  return {
    id: job.id,
    title: job.title,
    company: job.company_name,
    type: job.job_type,
    place: job.location || 'Not specified',
    salary: job.salary_range || 'Not specified',
    status: job.is_active ? 'Active' : 'Closed',
  };
}
