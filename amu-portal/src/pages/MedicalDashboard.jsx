import { useAppContext } from '../context/AppContext';
import Badge from '../components/Badge';
import { Package, CheckCircle, AlertTriangle, Pill, ClipboardList } from 'lucide-react';

export default function MedicalDashboard() {
  const { currentUser, prescriptions, inventory, dispensePrescription } = useAppContext();

  const myPrescriptions = prescriptions.filter(p =>
    p.medicalStoreId?._id === currentUser._id || p.medicalStoreId === currentUser._id
  );
  const myInventory = inventory.filter(i =>
    i.medicalStoreId?._id === currentUser._id || i.medicalStoreId === currentUser._id
  );

  const pending   = myPrescriptions.filter(p => p.status === 'SentToMedical');
  const dispensed = myPrescriptions.filter(p => p.status === 'Dispensed');

  const handleDispense = async (id) => {
    try {
      await dispensePrescription(id);
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 relative overflow-hidden flex items-center justify-between">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-slate-800">Medical Store Dashboard</h1>
          <p className="text-slate-500 mt-1">Dispense medications and manage inventory.</p>
        </div>
        <Package className="w-10 h-10 text-amber-100 opacity-60" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Inventory */}
        <div>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <Pill className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold text-slate-800">Inventory</h2>
            </div>
            <ul className="divide-y divide-slate-100 p-2">
              {myInventory.map(item => (
                <li key={item._id} className="p-3 flex items-center justify-between hover:bg-slate-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-slate-800">{item.medicine}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xl font-bold ${item.stock < 10 ? 'text-red-600' : 'text-slate-700'}`}>{item.stock}</span>
                    <p className="text-xs text-slate-400">In Stock</p>
                  </div>
                </li>
              ))}
              {myInventory.length === 0 && <li className="p-4 text-slate-400 text-sm text-center">No inventory.</li>}
            </ul>
          </div>
        </div>

        {/* Prescriptions */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-indigo-500" />
              <h2 className="text-lg font-semibold text-slate-800">Dispense Prescriptions</h2>
            </div>
            <div className="p-5 space-y-4">
              {pending.length === 0 && dispensed.length === 0 ? (
                <div className="text-center text-slate-400 py-10"><span className="text-3xl">📭</span><p className="mt-2">No prescriptions.</p></div>
              ) : (
                <>
                  {pending.length > 0 && (
                    <>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Dispense</p>
                      {pending.map(p => {
                        const farmer = p.farmerId;
                        const vet    = p.vetId;
                        return (
                          <div key={p._id} className="border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center gap-4 hover:border-blue-200 hover:shadow-sm transition-all">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="text-lg font-bold text-slate-900">{p.medicine}</h3>
                                <Badge variant={p.riskLevel}>{p.riskLevel} Risk</Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-slate-600 mb-3">
                                <p><span className="text-slate-400">Patient:</span> {farmer?.name} ({p.animal})</p>
                                <p><span className="text-slate-400">Dosage:</span> {p.dosage} × {p.duration}</p>
                                <p><span className="text-slate-400">Prescriber:</span> {vet?.name}</p>
                                <p><span className="text-slate-400">Date:</span> {new Date(p.createdAt).toLocaleDateString()}</p>
                              </div>
                              {p.riskLevel === 'High' && (
                                <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-lg border border-red-100 w-fit">
                                  <AlertTriangle className="w-3.5 h-3.5" /> Warn: {p.withdrawalDays}-day withdrawal required
                                </div>
                              )}
                            </div>
                            <div className="flex-shrink-0">
                              <button onClick={() => handleDispense(p._id)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-5 rounded-xl flex items-center gap-2 shadow-sm">
                                <CheckCircle className="w-4 h-4" /> Dispense
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}

                  {dispensed.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Recently Dispensed</p>
                      <div className="space-y-2 opacity-75">
                        {dispensed.slice(0,3).map(p => (
                          <div key={p._id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
                            <p className="font-semibold text-slate-700 text-sm">{p.medicine} <span className="font-normal text-slate-500">for {p.animal}</span></p>
                            <Badge variant="Dispensed">Dispensed</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
