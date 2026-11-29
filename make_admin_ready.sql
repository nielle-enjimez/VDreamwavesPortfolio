-- Makes jeniellejimenez4@gmail.com the website administrator.
-- Run AFTER you create this user in Supabase: Authentication > Users > Add user > Create new user
-- (type this Gmail + a strong password, tick "Auto Confirm User").
-- The password is typed ONLY in Supabase. It is never written in any file or website code.
insert into public.admins (user_id)
select id from auth.users where email = 'jeniellejimenez4@gmail.com'
on conflict do nothing;

-- Check: must show exactly one row with your Gmail.
select a.user_id, u.email from public.admins a join auth.users u on u.id = a.user_id;
