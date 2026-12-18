-- Nhân vật 3D: cột lưu cấu hình + hàm lưu có kiểm tra dữ liệu + hàm đọc nhân vật của người khác (chạy ở cả 2 dự án Supabase)
alter table public.profiles add column if not exists avatar_config jsonb;

create or replace function public.set_avatar_config(p_config jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean jsonb;
  k text;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if p_config is null or jsonb_typeof(p_config) <> 'object' then
    return jsonb_build_object('success', false, 'error', 'invalid_config');
  end if;
  v_clean := '{}'::jsonb;
  foreach k in array array['skin','hair','shirt','pants','shoes'] loop
    if (p_config->>k) ~ '^#[0-9a-fA-F]{6}$' then
      v_clean := v_clean || jsonb_build_object(k, lower(p_config->>k));
    end if;
  end loop;
  if (p_config->>'face') in ('smile','happy','cool','wink') then
    v_clean := v_clean || jsonb_build_object('face', p_config->>'face');
  end if;
  if (p_config->>'hairStyle') in ('short','long','twin','spiky') then
    v_clean := v_clean || jsonb_build_object('hairStyle', p_config->>'hairStyle');
  end if;
  if (p_config->>'hat') in ('none','cap','crown','cat','headphones') then
    v_clean := v_clean || jsonb_build_object('hat', p_config->>'hat');
  end if;
  update public.profiles set avatar_config = v_clean where id = v_uid;
  return jsonb_build_object('success', true, 'config', v_clean);
end;
$$;

revoke all on function public.set_avatar_config(jsonb) from public, anon;
grant execute on function public.set_avatar_config(jsonb) to authenticated;

create or replace function public.get_avatar_config(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select p.avatar_config
  from public.profiles p
  where p.id = p_user_id
    and coalesce(p.is_banned, false) = false
    and auth.uid() is not null;
$$;

revoke all on function public.get_avatar_config(uuid) from public, anon;
grant execute on function public.get_avatar_config(uuid) to authenticated;
