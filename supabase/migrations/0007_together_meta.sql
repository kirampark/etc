-- 함께하기(S8) + 유튜브 문구(S6)
alter table profiles add column if not exists visibility text not null default 'anon' check (visibility in ('public','anon','private'));
alter table profiles add column if not exists display_name text;
alter table videos add column if not exists meta jsonb;      -- 유튜브 제목·설명·태그·첫 댓글
alter table videos add column if not exists subs jsonb;      -- 최종 자막 (원문/번역)

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('prayer','tip')),
  body text not null check (char_length(body) between 2 and 300),
  country text,                 -- 기도하는 나라 (ja 등)
  pray_count int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz default now()
);
create index if not exists posts_time on posts (created_at desc);
create table if not exists post_prayers (
  post_id uuid references posts(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (post_id, user_id)
);
alter table posts enable row level security;
alter table post_prayers enable row level security;
-- 읽기·쓰기 모두 서버 API(service role)로만. 작성자 이름 노출 범위를 서버가 정하기 위해.
select 'together_ok' as r;
