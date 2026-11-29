-- ETC / 공통 엔진 초기 스키마. pack_id로 서비스를 구분한다.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  pack_id text not null default 'etc',
  display_name text,
  locale text not null default 'ko',
  target_lang text default 'ja',
  visibility text not null default 'public' check (visibility in ('public','anonymous','private')),
  credits int not null default 0,
  plan text not null default 'free',
  created_at timestamptz default now()
);

create table formats (
  id text primary key,
  pack_id text not null,
  author_id uuid references profiles(id),
  visibility text not null default 'private' check (visibility in ('official','public','private')),
  spec jsonb not null,             -- VideoFormat 본문
  uses int not null default 0,
  avg_views numeric default 0,
  created_at timestamptz default now()
);

create table videos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  pack_id text not null,
  format_id text references formats(id),
  status text not null default 'draft'
    check (status in ('draft','script','uploaded_raw','processing','review','ready','published','failed')),
  message text,                    -- 첫 대화에서 정한 전하고 싶은 메시지
  script jsonb,
  raw_path text,                   -- Supabase Storage 원본
  output_path text,
  target_lang text,
  youtube_video_id text,
  review_notes jsonb,              -- 말씀 검수 결과
  created_at timestamptz default now(),
  published_at timestamptz
);

create table jobs (               -- 편집·더빙 파이프라인 작업 큐
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references videos(id) on delete cascade,
  step text not null,              -- transcribe, cut, translate, dub, render, review, upload
  status text not null default 'queued' check (status in ('queued','running','done','failed')),
  cost_usd numeric default 0,
  log jsonb,
  created_at timestamptz default now(),
  finished_at timestamptz
);

create table video_stats (
  video_id uuid references videos(id) on delete cascade,
  day date,
  views int, avg_view_pct numeric,
  countries jsonb,                 -- 빛 지도용 나라별 조회수
  primary key (video_id, day)
);

create table youtube_accounts (
  owner_id uuid primary key references profiles(id) on delete cascade,
  channel_id text,
  refresh_token_enc text,          -- 암호화 저장
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table formats enable row level security;
alter table videos enable row level security;
alter table jobs enable row level security;
alter table video_stats enable row level security;
alter table youtube_accounts enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id);
create policy "read formats" on formats for select using (visibility in ('official','public') or author_id = auth.uid());
create policy "write own formats" on formats for all using (author_id = auth.uid());
create policy "own videos" on videos for all using (owner_id = auth.uid());
create policy "own jobs" on jobs for select using (exists (select 1 from videos v where v.id = video_id and v.owner_id = auth.uid()));
create policy "own stats" on video_stats for select using (exists (select 1 from videos v where v.id = video_id and v.owner_id = auth.uid()));
-- youtube_accounts: 서버(service role)만 접근
