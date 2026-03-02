import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import Badge from '../components/Badge';
import { Play, FileText, Send, Stethoscope, AlertCircle } from 'lucide-react';

const calculateRisk = (safeMRL, labMRL) => {
  const s = parseFloat(safeMRL), l = parseFloat(labMRL);
  if (l > s) return 'High';
  if (l === s) return 'Medium';
  return 'Safe';
};

const riskColors = { High: '#dc2626', Medium: '#d97706', Safe: '#059669' };

export default function VetDashboard() {
  const { currentUser, voiceMessages, animals, createPrescription, replyToVoiceMessage, fetchVoiceMessages, fetchUsers, users } = useAppContext();

  const [selectedMsg, setSelectedMsg] = useState(null);
  const [form, setForm] = useState({ animalId: '', medicalStoreId: '', medicine: '', dosage: '', duration: '', safeMRL: '', labMRL: '', withdrawalDays: '' });
  const [submitting, setSubmitting] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  // Vets can see all farmer messages (backend allows it)
  const myMessages = voiceMessages;
  const medicalStores = users.filter(u => u.role === 'medical');

  const farmerAnimals = selectedMsg
    ? animals.filter(a => a.farmerId?._id === selectedMsg.farmerId?._id || a.farmerId === selectedMsg.farmerId)
    : [];

  // Auto-select animal when a message is clicked if it has an associated animalId
  useEffect(() => {
    if (selectedMsg && selectedMsg.animalId) {
      setForm(prev => ({ ...prev, animalId: selectedMsg.animalId._id || selectedMsg.animalId }));
    } else {
      setForm(prev => ({ ...prev, animalId: '' }));
    }
    setReplyText('');
  }, [selectedMsg]);

  // Poll for new farmer messages while vet is logged in
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role !== 'vet') return;
    fetchVoiceMessages();
    fetchUsers();
    const t = setInterval(() => {
      fetchVoiceMessages();
      fetchUsers();
    }, 4000);
    return () => clearInterval(t);
  }, [currentUser, fetchVoiceMessages, fetchUsers]);

  const previewRisk = form.safeMRL && form.labMRL ? calculateRisk(form.safeMRL, form.labMRL) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMsg) return;
    const animal = animals.find(a => a._id === form.animalId);
    if (!animal) return alert('Select an animal');
    setSubmitting(true);
    try {
      await createPrescription({
        farmerId: selectedMsg.farmerId?._id || selectedMsg.farmerId,
        medicalStoreId: form.medicalStoreId,
        animal: animal.type,
        medicine: form.medicine,
        dosage: form.dosage,
        duration: form.duration,
        safeMRL: form.safeMRL,
        labMRL: form.labMRL,
        withdrawalDays: form.withdrawalDays,
      });
      alert('Prescription created and sent!');
      setSelectedMsg(null);
      setForm({ animalId: '', medicalStoreId: '', medicine: '', dosage: '', duration: '', safeMRL: '', labMRL: '', withdrawalDays: '' });
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async () => {
    if (!selectedMsg) return;
    if (!replyText.trim()) return alert('Type a reply first');
    setReplying(true);
    try {
      const updated = await replyToVoiceMessage({ messageId: selectedMsg._id, replyText });
      setSelectedMsg(updated);
      setReplyText('');
      alert('Reply sent to farmer!');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 relative overflow-hidden flex items-center justify-between">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-800">Veterinarian Dashboard</h1>
          <p className="text-slate-500 mt-1">Review farmer queries and prescribe medications.</p>
        </div>
        <Stethoscope className="w-10 h-10 text-blue-100 opacity-60" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Messages */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden" style={{ height: 'calc(100vh - 16rem)' }}>
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-lg font-semibold text-slate-800">Farmer Queries</h2>
            </div>
            <div className="overflow-y-auto h-[calc(100%-3.75rem)] p-3 space-y-3">
              {myMessages.length === 0 ? (
                <p className="text-center text-slate-400 mt-10">No messages yet.</p>
              ) : myMessages.map(msg => {
                const farmer = msg.farmerId;
                const isSelected = selectedMsg?._id === msg._id;
                return (
                  <div key={msg._id} onClick={() => setSelectedMsg(msg)}
                    className={`p-4 rounded-xl cursor-pointer transition-all border ${isSelected ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-400' : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-slate-800 text-sm">{farmer?.name || 'Farmer'}</span>
                      <Badge variant={msg.status}>{msg.status}</Badge>
                    </div>
                    <div className="flex gap-2 flex-wrap text-xs font-medium mt-1 mb-2">
                      {msg.animalId && (
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded border border-emerald-100 flex items-center gap-1">
                          🐾 {msg.animalId.type || 'Animal'}
                        </span>
                      )}
                      {msg.text && (
                        <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100 flex items-center gap-1">
                          <FileText className="w-3 h-3" /> Text
                        </span>
                      )}
                      {msg.audioPath && msg.audioPath !== '/dummy-audio.mp3' && (
                        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded flex items-center gap-1">
                          <Play className="w-3 h-3" /> Audio
                        </span>
                      )}
                    </div>
                    {msg.text && (
                      <p className="text-sm text-slate-600 line-clamp-2 italic">"{msg.text}"</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Prescription Form */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden" style={{ height: 'calc(100vh - 16rem)' }}>
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-slate-800">Create Prescription</h2>
            </div>
            <div className="overflow-y-auto h-[calc(100%-3.75rem)] p-6">
              {!selectedMsg ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <FileText className="w-16 h-16 mb-4 text-slate-200" />
                  <p className="text-lg font-medium">Select a patient message</p>
                  <p className="text-sm">Choose a farmer from the list on the left.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 mb-4">
                    <p className="text-xs font-medium text-blue-700 uppercase tracking-wider mb-1">Prescribing for</p>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-900 text-lg">{selectedMsg.farmerId?.name}</p>
                      {selectedMsg.animalId && (
                        <Badge variant="Medium">🐾 {selectedMsg.animalId.type}</Badge>
                      )}
                    </div>
                  </div>

                  {selectedMsg.text && (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-4">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Issue Description</p>
                      <p className="text-slate-800 text-sm whitespace-pre-wrap">{selectedMsg.text}</p>
                    </div>
                  )}

                  {/* Vet reply */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Reply to farmer</p>
                    {selectedMsg.vetReplyText ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-3">
                        <p className="text-xs font-semibold text-emerald-700 mb-1">Last reply</p>
                        <p className="text-sm text-slate-800 whitespace-pre-wrap">{selectedMsg.vetReplyText}</p>
                      </div>
                    ) : null}
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type guidance for the farmer..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[90px]"
                    />
                    <div className="flex justify-end mt-3">
                      <button
                        type="button"
                        onClick={handleReply}
                        disabled={replying}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-medium py-2.5 px-5 rounded-xl flex items-center gap-2 shadow-sm"
                      >
                        <Send className="w-4 h-4" /> {replying ? 'Sending...' : 'Send Reply'}
                      </button>
                    </div>
                  </div>

                  {selectedMsg.audioPath && selectedMsg.audioPath !== '/dummy-audio.mp3' && (
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><Play className="w-5 h-5 ml-1" /></div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">Voice Recording</p>
                        <p className="text-xs text-slate-500">0:34</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Animal *</label>
                      <select required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.animalId} onChange={e => setForm({...form, animalId: e.target.value})}>
                        <option value="">Choose...</option>
                        {farmerAnimals.map(a => <option key={a._id} value={a._id}>{a.type}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Medical Store *</label>
                      <select required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.medicalStoreId} onChange={e => setForm({...form, medicalStoreId: e.target.value})}>
                        <option value="">Choose store...</option>
                        {medicalStores.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {[['medicine','Medicine','Amoxicillin'],['dosage','Dosage','2 tabs daily']].map(([k, label, ph]) => (
                      <div key={k}>
                        <label className="block text-sm font-medium text-slate-700 mb-1">{label} *</label>
                        <input required type="text" placeholder={ph} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form[k]} onChange={e => setForm({...form, [k]: e.target.value})} />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    {[['duration','Duration','5 days'],['safeMRL','Safe MRL (µg/kg)','100'],['labMRL','Lab MRL (µg/kg)','150']].map(([k, label, ph]) => (
                      <div key={k}>
                        <label className="block text-sm font-medium text-slate-700 mb-1">{label} *</label>
                        <input required placeholder={ph} type={k === 'duration' ? 'text' : 'number'} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form[k]} onChange={e => setForm({...form, [k]: e.target.value})} />
                      </div>
                    ))}
                  </div>

                  {previewRisk && (
                    <div className={`p-3 rounded-lg border text-sm font-medium flex items-center gap-2`} style={{ background: `${riskColors[previewRisk]}15`, borderColor: `${riskColors[previewRisk]}40`, color: riskColors[previewRisk] }}>
                      <AlertCircle className="w-4 h-4" /> Auto-calculated Risk: <strong>{previewRisk}</strong>
                    </div>
                  )}

                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1"><AlertCircle className="w-4 h-4 text-amber-500" /> Withdrawal Period (days) *</label>
                    <input required type="number" placeholder="e.g. 7" className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.withdrawalDays} onChange={e => setForm({...form, withdrawalDays: e.target.value})} />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium py-2.5 px-6 rounded-xl flex items-center gap-2 shadow-sm">
                      <Send className="w-4 h-4" /> {submitting ? 'Sending...' : 'Send Prescription'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
