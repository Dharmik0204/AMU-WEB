import { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, PointElement, LineElement } from 'chart.js';
import { Pie, Bar, Line } from 'react-chartjs-2';
import { Shield, TrendingUp, Users, Activity, ClipboardList, AlertTriangle } from 'lucide-react';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, PointElement, LineElement);

export default function AdminDashboard() {
  const { users, prescriptions } = useAppContext();

  // Compute stats
  const roleDistribution = useMemo(() => {
    const data = { farmer: 0, vet: 0, medical: 0, admin: 0 };
    users.forEach(u => {
      if (u.role && Object.prototype.hasOwnProperty.call(data, u.role)) {
        data[u.role] += 1;
      }
    });
    return data;
  }, [users]);

  const riskDistribution = useMemo(() => {
    const data = { High: 0, Medium: 0, Safe: 0 };
    prescriptions.forEach(p => {
      if (p.riskLevel && Object.prototype.hasOwnProperty.call(data, p.riskLevel)) {
        data[p.riskLevel] += 1;
      }
    });
    return data;
  }, [prescriptions]);

  const statusDistribution = useMemo(() => {
    const data = { Pending: 0, SentToMedical: 0, Dispensed: 0, Cleared: 0 };
    prescriptions.forEach(p => {
      if (p.status && Object.prototype.hasOwnProperty.call(data, p.status)) {
        data[p.status] += 1;
      }
    });
    return data;
  }, [prescriptions]);

  const summaryStats = useMemo(() => {
    const totalUsers = users.length;
    const totalPrescriptions = prescriptions.length;
    const highRisk = prescriptions.filter(p => p.riskLevel === 'High').length;
    const activeFarms = roleDistribution.farmer;
    return { totalUsers, totalPrescriptions, highRisk, activeFarms };
  }, [users, prescriptions, roleDistribution]);

  // Chart configurations
  const roleChartData = {
    labels: ['Farmers', 'Vets', 'Medical Stores', 'Admins'],
    datasets: [{
      data: [roleDistribution.farmer, roleDistribution.vet, roleDistribution.medical, roleDistribution.admin],
      backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const riskChartData = {
    labels: ['High Risk', 'Medium Risk', 'Safe'],
    datasets: [{
      data: [riskDistribution.High, riskDistribution.Medium, riskDistribution.Safe],
      backgroundColor: ['#ef4444', '#f59e0b', '#10b981'],
      borderWidth: 0,
    }]
  };

  const statusChartData = {
    labels: ['Pending', 'Sent to Medical', 'Dispensed', 'Cleared'],
    datasets: [{
      label: 'Prescriptions',
      data: [statusDistribution.Pending, statusDistribution.SentToMedical, statusDistribution.Dispensed, statusDistribution.Cleared],
      backgroundColor: '#3b82f6',
      borderRadius: 6,
    }]
  };

  // Daily prescriptions by day-of-week derived from real data
  const dailyChartData = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    prescriptions.forEach(p => {
      if (!p.createdAt) return;
      const d = new Date(p.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const dow = d.getDay(); // 0 (Sun) - 6 (Sat)
      const idx = dow === 0 ? 6 : dow - 1; // map to Mon=0 ... Sun=6
      counts[idx] += 1;
    });
    return {
      labels,
      datasets: [{
        label: 'Prescriptions Issued',
        data: counts,
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.2)',
        tension: 0.4,
        fill: true
      }]
    };
  }, [prescriptions]);

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } } }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-purple-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2"></div>
         <div className="relative z-10">
           <h1 className="text-2xl font-bold text-slate-800">Admin Analytics Dashboard</h1>
           <p className="text-slate-500 mt-1">System-wide monitoring of Antimicrobial Use (AMU) and user activity.</p>
         </div>
         <Shield className="w-12 h-12 text-purple-100 opacity-80 mt-4 md:mt-0" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: 'Total Users', value: summaryStats.totalUsers, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
          { title: 'Total Prescriptions', value: summaryStats.totalPrescriptions, icon: ClipboardList, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { title: 'High Risk Alerts', value: summaryStats.highRisk, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { title: 'Active Farms', value: summaryStats.activeFarms, icon: Activity, color: 'text-purple-600', bg: 'bg-purple-50' }
        ].map((stat, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex items-center">
             <div className={`p-4 rounded-xl ${stat.bg} mr-4`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
             </div>
             <div>
                <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{stat.value}</h3>
             </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Risk Distribution Pie Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800">MRL Risk Distribution</h2>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <div className="h-64 relative">
            <Pie data={riskChartData} options={{ ...commonOptions, cutout: '60%' }} />
          </div>
        </div>

        {/* Prescription Status Bar Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
           <h2 className="text-lg font-bold text-slate-800 mb-4">Prescription Pipeline Status</h2>
           <div className="h-64">
             <Bar data={statusChartData} options={{ ...commonOptions, plugins: { legend: { display: false } } }} />
           </div>
        </div>

        {/* Users by Role Pie Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
           <h2 className="text-lg font-bold text-slate-800 mb-4">Users by Role</h2>
           <div className="h-64">
             <Pie data={roleChartData} options={commonOptions} />
           </div>
        </div>

        {/* Daily Prescriptions Line Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
           <h2 className="text-lg font-bold text-slate-800 mb-4">Daily Prescriptions Issued</h2>
           <div className="h-64">
             <Line data={dailyChartData} options={{ ...commonOptions, plugins: { legend: { display: false } } }} />
           </div>
        </div>

      </div>
    </div>
  );
}
