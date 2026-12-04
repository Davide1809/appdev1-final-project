const pool = require('../db');

module.exports = {
  getAllProducts: async (req, res) => {
    try {
      const userId = req.session.userId;

      const connection = await pool.getConnection();

      // Get all products for the authenticated user
      const [products] = await connection.execute(
        `SELECT p.id, p.name, p.description, p.category_id, p.quantity, p.price, 
                c.name as category_name, p.created_at, p.updated_at
         FROM products p
         JOIN categories c ON p.category_id = c.id
         WHERE p.created_by = ?
         ORDER BY p.created_at DESC`,
        [userId]
      );

      await connection.release();

      res.json({
        status: 'success',
        data: products,
        count: products.length,
        code: 200
      });
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        code: 500
      });
    }
  },

  getProductById: async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.session.userId;

      const connection = await pool.getConnection();

      // Get product by ID
      const [products] = await connection.execute(
        `SELECT p.id, p.name, p.description, p.category_id, p.quantity, p.price, 
                c.name as category_name, p.created_by, p.created_at, p.updated_at
         FROM products p
         JOIN categories c ON p.category_id = c.id
         WHERE p.id = ?`,
        [id]
      );

      await connection.release();

      if (products.length === 0) {
        return res.status(404).json({
          status: 'error',
          message: 'Product not found',
          code: 404
        });
      }

      const product = products[0];

      // Check ownership
      if (product.created_by !== userId) {
        return res.status(403).json({
          status: 'error',
          message: 'Not authorized to access this product',
          code: 403
        });
      }

      res.json({
        status: 'success',
        data: product,
        code: 200
      });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        code: 500
      });
    }
  },

  createProduct: async (req, res) => {
    try {
      const { name, description, category_id, quantity, price } = req.body;
      const userId = req.session.userId;

      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          status: 'error',
          message: 'Product name is required',
          code: 400
        });
      }

      if (!Number.isInteger(Number(category_id))) {
        return res.status(400).json({
          status: 'error',
          message: 'A valid category is required',
          code: 400
        });
      }

      if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Quantity must be a non-negative whole number',
          code: 400
        });
      }

      if (price !== undefined && price !== null && price !== '' &&
          (!Number.isFinite(Number(price)) || Number(price) < 0)) {
        return res.status(400).json({
          status: 'error',
          message: 'Price must be a non-negative number',
          code: 400
        });
      }

      const connection = await pool.getConnection();

      // Verify category exists and belongs to user
      const [categories] = await connection.execute(
        'SELECT id FROM categories WHERE id = ? AND created_by = ?',
        [category_id, userId]
      );

      if (categories.length === 0) {
        await connection.release();
        return res.status(403).json({
          status: 'error',
          message: 'Category not found or you do not have permission',
          code: 403
        });
      }

      // Insert product
      const [result] = await connection.execute(
        `INSERT INTO products (name, description, category_id, quantity, price, created_by) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          name.trim(),
          typeof description === 'string' && description.trim() ? description.trim() : null,
          Number(category_id),
          Number(quantity),
          price === undefined || price === null || price === '' ? null : Number(price),
          userId
        ]
      );

      await connection.release();

      res.status(201).json({
        status: 'success',
        message: 'Product created successfully',
        productId: result.insertId,
        code: 201
      });
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        code: 500
      });
    }
  },

  updateProduct: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description, category_id, quantity, price } = req.body;
      const userId = req.session.userId;

      const connection = await pool.getConnection();

      // Check if product exists and belongs to user
      const [products] = await connection.execute(
        'SELECT created_by FROM products WHERE id = ?',
        [id]
      );

      if (products.length === 0) {
        await connection.release();
        return res.status(404).json({
          status: 'error',
          message: 'Product not found',
          code: 404
        });
      }

      if (products[0].created_by !== userId) {
        await connection.release();
        return res.status(403).json({
          status: 'error',
          message: 'Not authorized to update this product',
          code: 403
        });
      }

      // Build update query dynamically
      const updates = [];
      const values = [];

      if (name !== undefined) {
        if (typeof name !== 'string' || !name.trim()) {
          await connection.release();
          return res.status(400).json({
            status: 'error',
            message: 'Product name cannot be blank',
            code: 400
          });
        }
        updates.push('name = ?');
        values.push(name.trim());
      }
      if (description !== undefined) {
        if (typeof description !== 'string') {
          await connection.release();
          return res.status(400).json({
            status: 'error',
            message: 'Product description must be text',
            code: 400
          });
        }
        updates.push('description = ?');
        values.push(description.trim() || null);
      }
      if (category_id !== undefined) {
        if (!Number.isInteger(Number(category_id))) {
          await connection.release();
          return res.status(400).json({
            status: 'error',
            message: 'A valid category is required',
            code: 400
          });
        }
        const [categories] = await connection.execute(
          'SELECT id FROM categories WHERE id = ? AND created_by = ?',
          [Number(category_id), userId]
        );
        if (categories.length === 0) {
          await connection.release();
          return res.status(403).json({
            status: 'error',
            message: 'Category not found or you do not have permission',
            code: 403
          });
        }
        updates.push('category_id = ?');
        values.push(Number(category_id));
      }
      if (quantity !== undefined) {
        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 0) {
          await connection.release();
          return res.status(400).json({
            status: 'error',
            message: 'Quantity must be a non-negative whole number',
            code: 400
          });
        }
        updates.push('quantity = ?');
        values.push(Number(quantity));
      }
      if (price !== undefined) {
        if (price !== null && price !== '' &&
            (!Number.isFinite(Number(price)) || Number(price) < 0)) {
          await connection.release();
          return res.status(400).json({
            status: 'error',
            message: 'Price must be a non-negative number',
            code: 400
          });
        }
        updates.push('price = ?');
        values.push(price === null || price === '' ? null : Number(price));
      }

      if (updates.length === 0) {
        await connection.release();
        return res.status(400).json({
          status: 'error',
          message: 'No fields to update',
          code: 400
        });
      }

      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);

      const query = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;

      await connection.execute(query, values);

      await connection.release();

      res.json({
        status: 'success',
        message: 'Product updated successfully',
        code: 200
      });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        code: 500
      });
    }
  },

  deleteProduct: async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.session.userId;

      const connection = await pool.getConnection();

      // Check if product exists and belongs to user
      const [products] = await connection.execute(
        'SELECT created_by FROM products WHERE id = ?',
        [id]
      );

      if (products.length === 0) {
        await connection.release();
        return res.status(404).json({
          status: 'error',
          message: 'Product not found',
          code: 404
        });
      }

      if (products[0].created_by !== userId) {
        await connection.release();
        return res.status(403).json({
          status: 'error',
          message: 'Not authorized to delete this product',
          code: 403
        });
      }

      // Delete product
      await connection.execute('DELETE FROM products WHERE id = ?', [id]);

      await connection.release();

      res.json({
        status: 'success',
        message: 'Product deleted successfully',
        code: 200
      });
    } catch (error) {
      console.error('Delete product error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        code: 500
      });
    }
  }
};
