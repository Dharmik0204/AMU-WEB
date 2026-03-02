import { createContext, useState, useContext, useEffect, useCallback } from 'react';

const AppContext = createContext();
export const useAppContext = () => useContext(AppContext);

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getToken() { return localStorage.getItem('amu_token'); }
function saveToken(t) { localStorage.setItem('amu_token', t); }
function clearToken() { localStorage.removeItem('amu_token'); }

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` };
}

function normalizeUser(user) {
  if (!user) return null;
  const id = user._id || user.id;
  return { ...user, _id: id, id };
}

export const AppProvider = ({ children }) => {
  const [currentUser,   setCurrentUser]   = useState(null);
  const [animals,       setAnimals]       = useState([]);
  const [voiceMessages, setVoiceMessages] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [inventory,     setInventory]     = useState([]);
  const [users,         setUsers]         = useState([]);
  const [loading,       setLoading]       = useState(true);

  // ── Restore session on mount ──
  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    fetch(`${API}/api/auth/me`, { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(user => { if (user) setCurrentUser(normalizeUser(user)); })
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  // ── Fetch data when user is set ──
  const fetchAll = useCallback(async () => {
    if (!currentUser) return;
    try {
      const [a, vm, px, inv, usrs] = await Promise.all([
        fetch(`${API}/api/data/animals`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API}/api/data/voice-messages`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API}/api/data/prescriptions`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API}/api/data/inventory`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API}/api/data/users`, { headers: authHeaders() }).then(r => r.json()),
      ]);
      setAnimals(Array.isArray(a) ? a : []);
      setVoiceMessages(Array.isArray(vm) ? vm : []);
      setPrescriptions(Array.isArray(px) ? px : []);
      setInventory(Array.isArray(inv) ? inv : []);
      setUsers(Array.isArray(usrs) ? usrs : []);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  }, [currentUser]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const fetchVoiceMessages = useCallback(async () => {
    if (!currentUser) return;
    try {
      const vm = await fetch(`${API}/api/data/voice-messages`, { headers: authHeaders() })
        .then(r => r.json());
      setVoiceMessages(Array.isArray(vm) ? vm : []);
    } catch (err) {
      console.error('Failed to load voice messages:', err);
    }
  }, [currentUser]);

  const fetchUsers = useCallback(async () => {
    if (!currentUser) return;
    try {
      const usrs = await fetch(`${API}/api/data/users`, { headers: authHeaders() })
        .then(r => r.json());
      setUsers(Array.isArray(usrs) ? usrs : []);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }, [currentUser]);

  // ── AUTH ──
  const login = async (email, password) => {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    saveToken(data.token);
    const user = normalizeUser(data.user);
    setCurrentUser(user);
    return user;
  };

  const logout = () => {
    clearToken();
    setCurrentUser(null);
    setAnimals([]); setVoiceMessages([]); setPrescriptions([]); setInventory([]); setUsers([]);
  };

  // ── ANIMALS ──
  const addAnimal = async ({ type, age }) => {
    const res = await fetch(`${API}/api/data/animals`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ type, age })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setAnimals(prev => [...prev, data]);
    return data;
  };

  // ── VOICE MESSAGES ──
  const addVoiceMessage = async ({ audioPath = '/dummy-audio.mp3', text, animalId }) => {
    const res = await fetch(`${API}/api/data/voice-messages`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ audioPath, text, animalId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setVoiceMessages(prev => [data, ...prev]);
    return data;
  };

  const addVoiceMessageWithAudio = async ({ audioBlob, text, animalId }) => {
    const form = new FormData();
    if (audioBlob) {
      form.append('audio', audioBlob, 'voice.webm');
    }
    if (text) form.append('text', text);
    form.append('animalId', animalId);

    const res = await fetch(`${API}/api/data/voice-messages/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setVoiceMessages(prev => [data, ...prev]);
    return data;
  };

  const replyToVoiceMessage = async ({ messageId, replyText }) => {
    const res = await fetch(`${API}/api/data/voice-messages/${messageId}/reply`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ replyText })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setVoiceMessages(prev => prev.map(m => m._id === data._id ? data : m));
    return data;
  };

  // ── PRESCRIPTIONS ──
  const createPrescription = async (payload) => {
    const res = await fetch(`${API}/api/data/prescriptions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setPrescriptions(prev => [data, ...prev]);
    return data;
  };

  const dispensePrescription = async (prescriptionId) => {
    const res = await fetch(`${API}/api/data/prescriptions/${prescriptionId}/dispense`, {
      method: 'PATCH',
      headers: authHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setPrescriptions(prev => prev.map(p => p._id === prescriptionId ? data : p));
    // Refresh inventory
    fetch(`${API}/api/data/inventory`, { headers: authHeaders() })
      .then(r => r.json()).then(inv => setInventory(Array.isArray(inv) ? inv : []));
    return data;
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '4px solid #e2e8f0', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#64748b', fontWeight: 500 }}>Loading AgriHealth Portal...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{
      currentUser, animals, voiceMessages, prescriptions, inventory, users,
      login, logout, addVoiceMessage, addVoiceMessageWithAudio, replyToVoiceMessage,
      createPrescription, dispensePrescription,
      fetchAll, fetchVoiceMessages, fetchUsers, addAnimal
    }}>
      {children}
    </AppContext.Provider>
  );
};
