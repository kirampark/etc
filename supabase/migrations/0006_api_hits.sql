-- AI 호출 남용 막기용 기록 (IP별 시간당 횟수). 서버만 씀.
create table if not exists public.api_hits (id bigint generated always as identity primary key, key text not null, route text not null, at timestamptz not null default now());
create index if not exists api_hits_key_at on public.api_hits (key, route, at desc);
alter table public.api_hits enable row level security;
