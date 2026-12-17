-- Run once in Supabase SQL Editor, after 05_application_form.sql.
alter table public.applications
  add column offer_type text not null default 'Conditional offer',
  add column offer_expires_at date,
  add column offer_response text not null default 'pending'
    check (offer_response in ('pending', 'accepted', 'declined')),
  add column deposit_amount numeric(10, 2) not null default 3500,
  add column deposit_paid_at timestamptz,
  add column deposit_reference text;
-- Applicants cannot edit any of these columns from the website.

-- The only way to accept or decline an offer.
create function public.respond_to_offer(p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  app public.applications;
  uid uuid := (select auth.uid());
begin
  select * into app from public.applications where user_id = uid for update;
  if not found then raise exception 'No application found'; end if;
  if app.status <> 'offer' then raise exception 'There is no offer to respond to'; end if;
  if app.offer_response <> 'pending' then raise exception 'You have already responded to this offer'; end if;
  if app.offer_expires_at is not null and app.offer_expires_at < current_date then
    raise exception 'This offer has expired';
  end if;

  update public.applications set offer_response = case when p_accept then 'accepted' else 'declined' end
    where id = app.id;

  if p_accept then
    update public.application_items set icon = 'offer', tone = 'green', title = 'Offer accepted',
      body = 'You accepted your offer. Pay your enrolment deposit to secure your seat.',
      badge = 'Completed', action_label = null, action_path = null
      where application_id = app.id and title = 'Respond to your offer';
    if not found then
      insert into public.application_items (application_id, icon, tone, title, body, badge)
        values (app.id, 'offer', 'green', 'Offer accepted',
          'You accepted your offer. Pay your enrolment deposit to secure your seat.', 'Completed');
    end if;
    insert into public.messages (user_id, title, body)
      values (uid, 'Offer accepted', 'You accepted your offer. The next step is your enrolment deposit.');
  else
    delete from public.application_items where application_id = app.id;
    insert into public.application_items (application_id, icon, tone, title, body, badge)
      values (app.id, 'offer', 'blue', 'Offer declined', 'You declined this offer.', 'Declined');
    insert into public.messages (user_id, title, body)
      values (uid, 'Offer declined', 'You declined your offer of admission.');
  end if;
end $$;

-- TEST PLACEHOLDER: marks the deposit as paid without taking money.
-- Delete this function when a real payment provider (PayFast, Ozow...) is connected.
create function public.pay_deposit_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  app public.applications;
  uid uuid := (select auth.uid());
  ref text := 'APX-PAY-' || lpad(floor(random() * 100000000)::bigint::text, 8, '0');
begin
  select * into app from public.applications where user_id = uid for update;
  if not found then raise exception 'No application found'; end if;
  if app.status <> 'offer' or app.offer_response <> 'accepted' then
    raise exception 'Accept your offer before paying the deposit';
  end if;

  update public.applications set deposit_paid_at = now(), deposit_reference = ref, status = 'enrolled'
    where id = app.id;
  delete from public.application_items where application_id = app.id;
  insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
    (app.id, 'payment', 'green', 'Enrolment deposit received',
      'Deposit of R' || app.deposit_amount || ' confirmed (Ref: ' || ref || ').', 'Confirmed', 'View receipt', '/payment'),
    (app.id, 'offer', 'green', 'Seat reserved', 'Your place at Apex University is reserved.', 'Enrolled', null, null);
  insert into public.messages (user_id, title, body) values
    (uid, 'Enrolment deposit received', 'Deposit of R' || app.deposit_amount || ' confirmed.'),
    (uid, 'You are enrolled', 'Welcome to Apex University.');
end $$;

revoke all on function public.respond_to_offer(boolean), public.pay_deposit_demo() from public, anon;
grant execute on function public.respond_to_offer(boolean), public.pay_deposit_demo() to authenticated;

-- Updated test helper (also sets the new offer and payment fields).
create or replace function public.demo_set_stage(p_email text, p_stage text) returns text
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
    submitted_at = case when p_stage = 'draft' then null else coalesce(submitted_at, now()) end,
    fee_paid_at = case when p_stage = 'draft' then null else coalesce(fee_paid_at, now()) end,
    fee_reference = case when p_stage = 'draft' then null else coalesce(fee_reference, 'APX-PAY-99210943') end,
    offer_response = case when p_stage = 'enrolled' then 'accepted' else 'pending' end,
    offer_expires_at = case when p_stage in ('offer', 'enrolled') then date '2027-02-28' end,
    deposit_paid_at = case when p_stage = 'enrolled' then now() end,
    deposit_reference = case when p_stage = 'enrolled' then 'APX-PAY-99412030' end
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
      'Congratulations! You are offered admission to Apex University for ' || app.programme_short || '.');
    insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
      (app.id, 'message', 'blue', 'Respond to your offer', 'Your offer expires on 28 Feb 2027.',
        'Action required', 'View offer', '/offer'),
      (app.id, 'payment', 'blue', 'Pay your enrolment deposit', 'R3,500 due by 28 Feb 2027 to secure your seat.',
        'Pending', 'Pay deposit', '/payment');
  elsif p_stage = 'enrolled' then
    insert into public.messages (user_id, title, body) values
      (app.user_id, 'Enrolment deposit received', 'Deposit of R3500.00 confirmed.'),
      (app.user_id, 'You are enrolled', 'Welcome to Apex University.');
    insert into public.application_items (application_id, icon, tone, title, body, badge, action_label, action_path) values
      (app.id, 'payment', 'green', 'Enrolment deposit received',
        'Deposit of R3500.00 confirmed (Ref: APX-PAY-99412030).', 'Confirmed', 'View receipt', '/payment'),
      (app.id, 'offer', 'green', 'Seat reserved', 'Your place at Apex University is reserved.', 'Enrolled', null, null);
  end if;
  return p_email || ' is now at stage: ' || p_stage;
end $$;
revoke all on function public.demo_set_stage(text, text) from public, anon, authenticated;
