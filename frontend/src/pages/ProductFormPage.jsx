import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', category_id: '', quantity: '0', price: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const categoryBody = await api.categories.list();
        setCategories(categoryBody.data);
        if (id) {
          const productBody = await api.products.get(id);
          const product = productBody.data;
          setForm({
            name: product.name,
            description: product.description || '',
            category_id: String(product.category_id),
            quantity: String(product.quantity),
            price: product.price == null ? '' : String(product.price)
          });
        } else if (categoryBody.data.length) {
          setForm((current) => ({ ...current, category_id: String(categoryBody.data[0].id) }));
        }
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!categories.length) {
      setError('Create a category before adding a product');
      return;
    }
    setSubmitting(true);
    try {
      const data = { ...form, category_id: Number(form.category_id), quantity: Number(form.quantity), price: form.price === '' ? null : Number(form.price) };
      if (id) await api.products.update(id, data);
      else await api.products.create(data);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="page-state">Loading product...</div>;

  return (
    <div className="content">
      <header className="page-header"><div><p className="eyebrow">Inventory</p><h1>{id ? 'Edit product' : 'New product'}</h1></div></header>
      <form className="form-card" onSubmit={submit}>
        {error && <div className="alert" role="alert">{error}</div>}
        <div className="form-grid">
          <label>Product name<input name="name" value={form.name} onChange={update} required /></label>
          <label>Category<select name="category_id" value={form.category_id} onChange={update} required><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label>Quantity<input name="quantity" type="number" min="0" step="1" value={form.quantity} onChange={update} required /></label>
          <label>Price (optional)<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={update} /></label>
        </div>
        <label>Description<textarea name="description" value={form.description} onChange={update} rows="4" /></label>
        {!categories.length && <p><button type="button" className="text-button" onClick={() => navigate('/categories/new')}>Create a category first</button></p>}
        <div className="form-actions"><button type="button" className="secondary" onClick={() => navigate('/dashboard')}>Cancel</button><button className="primary" disabled={submitting || !categories.length}>{submitting ? 'Saving...' : 'Save product'}</button></div>
      </form>
    </div>
  );
}
