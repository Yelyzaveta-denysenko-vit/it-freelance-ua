import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

export const DashboardPage = () => {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const promises = [api.get('/notifications')];
    if (user?.role === 'CLIENT') promises.push(api.get('/orders/my'));
    else promises.push(api.get('/applications/my'));

    Promise.all(promises)
      .then(([notif, data]) => {
        setNotifications(notif.data.filter((n: any) => !n.isRead).slice(0, 5));
        if (user?.role === 'CLIENT') setOrders(data.data);
        else setApplications(data.data);
      }).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  const statusColor = (s: string) => ({
    OPEN: 'bg-green-100 text-green-700', IN_PROGRESS: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-gray-100 text-gray-600', PENDING: 'bg-yellow-100 text-yellow-700',
    ACCEPTED: 'bg-green-100 text-green-700', REJECTED: 'bg-red-100 text-red-600'
  }[s] || 'bg-gray-100 text-gray-600');

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Привіт, {user?.name}! 👋</h1>
          <p className="text-gray-500 text-sm">{user?.role === 'CLIENT' ? 'Панель замовника' : 'Панель фрілансера'}</p>
        </div>
        {user?.role === 'CLIENT' && (
          <Link to="/orders/create" className="bg-purple-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-purple-700 transition-colors text-sm">
            + Нове замовлення
          </Link>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Stats */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 text-center">
          <div className="text-3xl font-bold text-purple-600">
            {user?.role === 'CLIENT' ? orders.length : applications.length}
          </div>
          <div className="text-gray-500 text-sm mt-1">{user?.role === 'CLIENT' ? 'Замовлень' : 'Заявок'}</div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5 text-center">
          <div className="text-3xl font-bold text-green-600">
            {user?.role === 'CLIENT'
              ? orders.filter(o => o.status === 'COMPLETED').length
              : applications.filter(a => a.status === 'ACCEPTED').length}
          </div>
          <div className="text-gray-500 text-sm mt-1">{user?.role === 'CLIENT' ? 'Завершено' : 'Прийнято'}</div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5 text-center">
          <div className="text-3xl font-bold text-orange-500">{notifications.length}</div>
          <div className="text-gray-500 text-sm mt-1">Нових сповіщень</div>
        </div>
      </div>

      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Нові сповіщення</h2>
          <div className="space-y-3">
            {notifications.map(n => (
              <div key={n.id} className="flex items-start gap-3 p-3 bg-purple-50 rounded-xl">
                <div className="w-2 h-2 bg-purple-600 rounded-full mt-1.5 shrink-0" />
                <div>
                  <div className="font-medium text-gray-900 text-sm">{n.title}</div>
                  <div className="text-gray-500 text-xs">{n.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders or Applications */}
      <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 mb-4">
          {user?.role === 'CLIENT' ? 'Мої замовлення' : 'Мої заявки'}
        </h2>
        {loading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="animate-pulse h-16 bg-gray-50 rounded-xl" />)}</div>
        ) : (user?.role === 'CLIENT' ? orders : applications).length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            {user?.role === 'CLIENT' ? (
              <>Ще немає замовлень. <Link to="/orders/create" className="text-purple-600 underline">Створити перше</Link></>
            ) : (
              <>Ще немає заявок. <Link to="/orders" className="text-purple-600 underline">Переглянути замовлення</Link></>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {user?.role === 'CLIENT' ? orders.slice(0, 5).map((o: any) => (
              <Link key={o.id} to={`/orders/${o.id}`}
                className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-purple-200 transition-colors">
                <div>
                  <div className="font-medium text-gray-900 text-sm">{o.title}</div>
                  <div className="text-xs text-gray-400">{o._count?.applications || 0} заявок · {format(new Date(o.createdAt), 'd MMM', { locale: uk })}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${statusColor(o.status)}`}>{o.status}</span>
              </Link>
            )) : applications.slice(0, 5).map((a: any) => (
              <Link key={a.id} to={`/orders/${a.order.id}`}
                className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:border-purple-200 transition-colors">
                <div>
                  <div className="font-medium text-gray-900 text-sm">{a.order.title}</div>
                  <div className="text-xs text-gray-400">{a.bidAmount} грн · {format(new Date(a.createdAt), 'd MMM', { locale: uk })}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${statusColor(a.status)}`}>{a.status}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
