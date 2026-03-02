import { useAppContext } from '../context/AppContext';
import { LogOut, User, Activity, LayoutDashboard, Stethoscope, Store, Shield } from 'lucide-react';

export function cn(...inputs) {
  return inputs.filter(Boolean).join(' ');
}

const roleColors = {
  farmer: 'bg-emerald-50 text-emerald-700',
  vet: 'bg-blue-50 text-blue-700',
  medical: 'bg-amber-50 text-amber-700',
  admin: 'bg-purple-50 text-purple-700'
};

const roleIcons = {
  farmer: LayoutDashboard,
  vet: Stethoscope,
  medical: Store,
  admin: Shield
};

const roleLabels = {
  farmer: 'Farmer',
  vet: 'Veterinarian',
  medical: 'Medical Store',
  admin: 'Administrator'
};

function Layout({ children }) {
  const { currentUser, logout } = useAppContext();

  if (!currentUser) return null;

  const RoleIcon = roleIcons[currentUser.role] || User;

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm" style={{display: 'flex', flexDirection: 'column', minWidth: '256px'}}>
        <div className="h-16 flex items-center px-6 border-b border-slate-200 gap-2">
          <Activity className="h-6 w-6 text-emerald-600" />
          <span className="font-bold text-xl text-slate-800 tracking-tight">AgriHealth</span>
        </div>

        <div className="p-4 flex-1">
          <div className="rounded-xl overflow-hidden border border-slate-100 bg-slate-50 p-3 mb-4">
            <div className={cn("flex items-center p-2 rounded-lg gap-3", roleColors[currentUser.role])}>
              <div className="flex-shrink-0">
                <RoleIcon className="h-5 w-5" />
              </div>
              <div className="truncate">
                <p className="text-sm font-semibold truncate">{currentUser.name}</p>
                <p className="text-xs opacity-70">{roleLabels[currentUser.role]}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl shadow-sm hover:bg-slate-50 transition-colors gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;
