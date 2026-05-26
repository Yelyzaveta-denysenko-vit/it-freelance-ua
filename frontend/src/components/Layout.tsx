import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useState, useEffect } from 'react';
import api from '../api/client';

export const Layout = () => {
  const { user, logout, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) {
      api.get('/notifications').then(r => {
        setUnreadCount(r.data.filter((n: any) => !n.isRead).length);
      }).catch(() => {});
    }
  }, [isAuthenticated()]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">IT</span>
              </div>
              <span className="font-bold text-gray-900 text-lg">Фріланс UA</span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/freelancers" className="text-gray-600 hover:text-purple-600 transition-colors text-sm font-medium">
                Фрілансери
              </Link>
              <Link to="/orders" className="text-gray-600 hover:text-purple-600 transition-colors text-sm font-medium">
                Замовлення
              </Link>

              {isAuthenticated() ? (
                <div className="flex items-center gap-4">
                  <Link to="/chats" className="relative text-gray-600 hover:text-purple-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </Link>

                  {user?.role === 'CLIENT' && (
                    <Link to="/orders/create"
                      className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                      + Замовлення
                    </Link>
                  )}

                  <div className="relative">
                    <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2">
                      {user?.avatar
                        ? <img src={user.avatar} className="w-8 h-8 rounded-full object-cover" alt={user.name} />
                        : <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="text-purple-600 font-semibold text-sm">{user?.name?.[0]}</span>
                          </div>
                      }
                    </button>
                    {menuOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                        <Link to="/dashboard" onClick={() => setMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-purple-50">
                          Дашборд
                        </Link>
                        <Link to="/profile" onClick={() => setMenuOpen(false)}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-purple-50">
                          Профіль
                        </Link>
                        <hr className="my-1" />
                        <button onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                          Вийти
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link to="/login" className="text-gray-600 hover:text-purple-600 text-sm font-medium">
                    Увійти
                  </Link>
                  <Link to="/register"
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
                    Реєстрація
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Page content */}
      <main onClick={() => setMenuOpen(false)}>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-8 text-center text-gray-500 text-sm">
          © 2025 ІТ-Фріланс UA — Платформа для IT-фрілансерів в Україні
        </div>
      </footer>
    </div>
  );
};
