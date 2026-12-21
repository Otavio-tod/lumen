-- =====================================================================
-- LUMEN - banco de dados completo (todas as fases)
-- Cole TUDO no Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem medo: nenhum dado é apagado.
-- (O Supabase avisa "operações destrutivas" por causa dos DROP POLICY/TRIGGER:
--  eles só recriam as regras, não apagam suas notas.)
-- =====================================================================

-- MATÉRIAS (cada uma com cor e emoji)
create table if not exists public.materias (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome       text not null,
  cor        text not null default '#7DD3FC',
  emoji      text not null default '📘',
  ordem      integer not null default 0,
  criado_em  timestamptz not null default now()
);

-- NOTAS
create table if not exists public.notas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id    uuid references public.materias(id) on delete set null,
  titulo        text not null default 'Sem título',
  conteudo      jsonb,                       -- o que o editor salva
  texto         text not null default '',    -- versão só texto, pra busca
  tags          text[] not null default '{}',
  fixada        boolean not null default false,
  favorita      boolean not null default false,
  excluida_em   timestamptz,                 -- preenchido = está na lixeira
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- TAREFAS (quadro Kanban)
create table if not exists public.tarefas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id  uuid references public.materias(id) on delete set null,
  titulo      text not null,
  descricao   text,
  status      text not null default 'a_fazer' check (status in ('a_fazer', 'fazendo', 'feito')),
  prioridade  text not null default 'media'   check (prioridade in ('baixa', 'media', 'alta')),
  prazo       date,
  ordem       double precision not null default 0,
  criado_em   timestamptz not null default now()
);

-- EVENTOS DO CALENDÁRIO (provas, atividades, prazos)
create table if not exists public.eventos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id  uuid references public.materias(id) on delete set null,
  titulo      text not null,
  tipo        text not null default 'outro' check (tipo in ('prova', 'atividade', 'prazo', 'aula', 'outro')),
  inicio      timestamptz not null,
  fim         timestamptz,
  dia_inteiro boolean not null default true,
  descricao   text,
  criado_em   timestamptz not null default now()
);

-- Marcação do calendário: vazio = sem marcar, true = feito, false = não feito
alter table public.eventos add column if not exists concluido boolean;

-- SESSÕES DE ESTUDO (cada Pomodoro terminado vira uma linha)
create table if not exists public.sessoes_estudo (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id   uuid references public.materias(id) on delete set null,
  inicio       timestamptz not null default now(),
  duracao_min  integer not null check (duracao_min > 0)
);

-- FLASHCARDS (revisão espaçada)
create table if not exists public.flashcards (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id       uuid references public.materias(id) on delete set null,
  nota_id          uuid references public.notas(id) on delete set null,
  frente           text not null,
  verso            text not null,
  intervalo_dias   integer not null default 0,
  facilidade       real not null default 2.5,
  proxima_revisao  date not null default current_date,
  revisoes         integer not null default 0,
  criado_em        timestamptz not null default now()
);

-- ARQUIVOS (PDFs e imagens; o arquivo em si fica no Storage)
create table if not exists public.arquivos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  materia_id  uuid references public.materias(id) on delete set null,
  nome        text not null,
  caminho     text not null,     -- ex: <user_id>/arquivo.pdf
  tipo        text,
  tamanho     bigint,
  criado_em   timestamptz not null default now()
);

-- Índices: deixam as buscas rápidas
create index if not exists notas_user_idx      on public.notas (user_id, atualizado_em desc);
create index if not exists tarefas_user_idx    on public.tarefas (user_id, status, ordem);
create index if not exists eventos_user_idx    on public.eventos (user_id, inicio);
create index if not exists sessoes_user_idx    on public.sessoes_estudo (user_id, inicio);
create index if not exists flashcards_user_idx on public.flashcards (user_id, proxima_revisao);
create index if not exists materias_user_idx   on public.materias (user_id, ordem);
create index if not exists arquivos_user_idx   on public.arquivos (user_id, criado_em desc);

-- Atualiza "atualizado_em" sozinho toda vez que uma nota muda
create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists notas_atualizado_em on public.notas;
create trigger notas_atualizado_em
  before update on public.notas
  for each row execute function public.tocar_atualizado_em();

-- SEGURANÇA (RLS): cada pessoa só vê e mexe nos PRÓPRIOS dados.
-- "using" = quais linhas a pessoa pode ver/editar/apagar
-- "with check" = quais linhas a pessoa pode criar/salvar

alter table public.materias enable row level security;
drop policy if exists "so_o_dono" on public.materias;
create policy "so_o_dono" on public.materias for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.notas enable row level security;
drop policy if exists "so_o_dono" on public.notas;
create policy "so_o_dono" on public.notas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.tarefas enable row level security;
drop policy if exists "so_o_dono" on public.tarefas;
create policy "so_o_dono" on public.tarefas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.eventos enable row level security;
drop policy if exists "so_o_dono" on public.eventos;
create policy "so_o_dono" on public.eventos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.sessoes_estudo enable row level security;
drop policy if exists "so_o_dono" on public.sessoes_estudo;
create policy "so_o_dono" on public.sessoes_estudo for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.flashcards enable row level security;
drop policy if exists "so_o_dono" on public.flashcards;
create policy "so_o_dono" on public.flashcards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.arquivos enable row level security;
drop policy if exists "so_o_dono" on public.arquivos;
create policy "so_o_dono" on public.arquivos for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- STORAGE: pasta privada "arquivos"; cada pessoa só mexe na própria subpasta
insert into storage.buckets (id, name, public)
values ('arquivos', 'arquivos', false)
on conflict (id) do nothing;

drop policy if exists "arquivos_do_dono" on storage.objects;
create policy "arquivos_do_dono" on storage.objects for all to authenticated
  using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'arquivos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- LIMITES DO STORAGE (conferidos pelo servidor, não dá para burlar pelo navegador):
-- até 25 MB por arquivo, só PDF e imagens comuns (sem SVG, que pode carregar código)
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
where id = 'arquivos';
