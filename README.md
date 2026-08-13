# Sistema de Racha de Login (Login Streak)

Proyecto que registra cuántos días consecutivos ha iniciado sesión un usuario,
mostrando su racha actual y su racha máxima histórica en un panel público.

## Arquitectura

```
[ Frontend React (Vercel) ]  --HTTP-->  [ Backend Express (Render/Railway) ]  --SQL-->  [ Supabase (PostgreSQL) ]
      Panel público                    Lógica de negocio (cálculo de racha)         Base de datos
```

- **Frontend (Vercel)**: solo consume la API y muestra la tabla. No tiene lógica de negocio.
- **Backend (Render/Railway)**: contiene TODA la lógica: verifica si el usuario inició
  sesión el día calendario anterior, incrementa o reinicia la racha, y actualiza la racha máxima.
- **Supabase**: almacena usuarios, historial de logins y el estado de racha de cada uno.

## Lógica de negocio (resumen para tu explicación)

Cuando un usuario inicia sesión (`POST /api/login`):
1. Se busca (o crea) al usuario.
2. Se revisa si ya existe un login registrado el día de hoy (evita duplicar).
3. Se compara `last_login_date` (guardado en la tabla `streaks`) contra la fecha de **ayer**:
   - Si `last_login_date == ayer` → `current_streak += 1` (la racha continúa).
   - Si no → `current_streak = 1` (la racha se reinicia).
4. `max_streak = max(current_streak, max_streak anterior)`.
5. Se guarda el nuevo estado y se actualiza `last_login_date = hoy`.

---

## PASO 1 — Base de datos en Supabase (1 punto)

1. Entra a https://supabase.com y crea una cuenta / un nuevo proyecto.
2. Ve a **SQL Editor** y pega el contenido de `backend/schema.sql`. Ejecútalo.
   Esto crea las tablas `users`, `logins` y `streaks`, y 2 usuarios de ejemplo.
3. **Para que las rachas no queden en 1** (requisito del enunciado), inserta manualmente
   historial de días pasados. En el SQL Editor:
   ```sql
   select * from users; -- copia el id (uuid) del usuario que quieras alargar
   ```
   Luego, reemplazando `<UUID_JUAN>` por ese id real:
   ```sql
   insert into logins (user_id, login_date) values
     ('<UUID_JUAN>', current_date - interval '4 day'),
     ('<UUID_JUAN>', current_date - interval '3 day'),
     ('<UUID_JUAN>', current_date - interval '2 day'),
     ('<UUID_JUAN>', current_date - interval '1 day');

   insert into streaks (user_id, current_streak, max_streak, last_login_date) values
     ('<UUID_JUAN>', 4, 4, current_date - interval '1 day')
   on conflict (user_id) do update
     set current_streak = excluded.current_streak,
         max_streak = excluded.max_streak,
         last_login_date = excluded.last_login_date;
   ```
   Así, cuando ese usuario "inicie sesión" hoy desde el panel, su racha pasará de 4 a 5.
4. Ve a **Project Settings → API** y copia:
   - `Project URL` (para `SUPABASE_URL`)
   - `service_role key` (para `SUPABASE_SERVICE_KEY`) — **nunca la uses en el frontend**, solo en el backend.

---

## PASO 2 — Backend en Render o Railway (3 puntos)

### Probarlo localmente primero
```bash
cd backend
npm install
cp .env.example .env   # y llena SUPABASE_URL y SUPABASE_SERVICE_KEY
npm start
```
Prueba con:
```bash
curl -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d '{"username":"juan.perez"}'
curl http://localhost:3000/api/streaks
```

### Desplegar en Render
1. Sube la carpeta `backend/` a un repositorio de GitHub.
2. En https://render.com → **New → Web Service** → conecta tu repo.
3. Configura:
   - **Root Directory**: `backend` (si el repo tiene ambas carpetas)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. En **Environment Variables** agrega:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
5. Deploy. Render te da una URL pública, ej: `https://racha-login-backend.onrender.com`

*(Railway es prácticamente idéntico: New Project → Deploy from GitHub → variables de entorno → deploy)*

---

## PASO 3 — Frontend en Vercel (3 puntos)

1. Sube la carpeta `frontend/` a un repositorio de GitHub (puede ser el mismo repo).
2. En https://vercel.com → **Add New → Project** → importa el repo.
3. Configura:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
4. En **Environment Variables** agrega:
   - `VITE_API_URL` = la URL de tu backend en Render (paso anterior)
5. Deploy. Vercel te da la URL pública del panel, ej: `https://racha-login.vercel.app`

---

## PASO 4 — Verificar el sistema unificado (3 puntos)

1. Abre la URL de Vercel.
2. Escribe un `username` (ej. `juan.perez`, el que alargaste manualmente) y da clic en
   "Simular inicio de sesión".
3. Deberías ver la tabla actualizarse: su racha actual sube (por ejemplo de 4 a 5) y,
   si supera el máximo anterior, la racha máxima también sube.
4. Prueba con un usuario nuevo (ej. `pedro`): su racha actual debe iniciar en 1.

Con esto los 3 componentes (Vercel, Render/Railway, Supabase) están conectados y
funcionando como un solo sistema.
