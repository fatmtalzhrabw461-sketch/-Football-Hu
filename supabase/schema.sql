-- ============================================================================
-- مَلعب (Malaab) - Supabase Schema
-- شغّل هذا الملف في Supabase Dashboard -> SQL Editor لإنشاء الجداول والسياسات
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1) المباريات المحفوظة / التوقعات
create table if not exists public.match_predictions (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  match_id text not null,
  home_score integer not null check (home_score >= 0 and home_score <= 20),
  away_score integer not null check (away_score >= 0 and away_score <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, match_id)
);

-- 2) التشكيلات التكتيكية المحفوظة من مختبر التكتيك
create table if not exists public.saved_lineups (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  name text not null,
  formation text not null,
  jersey_id text not null default 'green',
  slots jsonb not null,
  created_at timestamptz not null default now()
);

-- 3) تعليقات وتفاعلات الجماهير على المباريات
create table if not exists public.match_comments (
  id uuid primary key default gen_random_uuid(),
  match_id text not null,
  author_name text not null default 'مشجع مَلعب',
  content text not null check (char_length(content) between 1 and 280),
  reaction text not null default '🔥',
  created_at timestamptz not null default now()
);

-- 4) المباريات المفضلة
create table if not exists public.favorite_matches (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  match_id text not null,
  created_at timestamptz not null default now(),
  unique (client_id, match_id)
);

-- 5) أعلى نتيجة في تحدي ركلات الترجيح
create table if not exists public.penalty_scores (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  player_name text not null default 'بطل مَلعب',
  goals integer not null check (goals >= 0),
  attempts integer not null check (attempts > 0),
  streak integer not null default 0,
  created_at timestamptz not null default now()
);

-- تفعيل Row Level Security (RLS)
alter table public.match_predictions enable row level security;
alter table public.saved_lineups enable row level security;
alter table public.match_comments enable row level security;
alter table public.favorite_matches enable row level security;
alter table public.penalty_scores enable row level security;

-- سياسات قراءة وكتابة مرنة للتجربة المباشرة (يمكنك تقييدها لاحقاً بـ auth.uid() عند إضافة تسجيل الدخول)
create policy "Public read predictions" on public.match_predictions for select using (true);
create policy "Public upsert predictions" on public.match_predictions for insert with check (true);
create policy "Public update predictions" on public.match_predictions for update using (true);

create policy "Public read lineups" on public.saved_lineups for select using (true);
create policy "Public insert lineups" on public.saved_lineups for insert with check (true);
create policy "Public delete lineups" on public.saved_lineups for delete using (true);

create policy "Public read comments" on public.match_comments for select using (true);
create policy "Public insert comments" on public.match_comments for insert with check (true);

create policy "Public read favorites" on public.favorite_matches for select using (true);
create policy "Public insert favorites" on public.favorite_matches for insert with check (true);
create policy "Public delete favorites" on public.favorite_matches for delete using (true);

create policy "Public read penalty scores" on public.penalty_scores for select using (true);
create policy "Public insert penalty scores" on public.penalty_scores for insert with check (true);

-- تعليقات ترحيبية أولية
insert into public.match_comments (match_id, author_name, content, reaction)
values
  ('m1', 'أبو فهد', 'هدف مبابي الأرضي درس في الإنهاء تحت الضغط! 🔥', '⚽'),
  ('m1', 'سارة الحربي', 'السيتي خطير جداً بالتمريرات القصيرة، الدقائق الأخيرة بتكون نار!', '😱'),
  ('m2', 'خالد النصر', 'ديربي الرياض دائماً ما يخيب الظن، سالم ورونالدو في القمة 👏', '👏'),
  ('m3', 'محمود', 'صلاح يواصل السحر في أنفيلد، مستوى أسطوري هذا الموسم!', '🔥');
