import { useEffect, useState } from 'react';
import { Search, Filter, DollarSign, Clock } from 'lucide-react';
import { getPrograms, getFinancialAid } from '../api/client';
import type { Program, FinancialAid } from '../types';

const SECTORS = ['All', 'Tech', 'Healthcare', 'Skilled Trades', 'Business', 'Creative', 'Transportation'];
const TYPES = ['All', 'Certificate', 'Bootcamp', 'Associate Degree', 'Diploma', 'Professional Certificate', 'Apprenticeship', 'Bridge Program'];

export default function ProgramDirectory() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [financialAid, setFinancialAid] = useState<FinancialAid[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [showAid, setShowAid] = useState(false);

  const fetchPrograms = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (searchQuery) params.q = searchQuery;
      if (sectorFilter !== 'All') params.sector = sectorFilter;
      if (typeFilter !== 'All') params.program_type = typeFilter;
      const data = await getPrograms(params);
      setPrograms(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
    getFinancialAid().then(setFinancialAid).catch(console.error);
  }, []);

  useEffect(() => {
    fetchPrograms();
  }, [sectorFilter, typeFilter]);

  const handleSearch = () => fetchPrograms();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Program Directory</h1>
        <p className="text-slate-500 text-sm mt-1">
          Powered by <span className="font-medium text-green-600">MongoDB</span> — Full-text search, filters, and aggregation
        </p>
      </div>

      {/* Search + filters */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search programs (MongoDB full-text search)..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
          <button
            onClick={handleSearch}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
          >
            Search
          </button>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="text-sm text-slate-500">Sector:</span>
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAid(!showAid)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              showAid ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            Financial Aid
          </button>
        </div>
      </div>

      {/* Financial Aid */}
      {showAid && (
        <div className="bg-amber-50 rounded-xl p-5 border border-amber-200">
          <h2 className="text-lg font-semibold text-amber-900 mb-3">Financial Aid Resources</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {financialAid.map((aid) => (
              <div key={aid._id} className="bg-white rounded-lg p-4 border border-amber-200">
                <h3 className="font-semibold text-slate-900 text-sm">{aid.name}</h3>
                <span className="inline-block bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full mt-1 mb-2">
                  {aid.type}
                </span>
                <p className="text-xs text-slate-500 mb-2">{aid.description}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Eligibility: {aid.eligibility}</span>
                  <span className="font-semibold text-green-600">{aid.amount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500">{programs.length} program{programs.length !== 1 ? 's' : ''} found</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {programs.map((program) => (
              <div
                key={program._id}
                className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-slate-900 text-sm leading-tight">{program.name}</h3>
                  <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full whitespace-nowrap ml-2">
                    {program.sector}
                  </span>
                </div>
                <span className="inline-block bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full mb-2">
                  {program.type}
                </span>
                <p className="text-sm text-slate-500 mb-3 line-clamp-2">{program.description}</p>

                <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {program.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-3.5 w-3.5" />
                    {program.cost_estimate}
                  </span>
                </div>

                {/* Skills taught */}
                <div className="mb-3">
                  <p className="text-xs font-medium text-slate-400 mb-1">Skills Taught</p>
                  <div className="flex flex-wrap gap-1">
                    {program.skills_taught.map((skill) => (
                      <span key={skill} className="bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Career paths */}
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-1">Leads To</p>
                  <div className="flex flex-wrap gap-1">
                    {program.leads_to_careers.map((career) => (
                      <span key={career} className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                        {career}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
