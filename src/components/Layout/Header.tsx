import { useApp } from '@/context/AppContext';
import { Menu, GraduationCap, Moon } from 'lucide-react';

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard',
  tasks: 'Tarefas',
  subjects: 'Matérias',
  exams: 'Provas',
  goals: 'Metas',
  reports: 'Relatórios',
  settings: 'Configurações',
};

export default function Header() {
  const { setSidebarOpen, currentPage, user, theme, setTheme } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all"
        >
          <Menu className="w-5 h-5" />
        </button>
        {/* Mobile logo */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-indigo-900 text-sm">DS Study</span>
        </div>
        <h2 className="hidden lg:block text-lg font-semibold text-gray-800">{pageTitles[currentPage] || 'DS Study'}</h2>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 transition-all"
          aria-label="Ativar modo escuro"
        >
          <Moon className="w-5 h-5" />
        </button>
        {user && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:block text-sm text-gray-600 font-medium">{user.name.split(' ')[0]}</span>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white font-bold text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
