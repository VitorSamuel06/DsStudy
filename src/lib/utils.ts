import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseDate(date: string | null | undefined): Date | null {
  if (!date) return null;
  const clean = date.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return new Date(`${clean}T00:00:00`);
  }

  const slashMatch = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (slashMatch) {
    const [, day, month, year] = slashMatch;
    return new Date(`${year}-${month}-${day}T00:00:00`);
  }

  const direct = new Date(clean);
  if (!Number.isNaN(direct.getTime())) return direct;

  const normalized = clean.replace(/\//g, '-');
  const fallback = new Date(normalized);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function formatDate(date: string | null): string {
  if (!date) return '—';
  const d = parseDate(date);
  if (!d) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Ensure date is in YYYY-MM-DD format
export function normalizeDate(date: string | null | undefined): string {
  if (!date) return '';
  const d = parseDate(date);
  if (!d) return '';
  return d.toISOString().split('T')[0];
}

export function formatDateTime(date: string | null): string {
  if (!date) return '—';
  const d = parseDate(date);
  if (!d) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function getDaysUntil(date: string): number | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = parseDate(date);
  if (!target) return null;
  target.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  return Number.isNaN(diff) ? null : diff;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function priorityLabel(priority: string): string {
  const map: Record<string, string> = { high: 'Alta', medium: 'Média', low: 'Baixa' };
  return map[priority] || priority;
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: 'Pendente',
    in_progress: 'Em Andamento',
    completed: 'Concluída',
    scheduled: 'Agendada',
    realized: 'Realizada',
  };
  return map[status] || status;
}

export function periodLabel(period: string): string {
  const map: Record<string, string> = { weekly: 'Semanal', monthly: 'Mensal', semester: 'Semestral' };
  return map[period] || period;
}

export function goalTypeLabel(type: string): string {
  const map: Record<string, string> = { time: 'Tempo', tasks: 'Tarefas', subject: 'Matéria', exam: 'Prova' };
  return map[type] || type;
}

// Return a muted/desaturated hex color based on input hex.
export function mutedHex(hex: string, satFactor = 0.55, lightDelta = 6): string {
  if (!hex) return '#9ca3af';
  // normalize #abc -> #aabbcc
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hslH = 0;
  let hslS = 0;
  let hslL = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    hslS = hslL > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: hslH = (g - b) / d + (g < b ? 6 : 0); break;
      case g: hslH = (b - r) / d + 2; break;
      case b: hslH = (r - g) / d + 4; break;
    }
    hslH /= 6;
  }

  // apply saturation factor and lighten slightly
  hslS = Math.max(0, Math.min(1, hslS * satFactor));
  hslL = Math.max(0, Math.min(1, hslL + lightDelta / 100));

  // convert back to rgb
  let r2: number, g2: number, b2: number;
  if (hslS === 0) {
    r2 = g2 = b2 = hslL;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = hslL < 0.5 ? hslL * (1 + hslS) : hslL + hslS - hslL * hslS;
    const p = 2 * hslL - q;
    r2 = hue2rgb(p, q, hslH + 1 / 3);
    g2 = hue2rgb(p, q, hslH);
    b2 = hue2rgb(p, q, hslH - 1 / 3);
  }

  const toHex = (v: number) => {
    const val = Math.round(v * 255);
    return (val < 16 ? '0' : '') + val.toString(16);
  };

  return `#${toHex(r2)}${toHex(g2)}${toHex(b2)}`;
}
