# Perfume E-Commerce Platform

A full-stack e-commerce platform for perfume sales with QPay payment integration, built with Next.js, NestJS, and Drizzle ORM.

## Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **UI**: React 19 with shadcn/ui components
- **Styling**: Tailwind CSS 4
- **Auth**: NextAuth.js 5
- **State Management**: Zustand
- **HTTP Client**: Axios
- **TypeScript**: Full type safety

### Backend
- **Framework**: NestJS 10
- **Database**: Neon PostgreSQL with Drizzle ORM
- **Auth**: JWT with Passport
- **API Docs**: Swagger/OpenAPI
- **Payment**: QPay Integration
- **TypeScript**: Strict mode enabled

## Project Structure

```
perfume/
├── backend/                    # NestJS backend
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/          # Authentication (JWT)
│   │   │   ├── products/      # Product management
│   │   │   ├── orders/        # Order processing
│   │   │   ├── cart/          # Shopping cart
│   │   │   ├── users/         # User management
│   │   │   ├── qpay/          # QPay payment integration
│   │   │   ├── brands/        # Brand management
│   │   │   ├── categories/    # Category management
│   │   │   └── reviews/       # Product reviews
│   │   ├── database/
│   │   │   ├── schema.ts      # Drizzle schema
│   │   │   └── database.module.ts
│   │   ├── common/            # Guards, decorators, etc.
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/                   # Next.js frontend
│   ├── src/
│   │   ├── app/               # App router pages
│   │   │   ├── auth/          # Login/Register
│   │   │   ├── checkout/      # Checkout with QPay
│   │   │   └── api/           # API routes
│   │   ├── components/
│   │   │   ├── payment/       # QPay components
│   │   │   └── ui/            # shadcn/ui components
│   │   ├── lib/
│   │   │   ├── auth.ts        # NextAuth config
│   │   │   └── api-client.ts  # API client
│   │   ├── store/
│   │   │   └── cart-store.ts  # Zustand store
│   │   └── types/
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── package.json               # Root workspace config
└── README.md
```

## Features

### E-Commerce
- ✅ Product catalog with search and filtering
- ✅ Shopping cart management
- ✅ Order processing
- ✅ User authentication & profiles
- ✅ Product reviews and ratings
- ✅ Brand and category management

### QPay Integration
- ✅ QR code payment
- ✅ Deep link support for mobile wallets
- ✅ Real-time payment status checking
- ✅ Automatic payment polling
- ✅ Webhook support for payment callbacks

### Technical Features
- ✅ Full TypeScript with strict type checking
- ✅ JWT-based authentication
- ✅ RESTful API with Swagger docs
- ✅ Database migrations with Drizzle
- ✅ Responsive UI with Tailwind CSS
- ✅ Server-side and client-side rendering
- ✅ API rate limiting and security

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm 9+
- PostgreSQL database (Neon recommended)
- QPay merchant account

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd perfume

# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

cd ..
```

### 2. Environment Configuration

#### Backend (.env)
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
# Database (Get from Neon: https://neon.tech)
DATABASE_URL=postgresql://user:password@host/database?sslmode=require

# JWT Secret (Generate a strong random string)
JWT_SECRET=your-super-secret-jwt-key

# QPay Credentials (Get from QPay merchant portal)
QPAY_BASE_URL=https://merchant.qpay.mn
QPAY_USERNAME=your_qpay_username
QPAY_PASSWORD=your_qpay_password
QPAY_INVOICE_CODE=your_invoice_code

# Server
PORT=4000
NODE_ENV=development

# Frontend URL
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env.local)
```bash
cd ../frontend
cp .env.example .env.local
```

Edit `frontend/.env.local`:
```env
# Backend API
NEXT_PUBLIC_API_URL=http://localhost:4000/api

# NextAuth (Generate: openssl rand -base64 32)
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret

# App
NEXT_PUBLIC_APP_NAME=Perfume Shop
```

### 3. Database Setup

```bash
# From the backend directory
cd backend

# Generate migrations
npm run db:generate

# Push schema to database
npm run db:push

# Optional: Open Drizzle Studio to view/edit data
npm run db:studio
```

### 4. Start Development Servers

#### Option 1: Start Both Services Together (Recommended)
```bash
# From the root directory
npm run dev
```

This will start:
- Backend API at http://localhost:4000
- Frontend at http://localhost:3000
- API Docs at http://localhost:4000/api/docs

#### Option 2: Start Services Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm run start:dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 5. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000/api
- **API Documentation**: http://localhost:4000/api/docs

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `GET /api/products/slug/:slug` - Get product by slug
- `POST /api/products` - Create product (Admin)
- `PATCH /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart` - Add item to cart
- `PATCH /api/cart/:productId` - Update quantity
- `DELETE /api/cart/:productId` - Remove item
- `DELETE /api/cart` - Clear cart

### Orders
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get order details
- `POST /api/orders` - Create order
- `PATCH /api/orders/:id/status` - Update order status (Admin)

### QPay
- `POST /api/qpay/webhook` - Payment webhook
- `GET /api/qpay/check/:invoiceId` - Check payment status
- `GET /api/qpay/payment/:invoiceId` - Get payment details

### Users
- `GET /api/users/profile` - Get current user profile
- `PATCH /api/users/profile` - Update profile

## QPay Integration Guide

### 1. Get QPay Credentials
1. Register at https://merchant.qpay.mn
2. Get your merchant credentials:
   - Username
   - Password
   - Invoice Code

### 2. Configure Backend
Add credentials to `backend/.env`:
```env
QPAY_BASE_URL=https://merchant.qpay.mn
QPAY_USERNAME=your_username
QPAY_PASSWORD=your_password
QPAY_INVOICE_CODE=your_invoice_code
```

### 3. Payment Flow
1. User places order at checkout
2. Backend creates QPay invoice
3. Frontend displays QR code and deep links
4. User scans QR or clicks deep link
5. Payment status is polled every 3 seconds
6. On successful payment, order status updates
7. User is redirected to order confirmation

### 4. Testing Payments
- Use QPay sandbox environment for testing
- Test with different payment methods
- Verify webhook delivery

## Development

### Running Tests
```bash
# Backend tests
cd backend
npm run test

# Frontend tests
cd frontend
npm run test
```

### Building for Production
```bash
# Build both services
npm run build

# Or build individually
cd backend && npm run build
cd frontend && npm run build
```

### Starting Production
```bash
# From root
npm run start

# Or individually
cd backend && npm run start:prod
cd frontend && npm run start
```

## Database Schema

### Main Tables
- **users** - User accounts with authentication
- **products** - Perfume products
- **brands** - Perfume brands
- **categories** - Product categories
- **cart** - Shopping cart items
- **orders** - Customer orders
- **order_items** - Order line items
- **payments** - Payment records (QPay)
- **reviews** - Product reviews
- **addresses** - Shipping addresses

## Security Features

- JWT token authentication
- Password hashing with bcrypt
- CORS protection
- Input validation with class-validator
- SQL injection protection (Drizzle ORM)
- Environment variable protection
- Rate limiting (implement with @nestjs/throttler)

## Deployment

### Backend (NestJS)
- Deploy to: Railway, Render, Fly.io, or any Node.js host
- Ensure DATABASE_URL is set
- Set NODE_ENV=production

### Frontend (Next.js)
- Deploy to: Vercel, Netlify, or any Node.js host
- Set all NEXT_PUBLIC_* variables
- Configure NEXTAUTH_URL to production URL

### Database
- Neon PostgreSQL (recommended)
- Or any PostgreSQL provider

## Troubleshooting

### Database Connection Issues
```bash
# Test connection
cd backend
npm run db:studio
```

### QPay Authentication Fails
- Verify credentials in backend/.env
- Check QPAY_BASE_URL is correct
- Ensure merchant account is active

### NextAuth Issues
- Generate new NEXTAUTH_SECRET
- Verify NEXTAUTH_URL matches your domain
- Check API_URL is accessible

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

Private - All rights reserved

## Support

For issues and questions:
- Create an issue in the repository
- Contact the development team

---

**Built with ❤️ using Next.js, NestJS, and QPay**
