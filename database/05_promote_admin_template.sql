-- Run only after the staff member has registered or has been invited through
-- Supabase Auth. Replace the email with the verified, authorized staff account.
-- Do not add this statement to public registration or expose role editing to alumni.

update public.users
set role = 'admin', is_active = true
where email = 'authorized.staff@columban.edu.ph';

-- Confirm the result:
select id, email, role, is_active
from public.users
where email = 'authorized.staff@columban.edu.ph';
