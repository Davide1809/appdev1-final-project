import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import CategoriesPage from './pages/CategoriesPage';
import ProductFormPage from './pages/ProductFormPage';
import CategoryFormPage from './pages/CategoryFormPage';

function Protected({ user, loading, children }) {
  if (loading) return <div className="page-state">Checking session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.me()
      .then((body) => setUser(body.user))
      .catch((error) => {
        if (error.status !== 401) console.error(error);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      navigate('/login');
    }
  }

  function shell(children) {
    return (
      <div className="app-shell">
        <aside className="sidebar">
          <button className="brand" onClick={() => navigate('/dashboard')}><span className="brand-mark">I</span> Inventory</button>
          <nav>
            <button onClick={() => navigate('/dashboard')}>Overview</button>
            <button onClick={() => navigate('/categories')}>Categories</button>
          </nav>
          <button className="logout" onClick={logout}>Log out</button>
        </aside>
        <main>{children}</main>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" onAuth={setUser} />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" onAuth={setUser} />} />
      <Route path="/dashboard" element={<Protected user={user} loading={loading}>{shell(<Dashboard user={user} />)}</Protected>} />
      <Route path="/categories" element={<Protected user={user} loading={loading}>{shell(<CategoriesPage />)}</Protected>} />
      <Route path="/categories/new" element={<Protected user={user} loading={loading}>{shell(<CategoryFormPage />)}</Protected>} />
      <Route path="/categories/:id/edit" element={<Protected user={user} loading={loading}>{shell(<CategoryFormPage />)}</Protected>} />
      <Route path="/products/new" element={<Protected user={user} loading={loading}>{shell(<ProductFormPage />)}</Protected>} />
      <Route path="/products/:id/edit" element={<Protected user={user} loading={loading}>{shell(<ProductFormPage />)}</Protected>} />
      <Route path="*" element={<Navigate to={loading ? '/login' : user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
