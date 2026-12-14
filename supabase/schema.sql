-- Run once in the Supabase dashboard: SQL Editor > New query.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'applicant'
    check (role in ('applicant', 'student', 'staff', 'guardian', 'admin')),
  first_name text,
  last_name text,
  id_number text unique,
  date_of_birth date,
  gender text,
  nationality text,
  phone text,
  address text,
  consent_at timestamptz,
  marketing boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Users may edit contact details only. They can never change their own role.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (phone, address, marketing) on public.profiles to authenticated;

-- Create the profile automatically when someone signs up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, first_name, last_name, id_number, date_of_birth,
    gender, nationality, phone, address, consent_at, marketing)
  values (new.id, m->>'first_name', m->>'last_name', nullif(m->>'id_number', ''),
    nullif(m->>'date_of_birth', '')::date, m->>'gender', m->>'nationality',
    m->>'phone', m->>'address',
    case when m->>'consent' = 'true' then now() end,
    coalesce((m->>'marketing')::boolean, false));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
