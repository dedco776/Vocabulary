-- Vocabmaster v55: shaxmat va shashka reytingi BITTA umumiy reyting (checkers_rank). v54a DAN KEYIN.
create or replace function public.bg_me() returns jsonb
language sql security definer set search_path=public as $$
  select jsonb_build_object(
    'chess',jsonb_build_object('rp',coalesce((select rp from checkers_rank where user_id=auth.uid()),0),'games',coalesce((select games from bg_rank where user_id=auth.uid() and game='chess'),0),'wins',coalesce((select wins from bg_rank where user_id=auth.uid() and game='chess'),0)),
    'checkers',jsonb_build_object('rp',coalesce((select rp from checkers_rank where user_id=auth.uid()),0),'games',coalesce((select games from bg_rank where user_id=auth.uid() and game='checkers'),0),'wins',coalesce((select wins from bg_rank where user_id=auth.uid() and game='checkers'),0))) $$;

create or replace function public.bg_finish(p_game text,p_result text,p_level text,p_moves int,p_q int,p_ok int) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r bg_rank; d int:=0; c int:=0; today date:=(now() at time zone 'Asia/Tashkent')::date; w jsonb; rp0 int; rp1 int;
begin
  if me is null then return jsonb_build_object('ok',false,'error','Kirish kerak'); end if;
  if p_game not in('chess','checkers') or p_result not in('win','draw','loss') or p_level not in('easy','mid','hard') then
    return jsonb_build_object('ok',false,'error','Noto‘g‘ri'); end if;
  insert into bg_rank(user_id,game) values(me,p_game) on conflict do nothing;
  insert into checkers_rank(user_id) values(me) on conflict do nothing;
  select * into r from bg_rank where user_id=me and game=p_game for update;
  select rp into rp0 from checkers_rank where user_id=me for update;
  if r.day is distinct from today then r.day:=today; r.day_n:=0; r.day_w:=0; end if;
  if coalesce(p_moves,0)<8 or coalesce(p_q,0)<2 then
    return jsonb_build_object('ok',true,'rp',rp0,'delta',0,'note','Reyting uchun kamida 8 yurish va 2 ta savol kerak');
  end if;
  if r.day_n>=12 then return jsonb_build_object('ok',true,'rp',rp0,'delta',0,'note','Bugungi reyting o‘yinlari limiti tugadi'); end if;
  d:=case when p_result='win' then (case p_level when 'easy' then 4 when 'mid' then 12 else 20 end)
           when p_result='draw' then 2
           else (case p_level when 'easy' then 0 when 'mid' then -4 else -6 end) end;
  if p_result='win' and r.day_w<3 then c:=case p_level when 'easy' then 2 when 'mid' then 5 else 8 end; end if;
  update bg_rank set games=games+1,wins=wins+(case when p_result='win' then 1 else 0 end),
    day=r.day,day_n=r.day_n+1,day_w=r.day_w+(case when p_result='win' and c>0 then 1 else 0 end)
    where user_id=me and game=p_game;
  update checkers_rank set rp=greatest(0,rp+d),games=games+1,wins=wins+(case when p_result='win' then 1 else 0 end),best=greatest(best,greatest(0,rp+d))
    where user_id=me returning rp into rp1;
  if c>0 then w:=wallet_change(me,c,'game_board'); end if;
  return jsonb_build_object('ok',true,'rp',rp1,'delta',d,'coins',c,'balance',(w->>'balance')::int);
end $$;
revoke all on function public.bg_me(),public.bg_finish(text,text,text,int,int,int) from public,anon;
grant execute on function public.bg_me(),public.bg_finish(text,text,text,int,int,int) to authenticated;
