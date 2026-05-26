import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';

export const ProfilePage = () => {
  const { user, setUser } = useAuthStore();
  const [skills, setSkills] = useState<any[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<Array<{skillId:string;level:string}>>([]);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { name: user?.name || '', bio: '', hourlyRate: 0 }
  });

  useEffect(() => {
    api.get('/skills').then(r => setSkills(r.data)).catch(() => {});
    if (user?.freelancerProfile) {
      reset({ name: user.name, bio: user.freelancerProfile.bio || '', hourlyRate: user.freelancerProfile.hourlyRate });
      setSelectedSkills(user.freelancerProfile.skills.map(s => ({ skillId: s.skill.id, level: s.level })));
    }
  }, [user]);

  const toggleSkill = (skillId: string) => {
    setSelectedSkills(prev => prev.find(s => s.skillId === skillId)
      ? prev.filter(s => s.skillId !== skillId)
      : [...prev, { skillId, level: 'INTERMEDIATE' }]);
  };

  const onSubmit = async (data: any) => {
    try {
      setError(''); setSuccess(false);
      const res = await api.patch('/users/me', { ...data, skills: selectedSkills });
      setUser(res.data);
      setSuccess(true);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Помилка збереження');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Мій профіль</h1>
      {success && <div className="bg-green-50 text-green-700 rounded-lg px-4 py-3 text-sm mb-6">Збережено!</div>}
      {error && <div className="bg-red-50 text-red-600 rounded-lg px-4 py-3 text-sm mb-6">{error}</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Основна інформація</h2>
          <div className="flex items-center gap-4 mb-2">
            {user?.avatar
              ? <img src={user.avatar} className="w-16 h-16 rounded-full object-cover" />
              : <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold text-2xl">{user?.name?.[0]}</div>}
            <div>
              <div className="font-semibold text-gray-900">{user?.name}</div>
              <div className="text-sm text-gray-500">{user?.email}</div>
              <div className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full inline-block mt-1">{user?.role}</div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ім'я</label>
            <input {...register('name')} className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          {user?.role === 'FREELANCER' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Про себе</label>
                <textarea {...register('bio')} rows={4} placeholder="Розкажіть про свій досвід..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Годинна ставка (грн)</label>
                <input {...register('hourlyRate')} type="number"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>
            </>
          )}
        </div>

        {user?.role === 'FREELANCER' && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Навички</h2>
            <div className="flex flex-wrap gap-2">
              {skills.map(s => (
                <button key={s.id} type="button" onClick={() => toggleSkill(s.id)}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                    selectedSkills.find(sel => sel.skillId === s.id)
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'border-gray-200 text-gray-600 hover:border-purple-400'}`}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <button type="submit" disabled={isSubmitting}
          className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 disabled:opacity-50">
          {isSubmitting ? 'Зберігаємо...' : 'Зберегти зміни'}
        </button>
      </form>
    </div>
  );
};
