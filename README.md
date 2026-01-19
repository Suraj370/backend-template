# Backend Template

A production-ready backend template built with Express, PostgreSQL, Drizzle ORM, and Bun. Features complete authentication & authorization with JWT tokens, comprehensive testing, and API documentation.

## Features

- **Authentication & Authorization**
  - JWT-based authentication with access and refresh tokens
  - Secure password hashing with bcrypt
  - Role-based access control (RBAC)
  - Token refresh and revocation
  - User registration and login

- **Database**
  - PostgreSQL with Drizzle ORM
  - Type-safe database queries
  - Migration system
  - Database seeding
  - Connection pooling

- **Security**
  - Helmet.js security headers
  - CORS configuration
  - Rate limiting (general + auth-specific)
  - Input validation with Zod
  - SQL injection protection

- **Developer Experience**
  - TypeScript strict mode
  - Comprehensive error handling
  - Request/response logging with Pino
  - Hot reload in development
  - Swagger/OpenAPI documentation
  - Extensive test coverage

- **Testing**
  - Unit tests for utilities
  - Integration tests for API endpoints
  - Test helpers and fixtures
  - Bun test runner

## Tech Stack

- **Runtime:** [Bun](https://bun.sh)
- **Framework:** [Express](https://expressjs.com/)
- **Database:** [PostgreSQL](https://www.postgresql.org/)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team/)
- **Validation:** [Zod](https://zod.dev/)
- **Testing:** [Bun Test](https://bun.sh/docs/cli/test)
- **Documentation:** [Swagger](https://swagger.io/)

## Prerequisites

Before you begin, ensure you have the following installed:
- [Bun](https://bun.sh) v1.0.0 or higher
- [PostgreSQL](https://www.postgresql.org/) v14 or higher
- [Git](https://git-scm.com/)

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url> backend-template
cd backend-template
```

### 2. Install dependencies

```bash
bun install
```

### 3. Setup environment variables

Copy the example environment file and update with your values:

```bash
cp .env.example .env
```

**Important:** Update the following variables in `.env`:
- `DB_PASSWORD` - Your PostgreSQL password
- `JWT_ACCESS_SECRET` - Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- `JWT_REFRESH_SECRET` - Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

### 4. Setup the database

Create a PostgreSQL database:

```bash
# Using psql
psql -U postgres
CREATE DATABASE backend_template;
\q
```

Generate and run migrations:

```bash
# Generate migration files from schema
bun db:generate

# Run migrations
bun db:migrate
```

### 5. Seed the database (optional)

Populate the database with sample users:

```bash
bun db:seed
```

This creates two users:
- **Admin:** admin@example.com / Admin123!
- **User:** user@example.com / User123!

### 6. Start the server

Development mode (with hot reload):
```bash
bun dev
```

Production mode:
```bash
bun start
```

The server will start at `http://localhost:3000`

### 7. Access the API documentation

Open your browser and navigate to:
```
http://localhost:3000/api-docs
```

### 8. Test the API

```bash
# Health check
curl http://localhost:3000/api/health

# Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!Password"}'
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment (development/production/test) | development |
| `PORT` | Server port | 3000 |
| `HOST` | Server host | localhost |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 5432 |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | - |
| `DB_NAME` | Database name | backend_template |
| `JWT_ACCESS_SECRET` | JWT access token secret (min 32 chars) | - |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) | - |
| `JWT_ACCESS_EXPIRY` | Access token expiry | 15m |
| `JWT_REFRESH_EXPIRY` | Refresh token expiry | 7d |
| `BCRYPT_ROUNDS` | Bcrypt hashing rounds | 10 |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | 900000 (15 min) |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 |
| `CORS_ORIGIN` | Allowed CORS origins (comma-separated) | http://localhost:3000 |
| `CORS_CREDENTIALS` | Allow credentials | true |
| `LOG_LEVEL` | Logging level (debug/info/warn/error) | info |
| `LOG_PRETTY` | Pretty print logs | true |
| `SWAGGER_ENABLED` | Enable Swagger docs | true |
| `SWAGGER_PATH` | Swagger docs path | /api-docs |

## Quick Examples

### Using cURL

```bash
# 1. Register a new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Response: { "success": true, "data": { "user": {...}, "accessToken": "...", "refreshToken": "..." } }

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'

# 3. Get current user (replace TOKEN with your access token)
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer TOKEN"

# 4. Get all users (admin only)
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

### Using JavaScript/TypeScript

```typescript
// Register and login
async function authenticate() {
  const response = await fetch('http://localhost:3000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'user@example.com',
      password: 'SecurePass123!',
      firstName: 'John',
      lastName: 'Doe'
    })
  });

  const { data } = await response.json();
  const { accessToken, refreshToken, user } = data;

  // Store tokens securely
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);

  return { accessToken, user };
}

// Make authenticated request
async function getProfile() {
  const token = localStorage.getItem('accessToken');

  const response = await fetch('http://localhost:3000/api/auth/me', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  return response.json();
}

// Refresh token when access token expires
async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('refreshToken');

  const response = await fetch('http://localhost:3000/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });

  const { data } = await response.json();
  localStorage.setItem('accessToken', data.accessToken);
  localStorage.setItem('refreshToken', data.refreshToken);

  return data.accessToken;
}
```

## API Endpoints

### Authentication

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| POST | `/api/auth/refresh` | Refresh access token | No |
| POST | `/api/auth/logout` | Logout user | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Users

| Method | Endpoint | Description | Auth Required | Role |
|--------|----------|-------------|---------------|------|
| GET | `/api/users` | Get all users | Yes | Admin |
| GET | `/api/users/:id` | Get user by ID | Yes | Admin |
| PATCH | `/api/users/:id` | Update user | Yes | Admin/Self |
| DELETE | `/api/users/:id` | Delete user | Yes | Admin |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |

## Project Structure

```
backend-template/
├── src/
│   ├── config/           # Configuration files
│   │   ├── database.ts   # Database configuration
│   │   ├── env.ts        # Environment validation
│   │   └── swagger.ts    # Swagger configuration
│   ├── db/
│   │   ├── schema/       # Drizzle schemas
│   │   ├── migrations/   # Database migrations
│   │   └── index.ts      # Database client
│   ├── middleware/       # Express middleware
│   │   ├── auth.ts       # JWT authentication
│   │   ├── rbac.ts       # Role-based access control
│   │   ├── errorHandler.ts
│   │   ├── logger.ts
│   │   ├── rateLimiter.ts
│   │   └── validate.ts
│   ├── controllers/      # Request handlers
│   ├── services/         # Business logic
│   ├── routes/           # API routes
│   ├── types/            # TypeScript types
│   ├── utils/            # Utility functions
│   │   ├── errors.ts     # Custom error classes
│   │   ├── jwt.ts        # JWT utilities
│   │   ├── password.ts   # Password hashing
│   │   └── validation.ts # Zod schemas
│   ├── app.ts            # Express app setup
│   └── server.ts         # Server entry point
├── tests/
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   ├── setup/            # Test setup and helpers
│   └── fixtures/         # Test data
├── scripts/              # Utility scripts
│   ├── migrate.ts        # Run migrations
│   └── seed.ts           # Seed database
├── docs/                 # Additional documentation
├── .env.example          # Example environment file
├── .env.test             # Test environment
├── drizzle.config.ts     # Drizzle configuration
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

## Testing

Run all tests:
```bash
bun test
```

Run tests in watch mode:
```bash
bun test:watch
```

Run tests with coverage:
```bash
bun test:coverage
```

### Test Structure

- **Unit tests:** Test individual functions and utilities in isolation
- **Integration tests:** Test API endpoints with database interactions
- **Test helpers:** Reusable functions for testing (authentication, etc.)
- **Test fixtures:** Reusable test data for consistent testing

### Example: Running Specific Tests

```bash
# Run specific test file
bun test tests/integration/auth.test.ts

# Run tests matching pattern
bun test --grep "authentication"
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `bun dev` | Start development server with hot reload |
| `bun start` | Start production server |
| `bun build` | Build for production |
| `bun test` | Run tests |
| `bun test:watch` | Run tests in watch mode |
| `bun test:coverage` | Run tests with coverage |
| `bun db:generate` | Generate migration from schema |
| `bun db:migrate` | Run database migrations |
| `bun db:seed` | Seed database with sample data |
| `bun db:studio` | Open Drizzle Studio |

## Authentication Flow

### Registration
1. User submits email and password
2. Password is validated and hashed
3. User is created in database
4. Access token (15 min) and refresh token (7 days) are generated
5. Refresh token is stored in database
6. Tokens are returned to user

### Login
1. User submits credentials
2. Password is verified
3. New tokens are generated and returned
4. Refresh token is stored in database

### Token Refresh
1. Client sends refresh token
2. Token is verified and validated in database
3. New access token is generated
4. Old refresh token is revoked (optional rotation)
5. New tokens are returned

### Accessing Protected Routes
1. Client includes access token in Authorization header: `Bearer <token>`
2. Auth middleware verifies token
3. User information is attached to request
4. RBAC middleware checks permissions
5. Request proceeds to controller

## Error Handling

The API uses consistent error response format:

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "code": "ERROR_CODE",
    "status": 400,
    "details": []
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR` - Input validation failed
- `UNAUTHORIZED` - Authentication required or failed
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `CONFLICT` - Resource conflict (e.g., duplicate email)
- `RATE_LIMIT_EXCEEDED` - Too many requests

## Security Best Practices

1. **Secrets:** Never commit `.env` file. Always use strong, random secrets for JWT.
2. **Passwords:** Minimum 8 characters with uppercase, lowercase, and numbers required.
3. **Tokens:** Access tokens expire in 15 minutes, refresh tokens in 7 days.
4. **Rate Limiting:** Auth endpoints limited to 5 requests per 15 minutes.
5. **CORS:** Configure `CORS_ORIGIN` to match your frontend domains.
6. **HTTPS:** Always use HTTPS in production.

## Extending the Template

### Adding New Endpoints

1. Create service in `src/services/`
2. Create controller in `src/controllers/`
3. Define routes in `src/routes/`
4. Add validation schemas in `src/utils/validation.ts`
5. Add Swagger documentation comments
6. Write tests in `tests/`

### Adding New Database Tables

1. Define schema in `src/db/schema/`
2. Generate migration: `bun db:generate`
3. Run migration: `bun db:migrate`
4. Update seed script if needed

### Adding Email Verification

1. Add `emailVerificationToken` field to users table
2. Create email service
3. Add verification endpoints
4. Update registration flow

## Deployment

### Environment Setup

1. Set `NODE_ENV=production`
2. Use strong, unique secrets
3. Configure production database
4. Set `LOG_PRETTY=false` for performance
5. Configure CORS for production domains

### Database

1. Run migrations on production database
2. Don't use seed script in production
3. Setup database backups
4. Monitor connection pool usage

### Monitoring

- Setup application monitoring (e.g., Sentry)
- Monitor logs with log aggregation service
- Setup database performance monitoring
- Configure alerts for errors and performance issues

## Troubleshooting

### Database Connection Issues

**Problem**: Cannot connect to PostgreSQL database

**Solutions**:
```bash
# 1. Check if PostgreSQL is running
pg_isready

# 2. Test connection manually
psql -U postgres -h localhost -d backend_template

# 3. Verify environment variables
cat .env | grep DB_

# 4. Check PostgreSQL service
# macOS
brew services list

# Linux
sudo systemctl status postgresql

# Windows
# Check Services app for PostgreSQL service
```

**Common Errors**:
- `ECONNREFUSED`: PostgreSQL not running
- `FATAL: password authentication failed`: Wrong password in `.env`
- `FATAL: database "backend_template" does not exist`: Run database creation step

### Migration Issues

**Problem**: Migrations fail or schema out of sync

**Solutions**:
```bash
# 1. Check current migration status
bun db:studio  # Visual inspection

# 2. Regenerate migrations after schema changes
bun db:generate

# 3. Apply migrations
bun db:migrate

# 4. If migrations are corrupted, reset database (DESTRUCTIVE)
psql -U postgres
DROP DATABASE backend_template;
CREATE DATABASE backend_template;
\q

bun db:migrate
bun db:seed  # Optional
```

### JWT Errors

**Problem**: Authentication fails with valid credentials

**Solutions**:

1. **Check JWT secrets**:
```bash
# Secrets must be at least 32 characters
echo $JWT_ACCESS_SECRET | wc -c
echo $JWT_REFRESH_SECRET | wc -c

# Generate new secrets if needed
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

2. **Verify token expiry**:
- Access tokens expire in 15 minutes
- Refresh tokens expire in 7 days
- Use refresh token endpoint to get new access token

3. **Check token format**:
```bash
# Token should start with "Bearer "
# Correct: Authorization: Bearer eyJhbGc...
# Wrong: Authorization: eyJhbGc...
```

### Port Already in Use

**Problem**: `EADDRINUSE: address already in use`

**Solutions**:
```bash
# Find process using port 3000
# macOS/Linux
lsof -i :3000
kill -9 <PID>

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use different port
# Add to .env
PORT=3001
```

### Tests Failing

**Problem**: Tests fail unexpectedly

**Solutions**:
```bash
# 1. Ensure test database is clean
# Tests use same database, cleanup should be automatic

# 2. Check if test database exists
psql -U postgres -c "SELECT datname FROM pg_database WHERE datname = 'backend_template';"

# 3. Run tests with verbose output
bun test --verbose

# 4. Run single failing test
bun test tests/integration/auth.test.ts

# 5. Check environment variables
cat .env.test
```

### Bun-Specific Issues

**Problem**: Bun command not found or version issues

**Solutions**:
```bash
# Check Bun version
bun --version

# Upgrade Bun
curl -fsSL https://bun.sh/install | bash

# Reinstall dependencies
rm -rf node_modules bun.lock
bun install
```

### Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| `VALIDATION_ERROR` | Invalid request data | Check API documentation for correct format |
| `UNAUTHORIZED` | Missing/invalid token | Login again or refresh token |
| `FORBIDDEN` | Insufficient permissions | Check user role requirements |
| `CONFLICT` | Duplicate resource | Email already registered, use different email |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Wait 15 minutes or adjust rate limit settings |

### Getting More Help

If issues persist:

1. Check logs in console (development mode has detailed logging)
2. Review documentation in `/docs` directory
3. Search existing issues in repository
4. Create a new issue with:
   - Error message
   - Steps to reproduce
   - Environment details (OS, Bun version, PostgreSQL version)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Ensure all tests pass
6. Submit a pull request

## License

This project is licensed under the MIT License.

## Documentation

For detailed information, check the documentation in the `/docs` directory:

- **[API.md](docs/API.md)**: Complete API reference with examples
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)**: System architecture and design decisions
- **[DEVELOPMENT.md](docs/DEVELOPMENT.md)**: Development guidelines and best practices

### Interactive API Documentation

Access Swagger/OpenAPI documentation at:
```
http://localhost:3000/api-docs
```

## Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation in `/docs`
- Review interactive API documentation at `/api-docs`
- Check troubleshooting section above

## Roadmap

Potential future enhancements:

- [ ] Email verification system
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)
- [ ] OAuth integration (Google, GitHub)
- [ ] Redis caching layer
- [ ] WebSocket support for real-time features
- [ ] File upload system
- [ ] Advanced logging and monitoring
- [ ] Docker support
- [ ] CI/CD pipeline templates

## Performance

- **Runtime**: Bun (3x faster than Node.js)
- **Database**: Connection pooling for optimal performance
- **Caching**: Efficient query patterns with Drizzle ORM
- **Validation**: Fast Zod schema validation
- **Security**: Minimal overhead from security middleware

## License

This project is licensed under the MIT License.

---

Built with ❤️ using Bun, Express, PostgreSQL, and Drizzle ORM
