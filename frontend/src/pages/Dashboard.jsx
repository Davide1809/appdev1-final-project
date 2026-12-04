import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function Dashboard({ user }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [productBody, categoryBody] = await Promise.all([api.products.list(), api.categories.list()]);
      setProducts(productBody.data);
      setCategories(categoryBody.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesCategory = !category || String(product.category_id) === category;
    return matchesSearch && matchesCategory;
  }), [products, search, category]);

  const totalUnits = products.reduce((sum, product) => sum + Number(product.quantity || 0), 0);

  async function removeProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await api.products.remove(product.id);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="content">
      <header className="page-header">
        <div><p className="eyebrow">Inventory overview</p><h1>Good morning, {user.username}</h1></div>
        <button className="primary" onClick={() => navigate('/products/new')}>+ Add product</button>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="stats">
        <div><span>Products</span><strong>{products.length}</strong></div>
        <div><span>Categories</span><strong>{categories.length}</strong></div>
        <div><span>Total units</span><strong>{totalUnits}</strong></div>
      </div>
      <section className="inventory-section">
        <div className="toolbar">
          <input aria-label="Search products" placeholder="Search inventory" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {(search || category) && <button className="text-button" onClick={() => { setSearch(''); setCategory(''); }}>Clear filters</button>}
        </div>
        {loading ? <div className="page-state">Loading inventory...</div> : filtered.length === 0 ? (
          <div className="empty-state"><h2>No products found</h2><p>{products.length ? 'Try changing your search or category filter.' : 'Add a category, then add your first product.'}</p></div>
        ) : (
          <div className="table-wrap"><table>
            <thead><tr><th>Product</th><th>Category</th><th>Quantity</th><th>Price</th><th></th></tr></thead>
            <tbody>{filtered.map((product) => (
              <tr key={product.id}>
                <td><strong>{product.name}</strong>{product.description && <small>{product.description}</small>}</td>
                <td><span className="category-pill">{product.category_name}</span></td>
                <td>{product.quantity}</td>
                <td>{product.price == null ? '-' : `$${Number(product.price).toFixed(2)}`}</td>
                <td className="row-actions"><button onClick={() => navigate(`/products/${product.id}/edit`)}>Edit</button><button className="danger-text" onClick={() => removeProduct(product)}>Delete</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
