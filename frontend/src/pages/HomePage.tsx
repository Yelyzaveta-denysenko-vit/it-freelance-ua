import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../api/client';

export const HomePage = () => {
  const [stats, setStats] = useState({ freelancers: 0, orders: 0, completed: 0 });

  useEffect(() => {
    Promise.all([
      api.get('/users/freelancers?limit=1'),
      api.get('/orders?status=OPEN&limit=1'),
      api.get('/orders?status=COMPLETED&limit=1'),
    ]).then(([f, o, c]) => {
      setStats({ freelancers: f.data.total || 0, orders: o.data.total || 0, completed: c.data.total || 0 });
    }).catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-purple-700 to-purple-900 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            Знайди перевіреного IT-фахівця за 24 години
          </h1>
          <p className="text-xl text-purple-200 mb-10 max-w-2xl mx-auto">
            Українська платформа для пошуку IT-фрілансерів з верифікацією навичок та захищеними платежами в гривні
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/freelancers"
              className="bg-white text-purple-700 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-purple-50 transition-colors">
              Знайти фахівця
            </Link>
            <Link to="/register?role=FREELANCER"
              className="border-2 border-white text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white/10 transition-colors">
              Стати фрілансером
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-white py-12 border-b">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-3 gap-8 text-center">
          <div>
            <div className="text-3xl font-bold text-purple-600">{stats.freelancers}+</div>
            <div className="text-gray-500 mt-1">IT-фрілансерів</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-purple-600">{stats.orders}+</div>
            <div className="text-gray-500 mt-1">Активних замовлень</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-purple-600">{stats.completed}+</div>
            <div className="text-gray-500 mt-1">Завершених проектів</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Чому ІТ-Фріланс UA?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: '🛡️', title: 'Верифіковані фахівці', desc: 'Всі фрілансери проходять перевірку навичок. Значок Verified гарантує кваліфікацію.' },
              { icon: '💳', title: 'Захищені платежі', desc: 'Ескроу-система в гривні через LiqPay. Гроші надходять фрілансеру лише після підтвердження роботи.' },
              { icon: '🇺🇦', title: 'Українська платформа', desc: 'Інтерфейс українською, підтримка 9:00–21:00 за Київським часом, розуміння локального ринку.' },
            ].map(f => (
              <div key={f.title} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center">
                <div className="text-4xl mb-4">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-purple-50 py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Готові розпочати?</h2>
          <p className="text-gray-500 mb-8">Зареєструйтесь безкоштовно та знайдіть першого клієнта або фахівця вже сьогодні</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register?role=CLIENT"
              className="bg-purple-600 text-white px-8 py-4 rounded-xl font-semibold hover:bg-purple-700 transition-colors">
              Замовити роботу
            </Link>
            <Link to="/orders"
              className="border border-purple-600 text-purple-600 px-8 py-4 rounded-xl font-semibold hover:bg-purple-50 transition-colors">
              Переглянути замовлення
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
