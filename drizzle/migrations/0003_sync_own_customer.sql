create or replace function public.sync_own_customer(_name text, _phone text)
returns void language sql security definer set search_path = public as $$
  update public.customers set name = left(_name, 120), phone = left(_phone, 30)
  where user_id = auth.uid() and auth.uid() is not null and length(trim(coalesce(_name, ''))) >= 2
$$;
revoke execute on function public.sync_own_customer(text, text) from public, anon;
grant execute on function public.sync_own_customer(text, text) to authenticated, service_role;