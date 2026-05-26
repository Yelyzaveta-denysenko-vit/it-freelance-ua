import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../api/client';

interface OrderForm {
  title: string; description: string; budget: number;
  isHourly: boolean; deadline: string;
}

export const CreateOrderPage = () => {
  const navigate = useNavigate();
  const [skills, setSkills] = useState<Array<{id:string;name:string;category:string}>>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<OrderForm>();

  useEffect(() => {
    api.get('/skills').then(r => setSkills(r.data)).catch(() => {});
  }, []);

  const toggleSkill = (id: string) => {
    setSelectedSkills(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const onSubmit = async (data: OrderForm) => {
    try {
      setError('');
      const res = await api.post('/orders', { ...data, skillIds: selectedSkills });
      navigate(`/orders/${res.data.id}`);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Помилка створення замовлення');
    }
  };

  const categories = [...new Set(skills.map(s => s.category))];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Нове замовлення</h1>
      {error && <div className="bg-red-50 text-red-600 rounded-lg px-4 py-3 text-sm mb-6">{error}</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Основна інформація</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Назва проекту *</label>
            <input {...register('title', { required: true })} placeholder="Розробка сайту / мобільного додатку..."
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Опис *</label>
            <textarea {...register('description', { required: true })} rows={5}
              placeholder="Детально опишіть задачу, вимоги та очікувані результати..."
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900">Бюджет та терміни</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Бюджет (грн) *</label>
              <input {...register('budget', { required: true, min: 1 })} type="number"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Дедлайн *</label>
              <input {...register('deadline', { required: true })} type="date"
                min={new Date().toISOString().split('T')[0]}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input {...register('isHourly')} type="checkbox"
              className="w-4 h-4 text-purple-600 rounded" />
            <span className="text-sm text-gray-700">Погодинна оплата (бюджет — ставка/год)</span>
          </label>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Необхідні навички</h2>
          {categories.map(cat => (
            <div key={cat} className="mb-4">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">{cat}</p>
              <div className="flex flex-wrap gap-2">
                {skills.filter(s => s.category === cat).map(s => (
                  <button key={s.id} type="button" onClick={() => toggleSkill(s.id)}
                    className={`text-sm px-3 py-1 rounded-full border transition-colors ${
                      selectedSkills.includes(s.id)
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'border-gray-200 text-gray-600 hover:border-purple-400'}`}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <button type="submit" disabled={isSubmitting}
          className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 text-lg">
          {isSubmitting ? 'Публікуємо...' : 'Опублікувати замовлення'}
        </button>
      </form>
    </div>
  );
};
