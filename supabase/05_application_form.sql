-- Run once in Supabase SQL Editor, after 04_documents.sql.
alter table public.applications
  add column emergency_contact text,
  add column school text,
  add column qualification text,
  add column year_completed int check (year_completed between 1980 and 2100),
  add column form_step int not null default 1 check (form_step between 1 and 5),
  add column fee_paid_at timestamptz,
  add column fee_reference text;

-- Applicants may edit ONLY these columns, and ONLY while the application is a draft.
-- Status, fee and reference columns can never be changed from the website.
create policy "Update own draft application" on public.applications
  for update to authenticated
  using ((select auth.uid()) = user_id and status = 'draft')
  with check ((select auth.uid()) = user_id and status = 'draft');
grant update (programme, programme_short, intake, semester, emergency_contact,
  school, qualification, year_completed, form_step) on public.applications to authenticated;

-- TEST PLACEHOLDER: marks the R350 fee as paid without taking money.
-- Delete this function when a real payment provider (PayFast, Ozow...) is connected.
create function public.pay_application_fee_demo() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.applications
    set fee_paid_at = coalesce(fee_paid_at, now()),
        fee_reference = coalesce(fee_reference, 'APX-PAY-' || lpad(floor(random() * 100000000)::bigint::text, 8, '0'))
    where user_id = (select auth.uid()) and status = 'draft';
end $$;

-- The only way to submit. Checks everything on the server, so it cannot be skipped.
create function public.submit_application() returns void
language plpgsql security definer set search_path = '' as $$
declare
  app public.applications;
  uid uuid := (select auth.uid());
  doc_count int;
begin
  select * into app from public.applications where user_id = uid for update;
  if not found then raise exception 'No application found'; end if;
  if app.status <> 'draft' then raise exception 'This application has already been submitted'; end if;
  if coalesce(app.emergency_contact, '') = '' or coalesce(app.school, '') = ''
     or coalesce(app.qualification, '') = '' or app.year_completed is null then
    raise exception 'Please complete all steps before submitting';
  end if;

  select count(distinct split_part(name, '/', 2)) into doc_count from storage.objects
    where bucket_id = 'documents' and split_part(name, '/', 1) = uid::text
      and split_part(name, '/', 2) in ('identity', 'transcript', 'residence');
  if doc_count < 3 then raise exception 'Please upload all three required documents'; end if;
  if app.fee_paid_at is null then raise exception 'The application fee has not been paid'; end if;

  update public.applications set status = 'submitted', submitted_at = now() where id = app.id;

  insert into public.messages (user_id, title, body) values
    (uid, 'Payment received', 'Application fee of R350.00 confirmed.'),
    (uid, 'Application submitted',
      'Your application for ' || app.programme_short || ' has been received and queued for faculty assessment.');

  insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
    (app.id, 'application', 'blue', 'Document intake & verification',
      'Admissions is verifying your National Senior Certificate and identity document. Est. 3–5 working days.',
      'In progress', null, null),
    (app.id, 'payment', 'green', 'Application fee payment',
      'Application fee of R350.00 confirmed (Ref: ' || app.fee_reference || ').', 'Confirmed', 'View receipt', '/payment'),
    (app.id, 'offer', 'blue', 'Faculty academic queue',
      'After document validation, your application moves to the Faculty of Science Admissions Board.',
      'In queue', null, null);
end $$;

revoke all on function public.pay_application_fee_demo(), public.submit_application() from public, anon;
grant execute on function public.pay_application_fee_demo(), public.submit_application() to authenticated;
