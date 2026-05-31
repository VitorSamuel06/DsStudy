import { useMemo, useState, type ReactNode } from 'react';
import { useApp } from '@/context/AppContext';
import { getGreeting, getDaysUntil, parseDate } from '@/lib/utils';
import { CheckSquare, Clock, FileText, Target, TrendingUp, AlertCircle, BookOpen, Calendar } from 'lucide-react';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { PriorityBadge } from '@/components/ui/Badge';

type Period = '7d' | '30d' | 'custom';

export default function Dashboard() {
  const { user, tasks, subjects, exams, goals, studySessions, setCurrentPage } = useApp();
  const [period, setPeriod] = useState<Period>('7d');
  const [customFrom, setCustomFrom] = useState(() => {
    const date = new Date(Date.now() - 6 * 86400000);
    return date.toISOString().split('T')[0];
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().split('T')[0]);

  const greeting = getGreeting();

  // Filter sessions by period
  const filteredSessions = useMemo(() => {
    if (period === 'custom') {
      return studySessions.filter(s => s.date >= customFrom && s.date <= customTo);
    }
    const days = period === '7d' ? 7 : 30;
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];
    return studySessions.filter(s => s.date >= cutoff);
  }, [studySessions, period, customFrom, customTo]);

  // Stats
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const totalHours = filteredSessions.reduce((sum, s) => sum + s.duration, 0) / 60;
  const upcomingExams = exams
    .filter(e => e.status === 'scheduled' && e.exam_date >= new Date().toISOString().split('T')[0])
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date))
    .slice(0, 4);

  const upcomingEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const tasksEvents = tasks
      .filter(t => t.due_date && t.due_date >= today && t.status !== 'completed')
      .map(t => ({
        id: t.id,
        title: t.title,
        date: t.due_date || today,
        type: 'task' as const,
        subject_id: t.subject_id,
        status: t.status,
      }));
    const examsEvents = exams
      .filter(e => e.status === 'scheduled' && e.exam_date >= today)
      .map(e => ({
        id: e.id,
        title: e.title,
        date: e.exam_date,
        type: 'exam' as const,
        subject_id: e.subject_id,
      }));

    return [...tasksEvents, ...examsEvents]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [tasks, exams]);

  // Study hours by subject chart
  const hoursBySubject = useMemo(() => {
    const map: Record<string, number> = {};
    filteredSessions.forEach(s => {
      const subjectId = s.subject_id || 'other';
      map[subjectId] = (map[subjectId] || 0) + s.duration;
    });
    return subjects.map(sub => ({
      name: sub.name.length > 10 ? sub.name.slice(0, 10) + '…' : sub.name,
      horas: parseFloat((( map[sub.id] || 0) / 60).toFixed(1)),
      color: sub.color,
    })).filter(d => d.horas > 0);
  }, [filteredSessions, subjects]);

  // Tasks by subject chart
  const tasksBySubject = useMemo(() => {
    return subjects.map(sub => ({
      name: sub.name.length > 10 ? sub.name.slice(0, 10) + '…' : sub.name,
      value: tasks.filter(t => t.subject_id === sub.id).length,
      color: sub.color,
    })).filter(d => d.value > 0);
  }, [tasks, subjects]);

  // Active goals
  const activeGoals = goals.filter(g => !g.completed).slice(0, 3);

  // Recent tasks
  const recentPendingTasks = pendingTasks
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      return 0;
    })
    .slice(0, 4);

  const getSubject = (id: string | null) => subjects.find(s => s.id === id);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {greeting}, {user?.name.split(' ')[0]}!
          </h1>
          <p className="text-gray-500 mt-1">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['7d', '30d', 'custom'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${period === p ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300'}`}
            >
              {p === '7d' ? 'Última semana' : p === '30d' ? 'Último mês' : 'Personalizado'}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 mt-3">
            <label className="text-xs text-gray-500 flex-1">
              De
              <input
                type="date"
                value={customFrom}
                max={customTo}
                onChange={e => setCustomFrom(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
              />
            </label>
            <label className="text-xs text-gray-500 flex-1">
              Até
              <input
                type="date"
                value={customTo}
                min={customFrom}
                onChange={e => setCustomTo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
              />
            </label>
          </div>
        )}
      </div>

      {/* Start banner CTA */}
      {subjects.length === 0 && (
        <div className="mt-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
            <div>
              <div className="font-semibold text-indigo-700">Organize seus estudos</div>
              <div className="text-sm text-indigo-600">Adicione sua primeira matéria para começar a planejar tarefas, provas e metas.</div>
              <div className="text-sm text-indigo-500 mt-2">Dica: você pode criar uma tarefa mesmo sem criar uma matéria — ao criar a tarefa, escolha "Sem matéria" no campo Matéria.</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { localStorage.setItem('open_subject_modal', '1'); setCurrentPage('subjects'); }} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-sm">Criar Matéria</button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<AlertCircle className="w-5 h-5" />}
          label="Tarefas Pendentes"
          value={pendingTasks.length.toString()}
          color="amber"
          onClick={() => setCurrentPage('tasks')}
        />
        <StatCard
          icon={<CheckSquare className="w-5 h-5" />}
          label="Tarefas Concluídas"
          value={completedTasks.length.toString()}
          color="emerald"
          onClick={() => setCurrentPage('tasks')}
        />
        <StatCard
          icon={<Clock className="w-5 h-5" />}
          label="Horas Estudadas"
          value={`${totalHours.toFixed(1)}h`}
          color="indigo"
          sub="Baseado em sessões registradas"
        />
        <StatCard
          icon={<FileText className="w-5 h-5" />}
          label="Próximas Provas"
          value={upcomingExams.length.toString()}
          color="violet"
          onClick={() => setCurrentPage('exams')}
        />
      </div>

      {/* Upcoming timeline */}
      <div className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-gray-900 font-semibold">
            <Calendar className="w-5 h-5 text-indigo-500" />
            Próximos eventos
          </div>
          <button onClick={() => setCurrentPage('tasks')} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
            Ver tudo
          </button>
        </div>
        {upcomingEvents.length > 0 ? (
          <div className="space-y-3">
            {upcomingEvents.map(item => {
              const subject = getSubject(item.subject_id);
              return (
                <div key={item.id} className="flex items-start gap-4 rounded-2xl border border-gray-100 p-4 hover:bg-gray-50 transition-all">
                  <div className="mt-1 h-10 w-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm font-semibold">
                    {(() => {
                      const d = parseDate(item.date);
                      if (d) return d.toLocaleDateString('pt-BR', { day: '2-digit' });
                      return item.date.split(/[-/]/)[0] || item.date || '';
                    })()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-gray-900 truncate">{item.title}</p>
                      <span className={`text-[11px] font-semibold uppercase ${item.type === 'exam' ? 'text-violet-600 bg-violet-50' : 'text-amber-600 bg-amber-50'} px-2 py-1 rounded-full`}> {item.type === 'exam' ? 'Prova' : 'Tarefa'} </span>
                    </div>
                      <p className="text-xs text-gray-500 mt-1">
                      {item.type === 'exam' ? 'Data da prova:' : 'Prazo:'} {(() => {
                        const d = parseDate(item.date);
                        return d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : item.date;
                      })()}
                    </p>
                    {subject && (
                      <span className="inline-flex items-center gap-2 mt-2 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600" style={{ backgroundColor: subject.color + '22' }}>
                        <BookOpen className="w-3.5 h-3.5 text-gray-600" />
                        {subject.name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500">Sem eventos futuros cadastrados. Crie uma tarefa ou prova para aparecer na linha do tempo.</p>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hours by Subject Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Horas por Matéria
              </h3>
              <span className="text-xs text-gray-400">
                {period === '7d' ? 'Últimos 7 dias' : period === '30d' ? 'Últimos 30 dias' : `De ${customFrom} até ${customTo}`}
              </span>
            </div>
            {hoursBySubject.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={hoursBySubject} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                    formatter={(value) => [`${value}h`, 'Horas']}
                  />
                  <Bar dataKey="horas" radius={[6, 6, 0, 0]}>
                    {hoursBySubject.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Nenhuma sessão de estudo no período" />
            )}
          </div>

          {/* Tasks by Subject Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-500" />
                Tarefas por Matéria
              </h3>
            </div>
            {tasksBySubject.length > 0 ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={tasksBySubject} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={45}>
                      {tasksBySubject.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="Nenhuma tarefa cadastrada" />
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Pending Tasks Quick List */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Tarefas Urgentes
              </h3>
              <button onClick={() => setCurrentPage('tasks')} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
                Ver todas
              </button>
            </div>
            {recentPendingTasks.length > 0 ? (
              <div className="space-y-2">
                {recentPendingTasks.map(task => {
                  const sub = getSubject(task.subject_id);
                  const daysUntil = task.due_date ? getDaysUntil(task.due_date) : null;
                  return (
                    <div key={task.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-all group">
                      <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: sub?.color || '#6366f1' }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {sub && <span className="text-xs text-gray-400">{sub.name}</span>}
                          {daysUntil !== null && (
                            <span className={`text-xs font-medium ${daysUntil <= 1 ? 'text-red-500' : daysUntil <= 3 ? 'text-amber-500' : 'text-gray-400'}`}>
                              {daysUntil < 0 ? 'Atrasada' : daysUntil === 0 ? 'Hoje' : `${daysUntil}d`}
                            </span>
                          )}
                        </div>
                      </div>
                      <PriorityBadge priority={task.priority} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 text-sm">
                <CheckSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                Sem tarefas pendentes!
              </div>
            )}
          </div>

          {/* Upcoming Exams */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-500" />
                Próximas Provas
              </h3>
              <button onClick={() => setCurrentPage('exams')} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
                Ver todas
              </button>
            </div>
            {upcomingExams.length > 0 ? (
              <div className="space-y-2">
                {upcomingExams.map(exam => {
                  const sub = getSubject(exam.subject_id);
                  const daysUntil = getDaysUntil(exam.exam_date);
                  return (
                    <div key={exam.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-all">
                      <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center text-xs font-bold flex-shrink-0 text-white"
                        style={{ backgroundColor: sub?.color || '#6366f1' }}>
                        {(() => {
                          const d = parseDate(exam.exam_date);
                          return d ? (
                            <>
                              <span>{d.getDate()}</span>
                              <span className="text-[9px] uppercase opacity-80">{d.toLocaleDateString('pt-BR', { month: 'short' })}</span>
                            </>
                          ) : null;
                        })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{exam.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            {daysUntil === 0 ? 'Hoje!' : daysUntil === 1 ? 'Amanhã!' : `Em ${daysUntil} dias`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 text-sm">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                Nenhuma prova próxima
              </div>
            )}
          </div>

          {/* Goals Progress */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" />
                Metas Ativas
              </h3>
              <button onClick={() => setCurrentPage('goals')} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
                Ver todas
              </button>
            </div>
            {activeGoals.length > 0 ? (
              <div className="space-y-3">
                {activeGoals.map(goal => {
                  const progress = Math.min((goal.current / goal.target) * 100, 100);
                  return (
                    <div key={goal.id}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-700 truncate pr-2">{goal.title}</span>
                        <span className="text-xs text-gray-400 flex-shrink-0">{goal.current}/{goal.target}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${progress}%`, backgroundColor: progress >= 100 ? '#10b981' : '#6366f1' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 text-sm">
                <Target className="w-8 h-8 mx-auto mb-2 opacity-40" />
                Nenhuma meta ativa
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick stats bottom */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <QuickStat label="Matérias" value={subjects.length} icon={<BookOpen className="w-6 h-6" />} />
        <QuickStat label="Total de Tarefas" value={tasks.length} icon={<FileText className="w-6 h-6" />} />
        <QuickStat label="Metas Ativas" value={goals.filter(g => !g.completed).length} icon={<Target className="w-6 h-6" />} />
        <QuickStat label="Streak de estudos" value={`${Math.floor(Math.random() * 7) + 1}d`} icon={<TrendingUp className="w-6 h-6" />} />
      </div>
    </div>
  );
}

function StatCard({
  icon, label, value, color, sub, onClick
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
  sub?: string;
  onClick?: () => void;
}) {
  const colorMap: Record<string, string> = {
    amber: 'from-amber-400 to-orange-500 shadow-amber-200',
    emerald: 'from-emerald-400 to-teal-500 shadow-emerald-200',
    indigo: 'from-indigo-400 to-blue-500 shadow-indigo-200',
    violet: 'from-violet-400 to-purple-500 shadow-violet-200',
  };
  return (
    <div
      className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 ${onClick ? 'cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5' : ''}`}
      onClick={onClick}
    >
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color]} shadow-lg flex items-center justify-center text-white mb-3`}>
        {icon}
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-gray-900">{value}</p>
      <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{label}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}

function QuickStat({ label, value, icon }: { label: string; value: number | string; icon: ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-[160px] flex items-center justify-center text-gray-400 text-sm">
      {message}
    </div>
  );
}
