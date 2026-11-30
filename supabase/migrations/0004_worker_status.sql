-- 편집 워커가 1분마다 남기는 신호. 사이트가 "편집기 켜짐/쉬는 중"을 보여줄 때 씀.
create table if not exists public.worker_status (
  id text primary key,
  seen_at timestamptz not null default now(),
  state text
);
alter table public.worker_status enable row level security;
drop policy if exists "anyone can read worker status" on public.worker_status;
create policy "anyone can read worker status" on public.worker_status for select using (true);
