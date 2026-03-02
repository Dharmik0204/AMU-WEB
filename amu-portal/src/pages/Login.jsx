import { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Activity, Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const inputStyle = {
  width: '100%',
  padding: '0.75rem 1rem',
  borderRadius: '0.625rem',
  border: '1.5px solid #e2e8f0',
  fontSize: '0.9375rem',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s',
  fontFamily: 'inherit'
};

export default function Login() {
  const { login } = useAppContext();

  const [tab, setTab] = useState('login'); // 'login' | 'register'

  // Login state
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
  const [regData, setRegData] = useState({ name: '', email: '', password: '', role: '', region: '' });
  const [showRegPass, setShowRegPass] = useState(false);
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  // ─── Login ───
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await login(loginData.email, loginData.password);
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  // ─── Register ───
  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!regData.role) { setRegError('Please select a role'); return; }
    setRegLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      // Auto login after register
      await login(regData.email, regData.password);
    } catch (err) {
      setRegError(err.message);
    } finally {
      setRegLoading(false);
    }
  };

  const container = {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'linear-gradient(135deg, #ecfdf5 0%, #f0f9ff 50%, #faf5ff 100%)',
    padding: '2rem',
    fontFamily: "'Inter', system-ui, sans-serif"
  };

  const card = {
    background: 'white',
    borderRadius: '1.25rem',
    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)',
    padding: '2rem',
    width: '100%',
    maxWidth: '420px',
    border: '1px solid #e2e8f0'
  };

  return (
    <div style={container}>
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ width: 64, height: 64, background: '#059669', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', boxShadow: '0 10px 25px rgba(5,150,105,0.3)' }}>
          <Activity style={{ color: 'white', width: 36, height: 36 }} />
        </div>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>AgriHealth Portal</h1>
        <p style={{ color: '#64748b', margin: 0, fontSize: '0.9375rem' }}>Digital Farm Monitoring — AMU &amp; AMR</p>
      </div>

      <div style={card}>
        {/* Tabs */}
        <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '0.75rem', padding: '0.25rem', marginBottom: '1.5rem' }}>
          {['login', 'register'].map(t => (
            <button key={t} onClick={() => { setTab(t); setLoginError(''); setRegError(''); }}
              style={{ flex: 1, padding: '0.625rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', transition: 'all 0.15s',
                background: tab === t ? 'white' : 'transparent',
                color: tab === t ? '#0f172a' : '#64748b',
                boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                fontFamily: 'inherit'
              }}>
              {t === 'login' ? '🔐 Login' : '📝 Register'}
            </button>
          ))}
        </div>

        {/* ─── LOGIN FORM ─── */}
        {tab === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
              <input type="email" required placeholder="you@example.com"
                value={loginData.email} onChange={e => setLoginData({ ...loginData, email: e.target.value })}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input type={showLoginPass ? 'text' : 'password'} required placeholder="••••••••"
                  value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                  style={{ ...inputStyle, paddingRight: '3rem' }}
                  onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                <button type="button" onClick={() => setShowLoginPass(!showLoginPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}>
                  {showLoginPass ? <EyeOff style={{ width: 18, height: 18 }} /> : <Eye style={{ width: 18, height: 18 }} />}
                </button>
              </div>
            </div>

            {loginError && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '0.5rem', padding: '0.625rem 1rem', fontSize: '0.875rem' }}>{loginError}</div>}

            <button type="submit" disabled={loginLoading}
              style={{ padding: '0.875rem', borderRadius: '0.75rem', border: 'none', background: loginLoading ? '#6ee7b7' : '#059669', color: 'white', fontWeight: 700, fontSize: '1rem', cursor: loginLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit' }}>
              {loginLoading ? 'Signing in...' : <><LogIn style={{ width: 18, height: 18 }} /> Sign In</>}
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
              Don't have an account? <button type="button" onClick={() => setTab('register')} style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Register here</button>
            </p>
          </form>
        )}

        {/* ─── REGISTER FORM ─── */}
        {tab === 'register' && (
          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Full Name</label>
              <input type="text" required placeholder="e.g. Ramesh Yadav"
                value={regData.name} onChange={e => setRegData({ ...regData, name: e.target.value })}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
              <input type="email" required placeholder="you@example.com"
                value={regData.email} onChange={e => setRegData({ ...regData, email: e.target.value })}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input type={showRegPass ? 'text' : 'password'} required placeholder="Min 6 characters"
                  value={regData.password} onChange={e => setRegData({ ...regData, password: e.target.value })}
                  style={{ ...inputStyle, paddingRight: '3rem' }}
                  onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
                <button type="button" onClick={() => setShowRegPass(!showRegPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}>
                  {showRegPass ? <EyeOff style={{ width: 18, height: 18 }} /> : <Eye style={{ width: 18, height: 18 }} />}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Role</label>
              <select required value={regData.role} onChange={e => setRegData({ ...regData, role: e.target.value })}
                style={{ ...inputStyle, background: 'white' }}>
                <option value="">Select your role...</option>
                <option value="farmer">🌾 Farmer</option>
                <option value="vet">🩺 Veterinarian</option>
                <option value="medical">🏥 Medical Store</option>
                <option value="admin">🛡️ Admin</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: 6 }}>Region <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
              <input type="text" placeholder="e.g. Central, North..."
                value={regData.region} onChange={e => setRegData({ ...regData, region: e.target.value })}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#059669'} onBlur={e => e.target.style.borderColor = '#e2e8f0'} />
            </div>

            {regError && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '0.5rem', padding: '0.625rem 1rem', fontSize: '0.875rem' }}>{regError}</div>}

            <button type="submit" disabled={regLoading}
              style={{ padding: '0.875rem', borderRadius: '0.75rem', border: 'none', background: regLoading ? '#a7f3d0' : '#059669', color: 'white', fontWeight: 700, fontSize: '1rem', cursor: regLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit' }}>
              {regLoading ? 'Creating account...' : <><UserPlus style={{ width: 18, height: 18 }} /> Create Account</>}
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
              Already have an account? <button type="button" onClick={() => setTab('login')} style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Sign in</button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
