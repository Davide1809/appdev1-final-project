-- Run against an existing database before deploying this version.
-- This prevents category deletion at the database level in addition to the API check.
-- Replace the constraint name if MySQL generated a different name.
ALTER TABLE products
  DROP FOREIGN KEY products_ibfk_1,
  ADD CONSTRAINT products_category_id_fk
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT;
