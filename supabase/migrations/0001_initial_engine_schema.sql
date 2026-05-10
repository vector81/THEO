do $$
begin
  create type public.tone as enum ('warm', 'neutral', 'sharp', 'soft');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.register as enum ('plain', 'warm', 'polished', 'direct');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.pos as enum ('adj', 'adv', 'verb');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.emotion_family as enum (
    'steady',
    'energized',
    'calm',
    'focused',
    'recovering',
    'forward'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.workers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_email text,
  delivery_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.workers(id),
  client_id uuid not null references public.clients(id),
  date date not null,
  hours numeric not null,
  source text not null check (source in ('email', 'upload', 'api')),
  raw_payload jsonb not null,
  confidence double precision not null check (confidence >= 0 and confidence <= 1),
  created_at timestamptz not null default now()
);

create index if not exists records_worker_id_idx on public.records(worker_id);
create index if not exists records_client_id_idx on public.records(client_id);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  label text not null,
  tone public.tone not null,
  intensity integer not null,
  is_active integer not null default 1
);

create unique index if not exists activities_slug_unique on public.activities(slug);

create table if not exists public.sub_activities (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.activities(id),
  label text not null,
  register public.register not null,
  embedding text,
  is_active integer not null default 1
);

create index if not exists sub_activities_parent_id_idx on public.sub_activities(parent_id);

create table if not exists public.emotions (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  valence double precision not null,
  arousal double precision not null,
  family public.emotion_family not null,
  is_active integer not null default 1
);

create unique index if not exists emotions_label_unique on public.emotions(label);

create table if not exists public.descriptors (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  pos public.pos not null,
  tone public.tone not null,
  freq_weight double precision not null,
  is_active integer not null default 1
);

create unique index if not exists descriptors_word_tone_unique on public.descriptors(word, tone);

create table if not exists public.closers (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  is_active integer not null default 1
);

create unique index if not exists closers_label_unique on public.closers(label);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  pattern text not null,
  slots jsonb not null,
  register public.register not null,
  use_count integer not null default 0,
  is_active integer not null default 1
);

create unique index if not exists templates_pattern_unique on public.templates(pattern);

create table if not exists public.cooldown_log (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id),
  combo_hash text not null,
  template_id uuid not null references public.templates(id),
  last_fired timestamptz not null,
  fire_count integer not null default 1,
  eligible_at timestamptz not null
);

create unique index if not exists cooldown_client_combo_unique on public.cooldown_log(client_id, combo_hash);
create index if not exists cooldown_template_id_idx on public.cooldown_log(template_id);
create index if not exists cooldown_client_eligible_idx on public.cooldown_log(client_id, eligible_at);

create table if not exists public.outputs (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.records(id),
  template_id uuid not null references public.templates(id),
  text text,
  tags_used jsonb not null,
  combo_hash text not null,
  delivered_at timestamptz,
  channels jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists outputs_record_id_idx on public.outputs(record_id);
create index if not exists outputs_template_id_idx on public.outputs(template_id);

alter table public.workers enable row level security;
alter table public.clients enable row level security;
alter table public.records enable row level security;
alter table public.activities enable row level security;
alter table public.sub_activities enable row level security;
alter table public.emotions enable row level security;
alter table public.descriptors enable row level security;
alter table public.closers enable row level security;
alter table public.templates enable row level security;
alter table public.cooldown_log enable row level security;
alter table public.outputs enable row level security;
