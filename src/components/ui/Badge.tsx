import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md';
  className?: string;
}

export default function Badge({ children, variant = 'default', size = 'sm', className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center font-medium rounded-full',
      size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1',
      variant === 'default' && 'bg-gray-100 text-gray-700',
      variant === 'success' && 'bg-emerald-100 text-emerald-700',
      variant === 'warning' && 'bg-amber-100 text-amber-700',
      variant === 'danger' && 'bg-red-100 text-red-700',
      variant === 'info' && 'bg-indigo-100 text-indigo-700',
      variant === 'outline' && 'border border-gray-300 text-gray-600 bg-transparent',
      className,
    )}>
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, { label: string; variant: 'danger' | 'warning' | 'success' }> = {
    high: { label: 'Alta', variant: 'danger' },
    medium: { label: 'Média', variant: 'warning' },
    low: { label: 'Baixa', variant: 'success' },
  };
  const { label, variant } = map[priority] || { label: priority, variant: 'success' };
  return <Badge variant={variant}>{label}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: 'danger' | 'warning' | 'info' | 'success' | 'default' }> = {
    pending: { label: 'Pendente', variant: 'warning' },
    in_progress: { label: 'Em Andamento', variant: 'info' },
    completed: { label: 'Concluída', variant: 'success' },
    scheduled: { label: 'Agendada', variant: 'info' },
    realized: { label: 'Realizada', variant: 'success' },
  };
  const { label, variant } = map[status] || { label: status, variant: 'default' };
  return <Badge variant={variant}>{label}</Badge>;
}
