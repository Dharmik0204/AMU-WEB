import { cn } from './Layout';

const riskStyles = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Safe: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-slate-50 text-slate-700 border-slate-200',
  SentToMedical: 'bg-blue-50 text-blue-700 border-blue-200',
  Dispensed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function Badge({ children, variant = "Pending", className }) {
  const style = riskStyles[variant] || riskStyles.Pending;
  
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border", style, className)}>
      {children}
    </span>
  );
}
