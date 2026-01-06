# Complete Project Structure

## Overview
This document outlines the complete folder and file structure for the Perfume E-Commerce Platform.

## Root Level
```
perfume/
├── backend/              # NestJS Backend API
├── frontend/             # Next.js Frontend
├── package.json          # Root workspace configuration
├── .env.example          # Root environment example
├── README.md             # Main documentation
└── STRUCTURE.md          # This file
```

## Backend Structure (/backend)

```
backend/
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── controllers/
│   │   │   │   └── auth.controller.ts
│   │   │   ├── services/
│   │   │   │   └── auth.service.ts
│   │   │   ├── strategies/
│   │   │   │   └── jwt.strategy.ts
│   │   │   ├── dto/
│   │   │   │   ├── login.dto.ts
│   │   │   │   └── register.dto.ts
│   │   │   └── auth.module.ts
│   │   │
│   │   ├── products/
│   │   │   ├── controllers/
│   │   │   │   └── products.controller.ts
│   │   │   ├── services/
│   │   │   │   └── products.service.ts
│   │   │   ├── dto/
│   │   │   │   └── create-product.dto.ts
│   │   │   └── products.module.ts
│   │   │
│   │   ├── orders/
│   │   │   ├── controllers/
│   │   │   │   └── orders.controller.ts
│   │   │   ├── services/
│   │   │   │   └── orders.service.ts
│   │   │   ├── dto/
│   │   │   │   └── create-order.dto.ts
│   │   │   └── orders.module.ts
│   │   │
│   │   ├── cart/
│   │   │   ├── controllers/
│   │   │   │   └── cart.controller.ts
│   │   │   ├── services/
│   │   │   │   └── cart.service.ts
│   │   │   └── cart.module.ts
│   │   │
│   │   ├── users/
│   │   │   ├── controllers/
│   │   │   │   └── users.controller.ts
│   │   │   ├── services/
│   │   │   │   └── users.service.ts
│   │   │   └── users.module.ts
│   │   │
│   │   ├── qpay/                    # QPay Integration
│   │   │   ├── controllers/
│   │   │   │   └── qpay.controller.ts
│   │   │   ├── services/
│   │   │   │   └── qpay.service.ts
│   │   │   └── qpay.module.ts
│   │   │
│   │   ├── brands/
│   │   │   └── brands.module.ts
│   │   ├── categories/
│   │   │   └── categories.module.ts
│   │   └── reviews/
│   │       └── reviews.module.ts
│   │
│   ├── database/
│   │   ├── schema.ts               # Drizzle Database Schema
│   │   └── database.module.ts
│   │
│   ├── common/
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts
│   │   └── decorators/
│   │       └── current-user.decorator.ts
│   │
│   ├── app.module.ts               # Main App Module
│   └── main.ts                     # Application Entry Point
│
├── test/                           # E2E Tests
├── package.json
├── tsconfig.json
├── nest-cli.json
├── drizzle.config.ts              # Drizzle Configuration
├── .env.example
├── .eslintrc.js
├── .prettierrc
└── .gitignore
```

## Frontend Structure (/frontend)

```
frontend/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── api/
│   │   │   └── auth/
│   │   │       └── [...nextauth]/
│   │   │           └── route.ts   # NextAuth API Route
│   │   │
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   │   └── page.tsx       # Login Page
│   │   │   └── register/
│   │   │       └── page.tsx       # Register Page
│   │   │
│   │   ├── checkout/
│   │   │   └── page.tsx           # Checkout Page
│   │   │
│   │   ├── layout.tsx             # Root Layout
│   │   └── page.tsx               # Home Page
│   │
│   ├── components/
│   │   ├── payment/
│   │   │   └── qpay-payment.tsx  # QPay Payment Component
│   │   └── ui/                    # shadcn/ui Components
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── input.tsx
│   │       └── ... (more UI components)
│   │
│   ├── lib/
│   │   ├── auth.ts                # NextAuth Configuration
│   │   ├── api-client.ts          # Axios API Client
│   │   └── utils.ts               # Utility Functions
│   │
│   ├── store/
│   │   └── cart-store.ts          # Zustand Cart Store
│   │
│   └── types/
│       └── next-auth.d.ts         # NextAuth TypeScript Types
│
├── public/                         # Static Assets
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── components.json                # shadcn/ui Config
├── .env.example
└── .gitignore
```

## Key Files and Their Purposes

### Backend

#### Database
- `backend/src/database/schema.ts` - Complete database schema with:
  - Users table (authentication)
  - Products, Brands, Categories tables
  - Cart and Orders tables
  - Payments table (QPay integration)
  - Reviews and Addresses tables
  - All relations and TypeScript types

#### Modules
- **Auth Module** - JWT authentication with bcrypt password hashing
- **Products Module** - Full CRUD operations for products
- **Orders Module** - Order creation with automatic QPay invoice generation
- **QPay Module** - QPay API integration (invoice creation, payment checking, webhooks)
- **Cart Module** - Shopping cart management
- **Users Module** - User profile management

### Frontend

#### Authentication
- `src/lib/auth.ts` - NextAuth.js configuration with credentials provider
- `src/app/auth/login/page.tsx` - Login page
- `src/app/auth/register/page.tsx` - Registration page

#### Payment
- `src/components/payment/qpay-payment.tsx` - QPay payment dialog with:
  - QR code display
  - Deep link buttons
  - Real-time payment status polling
  - Success/cancel handlers

#### State Management
- `src/store/cart-store.ts` - Zustand store for cart management
- `src/lib/api-client.ts` - Axios client with auto-auth interceptors

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://...      # Neon Postgres connection
JWT_SECRET=...                     # Secret for JWT tokens
QPAY_USERNAME=...                  # QPay merchant username
QPAY_PASSWORD=...                  # QPay merchant password
QPAY_INVOICE_CODE=...             # QPay invoice code
PORT=4000                          # Backend port
FRONTEND_URL=http://localhost:3000 # Frontend URL for CORS
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:4000/api  # Backend API URL
NEXTAUTH_URL=http://localhost:3000             # NextAuth base URL
NEXTAUTH_SECRET=...                            # NextAuth secret
```

## Database Schema Overview

### Tables Created by Drizzle
1. **users** - User accounts with roles (customer/admin)
2. **brands** - Perfume brands
3. **categories** - Product categories (with parent-child relations)
4. **products** - Perfume products with full details
5. **addresses** - User shipping addresses
6. **cart** - Shopping cart items
7. **orders** - Customer orders with status tracking
8. **order_items** - Individual items in orders
9. **payments** - Payment records (QPay integration)
10. **reviews** - Product reviews and ratings

## API Routes

### Authentication
- POST `/api/auth/register` - User registration
- POST `/api/auth/login` - User login

### Products
- GET `/api/products` - List products (with filters)
- GET `/api/products/:id` - Get single product
- POST `/api/products` - Create product (Admin)

### Orders
- POST `/api/orders` - Create order (auto-creates QPay invoice)
- GET `/api/orders` - Get user's orders
- GET `/api/orders/:id` - Get order details

### Cart
- GET `/api/cart` - Get cart items
- POST `/api/cart` - Add to cart
- PATCH `/api/cart/:productId` - Update quantity
- DELETE `/api/cart/:productId` - Remove item

### QPay
- POST `/api/qpay/webhook` - QPay callback
- GET `/api/qpay/check/:invoiceId` - Check payment status

## Next Steps After Setup

1. **Install Dependencies**
   ```bash
   npm install
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Configure Environment**
   - Copy .env.example files
   - Add database credentials
   - Add QPay credentials
   - Generate JWT and NextAuth secrets

3. **Initialize Database**
   ```bash
   cd backend
   npm run db:push
   ```

4. **Start Development**
   ```bash
   # From root
   npm run dev
   ```

5. **Access Applications**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000/api
   - API Docs: http://localhost:4000/api/docs

## Technologies Used

### Backend
- NestJS 10.4
- Drizzle ORM 0.45
- Neon PostgreSQL
- Passport JWT
- Swagger/OpenAPI
- Axios (QPay integration)

### Frontend
- Next.js 16.1
- React 19.2
- NextAuth.js 5
- Zustand 5
- shadcn/ui
- Tailwind CSS 4
- Axios

### Development
- TypeScript 5
- ESLint
- Prettier
- Concurrently (monorepo dev)

---

**All code is fully typed with TypeScript for maximum type safety!**
