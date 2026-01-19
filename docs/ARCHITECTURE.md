# Architecture Documentation

## Table of Contents

- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Layered Architecture](#layered-architecture)
- [Data Flow](#data-flow)
- [Security Architecture](#security-architecture)
- [Database Schema](#database-schema)
- [Authentication Flow](#authentication-flow)
- [Technology Decisions](#technology-decisions)

## Overview

This backend template follows a **layered architecture** pattern with clear separation of concerns. The application is built using Express.js with TypeScript, PostgreSQL database, and Drizzle ORM.

### Key Architectural Principles

1. **Separation of Concerns**: Clear distinction between routes, controllers, services, and data access
2. **Single Responsibility**: Each module has one well-defined purpose
3. **Dependency Injection**: Services are injected where needed, not tightly coupled
4. **Type Safety**: TypeScript ensures compile-time type checking
5. **Security First**: Multiple layers of security (authentication, authorization, validation, rate limiting)

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Client                              │
│                    (Web/Mobile App)                         │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/HTTPS
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    Express Server                           │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Middleware Layer                                    │   │
│  │  - Helmet (Security Headers)                         │   │
│  │  - CORS                                              │   │
│  │  - Rate Limiting                                     │   │
│  │  - Request Logging (Pino)                            │   │
│  │  - Body Parsing                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Routes Layer                                        │   │
│  │  - Auth Routes                                       │   │
│  │  - User Routes                                       │   │
│  │  - Health Routes                                     │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Middleware (Route-specific)                         │   │
│  │  - Authentication                                    │   │
│  │  - Authorization (RBAC)                              │   │
│  │  - Validation                                        │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Controllers Layer                                   │   │
│  │  - Request/Response handling                         │   │
│  │  - Input extraction                                  │   │
│  │  - Response formatting                               │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Services Layer                                      │   │
│  │  - Business Logic                                    │   │
│  │  - Data Orchestration                                │   │
│  │  - Transaction Management                            │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Data Access Layer (Drizzle ORM)                     │   │
│  │  - Database Queries                                  │   │
│  │  - Schema Definitions                                │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Error Handling                                      │   │
│  │  - Custom Error Classes                              │   │
│  │  - Global Error Handler                              │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                   PostgreSQL Database                       │
│  - Users Table                                              │
│  - Refresh Tokens Table                                     │
└─────────────────────────────────────────────────────────────┘
```

## Layered Architecture

### 1. Routes Layer (`src/routes/`)

**Responsibility**: Define API endpoints and attach middleware

```typescript
// Example: src/routes/user.routes.ts
router.get('/', authenticate, requireRole('admin'), getUsersController);
```

**Concerns**:
- URL path mapping
- HTTP method binding
- Middleware composition
- No business logic

### 2. Middleware Layer (`src/middleware/`)

**Responsibility**: Cross-cutting concerns and request preprocessing

**Components**:

- **Authentication (`auth.ts`)**: Verify JWT tokens, attach user to request
- **Authorization (`rbac.ts`)**: Check user permissions based on roles
- **Validation (`validate.ts`)**: Validate request data against schemas
- **Rate Limiting (`rateLimiter.ts`)**: Prevent abuse
- **Error Handling (`errorHandler.ts`)**: Centralized error processing
- **Logging (`logger.ts`)**: Request/response logging

### 3. Controllers Layer (`src/controllers/`)

**Responsibility**: Handle HTTP requests and responses

```typescript
// Example: src/controllers/auth.controller.ts
export const registerController = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
```

**Concerns**:
- Extract data from request
- Call appropriate service methods
- Format response
- Delegate error handling to error middleware

### 4. Services Layer (`src/services/`)

**Responsibility**: Implement business logic

```typescript
// Example: src/services/auth.service.ts
export const register = async (data: RegisterInput) => {
  const hashedPassword = await hashPassword(data.password);
  const user = await createUser({ ...data, password: hashedPassword });
  const tokens = generateTokens(user);
  await createRefreshToken(tokens.refreshToken, user.id);
  return { user, ...tokens };
};
```

**Concerns**:
- Business rules and logic
- Data orchestration
- Transaction coordination
- Call data access layer
- No HTTP concerns

### 5. Data Access Layer (`src/db/`)

**Responsibility**: Database interactions

```typescript
// Example: src/services/user.service.ts (data access)
export const createUser = async (userData: NewUser) => {
  const result = await db.insert(users).values(userData).returning();
  return result[0];
};
```

**Concerns**:
- SQL queries via Drizzle ORM
- Data persistence
- Database schema definitions
- No business logic

### 6. Utilities (`src/utils/`)

**Responsibility**: Helper functions and shared code

**Components**:
- **Errors (`errors.ts`)**: Custom error classes
- **JWT (`jwt.ts`)**: Token generation and verification
- **Password (`password.ts`)**: Password hashing and comparison
- **Validation (`validation.ts`)**: Zod schemas

## Data Flow

### Request Flow (Incoming)

```
1. HTTP Request
   ↓
2. Global Middleware (Helmet, CORS, Rate Limit, Logger)
   ↓
3. Route Matching
   ↓
4. Route Middleware (Validation, Authentication, Authorization)
   ↓
5. Controller (Extract data, format request)
   ↓
6. Service (Business logic)
   ↓
7. Data Access (Database queries)
   ↓
8. Database
```

### Response Flow (Outgoing)

```
1. Database (Return data)
   ↓
2. Data Access (Transform to domain models)
   ↓
3. Service (Apply business rules, sanitize)
   ↓
4. Controller (Format response)
   ↓
5. Success Response OR Error Handler
   ↓
6. Logger Middleware
   ↓
7. HTTP Response
```

### Error Flow

```
Error thrown at any layer
   ↓
next(error)
   ↓
Global Error Handler Middleware
   ↓
Format error response
   ↓
HTTP Error Response
```

## Security Architecture

### Multi-Layer Security

```
┌─────────────────────────────────────────────────────────┐
│  Layer 1: Transport Security                            │
│  - HTTPS in production                                  │
│  - Helmet security headers                              │
└─────────────────────────────────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 2: Request Filtering                             │
│  - CORS (origin validation)                             │
│  - Rate limiting (DDoS prevention)                      │
│  - Input size limits                                    │
└─────────────────────────────────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 3: Input Validation                              │
│  - Zod schema validation                                │
│  - Type checking                                        │
│  - Sanitization                                         │
└─────────────────────────────────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 4: Authentication                                │
│  - JWT token verification                               │
│  - Token expiry checks                                  │
│  - User status validation                               │
└─────────────────────────────────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 5: Authorization                                 │
│  - Role-based access control                            │
│  - Resource ownership verification                      │
└─────────────────────────────────────────────────────────┘
                       ↓
┌─────────────────────────────────────────────────────────┐
│  Layer 6: Data Access                                   │
│  - Parameterized queries (SQL injection prevention)     │
│  - ORM security features                                │
└─────────────────────────────────────────────────────────┘
```

### Authentication & Authorization

**JWT Token Architecture**:

```
Access Token (15 min)          Refresh Token (7 days)
┌─────────────────┐            ┌──────────────────────┐
│ Payload:        │            │ Payload:             │
│ - userId        │            │ - userId             │
│ - email         │            │ - email              │
│ - role          │            │ - role               │
│ - exp: 15min    │            │ - exp: 7days         │
│                 │            │                      │
│ Stored: Client  │            │ Stored: DB + Client  │
└─────────────────┘            └──────────────────────┘
```

**Token Lifecycle**:

1. **Login**: Generate both tokens, store refresh token in DB
2. **API Request**: Use access token
3. **Token Expiry**: Use refresh token to get new access token
4. **Token Rotation**: Old refresh token revoked, new one issued
5. **Logout**: Revoke refresh token in DB

## Database Schema

### Users Table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT true,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Refresh Tokens Table

```sql
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  is_revoked BOOLEAN NOT NULL DEFAULT false,
  user_agent VARCHAR(255),
  ip_address VARCHAR(45),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Entity Relationships

```
┌──────────────────┐
│      Users       │
│  id (PK)         │
│  email (unique)  │
│  password        │
│  role            │
│  ...             │
└────────┬─────────┘
         │ 1
         │
         │ N
         ▼
┌──────────────────┐
│ Refresh Tokens   │
│  id (PK)         │
│  token (unique)  │
│  user_id (FK)    │
│  expires_at      │
│  is_revoked      │
│  ...             │
└──────────────────┘
```

## Authentication Flow

### Registration Flow

```
1. Client submits registration data
   ↓
2. Validate input (Zod schema)
   ↓
3. Check if email exists
   ↓
4. Hash password (bcrypt)
   ↓
5. Create user in database
   ↓
6. Generate access + refresh tokens
   ↓
7. Store refresh token in database
   ↓
8. Return user + tokens to client
```

### Login Flow

```
1. Client submits credentials
   ↓
2. Validate input
   ↓
3. Find user by email
   ↓
4. Verify password (bcrypt)
   ↓
5. Check if account is active
   ↓
6. Generate new tokens
   ↓
7. Store refresh token in database
   ↓
8. Return user + tokens
```

### Token Refresh Flow

```
1. Client sends refresh token
   ↓
2. Verify token signature (JWT)
   ↓
3. Check token in database (not revoked, not expired)
   ↓
4. Get user from database
   ↓
5. Check if user is active
   ↓
6. Generate new access + refresh tokens
   ↓
7. Revoke old refresh token
   ↓
8. Store new refresh token
   ↓
9. Return new tokens
```

## Technology Decisions

### Why Bun?

- **Performance**: Significantly faster than Node.js
- **Built-in TypeScript**: No additional transpilation needed
- **All-in-one**: Runtime, bundler, package manager, test runner
- **Modern**: Better developer experience

### Why Express?

- **Mature**: Battle-tested, large ecosystem
- **Flexible**: Minimal opinions, easy to extend
- **Familiar**: Most developers know Express
- **Middleware**: Rich middleware ecosystem

### Why Drizzle ORM?

- **Type-safe**: Full TypeScript support
- **Performance**: Minimal overhead, close to raw SQL
- **Migrations**: Built-in migration system
- **Developer Experience**: Great autocomplete and type inference

### Why PostgreSQL?

- **Reliability**: ACID compliant, data integrity
- **Features**: Advanced features (JSON, full-text search, etc.)
- **Performance**: Excellent for complex queries
- **Open Source**: No licensing costs

### Why JWT?

- **Stateless**: No server-side session storage
- **Scalable**: Easy to scale horizontally
- **Standard**: Industry-standard authentication method
- **Flexible**: Can be used across different domains

### Why Zod?

- **Type-safe**: Generates TypeScript types from schemas
- **Runtime validation**: Validates data at runtime
- **Developer Experience**: Clear error messages
- **Composable**: Easy to build complex validation schemas

## Scalability Considerations

### Horizontal Scaling

- **Stateless design**: No session state on server
- **JWT tokens**: No shared session store needed
- **Database connection pooling**: Efficient database connections
- **Load balancer ready**: Can run multiple instances

### Performance Optimizations

- **Bun runtime**: Faster execution
- **Connection pooling**: Reuse database connections
- **Efficient queries**: Use Drizzle ORM efficiently
- **Rate limiting**: Prevent abuse

### Future Enhancements

- **Caching**: Redis for frequently accessed data
- **Queue system**: For async tasks (email, notifications)
- **Database read replicas**: For read-heavy workloads
- **CDN**: For static assets
- **Microservices**: Split into smaller services if needed
