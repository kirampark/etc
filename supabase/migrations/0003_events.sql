create table if not exists events (
  id bigint generated always as identity primary key,
  name text not null,
  anon_id text,
  user_id uuid,
  props jsonb,
  created_at timestamptz default now()
);
create index if not exists events_name_time on events (name, created_at);
alter table events enable row level security;
alter table videos add column if not exists dub boolean not null default true;
-- 퍼널 보기: 최근 7일 단계별 고유 방문자 수
create or replace view funnel_7d as
select name, count(distinct anon_id) as people, count(*) as events
from events where created_at > now() - interval '7 days' group by name;
