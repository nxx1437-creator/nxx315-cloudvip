-- Chạy trong Supabase Dashboard -> SQL Editor -> New query -> Run
--
-- Tính nhiệm vụ Offerwall (MissionVN) vào điểm danh / tưới cây.
-- Trước đây điểm danh chỉ đếm: task_completions (vượt link) + taskvn_rewards (Taskvn).
-- Nay đếm thêm missionvn_rewards (Offerwall). Mỗi dòng thưởng = 1 nhiệm vụ.

create or replace function public.claim_daily_checkin()
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_day_start timestamptz := (v_today::timestamp at time zone 'Asia/Ho_Chi_Minh');
  v_last date;
  v_streak int;
  v_new int;
  v_reward int;
  v_tasks int;
  v_required constant int := 5;
begin
  if v_uid is null then
    return json_build_object('success', false, 'message', 'Bạn chưa đăng nhập.');
  end if;

  insert into coin_checkins (user_id) values (v_uid) on conflict (user_id) do nothing;

  select last_date, streak into v_last, v_streak
    from coin_checkins where user_id = v_uid for update;

  if v_last = v_today then
    return json_build_object('success', false,
      'message', 'Bạn đã điểm danh hôm nay rồi!',
      'streak', coalesce(v_streak, 0), 'reward', 0);
  end if;

  select
    (select count(*) from task_completions
      where user_id = v_uid and status = 'completed' and completed_at >= v_day_start)
  + (select count(*) from taskvn_rewards
      where user_id = v_uid and created_at >= v_day_start)
  + (select count(*) from missionvn_rewards
      where user_id = v_uid and created_at >= v_day_start)
  into v_tasks;

  if v_tasks < v_required then
    return json_build_object('success', false, 'need_task', true,
      'message', 'Cần hoàn thành tối thiểu ' || v_required || ' nhiệm vụ hôm nay để điểm danh.',
      'tasks', v_tasks, 'required', v_required,
      'streak', coalesce(v_streak, 0), 'reward', 0);
  end if;

  if v_last = v_today - 1 then
    v_new := coalesce(v_streak, 0) + 1;
  else
    v_new := 1;
  end if;
  if v_new > 7 then v_new := 1; end if;

  select coins into v_reward from checkin_rewards where day = v_new;
  v_reward := coalesce(v_reward, 100);

  update profiles set coins = coins + v_reward where id = v_uid;

  update coin_checkins
     set streak = v_new,
         best_streak = greatest(coalesce(best_streak, 0), v_new),
         last_date = v_today,
         updated_at = now()
   where user_id = v_uid;

  insert into coin_checkin_days (user_id, day, reward) values (v_uid, v_today, v_reward)
  on conflict (user_id, day) do nothing;

  return json_build_object('success', true, 'message', 'Điểm danh thành công!',
    'streak', v_new, 'reward', v_reward);
end;
$function$;

create or replace function public.get_checkin_overview(p_year integer, p_month integer)
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_day_start timestamptz := (v_today::timestamp at time zone 'Asia/Ho_Chi_Minh');
  v_week_start date := v_today - (extract(isodow from v_today)::int - 1);
  v_first date;
  v_end date;
  v_last date;
  v_streak int;
  v_best int;
  v_eff int;
  v_next int;
  v_reward int;
  v_tasks int;
  v_total int;
  v_days json;
  v_week json;
begin
  if v_uid is null then
    return json_build_object('success', false);
  end if;
  if p_month < 1 or p_month > 12 or p_year < 2000 or p_year > 2100 then
    return json_build_object('success', false);
  end if;

  v_first := make_date(p_year, p_month, 1);
  v_end := (v_first + interval '1 month' - interval '1 day')::date;

  select last_date, streak, best_streak into v_last, v_streak, v_best
    from coin_checkins where user_id = v_uid;
  v_streak := coalesce(v_streak, 0);
  v_best := greatest(coalesce(v_best, 0), v_streak);

  v_eff := case when v_last = v_today or v_last = v_today - 1 then v_streak else 0 end;
  v_next := case when v_last = v_today - 1 then v_streak + 1 else 1 end;
  if v_next > 7 then v_next := 1; end if;
  select coins into v_reward from checkin_rewards where day = v_next;
  v_reward := coalesce(v_reward, 100);

  select
    (select count(*) from task_completions
      where user_id = v_uid and status = 'completed' and completed_at >= v_day_start)
  + (select count(*) from taskvn_rewards
      where user_id = v_uid and created_at >= v_day_start)
  + (select count(*) from missionvn_rewards
      where user_id = v_uid and created_at >= v_day_start)
  into v_tasks;

  select coalesce(json_agg(day order by day), '[]'::json) into v_days
    from coin_checkin_days
   where user_id = v_uid and day between v_first and v_end;

  select coalesce(json_agg(day order by day), '[]'::json) into v_week
    from coin_checkin_days
   where user_id = v_uid and day between v_week_start and v_week_start + 6;

  select count(*) into v_total from coin_checkin_days where user_id = v_uid;

  return json_build_object(
    'success', true,
    'today', v_today,
    'streak', v_eff,
    'best_streak', v_best,
    'checked_today', coalesce(v_last = v_today, false),
    'tasks_today', v_tasks,
    'required', 5,
    'next_reward', v_reward,
    'days', v_days,
    'total_days', v_total,
    'week_start', v_week_start,
    'week_days', v_week
  );
end;
$function$;
