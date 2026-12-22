-- (Opsyonèl) Tcheke chak minit peman ki toujou "En atant" yo, menm si etidyan an fèmen paj la.
-- Mande: ekstansyon pg_cron ak pg_net aktive (Database → Extensions).
-- Ranplase PROJECT_REF ak ANON_KEY anba a anvan ou lanse l.
create extension if not exists pg_cron;
create extension if not exists pg_net;
create or replace function public.lekol_poll_pending() returns void language plpgsql security definer as $$
declare r record;
begin
  for r in select id from public.orders
    where status = 'En atant' and created_at > now() - interval '2 hours' limit 30
  loop
    perform net.http_post(
      url := 'https://PROJECT_REF.supabase.co/functions/v1/lekol-pay-status',
      headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ANON_KEY','apikey','ANON_KEY'),
      body := jsonb_build_object('order_id', r.id));
  end loop;
end $$;
select cron.unschedule('lekol-pending') where exists (select 1 from cron.job where jobname = 'lekol-pending');
select cron.schedule('lekol-pending', '* * * * *', 'select public.lekol_poll_pending()');
