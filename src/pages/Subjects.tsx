import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Subject } from '@/types';
import { Plus, Edit2, Trash2, CheckSquare, FileText, Clock, BookOpen, Info } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

const COLOR_PALETTES = [
  { name: 'Azul', colors: ['#6366f1', '#818cf8', '#a5b4fc'] },
  { name: 'Roxo', colors: ['#8b5cf6', '#c084fc', '#e9d5ff'] },
  { name: 'Rosa', colors: ['#ec4899', '#f472b6', '#fb7185'] },
  { name: 'Laranja', colors: ['#f97316', '#fb923c', '#fdba74'] },
  { name: 'Amarelo', colors: ['#f59e0b', '#facc15', '#fde68a'] },
  { name: 'Verde', colors: ['#22c55e', '#4ade80', '#86efac'] },
  { name: 'Ciano', colors: ['#06b6d4', '#22d3ee', '#7dd3fc'] },
  { name: 'Cinza', colors: ['#64748b', '#94a3b8', '#cbd5e1'] },
];

export default function Subjects() {
  const { subjects, tasks, exams, studySessions, addSubject, updateSubject, deleteSubject } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<Subject | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    if (localStorage.getItem('open_subject_modal') === '1') {
      setModalOpen(true);
      setShowBanner(false);
      localStorage.removeItem('open_subject_modal');
    }
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await deleteSubject(deleteId);
    setDeleting(false);
    setDeleteId(null);
  };

  const getStats = (subjectId: string) => {
    const subTasks = tasks.filter(t => t.subject_id === subjectId);
    const pending = subTasks.filter(t => t.status !== 'completed').length;
    const completed = subTasks.filter(t => t.status === 'completed').length;
    const total = subTasks.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const subExams = exams.filter(e => e.subject_id === subjectId && e.status === 'scheduled').length;
    const hours = studySessions
      .filter(s => s.subject_id === subjectId)
      .reduce((sum, s) => sum + s.duration, 0) / 60;
    return { pending, completed, total, progress, exams: subExams, hours };
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Matérias</h1>
          <p className="text-gray-500 text-sm mt-0.5">{subjects.length} matérias cadastradas</p>
        </div>
        <button
          onClick={() => { setEditSubject(null); setModalOpen(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Nova Matéria
        </button>
      </div>

      {/* Interactive banner: availability / tip */}
      {showBanner && (
        <div className="mt-4">
          <div className="flex items-start justify-between gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
            <div className="flex items-start gap-3">
              <div className="text-indigo-600"><Info className="w-5 h-5" /></div>
              <div>
                <div className="font-semibold text-indigo-700">Comece por aqui</div>
                  <div className="text-sm text-indigo-600">Crie sua primeira matéria para começar — assim você poderá organizar tarefas, provas e metas por disciplina.</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setEditSubject(null); setModalOpen(true); setShowBanner(false); }} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-sm">Criar Matéria</button>
              <button onClick={() => setShowBanner(false)} className="text-indigo-600 px-2 py-1 text-sm">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Grid */}
      {subjects.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-sm">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800">Nenhuma matéria cadastrada</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto">Crie uma matéria primeiro para começar a organizar tarefas, provas e metas por disciplina.</p>
            <button onClick={() => setModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all">
              Nova Matéria
            </button>
          </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map(subject => {
            const stats = getStats(subject.id);
            return (
              <SubjectCard
                key={subject.id}
                subject={subject}
                stats={stats}
                onClick={() => setSelectedSubject(subject)}
                onEdit={() => { setEditSubject(subject); setModalOpen(true); }}
                onDelete={() => setDeleteId(subject.id)}
              />
            );
          })}
        </div>
      )}

      {/* Subject Form Modal */}
      <SubjectFormModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditSubject(null); }}
        subject={editSubject}
        onSave={async (data) => {
          if (editSubject) await updateSubject(editSubject.id, data);
          else await addSubject(data);
          setModalOpen(false);
          setEditSubject(null);
        }}
      />
      {/* bottom tip removed - banner moved to top for better discoverability */}

      {/* Subject Detail Modal */}
      {selectedSubject && (
        <SubjectDetailModal
          subject={selectedSubject}
          stats={getStats(selectedSubject.id)}
          tasks={tasks.filter(t => t.subject_id === selectedSubject.id)}
          onClose={() => setSelectedSubject(null)}
          onEdit={() => { setEditSubject(selectedSubject); setSelectedSubject(null); setModalOpen(true); }}
        />
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Matéria"
        message="Tem certeza que deseja excluir esta matéria? As tarefas associadas não serão excluídas, apenas desvinculadas."
        loading={deleting}
      />
    </div>
  );
}

function SubjectCard({ subject, stats, onClick, onEdit, onDelete }: {
  subject: Subject;
  stats: { pending: number; completed: number; total: number; progress: number; exams: number; hours: number };
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden group cursor-pointer" onClick={onClick}>
      {/* Color bar */}
      <div className="h-2" style={{ backgroundColor: subject.color }} />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm" style={{ backgroundColor: subject.color }}>
              {subject.name.charAt(0)}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{subject.name}</h3>
              {subject.description && <p className="text-xs text-gray-500 mt-0.5 truncate max-w-32">{subject.description}</p>}
            </div>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
            <button onClick={onEdit} className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={onDelete} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <StatChip icon={<CheckSquare className="w-3.5 h-3.5" />} value={stats.pending} label="Pendentes" color="amber" />
          <StatChip icon={<FileText className="w-3.5 h-3.5" />} value={stats.exams} label="Provas" color="violet" />
          <StatChip icon={<Clock className="w-3.5 h-3.5" />} value={`${stats.hours.toFixed(0)}h`} label="Estudadas" color="indigo" />
        </div>

        {/* Progress */}
        {stats.total > 0 && (
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-gray-500">Progresso geral</span>
              <span className="text-xs font-bold" style={{ color: subject.color }}>{stats.progress}%</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.progress}%`, backgroundColor: subject.color }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">{stats.completed}/{stats.total} tarefas concluídas</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatChip({ icon, value, label, color }: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    amber: 'text-amber-600 bg-amber-50',
    violet: 'text-violet-600 bg-violet-50',
    indigo: 'text-indigo-600 bg-indigo-50',
  };
  return (
    <div className={`rounded-xl p-2 text-center ${colorMap[color]}`}>
      <div className="flex justify-center mb-0.5">{icon}</div>
      <p className="text-sm font-bold">{value}</p>
      <p className="text-[10px] opacity-70">{label}</p>
    </div>
  );
}

function SubjectFormModal({ open, onClose, subject, onSave }: {
  open: boolean;
  onClose: () => void;
  subject: Subject | null;
  onSave: (data: { name: string; color: string; description: string | null }) => Promise<void>;
}) {
  const [name, setName] = useState(subject?.name || '');
  const [color, setColor] = useState(subject?.color || COLOR_PALETTES[0].colors[0]);
  const [description, setDescription] = useState(subject?.description || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(subject?.name || '');
      setColor(subject?.color || COLOR_PALETTES[0].colors[0]);
      setDescription(subject?.description || '');
      setError(null);
      setLoading(false);
    }
  }, [open, subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), color, description: description.trim() || null });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro ao criar a matéria.');
      return;
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={subject ? 'Editar Matéria' : 'Nova Matéria'} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nome *</label>
          <input
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Ex: Matemática"
            className="input-base"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-2">Paleta de Cores</label>
          <div className="grid grid-cols-2 gap-3">
            {COLOR_PALETTES.map(palette => (
              <button
                key={palette.name}
                type="button"
                onClick={() => setColor(palette.colors[0])}
                className={`rounded-2xl border p-3 text-left transition-all ${palette.colors.includes(color) ? 'border-indigo-500 bg-indigo-50 shadow-sm' : 'border-gray-200 bg-white hover:border-indigo-300'}`}
              >
                <div className="flex gap-2 mb-2">
                  {palette.colors.map(c => (
                    <span key={c} className="w-6 h-6 rounded-full border border-white shadow-sm" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="text-xs font-medium text-gray-700">{palette.name}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-xs text-gray-500">Cor ativa:</span>
            <span className="w-8 h-8 rounded-full border border-gray-200" style={{ backgroundColor: color }} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Descrição</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Descrição opcional..."
            rows={2}
            className="input-base resize-none"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="flex-1 px-4 py-2.5 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-60" style={{ backgroundColor: color }}>
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {subject ? 'Salvar' : 'Criar Matéria'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SubjectDetailModal({ subject, stats, tasks, onClose, onEdit }: {
  subject: Subject;
  stats: { pending: number; completed: number; total: number; progress: number; exams: number; hours: number };
  tasks: Array<{ id: string; title: string; status: string; priority: string }>;
  onClose: () => void;
  onEdit: () => void;
}) {
  return (
    <Modal open={true} onClose={onClose} title="Detalhes da Matéria" size="md">
      <div className="space-y-5">
        {/* Subject header */}
        <div className="flex items-center gap-4 p-4 rounded-2xl" style={{ backgroundColor: subject.color + '15' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-sm" style={{ backgroundColor: subject.color }}>
            {subject.name.charAt(0)}
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">{subject.name}</h3>
            {subject.description && <p className="text-sm text-gray-500 mt-0.5">{subject.description}</p>}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          <MiniStat value={stats.pending} label="Pendentes" />
          <MiniStat value={stats.completed} label="Concluídas" />
          <MiniStat value={stats.exams} label="Provas" />
          <MiniStat value={`${stats.hours.toFixed(1)}h`} label="Estudadas" />
        </div>

        {/* Progress */}
        {stats.total > 0 && (
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Progresso Geral</span>
              <span className="text-sm font-bold" style={{ color: subject.color }}>{stats.progress}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${stats.progress}%`, backgroundColor: subject.color }} />
            </div>
          </div>
        )}

        {/* Recent tasks */}
        {tasks.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Tarefas Recentes</h4>
            <div className="space-y-1">
              {tasks.slice(0, 5).map(t => (
                <div key={t.id} className="flex items-center gap-2 py-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subject.color }} />
                  <span className={`text-sm flex-1 ${t.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-700'}`}>{t.title}</span>
                </div>
              ))}
              {tasks.length > 5 && <p className="text-xs text-gray-400 pl-4">+{tasks.length - 5} mais</p>}
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={onEdit} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all flex items-center justify-center gap-2" style={{ backgroundColor: subject.color }}>
            <Edit2 className="w-4 h-4" /> Editar Matéria
          </button>
          <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
            Fechar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function MiniStat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3 text-center">
      <p className="text-xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
