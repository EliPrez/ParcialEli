import { useEffect, useState } from 'react';

// URL del backend publicado en Render/Railway.
// En Vercel se configura como variable de entorno VITE_API_URL.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function App() {
  const [streaks, setStreaks] = useState([]);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStreaks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/streaks`);
      const data = await res.json();
      setStreaks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStreaks();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username) return;
    await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    setUsername('');
    fetchStreaks();
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>🔥 Panel de Rachas de Login</h1>

      <form onSubmit={handleLogin} style={styles.form}>
        <input
          type="text"
          placeholder="usuario (ej. juan.perez)"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={styles.input}
        />
        <button type="submit" style={styles.button}>
          Simular inicio de sesión
        </button>
      </form>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Usuario</th>
              <th style={styles.th}>Racha actual</th>
              <th style={styles.th}>Racha máxima</th>
              <th style={styles.th}>Último login</th>
            </tr>
          </thead>
          <tbody>
            {streaks.map((s) => (
              <tr key={s.username}>
                <td style={styles.td}>{s.username}</td>
                <td style={styles.td}>{s.current_streak} 🔥</td>
                <td style={styles.td}>{s.max_streak} 🏆</td>
                <td style={styles.td}>{s.last_login_date ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const styles = {
  page: { fontFamily: 'sans-serif', maxWidth: 700, margin: '40px auto', padding: 20 },
  title: { textAlign: 'center' },
  form: { display: 'flex', gap: 10, marginBottom: 20, justifyContent: 'center' },
  input: { padding: 8, flex: 1, maxWidth: 250 },
  button: { padding: '8px 16px', cursor: 'pointer' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { borderBottom: '2px solid #333', padding: 8, textAlign: 'left' },
  td: { borderBottom: '1px solid #ccc', padding: 8 },
};
