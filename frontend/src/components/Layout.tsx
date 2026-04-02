import { NavLink, Outlet } from 'react-router-dom';
import { Compass, Network, GraduationCap, MessageCircle, User } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', icon: Compass, label: 'Dashboard' },
  { to: '/graph', icon: Network, label: 'Pathway Graph' },
  { to: '/programs', icon: GraduationCap, label: 'Programs' },
  { to: '/chat', icon: MessageCircle, label: 'AI Guide' },
  { to: '/profile', icon: User, label: 'Learner Profile' },
];

export default function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top nav */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Compass className="h-7 w-7 text-indigo-600" />
              <span className="text-xl font-bold text-slate-900 tracking-tight">
                Pathfinder
              </span>
              <span className="hidden sm:inline text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium ml-2">
                AI Career Guide
              </span>
            </div>
            <nav className="flex items-center gap-1">
              {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden md:inline">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-sm text-slate-500">
          <p>
            Pathfinder Demo — Built with{' '}
            <span className="font-medium text-slate-700">FastAPI</span> +{' '}
            <span className="font-medium text-green-700">MongoDB</span> +{' '}
            <span className="font-medium text-blue-700">Neo4j</span> +{' '}
            <span className="font-medium text-purple-700">OpenAI</span> +{' '}
            <span className="font-medium text-cyan-700">React</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
