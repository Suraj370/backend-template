# Development Guide

Complete guide for developers working on this project.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Git Workflow](#git-workflow)
- [Common Tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

## Getting Started

### Prerequisites

Ensure you have the following installed:

```bash
# Check Bun version (>= 1.0.0)
bun --version

# Check PostgreSQL (>= 14)
psql --version

# Check Git
git --version
```

### Initial Setup

1. **Clone and install dependencies**

```bash
git clone <repository-url>
cd backend-template
bun install
```

2. **Setup environment variables**

```bash
cp .env.example .env
```

Edit `.env` and update the following:

```bash
# Generate strong secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Add to .env
JWT_ACCESS_SECRET=<generated-secret>
JWT_REFRESH_SECRET=<generated-secret>
DB_PASSWORD=<your-postgres-password>
```

3. **Setup database**

```bash
# Create database
psql -U postgres
CREATE DATABASE backend_template;
\q

# Run migrations
bun db:generate
bun db:migrate

# Seed database (optional)
bun db:seed
```

4. **Start development server**

```bash
bun dev
```

Server should be running at `http://localhost:3000`

## Development Workflow

### Project Structure

```
src/
├── config/           # Configuration files
│   ├── database.ts   # Database config
│   ├── env.ts        # Environment validation
│   ├── swagger.ts    # API documentation config
│   └── index.ts      # Export all configs
├── db/
│   ├── schema/       # Database schemas
│   │   ├── users.ts
│   │   ├── refreshTokens.ts
│   │   └── index.ts
│   ├── migrations/   # Auto-generated migrations
│   └── index.ts      # Database client
├── middleware/       # Express middleware
│   ├── auth.ts       # JWT authentication
│   ├── rbac.ts       # Role-based access control
│   ├── validate.ts   # Request validation
│   ├── errorHandler.ts
│   ├── logger.ts
│   ├── rateLimiter.ts
│   └── index.ts
├── controllers/      # Request handlers
│   ├── auth.controller.ts
│   ├── user.controller.ts
│   └── index.ts
├── services/         # Business logic
│   ├── auth.service.ts
│   ├── user.service.ts
│   ├── token.service.ts
│   └── index.ts
├── routes/           # API routes
│   ├── auth.routes.ts
│   ├── user.routes.ts
│   └── index.ts
├── types/            # TypeScript types
│   ├── express.d.ts  # Express type extensions
│   └── index.ts
├── utils/            # Utility functions
│   ├── errors.ts     # Custom error classes
│   ├── jwt.ts        # JWT utilities
│   ├── password.ts   # Password hashing
│   ├── validation.ts # Zod schemas
│   └── index.ts
├── app.ts            # Express app setup
└── server.ts         # Server entry point
```

### Adding a New Feature

Follow this checklist when adding a new feature:

#### 1. Define Database Schema (if needed)

```typescript
// src/db/schema/posts.ts
export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
```

```bash
# Generate migration
bun db:generate

# Run migration
bun db:migrate
```

#### 2. Create Validation Schemas

```typescript
// src/utils/validation.ts
export const createPostSchema = z.object({
  title: z.string().min(1).max(255),
  content: z.string().min(1),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
```

#### 3. Create Service

```typescript
// src/services/post.service.ts
import { db } from '../db';
import { posts } from '../db/schema';
import { NotFoundError } from '../utils/errors';

export const createPost = async (data: NewPost): Promise<Post> => {
  const result = await db.insert(posts).values(data).returning();
  return result[0]!;
};

export const findPostById = async (id: string): Promise<Post | null> => {
  const result = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return result[0] || null;
};
```

#### 4. Create Controller

```typescript
// src/controllers/post.controller.ts
import type { Request, Response, NextFunction } from 'express';
import * as postService from '../services/post.service';

export const createPostController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const post = await postService.createPost({
      ...req.body,
      userId: req.user!.id,
    });

    res.status(201).json({
      success: true,
      data: { post },
    });
  } catch (error) {
    next(error);
  }
};
```

#### 5. Create Routes

```typescript
// src/routes/post.routes.ts
import { Router } from 'express';
import { createPostController } from '../controllers/post.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createPostSchema } from '../utils/validation';

const router = Router();

router.post('/', authenticate, validate(createPostSchema), createPostController);

export default router;
```

#### 6. Register Routes

```typescript
// src/routes/index.ts
import postRoutes from './post.routes';

app.use('/api/posts', postRoutes);
```

#### 7. Write Tests

```typescript
// tests/integration/posts.test.ts
describe('Post Endpoints', () => {
  test('should create post', async () => {
    const { accessToken } = await registerTestUser(app, userData);

    const response = await authenticatedRequest(app, accessToken)
      .post('/api/posts')
      .send({
        title: 'Test Post',
        content: 'This is a test post',
      })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.post.title).toBe('Test Post');
  });
});
```

#### 8. Add Swagger Documentation

```typescript
// src/routes/post.routes.ts
/**
 * @swagger
 * /api/posts:
 *   post:
 *     tags:
 *       - Posts
 *     summary: Create a new post
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 */
router.post('/', authenticate, validate(createPostSchema), createPostController);
```

## Coding Standards

### TypeScript

- **Use strict mode**: Already configured in `tsconfig.json`
- **Explicit types**: Avoid `any`, use specific types or `unknown`
- **Type imports**: Use `import type` for type-only imports

```typescript
// Good
import type { Request, Response } from 'express';
import { authenticate } from '../middleware/auth';

// Bad
import { Request, Response, authenticate } from '../somewhere';
```

### Naming Conventions

- **Files**: `kebab-case.ts` (e.g., `auth.service.ts`)
- **Functions**: `camelCase` (e.g., `createUser`)
- **Classes**: `PascalCase` (e.g., `ValidationError`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `MAX_LOGIN_ATTEMPTS`)
- **Interfaces/Types**: `PascalCase` (e.g., `User`, `AuthResponse`)

### Error Handling

Always use custom error classes:

```typescript
// Good
throw new NotFoundError('User not found');
throw new ValidationError('Invalid email format');

// Bad
throw new Error('User not found');
```

### Async/Await

Always use `async/await` instead of `.then()`:

```typescript
// Good
const user = await findUserById(id);

// Bad
findUserById(id).then(user => { ... });
```

### Function Organization

Order functions from high-level to low-level:

```typescript
// Controller (high-level)
export const registerController = async (req, res, next) => {
  // ...
};

// Service (mid-level)
export const register = async (data) => {
  // ...
};

// Data access (low-level)
export const createUser = async (userData) => {
  // ...
};
```

## Testing Guidelines

### Test Structure

```
tests/
├── fixtures/         # Test data
│   └── users.ts
├── setup/            # Test helpers
│   ├── helpers.ts
│   └── database.ts
├── unit/             # Unit tests
│   ├── utils/
│   ├── middleware/
│   └── services/
└── integration/      # Integration tests
    ├── auth.test.ts
    └── users.test.ts
```

### Writing Tests

#### Unit Tests

Test individual functions in isolation:

```typescript
// tests/unit/utils/jwt.test.ts
describe('JWT Utilities', () => {
  test('should generate access token', () => {
    const token = generateAccessToken(mockPayload);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
  });
});
```

#### Integration Tests

Test API endpoints end-to-end:

```typescript
// tests/integration/auth.test.ts
describe('POST /api/auth/register', () => {
  test('should register a new user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(userData)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBeDefined();
  });
});
```

### Test Best Practices

1. **Arrange, Act, Assert**: Structure tests clearly
2. **One assertion per test**: Keep tests focused
3. **Clean up**: Reset database state between tests
4. **Descriptive names**: Test names should describe what they test
5. **Mock external services**: Don't call real APIs in tests

### Running Tests

```bash
# Run all tests
bun test

# Run in watch mode
bun test:watch

# Run with coverage
bun test:coverage

# Run specific test file
bun test tests/integration/auth.test.ts
```

## Git Workflow

### Branch Naming

- **Features**: `feature/short-description`
- **Bug fixes**: `fix/short-description`
- **Hotfixes**: `hotfix/short-description`

Examples:
```
feature/user-profile
fix/login-validation
hotfix/security-patch
```

### Commit Messages

Follow conventional commits:

```
type(scope): description

[optional body]
[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Adding tests
- `refactor`: Code refactoring
- `style`: Code style changes
- `chore`: Build/tool changes

Examples:
```
feat(auth): add password reset functionality
fix(users): correct email validation regex
docs(api): update authentication endpoints
test(auth): add integration tests for login
```

### Pull Request Process

1. Create feature branch from `main`
2. Make changes and commit
3. Write/update tests
4. Ensure all tests pass
5. Update documentation if needed
6. Create pull request
7. Address review comments
8. Merge after approval

## Common Tasks

### Database Operations

```bash
# Create new migration
bun db:generate

# Run migrations
bun db:migrate

# Seed database
bun db:seed

# Open Drizzle Studio (DB GUI)
bun db:studio
```

### Adding Environment Variables

1. Add to `.env.example` with default/placeholder value
2. Add to `src/config/env.ts` with validation:

```typescript
export const env = {
  NEW_VAR: z.string().min(1),
};
```

3. Document in README.md

### Debugging

```typescript
// Use the logger
import { logger } from './middleware/logger';

logger.info('User registered', { userId: user.id });
logger.error('Database error', { error });
logger.debug('Debug information', { data });
```

### Performance Profiling

```bash
# Run with profiling
bun --inspect src/server.ts

# Connect Chrome DevTools for profiling
```

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
pg_isready

# Test connection
psql -U postgres -h localhost -d backend_template

# Check environment variables
echo $DATABASE_URL
```

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill process
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

### Migration Issues

```bash
# Rollback migration (manual)
# Edit migrations table in database

# Drop and recreate database
psql -U postgres
DROP DATABASE backend_template;
CREATE DATABASE backend_template;
\q

# Re-run migrations
bun db:migrate
```

### Test Failures

```bash
# Run with verbose output
bun test --verbose

# Run single test
bun test -t "test name"

# Clean test database
# Check tests/setup/database.ts cleanupDatabase function
```

## Best Practices

### Security

1. **Never commit secrets**: Use environment variables
2. **Validate all inputs**: Use Zod schemas
3. **Sanitize outputs**: Remove sensitive data (passwords, etc.)
4. **Use HTTPS in production**: Configure reverse proxy
5. **Keep dependencies updated**: Run `bun update` regularly

### Performance

1. **Use database indexes**: Add indexes for frequently queried fields
2. **Limit response size**: Paginate large datasets
3. **Use connection pooling**: Already configured in Drizzle
4. **Avoid N+1 queries**: Use joins or batch queries
5. **Cache frequently accessed data**: Consider Redis for caching

### Code Quality

1. **Keep functions small**: One responsibility per function
2. **Use meaningful names**: Variables and functions should be self-documenting
3. **Write tests first**: TDD when possible
4. **Review your code**: Self-review before creating PR
5. **Document complex logic**: Add comments for non-obvious code

### Database

1. **Always use transactions**: For operations affecting multiple tables
2. **Use migrations**: Never modify database schema manually
3. **Backup regularly**: Setup automated backups in production
4. **Test migrations**: Test both up and down migrations
5. **Index foreign keys**: Improve query performance

### API Design

1. **RESTful conventions**: Use appropriate HTTP methods
2. **Versioning**: Plan for API versioning (`/api/v1`)
3. **Consistent responses**: Use standard response format
4. **Pagination**: Implement for list endpoints
5. **Rate limiting**: Protect against abuse

## Resources

- [Bun Documentation](https://bun.sh/docs)
- [Express Documentation](https://expressjs.com/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Zod Documentation](https://zod.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## Getting Help

- Check documentation in `/docs` directory
- Review existing code for patterns
- Check issues in repository
- Ask team members

## Contributing

1. Follow all coding standards
2. Write tests for new features
3. Update documentation
4. Create descriptive commit messages
5. Submit pull request with clear description
