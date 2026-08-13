const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Conexión a Supabase usando la Service Role Key (solo en backend, nunca en frontend)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

// Utilidad: obtener la fecha de HOY en formato YYYY-MM-DD (sin hora)
function today() {
  return new Date().toISOString().split('T')[0];
}

// Utilidad: obtener la fecha de AYER en formato YYYY-MM-DD
function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

// ============================================
// POST /api/login
// Registra el inicio de sesión de un usuario y
// calcula/actualiza su racha.
// body: { username: string }
// ============================================
app.post('/api/login', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'username es requerido' });

    // 1. Buscar o crear el usuario
    let { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (userError || !user) {
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert({ username })
        .select()
        .single();
      if (createError) throw createError;
      user = newUser;
    }

    const todayStr = today();
    const yesterdayStr = yesterday();

    // 2. Obtener la racha actual del usuario (si existe)
    let { data: streak } = await supabase
      .from('streaks')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // 3. Verificar si ya inició sesión hoy (evitar duplicados)
    const { data: loginToday } = await supabase
      .from('logins')
      .select('*')
      .eq('user_id', user.id)
      .eq('login_date', todayStr)
      .maybeSingle();

    if (loginToday) {
      // Ya había iniciado sesión hoy: solo devolvemos el estado actual
      return res.json({
        username: user.username,
        current_streak: streak?.current_streak ?? 1,
        max_streak: streak?.max_streak ?? 1,
        message: 'Ya existía un inicio de sesión hoy',
      });
    }

    // 4. Insertar el registro de login de hoy
    await supabase.from('logins').insert({ user_id: user.id, login_date: todayStr });

    // 5. Calcular la nueva racha
    let newCurrentStreak;
    if (streak && streak.last_login_date === yesterdayStr) {
      // Inició ayer también -> la racha continúa
      newCurrentStreak = streak.current_streak + 1;
    } else {
      // No inició ayer -> la racha se reinicia
      newCurrentStreak = 1;
    }

    const newMaxStreak = Math.max(newCurrentStreak, streak?.max_streak ?? 0);

    // 6. Guardar (upsert) el nuevo estado de la racha
    const { data: updatedStreak, error: upsertError } = await supabase
      .from('streaks')
      .upsert({
        user_id: user.id,
        current_streak: newCurrentStreak,
        max_streak: newMaxStreak,
        last_login_date: todayStr,
      })
      .select()
      .single();

    if (upsertError) throw upsertError;

    res.json({
      username: user.username,
      current_streak: updatedStreak.current_streak,
      max_streak: updatedStreak.max_streak,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// GET /api/streaks
// Devuelve la racha actual y máxima de TODOS los
// usuarios, para mostrarlas en el panel público.
// ============================================
app.get('/api/streaks', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('username, streaks(current_streak, max_streak, last_login_date)')
      .order('username');

    if (error) throw error;

    const formatted = data.map((u) => ({
      username: u.username,
      current_streak: u.streaks?.[0]?.current_streak ?? 0,
      max_streak: u.streaks?.[0]?.max_streak ?? 0,
      last_login_date: u.streaks?.[0]?.last_login_date ?? null,
    }));

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// GET /api/streaks/:username
// Racha de un solo usuario
// ============================================
app.get('/api/streaks/:username', async (req, res) => {
  try {
    const { username } = req.params;
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, username')
      .eq('username', username)
      .single();

    if (userError || !user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { data: streak } = await supabase
      .from('streaks')
      .select('*')
      .eq('user_id', user.id)
      .single();

    res.json({
      username: user.username,
      current_streak: streak?.current_streak ?? 0,
      max_streak: streak?.max_streak ?? 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => res.send('API de Racha de Login funcionando ✅'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));