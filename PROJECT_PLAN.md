# Inventory Manager — Final Project Plan

## 1. Problem and target user

Small shop owners and independent sellers often track products and stock in notes or spreadsheets, making it hard to keep quantities organized and find items quickly. Inventory Manager will provide a simple, private web app for organizing products by category and keeping each user's inventory current.

**Primary target user:** An individual small-business owner or seller managing a modest product catalog.

## 2. MVP and stretch goals

### MVP

1. Register, sign in, check the current session, and log out.
2. Create, view, edit, and delete the signed-in user's categories.
3. Create, view, edit, and delete products with a name, category, quantity, optional description, and optional price.
4. Browse the user's inventory from a dashboard, with text search and category filtering.

### Stretch goals — only after the MVP is tested and deployed

- Low-stock alerts with a user-configurable threshold.
- CSV import and export.
- Inventory change history.
- Multiple staff accounts or locations per business.
- Password reset and email verification.
- An administrator dashboard.

## 3–4. User stories and acceptance criteria

### Story 1 — Account access

**As a seller, I want to create an account and sign in, so that my inventory is private to me.**

- Registration requires a non-empty username, valid email, and password of at least 6 characters, matching the existing backend validation.
- Duplicate usernames or email addresses are rejected with a useful validation response; passwords are stored as hashes, never plaintext.
- Valid credentials create a server-side session and an `HttpOnly` cookie; invalid credentials receive a useful error without revealing whether the username exists.
- Protected API requests without a session return `401`; logging out invalidates the session and returns the user to the login screen.
- Reloading the page checks the session and restores the signed-in state only if the server confirms the session is valid.

### Story 2 — Organize categories

**As a seller, I want to organize products into categories, so that my inventory is easier to browse.**

- A signed-in user can create a category with a required, non-blank name and an optional description.
- Creating, editing, and deleting a category persists in MySQL and is reflected after reload.
- Category list and detail operations return only categories owned by the signed-in user.
- Another user's category cannot be read, edited, or deleted; the API returns `403`.
- A category containing products cannot be deleted; the API returns `409` and the UI explains that products must be moved or removed first.

### Story 3 — Maintain products and stock

**As a seller, I want to add and update product details and quantities, so that the inventory record reflects what I have.**

- A product requires a non-blank name, a category owned by the current user, and a non-negative whole-number quantity.
- Optional price must be a non-negative number; optional description may be blank.
- Successful create, update, and delete operations persist in MySQL and are reflected in the product list after reload.
- A user can only read, update, or delete their own products; attempts to access another user's product return `403`.
- Deleting a category never silently deletes its products.

### Story 4 — Find inventory

**As a seller, I want to search and filter my products, so that I can find an item without scanning the entire catalog.**

- The authenticated dashboard displays the signed-in user's products with category and quantity.
- Search matches product names without regard to letter case; category filtering shows only products in the selected category.
- Search and category filters can be combined and cleared; an empty result displays a helpful message.
- The dashboard handles loading, empty, and API error states without losing the signed-in navigation state.

## 5. Data model

| Entity | Important fields | Relationships and constraints |
|---|---|---|
| **User** | `id`, `username`, `email`, `password` (bcrypt hash), `created_at` | Owns categories and products. Username and email are unique. Never return the password hash from the API. |
| **Category** | `id`, `name`, `description`, `created_by`, `created_at`, `updated_at` | Belongs to one user. `created_by` references `User.id`. A category with products cannot be deleted. |
| **Product** | `id`, `name`, `description`, `category_id`, `quantity`, `price`, `created_by`, `created_at`, `updated_at` | Belongs to one user and one of that user's categories. `quantity` is a non-negative integer; `price` is optional and non-negative. |

```text
User 1 ─── * Category
User 1 ─── * Product
Category 1 ─── * Product
```

The existing schema uses `users`, `categories`, and `products`; the implementation should preserve existing user data and migrate constraints safely.

## 6. Views, routes, and user flow

| View | Frontend route | Purpose |
|---|---|---|
| Register | `/register` | Create an account and show validation errors. |
| Login | `/login` | Start a session or explain why sign-in failed. |
| Inventory dashboard | `/dashboard` | View, search, and filter the user's products. Requires authentication. |
| Product form | `/products/new`, `/products/:id/edit` | Add or edit product details and quantity. Requires authentication and ownership. |
| Category list | `/categories` | View and manage the user's categories. Requires authentication. |
| Category form | `/categories/new`, `/categories/:id/edit` | Add or edit a category. Requires authentication and ownership. |

**Main flow:** Register or sign in → land on the inventory dashboard → create a category if needed → add products → search/filter and update quantities → log out. Direct navigation to a protected view while signed out redirects to `/login`; after sign-in, return to the requested view.

## 7. MVP API endpoints

All paths are relative to `/api`. Session-protected routes use the server-side session cookie.

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/users/register` | Public | Create an account. |
| `POST` | `/users/login` | Public | Authenticate and set the session cookie. |
| `GET` | `/users/me` | Protected | Return the current user's safe profile. |
| `POST` | `/users/logout` | Protected | Invalidate the current session. |
| `GET` | `/categories` | Protected | List the current user's categories. |
| `POST` | `/categories` | Protected | Create a category. |
| `GET` | `/categories/:id` | Protected | Read an owned category. |
| `PUT` | `/categories/:id` | Protected | Update an owned category. |
| `DELETE` | `/categories/:id` | Protected | Delete an owned category only when it has no products. |
| `GET` | `/products` | Protected | List the current user's products and category names. |
| `POST` | `/products` | Protected | Create a product in an owned category. |
| `GET` | `/products/:id` | Protected | Read an owned product. |
| `PUT` | `/products/:id` | Protected | Update an owned product. |
| `DELETE` | `/products/:id` | Protected | Delete an owned product. |

Validation errors return `400`; missing/invalid sessions return `401`; cross-user access returns `403`; missing records return `404`; deleting a non-empty category returns `409`. Database and session secrets remain backend-only.

## 8. Milestones and risks

### Milestones

1. **Confirm the baseline:** Review existing Express/MySQL authentication and CRUD endpoints; make the schema setup repeatable and write down any required safe migrations.
2. **Finish API behavior:** Standardize validation and ownership checks, prevent unsafe category deletion, and test registration, login/logout, CRUD, and cross-user access.
3. **Build the inventory UI:** Add the React inventory views and connect forms, search, category filters, session state, and error/loading states to the API.
4. **Integration and security testing:** Verify persistence after reload, session expiry/logout, `401`/`403` responses, user isolation, input validation, and browser behavior.
5. **Document and deploy:** Write setup instructions and API usage; configure production database, HTTPS, CORS, secure cookies, a production session store, and deployment environment variables; run a final end-to-end smoke test.

### Risks and mitigations

| Risk | Mitigation |
|---|---|
| Session cookies may fail across separately hosted frontend and API origins, especially with browser third-party-cookie restrictions. | Prefer same-site frontend/API deployment; configure exact CORS origins, HTTPS, secure `HttpOnly` cookies, a production session store, and CSRF protection for state-changing requests. Test in the target browser before the deadline. |
| A missing ownership check could expose or modify another user's inventory. | Derive the user ID from the authenticated session for every query; test two-user access attempts for every read/update/delete route. |
| Existing category/product cascade behavior could unintentionally remove inventory. | Change deletion behavior to reject deletion of non-empty categories, migrate the foreign-key constraint safely, and add an integration test for `409`. |
| Scope can expand into a full business-management platform. | Treat only the four listed MVP features as required; defer stretch goals until the deployed MVP passes its acceptance criteria. |

## Current starting point

The existing repository already contains an Express/MySQL API, session-based registration/login/logout, a current-user endpoint, product/category CRUD, ownership checks, and admin routes. The prior authentication assignment connected login and a protected products view in the separate portfolio frontend. This final-project MVP still needs an inventory-focused frontend in this repository (or an explicitly documented companion frontend), cohesive end-to-end tests, and a production deployment configuration.
