-- 사용자가 브라우저에서 직접 크레딧을 바꾸거나 영상 행을 만들지 못하게: 읽기만 허용, 쓰기는 서버(service role)만
drop policy if exists "own profile" on profiles;
create policy "read own profile" on profiles for select using (auth.uid() = id);
drop policy if exists "own videos" on videos;
create policy "read own videos" on videos for select using (owner_id = auth.uid());
