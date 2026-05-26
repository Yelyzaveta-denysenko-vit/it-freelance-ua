import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

interface ApplyForm { bidAmount: number; coverLetter: string; deadline: string; }

export const OrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuthStore();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState(false);
  const [applyError, setApplyError] = useState('');
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<ApplyForm>();

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(r => setOrder(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const onApply = async (data: ApplyForm) => {
    try {
      setApplyError('');
      await api.post('/applications', { orderId: id, ...data });
      setApplySuccess(true);
      setApplying(false);
    } catch (e: any) {
      setApplyError(e.response?.data?.error || 'Помилка подачі заявки');
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8"><div className="animate-pulse bg-white rounded-2xl h-96" /></div>;
  if (!order) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-gray-400">Замовлення не знайдено</div>;

  const isClient = user?.id === order.clientId;
  const isFreelancer = user?.role === 'FREELANCER';

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="grid md:grid-cols-3 gap-6">
        {/* Main */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className="text-2xl font-bold text-gray-900">{order.title}</h1>
              <span className={`shrink-0 text-xs px-3 py-1 rounded-full font-medium ${
                order.status === 'OPEN' ? 'bg-green-100 text-green-700' :
                order.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                order.status === 'COMPLETED' ? 'bg-gray-100 text-gray-600' : 'bg-yellow-100 text-yellow-700'
              }`}>{order.status}</span>
            </div>
            <p className="text-gray-600 leading-relaxed whitespace-pre-wrap mb-4">{order.description}</p>
            <div className="flex flex-wrap gap-2">
              {order.skills.map((s: any) => (
                <span key={s.skill.id} className="text-sm px-3 py-1 bg-purple-50 text-purple-700 rounded-full">{s.skill.name}</span>
              ))}
            </div>
          </div>

          {/* Applications (visible to client) */}
          {isClient && order.applications?.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="font-semibold text-gray-900 mb-4">Заявки ({order.applications.length})</h2>
              <div className="space-y-4">
                {order.applications.map((app: any) => (
                  <div key={app.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-2">
                      {app.freelancer.avatar
                        ? <img src={app.freelancer.avatar} className="w-10 h-10 rounded-full" />
                        : <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">{app.freelancer.name[0]}</div>}
                      <div>
                        <Link to={`/freelancers/${app.freelancer.id}`} className="font-medium text-gray-900 hover:text-purple-600">
                          {app.freelancer.name}
                        </Link>
                        {app.freelancer.freelancerProfile?.isVerified && <span className="ml-2 text-xs text-green-600">✓ Verified</span>}
                      </div>
                      <div className="ml-auto font-bold text-purple-600">{app.bidAmount} грн</div>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{app.coverLetter}</p>
                    {order.status === 'OPEN' && app.status === 'PENDING' && (
                      <button onClick={async () => {
                        await api.patch(`/applications/${app.id}/accept`);
                        window.location.reload();
                      }} className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
                        Прийняти
                      </button>
                    )}
                    {app.status !== 'PENDING' && (
                      <span className={`text-xs px-2 py-1 rounded-full ${app.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {app.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Apply form */}
          {isFreelancer && order.status === 'OPEN' && !isClient && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6">
              {applySuccess ? (
                <div className="text-center py-4">
                  <div className="text-3xl mb-2">✅</div>
                  <p className="font-semibold text-gray-900">Заявку подано!</p>
                </div>
              ) : applying ? (
                <>
                  <h2 className="font-semibold text-gray-900 mb-4">Ваша заявка</h2>
                  {applyError && <div className="bg-red-50 text-red-600 rounded-lg p-3 text-sm mb-4">{applyError}</div>}
                  <form onSubmit={handleSubmit(onApply)} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ваша ставка (грн)</label>
                      <input {...register('bidAmount', { required: true })} type="number"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Супровідний лист</label>
                      <textarea {...register('coverLetter', { required: true })} rows={4}
                        placeholder="Чому ви підходите для цього проекту..."
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ваш дедлайн</label>
                      <input {...register('deadline', { required: true })} type="date"
                        className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                    </div>
                    <div className="flex gap-3">
                      <button type="submit" disabled={isSubmitting}
                        className="flex-1 bg-purple-600 text-white py-3 rounded-xl font-semibold hover:bg-purple-700 disabled:opacity-50">
                        Надіслати заявку
                      </button>
                      <button type="button" onClick={() => setApplying(false)}
                        className="px-6 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50">
                        Скасувати
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <button onClick={() => {
                  if (!isAuthenticated()) return;
                  setApplying(true);
                }} className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold hover:bg-purple-700 transition-colors text-lg">
                  Подати заявку
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="text-2xl font-bold text-purple-600 mb-1">{order.budget} грн</div>
            <div className="text-sm text-gray-500">{order.isHourly ? 'За годину' : 'Фіксована ціна'}</div>
            <hr className="my-3" />
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Дедлайн</span>
                <span className="font-medium">{format(new Date(order.deadline), 'd MMM yyyy', { locale: uk })}</span>
              </div>
              <div className="flex justify-between">
                <span>Заявок</span>
                <span className="font-medium">{order.applications?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Опубліковано</span>
                <span className="font-medium">{format(new Date(order.createdAt), 'd MMM', { locale: uk })}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Замовник</h3>
            <Link to={`/freelancers/${order.client.id}`} className="flex items-center gap-3 hover:opacity-80">
              {order.client.avatar
                ? <img src={order.client.avatar} className="w-10 h-10 rounded-full" />
                : <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-600">{order.client.name[0]}</div>}
              <div>
                <div className="font-medium text-gray-900">{order.client.name}</div>
                {order.client.isVerified && <div className="text-xs text-green-600">✓ Verified</div>}
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
