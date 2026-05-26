import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';

interface RegisterForm { name: string; email: string; password: string; role: string; }

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const [error, setError] = useState('');
  const defaultRole = searchParams.get('role') || 'CLIENT';
  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm<RegisterForm>({
    defaultValues: { role: defaultRole }
  });
  const role = watch('role');

  const onSubmit = async (data: RegisterForm) => {
    try {
      setError('');
      const res = await api.post('/auth/register', data);
      setAuth(res.data.user, res.data.accessToken, res.data.refreshToken);
      navigate('/dashboard');
    } catch (e: any) {
      setError(e.response?.data?.error || 'Помилка реєстрації');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Реєстрація</h1>
          <p className="text-gray-500 text-sm mb-6">Оберіть тип акаунту та заповніть дані</p>

          {error && <div className="bg-red-50 text-red-600 rounded-lg px-4 py-3 text-sm mb-6">{error}</div>}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Role selector */}
            <div className="grid grid-cols-2 gap-3 mb-2">
              {[{ val: 'CLIENT', label: '👔 Замовник', desc: 'Шукаю фахівця' },
                { val: 'FREELANCER', label: '💻 Фрілансер', desc: 'Шукаю проекти' }
              ].map(r => (
                <label key={r.val}
                  className={`border-2 rounded-xl p-3 cursor-pointer transition-colors text-center
                    ${role === r.val ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}>
                  <input {...register('role')} type="radio" value={r.val} className="hidden" />
                  <div className="font-semibold text-sm text-gray-900">{r.label}</div>
                  <div className="text-xs text-gray-500">{r.desc}</div>
                </label>
              ))}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ім'я</label>
              <input {...register('name', { required: true })} placeholder="Іван Петренко"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input {...register('email', { required: true })} type="email" placeholder="your@email.com"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Пароль</label>
              <input {...register('password', { required: true, minLength: 8 })} type="password" placeholder="Мінімум 8 символів"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>

            <button type="submit" disabled={isSubmitting}
              className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50">
              {isSubmitting ? 'Реєструємо...' : 'Зареєструватись'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Вже є акаунт?{' '}
            <Link to="/login" className="text-purple-600 font-medium hover:underline">Увійти</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
