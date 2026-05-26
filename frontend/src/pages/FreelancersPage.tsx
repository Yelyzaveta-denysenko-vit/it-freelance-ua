import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

interface Freelancer {
  id: string; name: string; avatar?: string;
  freelancerProfile: { hourlyRate: number; rating: number; reviewCount: number; isVerified: boolean; bio?: string;
    skills: Array<{ skill: { id: string; name: string }; level: string }> };
}

export const FreelancersPage = () => {
  const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minRate, setMinRate] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [page, setPage] = useState(1);
  const [skills, setSkills] = useState<string[]>([]);
  const [allSkills, setAllSkills] = useState<Array<{id:string;name:string}>>([]);

  useEffect(() => {
    api.get('/skills').then(r => setAllSkills(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: any = { page, limit: 12 };
    if (search) params.search = search;
    if (minRate) params.minRate = minRate;
    if (maxRate) params.maxRate = maxRate;
    if (isVerified) params.isVerified = 'true';
    if (skills.length) params.skills = skills.join(',');

    api.get('/users/freelancers', { params })
      .then(r => { setFreelancers(r.data.freelancers); setTotal(r.data.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, minRate, maxRate, isVerified, skills, page]);

  const toggleSkill = (name: string) => {
    setSkills(prev => prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]);
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar filters */}
        <aside className="md:w-64 shrink-0">
          <div className="bg-white rounded-2xl border border-gray-100 p-5 sticky top-20">
            <h3 className="font-semibold text-gray-900 mb-4">Фільтри</h3>

            <div className="mb-4">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Пошук</label>
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Ім'я або навичка..."
                className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
            </div>

            <div className="mb-4">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Ставка (грн/год)</label>
              <div className="flex gap-2 mt-1">
                <input value={minRate} onChange={e => { setMinRate(e.target.value); setPage(1); }}
                  placeholder="від" type="number"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
                <input value={maxRate} onChange={e => { setMaxRate(e.target.value); setPage(1); }}
                  placeholder="до" type="number"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
              </div>
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isVerified}
                  onChange={e => { setIsVerified(e.target.checked); setPage(1); }}
                  className="w-4 h-4 text-purple-600 rounded" />
                <span className="text-sm text-gray-700">Тільки верифіковані</span>
              </label>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Навички</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {allSkills.slice(0, 20).map(s => (
                  <button key={s.id} onClick={() => toggleSkill(s.name)}
                    className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                      skills.includes(s.name)
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'border-gray-200 text-gray-600 hover:border-purple-400'}`}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Freelancer grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-900">IT-фрілансери <span className="text-gray-400 font-normal text-lg">({total})</span></h1>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse h-52" />
              ))}
            </div>
          ) : freelancers.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-4xl mb-3">🔍</div>
              <p>Фрілансерів не знайдено</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {freelancers.map(f => (
                <Link key={f.id} to={`/freelancers/${f.id}`}
                  className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3 mb-3">
                    {f.avatar
                      ? <img src={f.avatar} className="w-12 h-12 rounded-full object-cover" alt={f.name} />
                      : <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold text-lg">{f.name[0]}</div>
                    }
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{f.name}</div>
                      {f.freelancerProfile.isVerified && (
                        <span className="text-xs text-green-600 font-medium">✓ Verified</span>
                      )}
                    </div>
                  </div>
                  {f.freelancerProfile.bio && (
                    <p className="text-xs text-gray-500 mb-3 line-clamp-2">{f.freelancerProfile.bio}</p>
                  )}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {f.freelancerProfile.skills.slice(0, 3).map(s => (
                      <span key={s.skill.id} className="text-xs px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full">
                        {s.skill.name}
                      </span>
                    ))}
                    {f.freelancerProfile.skills.length > 3 && (
                      <span className="text-xs text-gray-400">+{f.freelancerProfile.skills.length - 3}</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-gray-900">{f.freelancerProfile.hourlyRate} грн/год</span>
                    <span className="text-yellow-500">★ {f.freelancerProfile.rating.toFixed(1)} ({f.freelancerProfile.reviewCount})</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
