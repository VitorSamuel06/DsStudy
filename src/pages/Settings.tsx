import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { User, Bell, LogOut, ChevronRight, GraduationCap, Shield, Moon, Sun } from 'lucide-react';
import Modal from '@/components/ui/Modal';

export default function Settings() {
  const { user, logout, addStudySession, subjects, theme, setTheme } = useApp();
  const [logStudyOpen, setLogStudyOpen] = useState(false);
  const [studySubject, setStudySubject] = useState('');
  const [studyDuration, setStudyDuration] = useState('60');
  const [studyFocus, setStudyFocus] = useState('');
  const [studyDate, setStudyDate] = useState(new Date().toISOString().split('T')[0]);
  const [studyLoading, setStudyLoading] = useState(false);
  const [studyError, setStudyError] = useState<string | null>(null);

  useEffect(() => {
    if (localStorage.getItem('study_log_open') === '1') {
      setLogStudyOpen(true);
      localStorage.removeItem('study_log_open');
    }
  }, []);

  const handleLogStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyDuration) return;
    setStudyLoading(true);
    try {
      await addStudySession({
        subject_id: studySubject || null,
        duration: parseInt(studyDuration),
        date: studyDate,
        focus: studyFocus.trim() || null,
      });
      setLogStudyOpen(false);
      setStudyDuration('60');
      setStudySubject('');
      setStudyFocus('');
    } catch (err) {
      console.error('Erro ao registrar sessão de estudo:', err);
      try {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        setStudyError(String(msg));
      } catch {
        setStudyError('Erro desconhecido ao registrar sessão.');
      }
      // optionally could show feedback to user here
    } finally {
      setStudyLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="text-gray-500 text-sm mt-0.5">Gerencie sua conta e preferências</p>
      </div>

      {/* Profile Card */}
      <div className="bg-gradient-to-r from-indigo-500 to-violet-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-200">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl font-bold shadow-inner">
            {user?.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xl font-bold">{user?.name}</p>
            <p className="text-indigo-200 text-sm">{user?.email}</p>
            <span className="mt-1 inline-block text-xs bg-white/20 px-3 py-1 rounded-full">Conta Ativa</span>
          </div>
        </div>
      </div>

      {/* Theme Switch */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-800">Aparência</h3>
          <p className="text-xs text-gray-500 mt-0.5">Escolha entre modo claro e escuro para todo o app.</p>
        </div>
        <div className="p-5">
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 font-medium transition-all"
          >
            <span>{theme === 'dark' ? 'Desativar modo escuro' : 'Ativar modo escuro'}</span>
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Study Session Logger */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-800">Registrar Sessão de Estudo</h3>
          <p className="text-xs text-gray-500 mt-0.5">Adicione sessões em minutos; o app soma essas sessões e mostra as horas estudadas no painel.</p>
        </div>
        <button
          onClick={() => setLogStudyOpen(true)}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-all text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">Registrar sessão de estudo</span>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Account Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-800">Conta</h3>
        </div>
        <SettingItem icon={<User className="w-5 h-5 text-indigo-500" />} label="Perfil" description={user?.email || ''} />
        <SettingItem icon={<Shield className="w-5 h-5 text-emerald-500" />} label="Segurança" description="Alterar senha" />
        <SettingItem icon={<Bell className="w-5 h-5 text-amber-500" />} label="Notificações" description="Configurar lembretes" />
      </div>

      {/* App Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h3 className="font-semibold text-gray-800">Sobre o App</h3>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Versão</span>
            <span className="text-sm font-medium text-gray-800">1.0.0</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Desenvolvido por</span>
            <span className="text-sm font-medium text-gray-800">Vitor Samuel Nunes da Silva</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Armazenamento</span>
            <span className="text-sm font-medium text-indigo-600">Local + Nuvem</span>
          </div>
        </div>
      </div>

      {/* Logout */}
      <button
        onClick={logout}
        className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-2xl font-medium transition-all"
      >
        <LogOut className="w-5 h-5" />
        Sair da conta
      </button>

      {/* Log Study Modal */}
      <Modal open={logStudyOpen} onClose={() => setLogStudyOpen(false)} title="Registrar Sessão de Estudo" size="sm">
        <form onSubmit={handleLogStudy} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Matéria</label>
            <select value={studySubject} onChange={e => setStudySubject(e.target.value)} className="input-base">
              <option value="">Sem matéria específica</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Duração (minutos) *</label>
            <input
              required type="number" min="1" max="600"
              value={studyDuration}
              onChange={e => setStudyDuration(e.target.value)}
              placeholder="Ex: 60"
              className="input-base"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Foco da sessão</label>
            <input
              type="text"
              value={studyFocus}
              onChange={e => setStudyFocus(e.target.value)}
              placeholder="Ex: revisão de derivadas ou leitura de capítulo"
              className="input-base"
            />
            <p className="text-xs text-gray-400 mt-1">Descreva o que você estudou nesta sessão para registrar melhor o foco.</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Data</label>
            <input type="date" value={studyDate} onChange={e => setStudyDate(e.target.value)} className="input-base" />
          </div>
          <div className="flex gap-3 pt-1">
            {studyError && <div className="text-sm text-red-500 px-3">{studyError}</div>}
            <button type="button" onClick={() => setLogStudyOpen(false)} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all">
              Cancelar
            </button>
            <button type="submit" disabled={studyLoading} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2">
              {studyLoading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Registrar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function SettingItem({ icon, label, description }: { icon: React.ReactNode; label: string; description: string }) {
  return (
    <div className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-all cursor-pointer border-b border-gray-50 last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-800">{label}</p>
          <p className="text-xs text-gray-400">{description}</p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-gray-400" />
    </div>
  );
}
