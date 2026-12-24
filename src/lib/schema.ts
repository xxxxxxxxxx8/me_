export const SCHEMA = [
  `create table if not exists posts (
    id uuid primary key default gen_random_uuid(),
    repo text not null,
    slug text not null,
    title text not null,
    summary text not null default '',
    body text not null default '',
    tags text[] not null default '{}',
    facts jsonb not null default '[]',
    clearance text not null default '',
    notes text not null default '',
    status text not null default 'draft' check (status in ('draft', 'published')),
    published_on date,
    rev int not null default 1,
    created_at timestamptz not null default clock_timestamp(),
    updated_at timestamptz not null default now(),
    unique (repo, slug)
  )`,
  `create table if not exists projects (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    summary text not null default '',
    body text not null default '',
    stack text[] not null default '{}',
    url text not null default '',
    status text not null default 'draft' check (status in ('draft', 'published')),
    sort int not null default 0,
    updated_at timestamptz not null default now()
  )`,
  // Added later, so a database that is older than these gets them too.
  `alter table projects add column if not exists slug text not null default ''`,
  `alter table projects add column if not exists topic text not null default 'basics'`,
  `alter table projects add column if not exists rev int not null default 1`,
  `create unique index if not exists projects_slug on projects (slug) where slug <> ''`,
  `create table if not exists media (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    mime text not null,
    width int not null,
    height int not null,
    bytes int not null,
    sha256 text not null unique,
    data bytea not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists messages (
    id uuid primary key default gen_random_uuid(),
    reply_to text not null default '',
    body text not null,
    created_at timestamptz not null default now(),
    read_at timestamptz
  )`,
  `create table if not exists settings (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    token_hash text primary key,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
  )`,
  `create table if not exists throttle (
    key text primary key,
    hits int not null,
    reset_at timestamptz not null
  )`,
  `create table if not exists sign_ins (
    id uuid primary key default gen_random_uuid(),
    at timestamptz not null default now(),
    ok boolean not null,
    ip text not null default '',
    agent text not null default ''
  )`,
  `create table if not exists reads (
    day date not null,
    path text not null,
    n int not null default 0,
    primary key (day, path)
  )`,
];
