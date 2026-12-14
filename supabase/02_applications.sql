-- Run once in Supabase: SQL Editor > New query. Run after schema.sql.
create sequence public.application_ref_seq start 10001;

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  reference text not null unique
    default 'APX-2027-' || nextval('public.application_ref_seq'),
  programme text not null default 'Bachelor of Science in Information Technology',
  programme_short text not null default 'BSc Information Technology',
  intake text not null default 'February 2027 Intake',
  semester text not null default 'Semester 1, 2027',
  closing_date date not null default '2027-02-15',
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'under_review', 'offer', 'enrolled')),
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;
alter table public.messages enable row level security;

create policy "Read own application" on public.applications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own messages" on public.messages
  for select to authenticated using ((select auth.uid()) = user_id);

-- Applicants can only read for now. They can never set their own status.
revoke all on public.applications, public.messages from anon, authenticated;
grant select on public.applications, public.messages to authenticated;

-- Every new applicant gets a draft application and a welcome message.
create function public.create_draft_application() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role = 'applicant' then
    insert into public.applications (user_id) values (new.id);
    insert into public.messages (user_id, title, body) values (new.id, 'Application started',
      'Welcome ' || coalesce(new.first_name, '') || ', your draft application has been created. '
      || 'Remember to complete and submit before 15 February 2027.');
  end if;
  return new;
end $$;

create trigger on_profile_created after insert on public.profiles
  for each row execute function public.create_draft_application();

-- Accounts that already exist.
insert into public.applications (user_id)
  select id from public.profiles where role = 'applicant';
insert into public.messages (user_id, title, body)
  select id, 'Application started',
    'Welcome ' || coalesce(first_name, '') || ', your draft application has been created. '
    || 'Remember to complete and submit before 15 February 2027.'
  from public.profiles where role = 'applicant';
