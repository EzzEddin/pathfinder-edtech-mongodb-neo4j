import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Network, GraduationCap, MessageCircle, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';
import { getProgramStats, getCareers } from '../api/client';
import type { Career, ProgramStats } from '../types';

export default function Dashboard() {
  const [stats, setStats] = useState<ProgramStats | null>(null);
  const [careers, setCareers] = useState<Career[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getProgramStats(), getCareers()])
      .then(([s, c]) => {
        setStats(s);
        setCareers(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome to Pathfinder</h1>
        <p className="text-indigo-100 text-lg max-w-2xl">
          Your AI-powered guide to education and career pathways. Explore programs,
          visualize career paths, and get personalized guidance.
        </p>
        <div className="flex gap-3 mt-6">
          <Link
            to="/chat"
            className="bg-white text-indigo-700 px-5 py-2.5 rounded-lg font-semibold hover:bg-indigo-50 transition-colors flex items-center gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            Talk to AI Guide
          </Link>
          <Link
            to="/graph"
            className="bg-indigo-500/30 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-indigo-500/50 transition-colors border border-indigo-400/30 flex items-center gap-2"
          >
            <Network className="h-4 w-4" />
            Explore Pathways
          </Link>
        </div>
      </div>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-green-100 p-2 rounded-lg">
                <GraduationCap className="h-5 w-5 text-green-600" />
              </div>
              <span className="text-sm font-medium text-slate-500">Programs</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stats.total_programs}</p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-blue-100 p-2 rounded-lg">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-slate-500">Careers</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{careers.length}</p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-purple-100 p-2 rounded-lg">
                <BarChart3 className="h-5 w-5 text-purple-600" />
              </div>
              <span className="text-sm font-medium text-slate-500">Sectors</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stats.by_sector.length}</p>
          </div>
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-amber-100 p-2 rounded-lg">
                <DollarSign className="h-5 w-5 text-amber-600" />
              </div>
              <span className="text-sm font-medium text-slate-500">Avg Skills/Program</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stats.avg_skills_per_program}</p>
          </div>
        </div>
      )}

      {/* Programs by sector */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Programs by Sector</h2>
            <div className="space-y-3">
              {stats.by_sector.map((s) => (
                <div key={s._id} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{s._id}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{ width: `${(s.count / stats.total_programs) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-slate-700 w-6 text-right">{s.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Programs by Type</h2>
            <div className="space-y-3">
              {stats.by_type.map((t) => (
                <div key={t._id} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{t._id}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full"
                        style={{ width: `${(t.count / stats.total_programs) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-slate-700 w-6 text-right">{t.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Careers grid */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Explore Careers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {careers.map((career) => (
            <Link
              key={career._id}
              to={`/graph?node=${encodeURIComponent(career.name)}`}
              className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {career.name}
                </h3>
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full whitespace-nowrap">
                  {career.sector}
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-3 line-clamp-2">{career.description}</p>
              <p className="text-sm font-semibold text-green-600">{career.avg_salary}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Tech stack banner */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white">
        <h2 className="text-lg font-semibold mb-3">Architecture</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
          {[
            { label: 'MongoDB', desc: 'Document DB', color: 'bg-green-500/20 text-green-400' },
            { label: 'Neo4j', desc: 'Graph DB', color: 'bg-blue-500/20 text-blue-400' },
            { label: 'FastAPI', desc: 'Python Backend', color: 'bg-teal-500/20 text-teal-400' },
            { label: 'OpenAI', desc: 'RAG Pipeline', color: 'bg-purple-500/20 text-purple-400' },
            { label: 'React', desc: 'TypeScript UI', color: 'bg-cyan-500/20 text-cyan-400' },
          ].map((tech) => (
            <div key={tech.label} className={`${tech.color} rounded-lg p-3`}>
              <p className="font-bold text-sm">{tech.label}</p>
              <p className="text-xs opacity-80">{tech.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
