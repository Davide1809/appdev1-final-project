const request = require('supertest');
const express = require('express');
const session = require('express-session');
const pool = require('../db');

const suffix = `${Date.now()}_${process.pid}`;
const app = express();
app.use(express.json());
app.use(session({ secret: 'inventory-test-secret', resave: false, saveUninitialized: false }));
app.use('/api/users', require('../routes/users'));
app.use('/api/categories', require('../routes/categories'));
app.use('/api/products', require('../routes/products'));

let firstCookie;
let secondCookie;
let firstUserId;
let secondUserId;
let categoryId;
let productId;
const createdUserIds = [];

async function registerAndLogin(agent, username, email) {
  await agent.post('/api/users/register').send({
    username, email, password: 'password123', confirmPassword: 'password123'
  });
  const login = await agent.post('/api/users/login').send({ username, password: 'password123' });
  return login.headers['set-cookie'];
}

describe('Inventory MVP integration', () => {
  test('registers and logs in two isolated users', async () => {
    const first = request(app);
    const second = request(app);
    firstCookie = await registerAndLogin(first, `inventory_first_${suffix}`, `first_${suffix}@example.com`);
    secondCookie = await registerAndLogin(second, `inventory_second_${suffix}`, `second_${suffix}@example.com`);

    const firstMe = await first.get('/api/users/me').set('Cookie', firstCookie[0]);
    const secondMe = await second.get('/api/users/me').set('Cookie', secondCookie[0]);
    firstUserId = firstMe.body.user.id;
    secondUserId = secondMe.body.user.id;
    createdUserIds.push(firstUserId, secondUserId);
    expect(firstUserId).not.toBe(secondUserId);
  });

  test('creates and reads an owned category', async () => {
    const created = await request(app)
      .post('/api/categories')
      .set('Cookie', firstCookie[0])
      .send({ name: 'Tea', description: 'Loose leaf' });
    expect(created.status).toBe(201);
    categoryId = created.body.categoryId;

    const listed = await request(app).get('/api/categories').set('Cookie', firstCookie[0]);
    expect(listed.body.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: categoryId, name: 'Tea' })]));
  });

  test('rejects cross-user category access', async () => {
    const response = await request(app)
      .get(`/api/categories/${categoryId}`)
      .set('Cookie', secondCookie[0]);
    expect(response.status).toBe(403);
  });

  test('creates and updates an owned product with validation', async () => {
    const created = await request(app)
      .post('/api/products')
      .set('Cookie', firstCookie[0])
      .send({ name: 'Green Tea', description: 'Organic', category_id: categoryId, quantity: 12, price: 8.5 });
    expect(created.status).toBe(201);
    productId = created.body.productId;

    const invalid = await request(app)
      .post('/api/products')
      .set('Cookie', firstCookie[0])
      .send({ name: 'Bad', category_id: categoryId, quantity: -1 });
    expect(invalid.status).toBe(400);

    const updated = await request(app)
      .put(`/api/products/${productId}`)
      .set('Cookie', firstCookie[0])
      .send({ quantity: 20 });
    expect(updated.status).toBe(200);
  });

  test('rejects cross-user product access and deleting an in-use category', async () => {
    const crossUser = await request(app)
      .put(`/api/products/${productId}`)
      .set('Cookie', secondCookie[0])
      .send({ quantity: 99 });
    expect(crossUser.status).toBe(403);

    const deleteCategory = await request(app)
      .delete(`/api/categories/${categoryId}`)
      .set('Cookie', firstCookie[0]);
    expect(deleteCategory.status).toBe(409);
  });

  test('deletes product and category, then logs out', async () => {
    const deletedProduct = await request(app).delete(`/api/products/${productId}`).set('Cookie', firstCookie[0]);
    expect(deletedProduct.status).toBe(200);

    const deletedCategory = await request(app).delete(`/api/categories/${categoryId}`).set('Cookie', firstCookie[0]);
    expect(deletedCategory.status).toBe(200);

    const logout = await request(app).post('/api/users/logout').set('Cookie', firstCookie[0]);
    expect(logout.status).toBe(200);

    const invalidatedSession = await request(app)
      .get('/api/users/me')
      .set('Cookie', firstCookie[0]);
    expect(invalidatedSession.status).toBe(401);
  });
});

afterAll(async () => {
  try {
    await pool.execute('DELETE FROM users WHERE id IN (?, ?)', [firstUserId, secondUserId]);
  } catch (error) {
    if (firstUserId && secondUserId) throw error;
  } finally {
    await pool.end();
  }
});
