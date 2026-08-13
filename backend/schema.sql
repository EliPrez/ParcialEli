-- ============================================
-- SCHEMA: Sistema de Racha de Login
-- Ejecutar en Supabase -> SQL Editor
-- ============================================

-- Tabla de usuarios
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  created_at timestamp with time zone default now()
);

-- Tabla de registros de login (historial, un renglón por día que inició sesión)
create table if not exists logins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  login_date date not null,
  created_at timestamp with time zone default now(),
  unique (user_id, login_date) -- evita duplicar el mismo día
);

-- Tabla de rachas (estado calculado/cacheado por usuario)
create table if not exists streaks (
  user_id uuid primary key references users(id) on delete cascade,
  current_streak int not null default 0,
  max_streak int not null default 0,
  last_login_date date
);

-- ============================================
-- DATOS DE PRUEBA
-- ============================================

-- Crea 2 usuarios de ejemplo
insert into users (username) values ('juan.perez'), ('maria.lopez')
on conflict (username) do nothing;

-- ============================================
-- CARGA MANUAL DE HISTORIAL (para alargar la racha)
-- Reemplaza <UUID_JUAN> por el id real generado arriba
-- (puedes verlo con: select * from users;)
-- ============================================

-- Ejemplo: le insertamos a "juan.perez" 4 días consecutivos pasados
-- para que al iniciar sesión HOY su racha ya continúe en 5.
--
-- insert into logins (user_id, login_date) values
--   ('<UUID_JUAN>', current_date - interval '4 day'),
--   ('<UUID_JUAN>', current_date - interval '3 day'),
--   ('<UUID_JUAN>', current_date - interval '2 day'),
--   ('<UUID_JUAN>', current_date - interval '1 day');
--
-- insert into streaks (user_id, current_streak, max_streak, last_login_date) values
--   ('<UUID_JUAN>', 4, 4, current_date - interval '1 day')
-- on conflict (user_id) do update
--   set current_streak = excluded.current_streak,
--       max_streak = excluded.max_streak,
--       last_login_date = excluded.last_login_date;
