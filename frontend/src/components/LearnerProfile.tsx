import { useEffect, useState } from 'react';
import { User, Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import { getLearners, createLearner, updateLearner, deleteLearner, getSkillGap, getCareerRecommendations } from '../api/client';
import type { Learner, SkillGapResult } from '../types';

const CAREERS = [
  'Data Analyst', 'Data Engineer', 'Data Scientist', 'Software Developer',
  'Backend Developer', 'Full Stack Developer', 'Cybersecurity Analyst',
  'Registered Nurse (RN)', 'Licensed Practical Nurse (LPN)', 'Medical Assistant',
  'Electrician', 'HVAC Technician', 'Bookkeeper', 'Graphic Designer', 'CDL Truck Driver',
];

export default function LearnerProfile() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGapResult | null>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [selectedLearner, setSelectedLearner] = useState<Learner | null>(null);

  const [form, setForm] = useState({
    name: '', email: '', current_education: '', skills: '' as string, career_goal: '', state: '',
  });

  const fetchLearners = async () => {
    try {
      const data = await getLearners();
      setLearners(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLearners(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      email: form.email,
      current_education: form.current_education,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      career_goal: form.career_goal,
      state: form.state,
    };

    try {
      if (editingId) {
        await updateLearner(editingId, payload);
      } else {
        await createLearner(payload);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ name: '', email: '', current_education: '', skills: '', career_goal: '', state: '' });
      fetchLearners();
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Error saving learner');
    }
  };

  const handleEdit = (learner: Learner) => {
    setEditingId(learner._id);
    setForm({
      name: learner.name,
      email: learner.email,
      current_education: learner.current_education,
      skills: learner.skills.join(', '),
      career_goal: learner.career_goal,
      state: learner.state,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this learner profile?')) return;
    try {
      await deleteLearner(id);
      if (selectedLearner?._id === id) {
        setSelectedLearner(null);
        setSkillGap(null);
        setRecommendations([]);
      }
      fetchLearners();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnalyze = async (learner: Learner) => {
    setSelectedLearner(learner);
    setSkillGap(null);
    setRecommendations([]);

    try {
      const [gap, recs] = await Promise.all([
        learner.career_goal ? getSkillGap(learner.skills, learner.career_goal) : Promise.resolve(null),
        learner.skills.length > 0 ? getCareerRecommendations(learner.skills) : Promise.resolve([]),
      ]);
      setSkillGap(gap);
      setRecommendations(recs);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Learner Profiles</h1>
          <p className="text-slate-500 text-sm mt-1">
            Powered by <span className="font-medium text-green-600">MongoDB</span> — CRUD operations with Pydantic models
          </p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({ name: '', email: '', current_education: '', skills: '', career_goal: '', state: '' }); }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          New Learner
        </button>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Learner' : 'New Learner'}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Current Education</label>
              <input type="text" value={form.current_education} onChange={(e) => setForm({ ...form, current_education: e.target.value })}
                placeholder="e.g. High School Diploma"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
              <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="e.g. California"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Skills (comma-separated)</label>
              <input type="text" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="e.g. Python, SQL, Excel"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Career Goal</label>
              <select value={form.career_goal} onChange={(e) => setForm({ ...form, career_goal: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="">Select a career...</option>
                {CAREERS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm font-medium flex items-center gap-1.5">
              <Save className="h-4 w-4" />
              {editingId ? 'Update' : 'Create'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="bg-slate-100 text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-200 text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Learner list */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
            </div>
          ) : learners.length === 0 ? (
            <div className="bg-white rounded-xl p-8 border border-slate-200 text-center">
              <User className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No learner profiles yet. Create one to get started!</p>
            </div>
          ) : (
            learners.map((learner) => (
              <div
                key={learner._id}
                className={`bg-white rounded-xl p-5 border shadow-sm cursor-pointer transition-all ${
                  selectedLearner?._id === learner._id ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200 hover:border-slate-300'
                }`}
                onClick={() => handleAnalyze(learner)}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{learner.name}</h3>
                    <p className="text-sm text-slate-500">{learner.email}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(learner); }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(learner._id); }}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {learner.current_education && (
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      {learner.current_education}
                    </span>
                  )}
                  {learner.career_goal && (
                    <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                      Goal: {learner.career_goal}
                    </span>
                  )}
                  {learner.state && (
                    <span className="bg-green-50 text-green-600 px-2 py-0.5 rounded-full">
                      {learner.state}
                    </span>
                  )}
                </div>
                {learner.skills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {learner.skills.map((s) => (
                      <span key={s} className="bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full">{s}</span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Analysis panel */}
        <div className="space-y-4">
          {selectedLearner ? (
            <>
              {/* Skill Gap Analysis */}
              {skillGap && (
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">
                    Skill Gap: {skillGap.target_career}
                  </h3>
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500">Match</span>
                      <span className="font-bold text-indigo-600">{skillGap.match_percentage}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5">
                      <div
                        className="bg-indigo-500 h-2.5 rounded-full transition-all"
                        style={{ width: `${skillGap.match_percentage}%` }}
                      />
                    </div>
                  </div>
                  {skillGap.matched_skills.length > 0 && (
                    <div className="mb-2">
                      <p className="text-xs text-slate-400 mb-1">Skills you have:</p>
                      <div className="flex flex-wrap gap-1">
                        {skillGap.matched_skills.map((s) => (
                          <span key={s} className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {skillGap.missing_skills.length > 0 && (
                    <div className="mb-2">
                      <p className="text-xs text-slate-400 mb-1">Skills to learn:</p>
                      <div className="flex flex-wrap gap-1">
                        {skillGap.missing_skills.map((s) => (
                          <span key={s} className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {skillGap.recommended_programs.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1">Recommended programs:</p>
                      {skillGap.recommended_programs.slice(0, 3).map((p) => (
                        <div key={p.program} className="bg-slate-50 rounded-lg p-2 mb-1 text-xs">
                          <p className="font-medium text-slate-700">{p.program}</p>
                          <p className="text-slate-500">{p.type} • {p.duration}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Career Recommendations */}
              {recommendations.length > 0 && (
                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">Career Matches</h3>
                  <p className="text-xs text-slate-400 mb-2">Based on {selectedLearner.name}'s skills</p>
                  {recommendations.slice(0, 5).map((rec: any) => (
                    <div key={rec.career} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{rec.career}</p>
                        <p className="text-xs text-slate-400">{rec.sector} • {rec.avg_salary}</p>
                      </div>
                      <span className="text-xs font-bold text-indigo-600">{rec.match_pct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-xl p-8 border border-slate-200 text-center">
              <User className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">Click a learner to see skill gap analysis and career recommendations</p>
              <p className="text-xs text-slate-300 mt-1">Uses Neo4j graph queries</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
