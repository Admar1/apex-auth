-- Run once in Supabase SQL Editor, after 02_applications.sql.
alter table public.applications add column submitted_at timestamptz;

create table public.application_items (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  icon text not null default 'application',
  tone text not null default 'blue' check (tone in ('blue', 'green')),
  title text not null,
  body text not null,
  badge text,
  action_label text,
  action_path text
);

alter table public.application_items enable row level security;
create policy "Read own items" on public.application_items for select to authenticated
  using (exists (select 1 from public.applications a
    where a.id = application_id and a.user_id = (select auth.uid())));
revoke all on public.application_items from anon, authenticated;
grant select on public.application_items to authenticated;

-- TEST HELPER: moves an applicant to a stage with sample content from your designs.
-- Only you can run it (SQL Editor). The website cannot call it.
create function public.demo_set_stage(p_email text, p_stage text) returns text
language plpgsql set search_path = '' as $$
declare app public.applications;
begin
  select a.* into app from public.applications a
    join auth.users u on u.id = a.user_id where lower(u.email) = lower(p_email);
  if not found then return 'No application found for ' || p_email; end if;
  if p_stage not in ('draft', 'submitted', 'under_review', 'offer', 'enrolled') then
    return 'Unknown stage: ' || p_stage;
  end if;

  update public.applications set status = p_stage,
    submitted_at = case when p_stage = 'draft' then null else coalesce(submitted_at, now()) end
    where id = app.id;
  delete from public.application_items where application_id = app.id;
  delete from public.messages where user_id = app.user_id;

  insert into public.messages (user_id, title, body, created_at)
    values (app.user_id, 'Application started',
      'Your draft application has been created. Remember to complete and submit before 15 February 2027.',
      now() - interval '3 days');

  if p_stage <> 'draft' then
    insert into public.messages (user_id, title, body, created_at) values
      (app.user_id, 'Payment received', 'Application fee of R350.00 confirmed.', now() - interval '2 days'),
      (app.user_id, 'Application submitted',
        'Your application for BSc IT has been received and queued for faculty assessment.', now() - interval '1 day');
  end if;

  if p_stage = 'submitted' then
    insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
      (app.id, 'application', 'blue', 'Document intake & verification',
        'Admissions is verifying your National Senior Certificate and identity document. Est. 3–5 working days.',
        'In progress', null, null),
      (app.id, 'payment', 'green', 'Application fee payment',
        'Application fee of R350.00 confirmed via Instant EFT.', 'Confirmed', 'View receipt', '/payment'),
      (app.id, 'offer', 'blue', 'Faculty academic queue',
        'After document validation, your application moves to the Faculty of Science Admissions Board.',
        'In queue', null, null);
  elsif p_stage = 'under_review' then
    insert into public.messages (user_id, title, body) values (app.user_id, 'Under faculty review',
      'Application assigned to the Faculty of Science Admissions Committee.');
    insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
      (app.id, 'offer', 'green', 'Registry pre-screening & documents',
        'Identity document and National Senior Certificate verified.', 'Completed', 'View documents', '/documents'),
      (app.id, 'dashboard', 'green', 'Faculty academic scoring',
        'Calculated APS: 41 (minimum 36). Mathematics 86%, Physical Sciences 84%, Information Technology 92%.',
        'Verified', null, null);
  elsif p_stage = 'offer' then
    insert into public.messages (user_id, title, body) values (app.user_id, 'Your offer letter is ready',
      'Congratulations! You are offered admission to Apex University for BSc Information Technology.');
    insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
      (app.id, 'message', 'blue', 'Respond to your offer', 'Your offer expires on 28 Feb 2027.',
        'Action required', 'View offer', '/offer'),
      (app.id, 'payment', 'blue', 'Pay your enrolment deposit', 'R3,500 due by 15 Feb 2027 to secure your seat.',
        'Pending', 'Pay deposit', '/payment');
  end if;
  return p_email || ' is now at stage: ' || p_stage;
end $$;

revoke all on function public.demo_set_stage(text, text) from public, anon, authenticated;
