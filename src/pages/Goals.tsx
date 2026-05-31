import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Goal, GoalType, GoalPeriod } from '@/types';
import { formatDate, goalTypeLabel, periodLabel } from '@/lib/utils';
import { Plus, Edit2, Trash2, Target, CheckCircle, Trophy, TrendingUp, Clock, CheckSquare, BookOpen, FileText } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function Goals() {
  const { goals, subjects, addGoal, updateGoal, deleteGoal } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = goals
    .filter(g => filter === 'all' || (filter === 'active' ? !g.completed : g.completed))
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.created_at.localeCompare(a.created_at);
    });

  const active = goals.filter(g => !g.completed).length;
  const completed = goals.filter(g => g.completed).length;
  const totalProgress = goals.length > 0
    ? goals.reduce((sum, g) => sum + Math.min((g.current / g.target) * 100, 100), 0) / goals.length
    : 0;

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await deleteGoal(deleteId);
    setDeleting(false);
    setDeleteId(null);
  };

  const getSubject = (id: string | null) => subjects.find(s => s.id === id);

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Metas</h1>
          <p className="text-gray-500 text-sm mt-0.5">{active} ativas · {completed} concluídas</p>
        </div>
        <button
          onClick={() => { setEditGoal(null); setModalOpen(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Nova Meta
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl p-4 text-white shadow-lg shadow-indigo-200">
          <Target className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-2xl font-bold">{active}</p>
          <p className="text-xs text-indigo-100">Metas Ativas</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white shadow-lg shadow-emerald-200">
          <Trophy className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-2xl font-bold">{completed}</p>
          <p className="text-xs text-emerald-100">Concluídas</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 text-white shadow-lg shadow-amber-200">
          <TrendingUp className="w-6 h-6 mb-2 opacity-80" />
          <p className="text-2xl font-bold">{Math.round(totalProgress)}%</p>
          <p className="text-xs text-amber-100">Progresso Médio</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex bg-gray-100 rounded-xl p-1 w-fit">
        {(['all', 'active', 'completed'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {f === 'all' ? 'Todas' : f === 'active' ? 'Ativas' : 'Concluídas'}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <Target className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Nenhuma meta encontrada</h3>
          <p className="text-gray-500 text-sm mb-6">Defina metas para acompanhar seu progresso nos estudos.</p>
          <button onClick={() => setModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all">
            + Nova Meta
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(goal => (
            <GoalCard
              key={goal.id}
              goal={goal}
              subject={getSubject(goal.subject_id)}
              onEdit={() => { setEditGoal(goal); setModalOpen(true); }}
              onDelete={() => setDeleteId(goal.id)}
              onUpdateProgress={(value) => updateGoal(goal.id, { current: Math.min(value, goal.target), completed: value >= goal.target })}
              onToggleComplete={() => updateGoal(goal.id, { completed: !goal.completed })}
            />
          ))}
        </div>
      )}

      {/* Form Modal */}
      <GoalFormModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditGoal(null); }}
        goal={editGoal}
        onSave={async (data) => {
          if (editGoal) await updateGoal(editGoal.id, data);
          else await addGoal(data);
          setModalOpen(false);
          setEditGoal(null);
        }}
      />

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Meta"
        message="Tem certeza que deseja excluir esta meta?"
        loading={deleting}
      />
    </div>
  );
}

const typeIcons: Record<string, React.ReactNode> = {
  time: <Clock className="w-6 h-6" />,
  tasks: <CheckSquare className="w-6 h-6" />,
  subject: <BookOpen className="w-6 h-6" />,
  exam: <FileText className="w-6 h-6" />,
};

const typeColors: Record<string, string> = {
  time: '#6366f1',
  tasks: '#10b981',
  subject: '#f59e0b',
  exam: '#ef4444',
};

function GoalCard({ goal, subject, onEdit, onDelete, onUpdateProgress, onToggleComplete }: {
  goal: Goal;
  subject?: { name: string; color: string };
  onEdit: () => void;
  onDelete: () => void;
  onUpdateProgress: (value: number) => void;
  onToggleComplete: () => void;
}) {
  const progress = Math.min((goal.current / goal.target) * 100, 100);
  const color = typeColors[goal.type] || '#6366f1';
  const [editing, setEditing] = useState(false);
  const [tempValue, setTempValue] = useState(goal.current);

  const unitMap: Record<string, string> = { time: 'h', tasks: 'tarefas', subject: 'h', exam: 'pts' };
  const unit = unitMap[goal.type] || '';

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${goal.completed ? '' : ''}`} style={{ borderLeftWidth: 4, borderLeftStyle: 'solid', borderLeftColor: subject?.color || color }}>
      {/* Top bar */}
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(to right, ${color} ${progress}%, #f3f4f6 ${progress}%)` }} />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">{typeIcons[goal.type]}</span>
            <div>
              <h3 className={`font-semibold text-gray-900 ${goal.completed ? 'line-through text-gray-400' : ''}`}>{goal.title}</h3>
              <div className="flex gap-2 mt-1 flex-wrap">
                <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ backgroundColor: color }}>
                  {goalTypeLabel(goal.type)}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                  {periodLabel(goal.period)}
                </span>
                {subject && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white" style={{ backgroundColor: subject.color }}>
                    {subject.name}
                  </span>
                )}
              </div>
            </div>
          </div>
                {goal.completed && <Trophy className="w-6 h-6 text-amber-400" />}
        </div>

        {/* Progress */}
        <div className="mb-3">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs text-gray-500">Progresso</span>
            <span className="text-xs font-bold" style={{ color }}>
              {goal.current}{unit} / {goal.target}{unit}
            </span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, backgroundColor: progress >= 100 ? '#10b981' : color }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-gray-400">{Math.round(progress)}% concluído</span>
            {goal.deadline && <span className="text-xs text-gray-400">Até {formatDate(goal.deadline)}</span>}
          </div>
        </div>

        {/* Update Progress */}
        {!goal.completed && (
          <div className="mb-3">
            {editing ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  max={goal.target * 2}
                  value={tempValue}
                  onChange={e => setTempValue(Number(e.target.value))}
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <button
                  onClick={() => { onUpdateProgress(tempValue); setEditing(false); }}
                  className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium"
                >
                  OK
                </button>
                <button onClick={() => setEditing(false)} className="px-3 py-1.5 border rounded-lg text-xs text-gray-500">
                  ✕
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="w-full py-1.5 text-xs text-gray-500 border border-dashed border-gray-200 rounded-lg hover:border-indigo-300 hover:text-indigo-500 transition-all"
              >
                Atualizar progresso
              </button>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={onToggleComplete}
            className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1 ${goal.completed ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            {goal.completed ? 'Reativar' : 'Concluir'}
          </button>
          <button onClick={onEdit} className="flex-1 py-2 rounded-xl text-xs font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all flex items-center justify-center gap-1">
            <Edit2 className="w-3.5 h-3.5" /> Editar
          </button>
          <button onClick={onDelete} className="py-2 px-3 rounded-xl text-xs font-medium bg-red-50 text-red-500 hover:bg-red-100 transition-all">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface GoalFormData {
  title: string;
  type: GoalType;
  target: number;
  current: number;
  period: GoalPeriod;
  subject_id: string | null;
  deadline: string | null;
  completed: boolean;
}

function GoalFormModal({ open, onClose, goal, onSave }: {
  open: boolean;
  onClose: () => void;
  goal: Goal | null;
  onSave: (data: GoalFormData) => Promise<void>;
}) {
  const { subjects } = useApp();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<GoalFormData>({
    title: goal?.title || '',
    type: goal?.type || 'time',
    target: goal?.target || 10,
    current: goal?.current || 0,
    period: goal?.period || 'weekly',
    subject_id: goal?.subject_id || '',
    deadline: goal?.deadline || '',
    completed: goal?.completed || false,
  });

  // Update form when goal changes
  useEffect(() => {
    if (open && goal) {
      setForm({
        title: goal.title,
        type: goal.type,
        target: goal.target,
        current: goal.current,
        period: goal.period,
        subject_id: goal.subject_id || '',
        deadline: goal.deadline || '',
        completed: goal.completed,
      });
    } else if (open) {
      setForm({
        title: '',
        type: 'time',
        target: 10,
        current: 0,
        period: 'weekly',
        subject_id: '',
        deadline: '',
        completed: false,
      });
    }
  }, [open, goal]);

  const unitMap: Record<string, string> = { time: 'horas', tasks: 'tarefas', subject: 'horas', exam: 'pontos' };
  const unit = unitMap[form.type];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || form.target <= 0) return;
    setLoading(true);
    try {
      await onSave({
        ...form,
        subject_id: form.subject_id || null,
        deadline: form.deadline || null,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={goal ? 'Editar Meta' : 'Nova Meta'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Título *</label>
          <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex: Estudar 20h por semana" className="input-base" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tipo de Meta</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as GoalType }))} className="input-base">
              <option value="time">Tempo de Estudo</option>
              <option value="tasks">Tarefas Concluídas</option>
              <option value="subject">Horas por Matéria</option>
              <option value="exam">Nota em Prova</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Período</label>
            <select value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value as GoalPeriod }))} className="input-base">
              <option value="weekly">Semanal</option>
              <option value="monthly">Mensal</option>
              <option value="semester">Semestral</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Meta ({unit}) *</label>
            <input
              required type="number" min="1"
              value={form.target}
              onChange={e => setForm(f => ({ ...f, target: Number(e.target.value) }))}
              placeholder="Ex: 20"
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Progresso atual ({unit})</label>
            <input
              type="number" min="0"
              value={form.current}
              onChange={e => setForm(f => ({ ...f, current: Number(e.target.value) }))}
              className="input-base"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Matéria (opcional)</label>
            <select value={form.subject_id || ''} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))} className="input-base">
              <option value="">Todas as matérias</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Prazo Final</label>
            <input type="date" value={form.deadline || ''} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} className="input-base" />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">Cancelar</button>
          <button type="submit" disabled={loading} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2">
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {goal ? 'Salvar Alterações' : 'Criar Meta'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
