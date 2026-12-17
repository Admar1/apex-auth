-- Run once in Supabase SQL Editor, after 06_offer_payment.sql.

-- Notifications: remember which messages have been read.
alter table public.messages add column read_at timestamptz;

create function public.mark_messages_read() returns void
language sql security definer set search_path = '' as $$
  update public.messages set read_at = now()
  where user_id = (select auth.uid()) and read_at is null;
$$;
revoke all on function public.mark_messages_read() from public, anon;
grant execute on function public.mark_messages_read() to authenticated;

-- Support: applicants send questions and see their own requests.
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null check (char_length(subject) between 3 and 120),
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;

create policy "Read own requests" on public.support_requests
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Send own request" on public.support_requests
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Applicants can read and send, never edit or delete, and cannot set the status.
revoke all on public.support_requests from anon, authenticated;
grant select on public.support_requests to authenticated;
grant insert (user_id, subject, message) on public.support_requests to authenticated;
