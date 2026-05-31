import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, Award, Clock, CheckSquare, Target, Calendar } from 'lucide-react';

type Period = '7d' | '30d' | 'semester';

export default function Reports() {
  const { tasks, subjects, studySessions, goals, exams } = useApp();
  const [period, setPeriod] = useState<Period>('30d');

  const days = period === '7d' ? 7 : period === '30d' ? 30 : 180;
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];

  const filteredSessions = useMemo(() => studySessions.filter(s => s.date >= cutoff), [studySessions, cutoff]);

  // Total hours
  const totalHours = filteredSessions.reduce((sum, s) => sum + s.duration, 0) / 60;
  // Completed tasks
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  // Completion rate
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  // Active goals with high progress
  const goalsCompleted = goals.filter(g => g.completed).length;

  // Study hours by day (last n days)
  const hoursByDay = useMemo(() => {
    const daysArr = Array.from({ length: Math.min(days, 30) }, (_, i) => {
      const d = new Date(Date.now() - (Math.min(days, 30) - 1 - i) * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const hours = filteredSessions
        .filter(s => s.date === dateStr)
        .reduce((sum, s) => sum + s.duration, 0) / 60;
      return {
        date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        horas: parseFloat(hours.toFixed(1)),
      };
    });
    return daysArr;
  }, [filteredSessions, days]);

  // Hours by subject
  const hoursBySubject = useMemo(() => {
    return subjects.map(sub => {
      const hours = filteredSessions
        .filter(s => s.subject_id === sub.id)
        .reduce((sum, s) => sum + s.duration, 0) / 60;
      const subTasks = tasks.filter(t => t.subject_id === sub.id);
      const tasksDone = subTasks.filter(t => t.status === 'completed').length;
      return {
        name: sub.name,
        horas: parseFloat(hours.toFixed(1)),
        tarefas: subTasks.length,
        concluidas: tasksDone,
        color: sub.color,
        progress: subTasks.length > 0 ? Math.round((tasksDone / subTasks.length) * 100) : 0,
      };
    }).sort((a, b) => b.horas - a.horas);
  }, [filteredSessions, tasks, subjects]);

  // Task status distribution
  const taskStatus = [
    { name: 'Concluídas', value: tasks.filter(t => t.status === 'completed').length, color: '#10b981' },
    { name: 'Em Andamento', value: tasks.filter(t => t.status === 'in_progress').length, color: '#6366f1' },
    { name: 'Pendentes', value: tasks.filter(t => t.status === 'pending').length, color: '#f59e0b' },
  ].filter(d => d.value > 0);

  // Best and worst subject
  const sortedByHours = [...hoursBySubject].sort((a, b) => b.horas - a.horas);
  const best = sortedByHours[0];
  const worst = sortedByHours[sortedByHours.length - 1];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-gray-500 text-sm mt-0.5">Análise do seu desempenho nos estudos</p>
        </div>
        <div className="flex gap-2">
          {(['7d', '30d', 'semester'] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${period === p ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300'}`}>
              {p === '7d' ? '7 dias' : p === '30d' ? '30 dias' : 'Semestre'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard icon={<Clock className="w-5 h-5" />} value={`${totalHours.toFixed(1)}h`} label="Total Estudado" color="indigo" />
        <SummaryCard icon={<CheckSquare className="w-5 h-5" />} value={`${completionRate}%`} label="Taxa de Conclusão" color="emerald" />
        <SummaryCard icon={<Target className="w-5 h-5" />} value={goalsCompleted.toString()} label="Metas Batidas" color="violet" />
        <SummaryCard icon={<Calendar className="w-5 h-5" />} value={exams.filter(e => e.status === 'completed').toString()} label="Provas Realizadas" color="amber" />
      </div>

      {/* Highlights */}
      {subjects.length > 0 && (best || worst) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {best && (
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-sm">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-emerald-600 font-medium">Mais estudada no período</p>
                <p className="text-lg font-bold text-gray-900">{best.name}</p>
                <p className="text-sm text-gray-600">{best.horas}h de estudo</p>
              </div>
            </div>
          )}
          {worst && worst !== best && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-sm">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-amber-600 font-medium">Precisa de mais atenção</p>
                <p className="text-lg font-bold text-gray-900">{worst.name}</p>
                <p className="text-sm text-gray-600">{worst.horas}h de estudo</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart - Daily hours */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            Horas Estudadas por Dia
          </h3>
          {hoursByDay.some(d => d.horas > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={hoursByDay} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} interval={Math.floor(hoursByDay.length / 6)} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}h`, 'Horas']} />
                <Line type="monotone" dataKey="horas" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart message="Nenhuma sessão de estudo registrada" />
          )}
        </div>

        {/* Pie Chart - Task Status */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-500" />
            Status das Tarefas
          </h3>
          {taskStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={taskStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={40}>
                  {taskStatus.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart message="Nenhuma tarefa cadastrada" />
          )}
        </div>

        {/* Bar Chart - Hours by subject */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-violet-500" />
            Horas por Matéria
          </h3>
          {hoursBySubject.some(d => d.horas > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={hoursBySubject} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}h`, 'Horas']} />
                <Bar dataKey="horas" radius={[6, 6, 0, 0]}>
                  {hoursBySubject.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart message="Nenhuma sessão registrada" />
          )}
        </div>

        {/* Subject Performance Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Desempenho por Matéria</h3>
          <div className="space-y-3">
            {hoursBySubject.length === 0 && <p className="text-sm text-gray-400 text-center py-4">Nenhuma matéria</p>}
            {hoursBySubject.map(sub => (
              <div key={sub.name}>
                <div className="flex justify-between mb-1">
                  <span className="text-xs font-medium text-gray-700 truncate">{sub.name}</span>
                  <span className="text-xs text-gray-400">{sub.progress}%</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${sub.progress}%`, backgroundColor: sub.color }} />
                </div>
                <div className="flex justify-between mt-0.5">
                  <span className="text-[10px] text-gray-400">{sub.concluidas}/{sub.tarefas} tarefas</span>
                  <span className="text-[10px] text-gray-400">{sub.horas}h</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon, value, label, color }: {
  icon: React.ReactNode;
  value: string;
  label: string;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    indigo: 'from-indigo-400 to-blue-500 shadow-indigo-200',
    emerald: 'from-emerald-400 to-teal-500 shadow-emerald-200',
    violet: 'from-violet-400 to-purple-500 shadow-violet-200',
    amber: 'from-amber-400 to-orange-500 shadow-amber-200',
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${colorMap[color]} shadow-lg flex items-center justify-center text-white mb-3`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-[160px] flex items-center justify-center text-gray-400 text-sm">{message}</div>
  );
}
