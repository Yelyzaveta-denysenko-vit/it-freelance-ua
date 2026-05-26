import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';

export const FreelancerProfilePage = () => {
  const { id } = useParams<{ id: string }>();
  const [freelancer, setFreelancer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/users/${id}`)
      .then(r => setFreelancer(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8"><div className="animate-pulse bg-white rounded-2xl h-96" /></div>;
  if (!freelancer) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-gray-400">Профіль не знайдено</div>;

  const profile = freelancer.freelancerProfile;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="grid md:grid-cols-3 gap-6">
        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center">
            {freelancer.avatar
              ? <img src={freelancer.avatar} className="w-24 h-24 rounded-full mx-auto mb-3 object-cover" />
              : <div className="w-24 h-24 bg-purple-100 rounded-full mx-auto mb-3 flex items-center justify-center text-purple-600 font-bold text-3xl">{freelancer.name[0]}</div>}
            <h1 className="text-xl font-bold text-gray-900">{freelancer.name}</h1>
            {profile?.isVerified && <div className="text-sm text-green-600 mt-1">✓ Verified Pro</div>}
            {profile && (
              <>
                <div className="flex items-center justify-center gap-1 mt-2 text-yellow-500">
                  {'★★★★★'.slice(0, Math.round(profile.rating || 0))}
                  <span className="text-gray-600 text-sm ml-1">{(profile.rating || 0).toFixed(1)} ({profile.reviewCount})</span>
                </div>
                <div className="text-2xl font-bold text-purple-600 mt-3">{profile.hourlyRate} грн/год</div>
              </>
            )}
          </div>

          {profile?.skills?.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Навички</h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((s: any) => (
                  <span key={s.skill.id} className="text-sm px-2 py-1 bg-purple-50 text-purple-700 rounded-full">
                    {s.skill.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main */}
        <div className="md:col-span-2 space-y-6">
          {profile?.bio && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-3">Про себе</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
            </div>
          )}

          {freelancer.reviewsReceived?.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Відгуки ({freelancer.reviewsReceived.length})</h2>
              <div className="space-y-4">
                {freelancer.reviewsReceived.map((r: any) => (
                  <div key={r.id} className="border-b border-gray-50 pb-4 last:border-0">
                    <div className="flex items-center gap-3 mb-2">
                      {r.fromUser.avatar
                        ? <img src={r.fromUser.avatar} className="w-8 h-8 rounded-full" />
                        : <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-bold text-sm">{r.fromUser.name[0]}</div>}
                      <div>
                        <div className="font-medium text-gray-900 text-sm">{r.fromUser.name}</div>
                        <div className="text-yellow-500 text-xs">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
