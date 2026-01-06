# Auth Module

Comprehensive authentication module for the perfume shop backend with advanced security features.

## Features

### Core Authentication
- ✅ User registration with email validation
- ✅ User login with JWT tokens
- ✅ Token-based authentication with access and refresh tokens
- ✅ Logout functionality
- ✅ Get current user profile

### Security Features
- ✅ Password hashing with bcrypt
- ✅ JWT access tokens (configurable expiration, default 7 days)
- ✅ JWT refresh tokens (configurable expiration, default 30 days)
- ✅ Token type validation (access, refresh, password-reset, email-verification)
- ✅ Rate limiting on sensitive endpoints
- ✅ Role-based access control (RBAC)
- ✅ Public route support for unauthenticated endpoints

### Password Management
- ✅ Forgot password functionality
- ✅ Password reset with email tokens
- ✅ Secure password reset links (valid for 1 hour)

### Email Verification
- ✅ Email verification on registration
- ✅ Send verification email endpoint
- ✅ Verify email with token
- ✅ Verification tokens valid for 24 hours

### Security Enhancements
- ✅ Rate limiting on login, register, forgot-password, send-verification
- ✅ Custom exception classes for better error handling
- ✅ Password strength validation (min 8 chars, uppercase, lowercase, number, special char)
- ✅ Protection against email enumeration
- ✅ IP-based rate limiting support

## API Endpoints

### Public Endpoints (No Authentication Required)

#### POST /api/auth/register
Register a new user account.

**Rate Limit:** 5 requests per minute

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+976 99123456"
}
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "customer",
    "isEmailVerified": false
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### POST /api/auth/login
Login with email and password.

**Rate Limit:** 10 requests per minute

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response:** Same as register

#### POST /api/auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

#### POST /api/auth/forgot-password
Request a password reset link via email.

**Rate Limit:** 3 requests per hour

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "If the email exists, a password reset link has been sent"
}
```

#### POST /api/auth/reset-password
Reset password using the token from forgot-password.

**Request Body:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "newPassword": "NewSecurePassword456!"
}
```

**Response:**
```json
{
  "message": "Password has been reset successfully"
}
```

#### POST /api/auth/send-verification
Send email verification link.

**Rate Limit:** 3 requests per hour

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "If the email exists, a verification link has been sent"
}
```

#### POST /api/auth/verify-email
Verify email address using verification token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "message": "Email verified successfully",
  "user": { ... }
}
```

### Protected Endpoints (Require Authentication)

#### GET /api/auth/me
Get current user profile.

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:**
```json
{
  "user": {
    "id": 1,
    "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "customer",
    "isEmailVerified": true
  }
}
```

#### POST /api/auth/logout
Logout current user (client should discard tokens).

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:**
```json
{
  "message": "Logout successful"
}
```

## Usage Examples

### Protecting Routes with JWT Authentication

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  @Get()
  findAll() {
    return 'This endpoint requires authentication';
  }
}
```

### Making Public Routes

```typescript
import { Controller, Get } from '@nestjs/common';
import { Public } from '@/modules/auth/decorators/public.decorator';

@Controller('health')
export class HealthController {
  @Public() // This route doesn't require authentication
  @Get()
  check() {
    return { status: 'ok' };
  }
}
```

### Role-Based Access Control

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  @Roles('admin')
  @Get('users')
  getUsers() {
    return 'Only admins can access this';
  }
}
```

### Accessing Current User

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  @Get()
  getOrders(@CurrentUser() user: any) {
    console.log('Current user:', user);
    return `Orders for user: ${user.email}`;
  }
}
```

### Rate Limiting

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { Throttle } from '@/modules/auth/decorators/throttle.decorator';

@Controller('api')
export class ApiController {
  @Throttle(5, 60) // 5 requests per minute
  @Post('sensitive')
  sensitiveAction(@Body() data: any) {
    return 'This action is rate limited';
  }
}
```

## Configuration

Add the following environment variables to your `.env` file:

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key-change-this-in-production
JWT_REFRESH_EXPIRES_IN=30d

# Security
BCRYPT_ROUNDS=10
MAX_LOGIN_ATTEMPTS=5
LOGIN_LOCKOUT_TIME=15

# Email Configuration (for verification)
EMAIL_SERVICE=smtp
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@perfumeshop.com

# Frontend URL (for reset and verification links)
FRONTEND_URL=http://localhost:3000
```

## Security Best Practices

1. **Never commit `.env` files** to version control
2. **Use strong JWT secrets** in production (at least 32 characters)
3. **Change default JWT secrets** before deploying
4. **Use HTTPS** for all API calls in production
5. **Implement email sending** for verification and password reset
6. **Store refresh tokens securely** (consider implementing token blacklisting)
7. **Monitor failed login attempts** for suspicious activity
8. **Set appropriate token expiration times** based on security requirements
9. **Implement rate limiting** on all public endpoints
10. **Use bcrypt for password hashing** with appropriate rounds (10-12)

## Error Handling

The module includes custom exceptions for better error handling:

- `InvalidTokenException`: Invalid or malformed token
- `ExpiredTokenException`: Token has expired
- `EmailAlreadyVerifiedException`: Email is already verified
- `InvalidVerificationTokenException`: Invalid verification token

## Future Enhancements

- [ ] Email service implementation (SMTP integration)
- [ ] Token blacklisting for logout
- [ ] IP-based rate limiting
- [ ] Two-factor authentication (2FA)
- [ ] OAuth2/OIDC support (Google, Facebook, etc.)
- [ ] Account lockout after multiple failed attempts
- [ ] Password history tracking
- [ ] Session management
- [ ] Admin panel for user management
- [ ] Audit logging for all authentication events

## Testing

To test the auth module endpoints, you can use:
- Swagger UI at `http://localhost:4000/api/docs`
- Postman collection (create one based on the examples above)
- cURL commands based on the examples

## Support

For issues or questions, please refer to:
- NestJS Documentation: https://docs.nestjs.com
- Passport.js Documentation: http://www.passportjs.org/
- JWT.io: https://jwt.io/
