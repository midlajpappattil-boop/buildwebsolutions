create unique index if not exists customers_user_id_key on public.customers (user_id) where user_id is not null;
create unique index if not exists customers_email_key on public.customers (email) where email is not null;
create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index if not exists project_comments_project_created_idx on public.project_comments (project_id, created_at desc);
create index if not exists payments_invoice_idx on public.payments (invoice_id);

create or replace function public.notify_user(_user uuid, _title text, _body text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body)
  select _user, _title, _body where _user is not null and _user is distinct from auth.uid()
$$;
revoke execute on function public.notify_user(uuid, text, text) from public, anon, authenticated;

create or replace function public.notify_admins(_title text, _body text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body)
  select distinct r.user_id, _title, _body from public.user_roles r
  where r.role in ('admin', 'super_admin') and r.user_id is distinct from auth.uid()
$$;
revoke execute on function public.notify_admins(text, text) from public, anon, authenticated;

create or replace function public.tg_projects_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare _owner uuid;
begin
  select user_id into _owner from public.customers where id = new.customer_id;
  if tg_op = 'INSERT' then
    perform public.notify_user(_owner, 'New project: ' || new.title, 'BuildWeb Solutions has set up your project. Open it to follow each step.');
  else
    if new.stage is distinct from old.stage then
      perform public.notify_user(_owner, 'Project update: ' || new.title, 'Your project is now at step ' || new.stage || ' of 15.');
    end if;
    if new.preview_url is not null and new.preview_url is distinct from old.preview_url then
      perform public.notify_user(_owner, 'Website preview ready', 'A preview of ' || new.title || ' is ready for you to look at.');
    end if;
    if new.live_url is not null and new.live_url is distinct from old.live_url then
      perform public.notify_user(_owner, 'Your website is live', new.title || ' is now live.');
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.tg_projects_notify() from public, anon, authenticated;
drop trigger if exists projects_notify on public.projects;
create trigger projects_notify after insert or update on public.projects for each row execute function public.tg_projects_notify();

create or replace function public.tg_tasks_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_user(new.assigned_to, 'New task: ' || new.title, case when new.due_date is not null then 'Due ' || to_char(new.due_date, 'DD Mon YYYY') else 'A task was assigned to you.' end);
  else
    if new.assigned_to is distinct from old.assigned_to then
      perform public.notify_user(new.assigned_to, 'New task: ' || new.title, 'A task was assigned to you.');
    end if;
    if new.status is distinct from old.status then
      perform public.notify_admins('Task ' || replace(new.status, '_', ' ') || ': ' || new.title, null);
      if new.assigned_to is distinct from auth.uid() then
        perform public.notify_user(new.assigned_to, 'Task ' || replace(new.status, '_', ' ') || ': ' || new.title, null);
      end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.tg_tasks_notify() from public, anon, authenticated;
drop trigger if exists tasks_notify on public.tasks;
create trigger tasks_notify after insert or update on public.tasks for each row execute function public.tg_tasks_notify();

create or replace function public.tg_project_staff_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_user(new.user_id, 'Added to a project', (select 'You are now on ' || title || '.' from public.projects where id = new.project_id));
  return new;
end $$;
revoke execute on function public.tg_project_staff_notify() from public, anon, authenticated;
drop trigger if exists project_staff_notify on public.project_staff;
create trigger project_staff_notify after insert on public.project_staff for each row execute function public.tg_project_staff_notify();

create or replace function public.tg_tickets_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_admins(case when new.kind = 'revision' then 'New revision request' else 'New support request' end, new.subject);
  elsif new.status is distinct from old.status then
    perform public.notify_user(new.created_by, 'Your request is ' || replace(new.status, '_', ' '), new.subject);
  end if;
  return new;
end $$;
revoke execute on function public.tg_tickets_notify() from public, anon, authenticated;
drop trigger if exists tickets_notify on public.support_tickets;
create trigger tickets_notify after insert or update on public.support_tickets for each row execute function public.tg_tickets_notify();

create or replace function public.tg_invoices_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_user((select user_id from public.customers where id = new.customer_id), 'New invoice ' || new.number, new.currency || ' ' || trim(to_char(new.amount, 'FM999G999G999G990D00')));
  return new;
end $$;
revoke execute on function public.tg_invoices_notify() from public, anon, authenticated;
drop trigger if exists invoices_notify on public.invoices;
create trigger invoices_notify after insert on public.invoices for each row execute function public.tg_invoices_notify();

create or replace function public.tg_payments_apply()
returns trigger language plpgsql security definer set search_path = public as $$
declare _invoice uuid; _paid numeric; _amount numeric;
begin
  _invoice := case when tg_op = 'DELETE' then old.invoice_id else new.invoice_id end;
  if _invoice is not null then
    select coalesce(sum(amount), 0) into _paid from public.payments where invoice_id = _invoice;
    select amount into _amount from public.invoices where id = _invoice;
    update public.invoices
      set status = case when _paid >= _amount then 'paid' when _paid > 0 then 'partial' else 'unpaid' end
      where id = _invoice and status <> 'cancelled';
  end if;
  if tg_op = 'INSERT' then
    perform public.notify_user((select user_id from public.customers where id = new.customer_id), 'Payment received', 'Thank you. We recorded your payment of ' || trim(to_char(new.amount, 'FM999G999G999G990D00')) || '.');
    return new;
  end if;
  return old;
end $$;
revoke execute on function public.tg_payments_apply() from public, anon, authenticated;
drop trigger if exists payments_apply on public.payments;
create trigger payments_apply after insert or delete on public.payments for each row execute function public.tg_payments_apply();

create or replace function public.tg_enquiries_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_admins('New enquiry from ' || new.name, new.business_type);
  return new;
end $$;
revoke execute on function public.tg_enquiries_notify() from public, anon, authenticated;
drop trigger if exists enquiries_notify on public.enquiries;
create trigger enquiries_notify after insert on public.enquiries for each row execute function public.tg_enquiries_notify();

create or replace function public.tg_project_comments_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare _title text;
begin
  select title into _title from public.projects where id = new.project_id;
  insert into public.notifications (user_id, title, body)
  select distinct u, 'New update on ' || _title, left(new.body, 140) from (
    select c.user_id as u from public.projects p join public.customers c on c.id = p.customer_id where p.id = new.project_id
    union select s.user_id from public.project_staff s where s.project_id = new.project_id
    union select r.user_id from public.user_roles r where r.role in ('admin', 'super_admin')
  ) members where u is not null and u <> new.author_id;
  return new;
end $$;
revoke execute on function public.tg_project_comments_notify() from public, anon, authenticated;
drop trigger if exists project_comments_notify on public.project_comments;
create trigger project_comments_notify after insert on public.project_comments for each row execute function public.tg_project_comments_notify();

create or replace function public.report_summary()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'invoiced', coalesce((select sum(amount) from public.invoices where status <> 'cancelled'), 0),
    'received', coalesce((select sum(amount) from public.payments), 0),
    'expenses', coalesce((select sum(amount) from public.expenses), 0),
    'customers', (select count(*) from public.customers),
    'staff', (select count(distinct user_id) from public.user_roles where role = 'staff'),
    'openTickets', (select count(*) from public.support_tickets where status in ('open', 'in_progress')),
    'projects', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.projects group by status) s), '{}'::jsonb),
    'tasks', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.tasks group by status) s), '{}'::jsonb),
    'enquiries', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.enquiries group by status) s), '{}'::jsonb)
  )
$$;
revoke execute on function public.report_summary() from public, anon;
grant execute on function public.report_summary() to authenticated, service_role;