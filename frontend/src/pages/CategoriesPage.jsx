import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function load() {
    setLoading(true);
    setError('');
    try {
      const body = await api.categories.list();
      setCategories(body.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function removeCategory(category) {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    try {
      await api.categories.remove(category.id);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="content">
      <header className="page-header">
        <div><p className="eyebrow">Organization</p><h1>Categories</h1></div>
        <button className="primary" onClick={() => navigate('/categories/new')}>+ Add category</button>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {loading ? <div className="page-state">Loading categories...</div> : categories.length === 0 ? (
        <div className="empty-state"><h2>No categories yet</h2><p>Create a category before adding products.</p></div>
      ) : (
        <div className="card-grid">{categories.map((category) => (
          <article className="card" key={category.id}>
            <h2>{category.name}</h2>
            <p>{category.description || 'No description'}</p>
            <div className="row-actions"><button onClick={() => navigate(`/categories/${category.id}/edit`)}>Edit</button><button className="danger-text" onClick={() => removeCategory(category)}>Delete</button></div>
          </article>
        ))}</div>
      )}
    </div>
  );
}
