-- Lorens School — baz done pou peman Tranzak (MonCash / NatCash)
-- Kole tout fichye sa a nan Supabase → SQL Editor → Run. Ou ka relanse l san danje.

create table if not exists public.courses (
  id text primary key,
  title text not null,
  price integer not null check (price > 0),        -- HTG
  deposit integer,                                  -- rezèvasyon (fòmasyon k ap vini)
  status text not null default 'now' check (status in ('now','soon','off')),
  updated_at timestamptz default now()
);

create table if not exists public.promos (
  code text primary key,
  pct integer not null check (pct between 1 and 90),
  active boolean not null default true
);

create table if not exists public.orders (
  id text primary key,                              -- LS-XXXXXXXX
  parent_id text references public.orders(id),      -- pou "peye rès la"
  course_id text not null references public.courses(id),
  plan text not null check (plan in ('full','two','dep','rest')),
  total integer not null,                           -- pri total fòmasyon an (apre pwomo)
  amount integer not null,                          -- sa moun nan ap peye kounye a
  paid integer not null default 0,
  promo text,
  name text not null,
  whatsapp text not null,
  email text not null,
  method text not null check (method in ('moncash','natcash')),
  status text not null default 'En atant' check (status in ('En atant','Peye','Anile')),
  tranzak_tx_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_status_idx on public.orders (status, created_at);
create index if not exists orders_email_idx on public.orders (lower(email));

-- Sekirite: pèsonn pa ka li oswa ekri tab sa yo dirèkteman depi sit la.
-- Se sèlman fonksyon sèvè yo (ak kle "service role") ki ka touche yo.
alter table public.courses enable row level security;
alter table public.promos  enable row level security;
alter table public.orders  enable row level security;
drop policy if exists "courses lizib pou tout moun" on public.courses;
create policy "courses lizib pou tout moun" on public.courses for select using (status <> 'off');

-- Fòmasyon yo ak pri yo (sèvè a sèvi ak pri sa yo, pa pri sit la voye)
insert into public.courses (id,title,price,deposit,status) values
 ('capcut','Montaj videyo: CapCut + kreyasyon kontni',13500,null,'now'),
 ('grafik','Grafik dizay',13500,null,'now'),
 ('sitphone','Kreye sit ak telefòn ou',13500,null,'now'),
 ('biznis','Biznis anliy',5000,null,'now'),
 ('wordpress','Web dizay: WordPress',13500,null,'now'),
 ('feyton','Kreye feyton ak entèlijans atifisyèl (IA)',10000,2500,'soon'),
 ('flutter','Kreye aplikasyon mobil ak Flutter',13500,2500,'soon'),
 ('reactnative','Aplikasyon mobil ak React Native ak Vibe Coding',13500,2500,'soon'),
 ('webia','Kreye aplikasyon web ak entèlijans atifisyèl',13500,2500,'soon'),
 ('flstudio','Kreye beat ak FL Studio',13500,2500,'soon'),
 ('kontniia','Kreye kontni ak entèlijans atifisyèl (IA)',13500,2500,'soon')
on conflict (id) do update set title=excluded.title, price=excluded.price, deposit=excluded.deposit, status=excluded.status, updated_at=now();

insert into public.promos (code,pct,active) values ('LEKOL10',10,true) on conflict (code) do nothing;

-- Pou wè dènye peman yo: select * from public.orders order by created_at desc limit 50;
