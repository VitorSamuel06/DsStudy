import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Exam, Priority } from '@/types';
import { formatDate, getDaysUntil, normalizeDate, parseDate } from '@/lib/utils';

import { Plus, MapPin, Calendar, Edit2, Trash2, CheckCircle, BookOpen } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';

export default function Exams() {
  const { exams, subjects, addExam, updateExam, deleteExam } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editExam, setEditExam] = useState<Exam | null>(null);
  const [detailExam, setDetailExam] = useState<Exam | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'completed'>('all');

  const sorted = useMemo(() => {
    return exams
      .filter(e => filter === 'all' || e.status === filter)
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'scheduled' ? -1 : 1;
        return a.exam_date.localeCompare(b.exam_date);
      });
  }, [exams, filter]);

  const upcoming = exams.filter(e => e.status === 'scheduled' && e.exam_date >= new Date().toISOString().split('T')[0]);
  const completed = exams.filter(e => e.status === 'completed');

  const getSubject = (id: string | null) => subjects.find(s => s.id === id);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await deleteExam(deleteId);
    setDeleting(false);
    setDeleteId(null);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Provas</h1>
          <p className="text-gray-500 text-sm mt-0.5">{upcoming.length} próximas · {completed.length} realizadas</p>
        </div>
        <button
          onClick={() => { setEditExam(null); setModalOpen(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Nova Prova
        </button>
      </div>

      {/* Filter */}
      <div className="flex bg-gray-100 rounded-xl p-1 w-fit">
        {(['all', 'scheduled', 'completed'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {f === 'all' ? 'Todas' : f === 'scheduled' ? 'Agendadas' : 'Realizadas'}
          </button>
        ))}
      </div>

      {/* Exams List */}
      {sorted.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Nenhuma prova encontrada</h3>
          <p className="text-gray-500 text-sm mb-6">Adicione suas provas para não perder nenhuma data importante.</p>
          <button onClick={() => setModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all">
            + Nova Prova
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map(exam => {
            const subject = getSubject(exam.subject_id);
            const daysUntil = exam.status === 'scheduled' ? getDaysUntil(exam.exam_date) : null;
            return (
              <ExamCard
                key={exam.id}
                exam={exam}
                subject={subject}
                daysUntil={daysUntil}
                onClick={() => setDetailExam(exam)}
                onEdit={() => { setEditExam(exam); setModalOpen(true); }}
                onDelete={() => setDeleteId(exam.id)}
                onToggle={() => updateExam(exam.id, { status: exam.status === 'scheduled' ? 'completed' : 'scheduled' })}
              />
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      <ExamFormModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditExam(null); }}
        exam={editExam}
        onSave={async (data) => {
          if (editExam) await updateExam(editExam.id, data);
          else await addExam(data);
          setModalOpen(false);
          setEditExam(null);
        }}
      />

      {/* Detail Modal */}
      {detailExam && (
        <ExamDetailModal
          exam={detailExam}
          subject={getSubject(detailExam.subject_id)}
          onClose={() => setDetailExam(null)}
          onEdit={() => { setEditExam(detailExam); setDetailExam(null); setModalOpen(true); }}
          onDelete={() => { setDeleteId(detailExam.id); setDetailExam(null); }}
          onToggle={() => {
            updateExam(detailExam.id, { status: detailExam.status === 'scheduled' ? 'completed' : 'scheduled' });
            setDetailExam(null);
          }}
        />
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Prova"
        message="Tem certeza que deseja excluir esta prova?"
        loading={deleting}
      />
    </div>
  );
}

function ExamCard({ exam, subject, daysUntil, onClick, onEdit, onDelete, onToggle }: {
  exam: Exam;
  subject?: { name: string; color: string };
  daysUntil: number | null;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const isUrgent = daysUntil !== null && daysUntil <= 3 && daysUntil >= 0;
  const isOverdue = daysUntil !== null && daysUntil < 0;

  return (
    <div
      className={`bg-white border border-gray-100 rounded-2xl p-4 flex items-start gap-4 group hover:shadow-md transition-all duration-200 cursor-pointer ${isUrgent ? '' : isOverdue ? '' : ''} ${exam.status === 'completed' ? 'opacity-60' : ''}`}
      style={{ borderLeftWidth: 4, borderLeftStyle: 'solid', borderLeftColor: subject?.color || '#6366f1' }}
      onClick={onClick}
    >
      {/* Date Box */}
      <div
        className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center text-white flex-shrink-0 shadow-sm"
        style={{ backgroundColor: subject?.color || '#6366f1' }}
      >
          {(() => {
            const d = parseDate(exam.exam_date);
            return d ? (
              <>
                <span className="text-lg font-bold leading-none">{d.getDate()}</span>
                <span className="text-[10px] uppercase font-medium opacity-80">{d.toLocaleDateString('pt-BR', { month: 'short' })}</span>
              </>
            ) : null;
          })()}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className={`font-semibold text-gray-900 ${exam.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
            {exam.title}
          </h3>
          <StatusBadge status={exam.status} />
          <PriorityBadge priority={exam.importance} />
        </div>

          <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-gray-500">
          {subject && (
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ backgroundColor: subject.color }}>
              <BookOpen className="w-3 h-3" />
              {subject.name}
            </span>
          )}
          {exam.location && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {exam.location}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(exam.exam_date)}
          </span>
        </div>

        {daysUntil !== null && exam.status === 'scheduled' && (
          <div className={`mt-2 text-xs font-semibold ${isOverdue ? 'text-red-500' : isUrgent ? 'text-amber-500' : 'text-indigo-500'}`}>
            {isOverdue ? 'Data passou' : daysUntil === 0 ? 'Hoje!' : daysUntil === 1 ? 'Amanhã!' : `Em ${daysUntil} dias`}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" onClick={e => e.stopPropagation()}>
        <button onClick={onToggle} className={`p-1.5 rounded-lg transition-colors ${exam.status === 'completed' ? 'text-gray-400 hover:text-indigo-500' : 'text-gray-400 hover:text-emerald-500'}`}>
          <CheckCircle className="w-4 h-4" />
        </button>
        <button onClick={onEdit} className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors">
          <Edit2 className="w-4 h-4" />
        </button>
        <button onClick={onDelete} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ExamDetailModal({ exam, subject, onClose, onEdit, onDelete, onToggle }: {
  exam: Exam;
  subject?: { name: string; color: string };
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const daysUntil = exam.status === 'scheduled' ? getDaysUntil(exam.exam_date) : null;

  return (
    <Modal open={true} onClose={onClose} title="Detalhes da Prova" size="md">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-gray-50">
          <div className="w-16 h-16 rounded-2xl flex flex-col items-center justify-center text-white shadow-sm flex-shrink-0"
            style={{ backgroundColor: subject?.color || '#6366f1' }}>
            {(() => {
              const d = parseDate(exam.exam_date);
              return d ? (
                <>
                  <span className="text-xl font-bold">{d.getDate()}</span>
                  <span className="text-xs uppercase">{d.toLocaleDateString('pt-BR', { month: 'short' })}</span>
                </>
              ) : null;
            })()}
          </div>
          <div>
            <h4 className="text-xl font-bold text-gray-900">{exam.title}</h4>
            {subject && <p className="text-sm text-gray-500 mt-0.5">{subject.name}</p>}
          </div>
        </div>

        {/* Badges */}
        <div className="flex gap-2 flex-wrap">
          <StatusBadge status={exam.status} />
          <PriorityBadge priority={exam.importance} />
          {daysUntil !== null && (
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${daysUntil <= 0 ? 'bg-red-100 text-red-700' : daysUntil <= 3 ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>
              {daysUntil === 0 ? 'Hoje!' : daysUntil < 0 ? 'Data passou' : `Em ${daysUntil} dias`}
            </span>
          )}
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-start gap-2">
            <Calendar className="w-4 h-4 text-gray-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-400">Data</p>
              <p className="text-sm font-medium text-gray-800">{formatDate(exam.exam_date)}</p>
            </div>
          </div>
          {exam.location && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Local</p>
                <p className="text-sm font-medium text-gray-800">{exam.location}</p>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        {exam.content && (
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-1">Conteúdo a estudar</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{exam.content}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button onClick={onToggle} className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${exam.status === 'completed' ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}>
            <CheckCircle className="w-4 h-4" />
            {exam.status === 'completed' ? 'Reagendar' : 'Marcar como Realizada'}
          </button>
          <button onClick={onEdit} className="flex-1 px-4 py-2.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2">
            <Edit2 className="w-4 h-4" /> Editar
          </button>
          <button onClick={onDelete} className="px-4 py-2.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-xl text-sm font-medium transition-all">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface ExamFormData {
  title: string;
  subject_id: string | null;
  exam_date: string;
  location: string | null;
  content: string | null;
  importance: Priority;
  status: 'scheduled' | 'completed';
}

function ExamFormModal({ open, onClose, exam, onSave }: {
  open: boolean;
  onClose: () => void;
  exam: Exam | null;
  onSave: (data: ExamFormData) => Promise<void>;
}) {
  const { subjects } = useApp();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<ExamFormData>({
    title: exam?.title || '',
    subject_id: exam?.subject_id || '',
    exam_date: exam?.exam_date || '',
    location: exam?.location || '',
    content: exam?.content || '',
    importance: exam?.importance || 'medium',
    status: exam?.status || 'scheduled',
  });

  // Update form when exam changes
  useEffect(() => {
    if (exam) {
      setForm({
        title: exam.title,
        subject_id: exam.subject_id || '',
        exam_date: normalizeDate(exam.exam_date),
        location: exam.location || '',
        content: exam.content || '',
        importance: exam.importance,
        status: exam.status,
      });
    } else {
      setForm({
        title: '',
        subject_id: '',
        exam_date: '',
        location: '',
        content: '',
        importance: 'medium',
        status: 'scheduled',
      });
    }
  }, [exam, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.exam_date) return;
    setLoading(true);
    try {
      await onSave({
        ...form,
        subject_id: form.subject_id || null,
        location: form.location || null,
        content: form.content || null,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={exam ? 'Editar Prova' : 'Nova Prova'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Título *</label>
          <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Ex: Prova de Cálculo I" className="input-base" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Matéria</label>
            <select value={form.subject_id || ''} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))} className="input-base">
              <option value="">Sem matéria</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Data *</label>
            <input required type="date" value={form.exam_date} onChange={e => setForm(f => ({ ...f, exam_date: e.target.value }))} className="input-base" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Local</label>
            <input value={form.location || ''} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Ex: Sala 201" className="input-base" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Importância</label>
            <select value={form.importance} onChange={e => setForm(f => ({ ...f, importance: e.target.value as Priority }))} className="input-base">
              <option value="high">Alta</option>
              <option value="medium">Média</option>
              <option value="low">Baixa</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Conteúdo a Estudar</label>
          <textarea value={form.content || ''} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="Lista de tópicos, capítulos..." rows={3} className="input-base resize-none" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">Cancelar</button>
          <button type="submit" disabled={loading} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2">
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {exam ? 'Salvar Alterações' : 'Criar Prova'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
