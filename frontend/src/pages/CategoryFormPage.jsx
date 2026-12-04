import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

export default function CategoryFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.categories.get(id)
      .then((body) => setForm({ name: body.data.name, description: body.data.description || '' }))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (id) await api.categories.update(id, form);
      else await api.categories.create(form);
      navigate('/categories');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="page-state">Loading category...</div>;

  return (
    <div className="content">
      <header className="page-header"><div><p className="eyebrow">Categories</p><h1>{id ? 'Edit category' : 'New category'}</h1></div></header>
      <form className="form-card" onSubmit={submit}>
        {error && <div className="alert" role="alert">{error}</div>}
        <label>Category name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
        <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="4" /></label>
        <div className="form-actions"><button type="button" className="secondary" onClick={() => navigate('/categories')}>Cancel</button><button className="primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save category'}</button></div>
      </form>
    </div>
  );
}
