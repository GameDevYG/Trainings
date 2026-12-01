-- Training Lab: nickname-only accounts (no password/email)
-- Run once in Supabase Dashboard -> SQL Editor.

create table if not exists public.training_lab_profiles (
  nickname text primary key,
  data jsonb default null,
  updated_at timestamptz not null default now()
);

alter table public.training_lab_profiles alter column data drop not null;
alter table public.training_lab_profiles alter column data drop default;
update public.training_lab_profiles set data = null where data = '{}'::jsonb;

alter table public.training_lab_profiles enable row level security;
revoke all on public.training_lab_profiles from anon, authenticated;

create or replace function public.training_lab_auth(p_nickname text, p_mode text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nickname text := lower(btrim(coalesce(p_nickname, '')));
  v_data jsonb;
  v_inserted integer;
begin
  if length(v_nickname) < 2 or length(v_nickname) > 24 or v_nickname !~ '^[[:alnum:]_.-]+$' then
    raise exception 'Никнейм должен содержать 2–24 символа без пробелов';
  end if;

  if p_mode = 'register' then
    insert into public.training_lab_profiles(nickname, data)
    values (v_nickname, null)
    on conflict (nickname) do nothing;
    get diagnostics v_inserted = row_count;
    if v_inserted = 0 then
      return jsonb_build_object('status', 'taken');
    end if;
    return jsonb_build_object('status', 'ok', 'data', null);
  elsif p_mode = 'login' then
    select data into v_data
    from public.training_lab_profiles
    where nickname = v_nickname;
    if not found then
      return jsonb_build_object('status', 'not_found');
    end if;
    return jsonb_build_object('status', 'ok', 'data', v_data);
  else
    raise exception 'Unknown mode';
  end if;
end;
$$;

create or replace function public.training_lab_save(p_nickname text, p_data jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_nickname text := lower(btrim(coalesce(p_nickname, '')));
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Invalid data payload';
  end if;
  update public.training_lab_profiles
  set data = p_data, updated_at = now()
  where nickname = v_nickname;
  if not found then
    raise exception 'Nickname is not registered';
  end if;
  return jsonb_build_object('status', 'saved');
end;
$$;

revoke all on function public.training_lab_auth(text, text) from public;
revoke all on function public.training_lab_save(text, jsonb) from public;
grant execute on function public.training_lab_auth(text, text) to anon, authenticated;
grant execute on function public.training_lab_save(text, jsonb) to anon, authenticated;
