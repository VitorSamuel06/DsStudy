import { AppProvider, useApp } from '@/context/AppContext';
import AuthPage from '@/pages/AuthPage';
import Dashboard from '@/pages/Dashboard';
import Tasks from '@/pages/Tasks';
import Subjects from '@/pages/Subjects';
import Exams from '@/pages/Exams';
import Goals from '@/pages/Goals';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import Sidebar from '@/components/Layout/Sidebar';
import Header from '@/components/Layout/Header';

function AppContent() {
  const { user, authLoading, currentPage } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 to-violet-900">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center mx-auto mb-4 shadow-2xl">
            <span className="text-3xl">🎓</span>
          </div>
          <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-indigo-300 text-sm mt-3">Carregando DS Study...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const pages: Record<string, React.ReactNode> = {
    dashboard: <Dashboard />,
    tasks: <Tasks />,
    subjects: <Subjects />,
    exams: <Exams />,
    goals: <Goals />,
    reports: <Reports />,
    settings: <Settings />,
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          {pages[currentPage] || <Dashboard />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
