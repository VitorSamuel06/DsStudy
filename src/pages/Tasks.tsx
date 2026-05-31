import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Task, Priority, TaskStatus } from '@/types';
import { formatDate, getDaysUntil, normalizeDate } from '@/lib/utils';
import { Plus, Search, Pin, Trash2, Edit2, CheckCircle, Circle, ChevronDown, X, Clock, Calendar, BookOpen, Play } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';

type ViewMode = 'list' | 'kanban';

export default function Tasks() {
  const { tasks, subjects, addTask, updateTask, deleteTask, toggleTaskComplete } = useApp();
  const [view, setView] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterSubject && t.subject_id !== filterSubject) return false;
      if (filterPriority && t.priority !== filterPriority) return false;
      if (filterStatus && t.status !== filterStatus) return false;
      return true;
    }).sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      return 0;
    });
  }, [tasks, search, filterSubject, filterPriority, filterStatus]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await deleteTask(deleteId);
    setDeleting(false);
    setDeleteId(null);
  };

  const getSubject = (id: string | null) => subjects.find(s => s.id === id);

  // Kanban columns
  const kanbanCols: { status: TaskStatus; label: string; color: string }[] = [
    { status: 'pending', label: 'Pendente', color: '#f59e0b' },
    { status: 'in_progress', label: 'Em Andamento', color: '#6366f1' },
    { status: 'completed', label: 'Concluída', color: '#10b981' },
  ];

  const clearFilters = () => {
    setSearch('');
    setFilterSubject('');
    setFilterPriority('');
    setFilterStatus('');
  };

  const hasFilters = search || filterSubject || filterPriority || filterStatus;

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tarefas</h1>
          <p className="text-gray-500 text-sm mt-0.5">{tasks.length} tarefas no total</p>
        </div>
        <button
          onClick={() => { setEditTask(null); setModalOpen(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Nova Tarefa
        </button>
      </div>

      {/* View Tabs + Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1">
            {(['list', 'kanban'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${view === v ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {v === 'list' ? 'Lista' : 'Kanban'}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-40">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar tarefa..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
            />
          </div>

          {hasFilters && (
            <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-500 px-2 py-2 rounded-lg transition-colors">
              <X className="w-3.5 h-3.5" /> Limpar
            </button>
          )}
        </div>

        {/* Filters Row */}
        <div className="flex gap-2 flex-wrap">
          <FilterSelect value={filterSubject} onChange={setFilterSubject} placeholder="Matéria">
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </FilterSelect>
          <FilterSelect value={filterPriority} onChange={setFilterPriority} placeholder="Prioridade">
            <option value="high">Alta</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </FilterSelect>
          <FilterSelect value={filterStatus} onChange={setFilterStatus} placeholder="Status">
            <option value="pending">Pendente</option>
            <option value="in_progress">Em Andamento</option>
            <option value="completed">Concluída</option>
          </FilterSelect>
        </div>
      </div>

      {/* Content */}
      {view === 'list' ? (
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <EmptyState onAdd={() => setModalOpen(true)} />
          ) : (
            filtered.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                subject={getSubject(task.subject_id)}
                onToggle={() => toggleTaskComplete(task.id)}
                onPin={() => updateTask(task.id, { pinned: !task.pinned })}
                onDetail={() => setDetailTask(task)}
                onEdit={() => { setEditTask(task); setModalOpen(true); }}
                onDelete={() => setDeleteId(task.id)}
              />
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {kanbanCols.map(col => {
            const colTasks = filtered.filter(t => t.status === col.status);
            return (
              <div key={col.status} className="bg-gray-50 rounded-2xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col.color }} />
                    <span className="text-sm font-semibold text-gray-700">{col.label}</span>
                  </div>
                  <span className="text-xs bg-white border border-gray-200 text-gray-500 rounded-full px-2 py-0.5">{colTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {colTasks.map(task => (
                    <KanbanCard
                      key={task.id}
                      task={task}
                      subject={getSubject(task.subject_id)}
                      onToggle={() => toggleTaskComplete(task.id)}
                      onDetail={() => setDetailTask(task)}
                      onDelete={() => setDeleteId(task.id)}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <div className="text-center py-6 text-gray-400 text-xs">Nenhuma tarefa</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Form Modal */}
      <TaskFormModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditTask(null); }}
        task={editTask}
        onSave={async (data) => {
          if (editTask) await updateTask(editTask.id, data);
          else await addTask(data);
          setModalOpen(false);
          setEditTask(null);
        }}
      />

      {/* Detail Modal */}
      <TaskDetailModal
        task={detailTask}
        onClose={() => setDetailTask(null)}
        subject={detailTask ? getSubject(detailTask.subject_id) : undefined}
        onEdit={() => { setEditTask(detailTask); setDetailTask(null); setModalOpen(true); }}
        onDelete={() => { setDeleteId(detailTask!.id); setDetailTask(null); }}
        onToggle={() => { if (detailTask) toggleTaskComplete(detailTask.id); setDetailTask(null); }}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir Tarefa"
        message="Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita."
        loading={deleting}
      />
    </div>
  );
}

function FilterSelect({ value, onChange, placeholder, children }: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`appearance-none pl-3 pr-7 py-2 border rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-300 transition-all cursor-pointer ${value ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-gray-200 bg-white text-gray-600'}`}
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
    </div>
  );
}

function TaskCard({ task, subject, onToggle, onPin, onDetail, onEdit, onDelete }: {
  task: Task;
  subject?: { name: string; color: string };
  onToggle: () => void;
  onPin: () => void;
  onDetail: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const daysUntil = task.due_date ? getDaysUntil(task.due_date) : null;
  const isOverdue = daysUntil !== null && daysUntil < 0 && task.status !== 'completed';

  return (
    <div className={`bg-white border border-gray-100 border-l-4 rounded-2xl p-4 flex items-start gap-3 group hover:shadow-md transition-all duration-200 ${isOverdue ? 'bg-red-50/30' : ''} ${task.status === 'completed' ? 'opacity-60' : ''}`} style={{ borderLeftColor: subject?.color || '#6366f1' }}>
      {/* Checkbox */}
      <button onClick={onToggle} className="mt-0.5 flex-shrink-0 text-gray-300 hover:text-indigo-500 transition-colors">
        {task.status === 'completed'
          ? <CheckCircle className="w-5 h-5 text-emerald-500" />
          : <Circle className="w-5 h-5" />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onDetail}>
        <div className="flex items-center gap-2 flex-wrap">
          {task.pinned && <Pin className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
          <span className={`text-sm font-semibold text-gray-800 ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>{task.title}</span>
        </div>
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {subject && (
            <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full text-white font-medium" style={{ backgroundColor: subject.color }}>
              <BookOpen className="w-3 h-3" />
              {subject.name}
            </span>
          )}
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          {task.due_date && (
            <span className={`flex items-center gap-1 text-xs font-medium ${isOverdue ? 'text-red-500' : daysUntil !== null && daysUntil <= 2 ? 'text-amber-500' : 'text-gray-400'}`}>
              <Calendar className="w-3 h-3" />
              {formatDate(task.due_date)}
              {isOverdue && ' (Atrasada)'}
              {daysUntil === 0 && ' (Hoje)'}
            </span>
          )}
          {task.estimated_time && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Clock className="w-3 h-3" />
              {task.estimated_time}min
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        <button onClick={onPin} className={`p-1.5 rounded-lg transition-colors ${task.pinned ? 'text-amber-500 bg-amber-50' : 'text-gray-400 hover:text-amber-500 hover:bg-amber-50'}`}>
          <Pin className="w-3.5 h-3.5" />
        </button>
        <button onClick={onEdit} className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button onClick={onDelete} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function KanbanCard({ task, subject, onToggle, onDetail, onDelete }: {
  task: Task;
  subject?: { name: string; color: string };
  onToggle: () => void;
  onDetail: () => void;
  onDelete: () => void;
}) {
  const daysUntil = task.due_date ? getDaysUntil(task.due_date) : null;
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm hover:shadow-md transition-all cursor-pointer group" style={{ borderLeftWidth: 4, borderLeftStyle: 'solid', borderLeftColor: subject?.color || '#6366f1' }} onClick={onDetail}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-800 flex-1">{task.title}</p>
        <button className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-gray-400 hover:text-red-500 transition-all" onClick={e => { e.stopPropagation(); onDelete(); }}>
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
        {subject && (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full text-white font-medium" style={{ backgroundColor: subject.color }}>
            <BookOpen className="w-3 h-3" />
            {subject.name}
          </span>
        )}
        <PriorityBadge priority={task.priority} />
        {task.due_date && (
          <span className={`text-xs font-medium ${daysUntil !== null && daysUntil < 0 ? 'text-red-500' : daysUntil !== null && daysUntil <= 2 ? 'text-amber-500' : 'text-gray-400'}`}>
            {formatDate(task.due_date)}
          </span>
        )}
      </div>
      <button
        className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-indigo-500 transition-colors"
        onClick={e => { e.stopPropagation(); onToggle(); }}
      >
        {task.status === 'completed' ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <Circle className="w-3.5 h-3.5" />}
        {task.status === 'completed' ? 'Reabrir' : task.status === 'in_progress' ? 'Concluir' : 'Iniciar'}
      </button>
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
      <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
      <h3 className="text-lg font-semibold text-gray-800 mb-2">Nenhuma tarefa encontrada</h3>
      <p className="text-gray-500 text-sm mb-6">Crie sua primeira tarefa para começar a organizar seus estudos.</p>
      <button onClick={onAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all">
        + Nova Tarefa
      </button>
    </div>
  );
}

interface TaskFormData {
  title: string;
  description: string | null;
  subject_id: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
  estimated_time: number | null;
  pinned: boolean;
}

function TaskFormModal({ open, onClose, task, onSave }: {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  onSave: (data: TaskFormData) => Promise<void>;
}) {
  const { subjects } = useApp();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<TaskFormData>({
    title: task?.title || '',
    description: task?.description || '',
    subject_id: task?.subject_id || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'pending',
    due_date: task?.due_date || '',
    estimated_time: task?.estimated_time || null,
    pinned: task?.pinned || false,
  });

  useEffect(() => {
    if (open) {
      setForm({
        title: task?.title || '',
        description: task?.description || '',
        subject_id: task?.subject_id || '',
        priority: task?.priority || 'medium',
        status: task?.status || 'pending',
        due_date: normalizeDate(task?.due_date),
        estimated_time: task?.estimated_time || null,
        pinned: task?.pinned || false,
      });
    }
  }, [open, task]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);
    try {
      await onSave({
        ...form,
        subject_id: form.subject_id || null,
        description: form.description || null,
        due_date: form.due_date || null,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Editar Tarefa' : 'Nova Tarefa'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Título *">
          <input
            required
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Ex: Lista de exercícios capítulo 5"
            className="input-base"
          />
        </FormField>

        <FormField label="Descrição">
          <textarea
            value={form.description || ''}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Detalhes adicionais..."
            rows={3}
            className="input-base resize-none"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Matéria">
            <select value={form.subject_id || ''} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))} className="input-base">
              <option value="">Sem matéria</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormField>
          <FormField label="Prioridade">
            <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))} className="input-base">
              <option value="high">Alta</option>
              <option value="medium">Média</option>
              <option value="low">Baixa</option>
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Status">
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))} className="input-base">
              <option value="pending">Pendente</option>
              <option value="in_progress">Em Andamento</option>
              <option value="completed">Concluída</option>
            </select>
          </FormField>
          <FormField label="Prazo">
            <input type="date" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} className="input-base" />
          </FormField>
        </div>

        <FormField label="Tempo Estimado (minutos)">
          <input
            type="number"
            min="0"
            value={form.estimated_time || ''}
            onChange={e => setForm(f => ({ ...f, estimated_time: e.target.value ? parseInt(e.target.value) : null }))}
            placeholder="Ex: 120"
            className="input-base"
          />
        </FormField>

        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={form.pinned} onChange={e => setForm(f => ({ ...f, pinned: e.target.checked }))} className="w-4 h-4 text-indigo-600 rounded" />
          <span className="text-sm font-medium text-gray-700">Fixar tarefa</span>
        </label>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2">
            {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {task ? 'Salvar Alterações' : 'Criar Tarefa'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TaskDetailModal({ task, subject, onClose, onEdit, onDelete, onToggle }: {
  task: Task | null;
  subject?: { name: string; color: string };
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  if (!task) return null;
  const daysUntil = task.due_date ? getDaysUntil(task.due_date) : null;
  const isOverdue = daysUntil !== null && daysUntil < 0 && task.status !== 'completed';

  return (
    <Modal open={!!task} onClose={onClose} title="Detalhes da Tarefa" size="md">
      <div className="space-y-4">
        {/* Title */}
        <div className="flex items-start gap-3">
          {task.pinned && <Pin className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />}
          <h4 className="text-xl font-bold text-gray-900">{task.title}</h4>
        </div>

        {/* Subject */}
        {subject && (
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-gray-400" />
            <span className="text-sm px-3 py-1 rounded-full text-white font-medium" style={{ backgroundColor: subject.color }}>
              {subject.name}
            </span>
          </div>
        )}

        {/* Badges */}
        <div className="flex gap-2 flex-wrap">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
        </div>

        {/* Description */}
        {task.description && (
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{task.description}</p>
          </div>
        )}

        {/* Details */}
        <div className="grid grid-cols-2 gap-3">
          <DetailItem icon={<Calendar className="w-4 h-4" />} label="Prazo" value={task.due_date ? `${formatDate(task.due_date)}${isOverdue ? ' Atrasada' : daysUntil === 0 ? ' (Hoje)' : ''}` : '—'} />
          <DetailItem icon={<Clock className="w-4 h-4" />} label="Tempo Estimado" value={task.estimated_time ? `${task.estimated_time} minutos` : '—'} />
          <DetailItem icon={<Calendar className="w-4 h-4" />} label="Criada em" value={formatDate(task.created_at.split('T')[0])} />
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button onClick={onToggle} className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${task.status === 'completed' ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}>
            {task.status === 'completed' ? <><Circle className="w-4 h-4" /> Reabrir</> : task.status === 'in_progress' ? <><CheckCircle className="w-4 h-4" /> Concluir</> : <><Play className="w-4 h-4" /> Iniciar</>}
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

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-gray-400 mt-0.5">{icon}</span>
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800">{value}</p>
      </div>
    </div>
  );
}
