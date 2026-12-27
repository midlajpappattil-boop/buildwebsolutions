create type public.app_role as enum ('super_admin','admin','staff','customer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','super_admin'))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

create policy "read own roles or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- profiles
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  display_name text,
  email text,
  phone text,
  avatar_url text,
  language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "read own profile or admin" on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "insert own profile" on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- invitations (role given at next sign-in)
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  role public.app_role not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index invitations_email_idx on public.invitations (email);
grant select, insert, update, delete on public.invitations to authenticated;
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;
create policy "admins manage invitations" on public.invitations for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- customers
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  email text check (email is null or email = lower(email)),
  phone text,
  business_type text,
  notes text,
  created_at timestamptz not null default now()
);
create index customers_user_id_idx on public.customers (user_id);
create index customers_email_idx on public.customers (email);
grant select, insert, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "read own customer or admin" on public.customers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins insert customers" on public.customers for insert to authenticated with check ((select public.is_admin()));
create policy "admins update customers" on public.customers for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete customers" on public.customers for delete to authenticated using ((select public.is_admin()));

-- projects
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  title text not null,
  description text,
  category text,
  stage integer not null default 1 check (stage between 1 and 15),
  status text not null default 'active' check (status in ('active','on_hold','completed')),
  preview_url text,
  live_url text,
  start_date date,
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_customer_id_idx on public.projects (customer_id);
create table public.project_staff (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index project_staff_user_idx on public.project_staff (user_id, project_id);

create or replace function public.user_project_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select project_id from public.project_staff where user_id = auth.uid()
  union
  select p.id from public.projects p join public.customers c on c.id = p.customer_id where c.user_id = auth.uid()
$$;
revoke execute on function public.user_project_ids() from public, anon;
grant execute on function public.user_project_ids() to authenticated, service_role;

grant select, insert, update, delete on public.projects, public.project_staff to authenticated;
grant all on public.projects, public.project_staff to service_role;
alter table public.projects enable row level security;
alter table public.project_staff enable row level security;
create policy "read own projects or admin" on public.projects for select to authenticated
  using ((select public.is_admin()) or id in (select public.user_project_ids()));
create policy "admins insert projects" on public.projects for insert to authenticated with check ((select public.is_admin()));
create policy "admins update projects" on public.projects for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete projects" on public.projects for delete to authenticated using ((select public.is_admin()));
create policy "read own assignments or admin" on public.project_staff for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins insert assignments" on public.project_staff for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete assignments" on public.project_staff for delete to authenticated using ((select public.is_admin()));

-- tasks
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  assigned_to uuid,
  title text not null,
  description text,
  status text not null default 'pending' check (status in ('pending','in_progress','under_review','completed')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_assigned_to_idx on public.tasks (assigned_to, due_date);
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.tasks to service_role;
alter table public.tasks enable row level security;
create policy "read assigned tasks or admin" on public.tasks for select to authenticated
  using (assigned_to = (select auth.uid()) or (select public.is_admin()));
create policy "update assigned tasks or admin" on public.tasks for update to authenticated
  using (assigned_to = (select auth.uid()) or (select public.is_admin()))
  with check (assigned_to = (select auth.uid()) or (select public.is_admin()));
create policy "admins insert tasks" on public.tasks for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete tasks" on public.tasks for delete to authenticated using ((select public.is_admin()));

-- enquiries (inserted by server code only)
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  business_type text,
  requirements text,
  budget_range text,
  message text,
  status text not null default 'new' check (status in ('new','reviewed','consultation','quoted','won','lost')),
  created_at timestamptz not null default now()
);
create index enquiries_created_idx on public.enquiries (created_at desc);
grant select, update, delete on public.enquiries to authenticated;
grant all on public.enquiries to service_role;
alter table public.enquiries enable row level security;
create policy "admins read enquiries" on public.enquiries for select to authenticated using ((select public.is_admin()));
create policy "admins update enquiries" on public.enquiries for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete enquiries" on public.enquiries for delete to authenticated using ((select public.is_admin()));

-- invoices, payments, expenses
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  number text not null,
  amount numeric(12,2) not null,
  currency text not null default 'INR',
  status text not null default 'unpaid' check (status in ('unpaid','partial','paid','cancelled')),
  issued_on date not null default current_date,
  due_on date,
  notes text,
  created_at timestamptz not null default now()
);
create index invoices_customer_idx on public.invoices (customer_id, issued_on desc);
create index invoices_project_idx on public.invoices (project_id);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  amount numeric(12,2) not null,
  method text,
  paid_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
create index payments_customer_idx on public.payments (customer_id, paid_on desc);
create index payments_invoice_idx on public.payments (invoice_id);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  amount numeric(12,2) not null,
  category text,
  spent_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.invoices, public.payments, public.expenses to authenticated;
grant all on public.invoices, public.payments, public.expenses to service_role;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
create policy "read own invoices or admin" on public.invoices for select to authenticated
  using ((select public.is_admin()) or customer_id in (select id from public.customers where user_id = (select auth.uid())));
create policy "admins insert invoices" on public.invoices for insert to authenticated with check ((select public.is_admin()));
create policy "admins update invoices" on public.invoices for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete invoices" on public.invoices for delete to authenticated using ((select public.is_admin()));
create policy "read own payments or admin" on public.payments for select to authenticated
  using ((select public.is_admin()) or customer_id in (select id from public.customers where user_id = (select auth.uid())));
create policy "admins insert payments" on public.payments for insert to authenticated with check ((select public.is_admin()));
create policy "admins update payments" on public.payments for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete payments" on public.payments for delete to authenticated using ((select public.is_admin()));
create policy "admins manage expenses" on public.expenses for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- support tickets
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  created_by uuid not null default auth.uid(),
  subject text not null,
  message text not null,
  kind text not null default 'support' check (kind in ('support','revision')),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default now()
);
create index support_tickets_customer_idx on public.support_tickets (customer_id, created_at desc);
create index support_tickets_project_idx on public.support_tickets (project_id);
grant select, insert, update, delete on public.support_tickets to authenticated;
grant all on public.support_tickets to service_role;
alter table public.support_tickets enable row level security;
create policy "read own tickets or admin" on public.support_tickets for select to authenticated
  using ((select public.is_admin()) or customer_id in (select id from public.customers where user_id = (select auth.uid())));
create policy "create own tickets or admin" on public.support_tickets for insert to authenticated
  with check ((select public.is_admin()) or (created_by = (select auth.uid()) and customer_id in (select id from public.customers where user_id = (select auth.uid()))));
create policy "admins update tickets" on public.support_tickets for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete tickets" on public.support_tickets for delete to authenticated using ((select public.is_admin()));

-- notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "update own notifications" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admins send notifications" on public.notifications for insert to authenticated with check ((select public.is_admin()));
create policy "delete own notifications" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- project comments
create table public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  body text not null,
  created_at timestamptz not null default now()
);
create index project_comments_project_idx on public.project_comments (project_id, created_at desc);
grant select, insert, delete on public.project_comments to authenticated;
grant all on public.project_comments to service_role;
alter table public.project_comments enable row level security;
create policy "read comments on own projects" on public.project_comments for select to authenticated
  using ((select public.is_admin()) or project_id in (select public.user_project_ids()));
create policy "comment on own projects" on public.project_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and ((select public.is_admin()) or project_id in (select public.user_project_ids())));
create policy "admins delete comments" on public.project_comments for delete to authenticated using ((select public.is_admin()));

-- activity logs
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null default auth.uid(),
  action text not null,
  entity text,
  entity_id uuid,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
grant select, insert on public.activity_logs to authenticated;
grant all on public.activity_logs to service_role;
alter table public.activity_logs enable row level security;
create policy "admins read activity" on public.activity_logs for select to authenticated using ((select public.is_admin()));
create policy "log own activity" on public.activity_logs for insert to authenticated with check (actor_id = (select auth.uid()));

-- public content: portfolio, services, pricing, settings
create table public.portfolio (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text,
  url text not null,
  image_key text,
  sort_order integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  icon text,
  sort_order integer not null default 0,
  hidden boolean not null default false
);
create table public.pricing_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(12,2),
  description text,
  features jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  hidden boolean not null default false
);
create table public.website_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.portfolio, public.services, public.pricing_packages, public.website_settings to anon;
grant select, insert, update, delete on public.portfolio, public.services, public.pricing_packages, public.website_settings to authenticated;
grant all on public.portfolio, public.services, public.pricing_packages, public.website_settings to service_role;
alter table public.portfolio enable row level security;
alter table public.services enable row level security;
alter table public.pricing_packages enable row level security;
alter table public.website_settings enable row level security;

create policy "public reads visible portfolio" on public.portfolio for select to anon using (not hidden);
create policy "signed-in reads portfolio" on public.portfolio for select to authenticated using (not hidden or (select public.is_admin()));
create policy "admins insert portfolio" on public.portfolio for insert to authenticated with check ((select public.is_admin()));
create policy "admins update portfolio" on public.portfolio for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete portfolio" on public.portfolio for delete to authenticated using ((select public.is_admin()));

create policy "public reads visible services" on public.services for select to anon using (not hidden);
create policy "signed-in reads services" on public.services for select to authenticated using (not hidden or (select public.is_admin()));
create policy "admins insert services" on public.services for insert to authenticated with check ((select public.is_admin()));
create policy "admins update services" on public.services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete services" on public.services for delete to authenticated using ((select public.is_admin()));

create policy "public reads visible pricing" on public.pricing_packages for select to anon using (not hidden);
create policy "signed-in reads pricing" on public.pricing_packages for select to authenticated using (not hidden or (select public.is_admin()));
create policy "admins insert pricing" on public.pricing_packages for insert to authenticated with check ((select public.is_admin()));
create policy "admins update pricing" on public.pricing_packages for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete pricing" on public.pricing_packages for delete to authenticated using ((select public.is_admin()));

create policy "public reads settings" on public.website_settings for select to anon using (true);
create policy "signed-in reads settings" on public.website_settings for select to authenticated using (true);
create policy "admins insert settings" on public.website_settings for insert to authenticated with check ((select public.is_admin()));
create policy "admins update settings" on public.website_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete settings" on public.website_settings for delete to authenticated using ((select public.is_admin()));

insert into public.portfolio (title, category, description, url, image_key, sort_order) values
  ('Thangal Pharmacy', 'Ayurvedic Pharmacy', 'An online home for Ayurvedic medicines and herbal products.', 'https://thangalpharmacy.lovable.app', 'pharmacy', 1),
  ('Aerova', 'Premium Shoe Brand', 'A premium footwear store for sneakers and shoes.', 'https://aerova.lovable.app', 'shoes', 2),
  ('Tastora Shop', 'Food Shopping Website', 'Online shopping for food and food products.', 'https://tastora-shop.lovable.app', 'food', 3),
  ('Thangal Pharmacy – Base44', 'Ayurvedic Pharmacy', 'A herbal products and pharmacy storefront.', 'https://thangals-pharmacy-2d8275d6.base44.app', 'herbal', 4),
  ('Papaya Malabar Royale Dine', 'Premium Restaurant Website', 'Dishes, menus and elegant dining for a premium restaurant.', 'https://papaya-malabar-royale-dine.base44.app', 'restaurant', 5),
  ('EasyLife Daily Assistant', 'Daily Income and Expense Management', 'Track income, expenses and budgets with clear charts.', 'https://easylife-daily-assis-vaym.bolt.host', 'finance', 6);

insert into public.services (slug, title, description, icon, sort_order) values
  ('business-websites', 'Business Website Development', 'A professional website that presents your business clearly and brings in enquiries.', 'briefcase', 1),
  ('ecommerce', 'E-commerce Website Development', 'Online stores with product catalogues, carts and order management.', 'shopping-cart', 2),
  ('pharmacy', 'Pharmacy Websites', 'Websites for pharmacies and Ayurvedic stores with product listings and enquiries.', 'pill', 3),
  ('restaurant', 'Restaurant Websites', 'Menus, photos and reservations enquiries for restaurants and cafes.', 'utensils', 4),
  ('fashion', 'Shoe and Fashion Websites', 'Stylish storefronts for footwear and fashion brands.', 'shirt', 5),
  ('portfolio', 'Portfolio Websites', 'Personal and professional portfolios that show your best work.', 'image', 6),
  ('web-apps', 'Custom Web Applications', 'Dashboards and tools built around how your business works.', 'app-window', 7),
  ('redesign', 'Website Redesign', 'A modern, faster look for a website you already have.', 'refresh-cw', 8),
  ('maintenance', 'Website Maintenance', 'Updates, fixes and care so your website keeps running well.', 'wrench', 9),
  ('seo', 'SEO Services', 'Help customers find your business on search engines.', 'search', 10);