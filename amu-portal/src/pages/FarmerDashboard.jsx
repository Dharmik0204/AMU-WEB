import { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import Badge from '../components/Badge';
import { Mic, Square, Play, Trash2, Send, Clock, Pill, AlertTriangle, FileText, Plus } from 'lucide-react';

function CountdownTimer({ createdAt, durationDays }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const start = new Date(createdAt);
      const end = new Date(start.getTime() + durationDays * 24 * 60 * 60 * 1000);
      const diff = end - new Date();
      if (diff <= 0) return 'Cleared ✓';
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      return `${days}d ${hours}h remaining`;
    };
    setTimeLeft(calculateTimeLeft());
    const t = setInterval(() => setTimeLeft(calculateTimeLeft()), 60000);
    return () => clearInterval(t);
  }, [createdAt, durationDays]);

  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.875rem', fontWeight: 500, color: '#475569' }}>
      <Clock style={{ width: 14, height: 14, color: '#94a3b8' }} /> {timeLeft}
    </span>
  );
}

export default function FarmerDashboard() {
  const { currentUser, animals, prescriptions, voiceMessages, addVoiceMessage, addVoiceMessageWithAudio, fetchVoiceMessages, addAnimal } = useAppContext();

  const [recording,  setRecording]  = useState(false);
  const [audioUrl,   setAudioUrl]   = useState(null);
  const [audioBlob,  setAudioBlob]  = useState(null);
  const [textMsg,    setTextMsg]    = useState('');
  const [selectedAnimalId, setSelectedAnimalId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const mediaRecorderRef  = useRef(null);
  const audioChunksRef    = useRef([]);

  const [newAnimal, setNewAnimal] = useState({ type: '', age: '' });
  const [addingAnimal, setAddingAnimal] = useState(false);

  const myAnimals       = animals.filter(a => a.farmerId?._id === currentUser._id || a.farmerId === currentUser._id);
  const myPrescriptions = prescriptions.filter(p => p.farmerId?._id === currentUser._id || p.farmerId === currentUser._id);
  const myMessages      = voiceMessages.filter(m => m.farmerId?._id === currentUser._id || m.farmerId === currentUser._id);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role !== 'farmer') return;
    fetchVoiceMessages();
    const t = setInterval(() => fetchVoiceMessages(), 6000);
    return () => clearInterval(t);
  }, [currentUser, fetchVoiceMessages]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = e => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
      };
      mediaRecorderRef.current.start();
      setRecording(true);
    } catch {
      setAudioBlob(null);
      setAudioUrl('/dummy-audio.mp3');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
    }
    setRecording(false);
  };

  const submitVoice = async () => {
    if (!selectedAnimalId) {
      alert('Please select an animal.');
      return;
    }
    if (!textMsg.trim() && !audioUrl) {
      alert('Please provide either a text message or a voice recording.');
      return;
    }

    setSubmitting(true);
    try {
      if (audioBlob) {
        await addVoiceMessageWithAudio({
          audioBlob,
          text: textMsg,
          animalId: selectedAnimalId
        });
      } else {
        await addVoiceMessage({
          audioPath: '',
          text: textMsg,
          animalId: selectedAnimalId
        });
      }
      setAudioUrl(null);
      setAudioBlob(null);
      setTextMsg('');
      setSelectedAnimalId('');
      alert('Message sent to Vet!');
      fetchVoiceMessages();
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAnimal = async (e) => {
    e.preventDefault();
    if (!newAnimal.type || !newAnimal.age) return;
    setAddingAnimal(true);
    try {
      await addAnimal({ type: newAnimal.type, age: newAnimal.age });
      setNewAnimal({ type: '', age: '' });
      alert('Animal added successfully!');
    } catch (err) {
      alert('Failed to add animal: ' + err.message);
    } finally {
      setAddingAnimal(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-800">Welcome, {currentUser.name}</h1>
          <p className="text-slate-500 mt-1">Manage your farm and consult with veterinarians.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          {/* Animals */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-semibold text-slate-800">My Farm Animals</h2>
            </div>
            <ul className="divide-y divide-slate-100 p-2 max-h-64 overflow-y-auto">
              {myAnimals.length === 0 ? (
                <li className="p-4 text-slate-400 text-sm text-center">No animals yet.</li>
              ) : myAnimals.map(a => (
                <li key={a._id} className="p-3 flex items-center justify-between hover:bg-slate-50 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-800">{a.type}</p>
                    <p className="text-sm text-slate-500">{a.age} years old</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border border-emerald-200">
                    {a.type.charAt(0)}
                  </div>
                </li>
              ))}
            </ul>
            <div className="p-4 border-t border-slate-100 bg-slate-50/30">
              <form onSubmit={handleAddAnimal} className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Type (Cow, etc.)" 
                  className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newAnimal.type}
                  onChange={e => setNewAnimal({...newAnimal, type: e.target.value})}
                  required 
                />
                <input 
                  type="number" 
                  placeholder="Age" 
                  className="w-1/4 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newAnimal.age}
                  onChange={e => setNewAnimal({...newAnimal, age: e.target.value})}
                  required 
                />
                <button type="submit" disabled={addingAnimal} className="w-1/4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center font-medium disabled:opacity-60 transition-colors">
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Voice */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-semibold text-slate-800">Consult Vet</h2>
            </div>
            <div className="p-5 flex flex-col space-y-4">
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Animal *</label>
                <select 
                  value={selectedAnimalId} 
                  onChange={(e) => setSelectedAnimalId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose an animal...</option>
                  {myAnimals.map(a => <option key={a._id} value={a._id}>{a.type} ({a.age} y/o)</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Text Message (Optional)</label>
                <div className="relative">
                  <textarea 
                    value={textMsg}
                    onChange={(e) => setTextMsg(e.target.value)}
                    placeholder="Describe the issue..." 
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                  />
                  <FileText className="absolute right-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Voice Message (Optional)</label>
                {!audioUrl ? (
                  <button
                    onClick={recording ? stopRecording : startRecording}
                    className={`w-full py-2.5 px-4 rounded-xl flex items-center justify-center font-medium transition-all ${recording
                      ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse'
                      : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {recording
                      ? <><Square className="w-5 h-5 mr-2" fill="currentColor" /> Stop Recording</>
                      : <><Mic className="w-5 h-5 mr-2" /> Start Recording</>}
                  </button>
                ) : (
                  <div className="w-full space-y-3">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <Play className="w-4 h-4" /> Audio ready
                      </span>
                      {audioUrl && (
                        <audio src={audioUrl} controls className="h-8" />
                      )}
                      <button onClick={() => { setAudioUrl(null); setAudioBlob(null); }} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button onClick={submitVoice} disabled={submitting} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center font-medium gap-2 disabled:opacity-60 shadow-sm">
                  <Send className="w-5 h-5" /> {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </div>
          </div>

          {/* My Queries & Vet Replies */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-semibold text-slate-800">My Queries</h2>
            </div>
            <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
              {myMessages.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-6">No messages sent yet.</p>
              ) : myMessages.map(m => (
                <div key={m._id} className="border border-slate-200 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-semibold text-slate-800">
                        {m.animalId?.type ? `🐾 ${m.animalId.type}` : '🐾 Animal'}
                        <span className="text-slate-400 font-normal"> • {new Date(m.createdAt).toLocaleString()}</span>
                      </p>
                      {m.text ? <p className="text-slate-700 mt-2 whitespace-pre-wrap">"{m.text}"</p> : null}
                    </div>
                    <Badge variant={m.status}>{m.status}</Badge>
                  </div>

                  {m.vetReplyText ? (
                    <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-emerald-700 mb-1">Vet reply</p>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">{m.vetReplyText}</p>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400">Waiting for vet reply…</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Prescriptions */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <Pill className="w-5 h-5 text-indigo-500" />
              <h2 className="text-lg font-semibold text-slate-800">My Prescriptions</h2>
            </div>
            <div className="p-5 space-y-4">
              {myPrescriptions.length === 0 ? (
                <div className="text-center text-slate-400 py-10"><span className="text-4xl">📭</span><p className="mt-2">No active prescriptions.</p></div>
              ) : myPrescriptions.map(p => (
                <div key={p._id} className="border border-slate-200 rounded-xl p-5 hover:border-slate-300 hover:shadow-sm transition-all">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{p.medicine}</h3>
                      <Badge variant={p.riskLevel}>{p.riskLevel} Risk</Badge>
                    </div>
                    <Badge variant={p.status}>{p.status}</Badge>
                  </div>
                  <p className="text-sm text-slate-500 mb-3">For {p.animal} • {p.dosage} × {p.duration}</p>
                  <div className="bg-slate-50 rounded-lg p-3 flex flex-wrap gap-4 text-sm border border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <span className="font-medium">Withdrawal: {p.withdrawalDays} days</span>
                    </div>
                    <div className="w-px h-4 bg-slate-300"></div>
                    <CountdownTimer createdAt={p.createdAt} durationDays={p.withdrawalDays} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
