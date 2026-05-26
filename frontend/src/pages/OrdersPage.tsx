import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';

interface Order {
  id: string; title: string; description: string; budget: number; isHourly: boolean;
  status: string; deadline: string; createdAt: string;
  client: { id: string; name: string; avatar?: string };
  skills: Array<{ skill: { id: string; name: string } }>;
  _count: { applications: number };
}

export const OrdersPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    api.get('/orders', { params: { page, limit: 15, status: 'OPEN', search: search || undefined } })
      .then(r => { setOrders(r.data.orders); setTotal(r.data.total); })
      .catch(() => {}).finally(() => setLoading(false));
  }, [search, page]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Замовлення <span className="text-gray-400 font-normal">({total})</span></h1>
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Пошук замовлень..."
          className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 w-64" />
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(5)].map((_, i) => <div key={i} className="bg-white rounded-2xl border h-28 animate-pulse" />)}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-gray-400"><div className="text-4xl mb-3">📋</div><p>Замовлень не знайдено</p></div>
      ) : (
        <div className="space-y-4">
          {orders.map(o => (
            <Link key={o.id} to={`/orders/${o.id}`}
              className="block bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-1">{o.title}</h3>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{o.description}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {o.skills.map(s => (
                      <span key={s.skill.id} className="text-xs px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full">{s.skill.name}</span>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span>👤 {o.client.name}</span>
                    <span>📅 до {format(new Date(o.deadline), 'd MMM', { locale: uk })}</span>
                    <span>💬 {o._count.applications} заявок</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-purple-600 text-lg">{o.budget} грн</div>
                  <div className="text-xs text-gray-400">{o.isHourly ? '/год' : 'фіксована'}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
