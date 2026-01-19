# API Documentation

Complete API reference for the Backend Template.

## Table of Contents

- [Authentication](#authentication)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Authentication Endpoints](#authentication-endpoints)
  - [User Management Endpoints](#user-management-endpoints)
  - [Health Check](#health-check)

## Authentication

All protected endpoints require a valid JWT access token in the Authorization header:

```
Authorization: Bearer <access_token>
```

### Token Types

1. **Access Token**: Short-lived (15 minutes), used for API requests
2. **Refresh Token**: Long-lived (7 days), used to obtain new access tokens

## Error Handling

All API responses follow a consistent format:

### Success Response

```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "message": "Human-readable error message",
    "code": "ERROR_CODE",
    "status": 400,
    "details": [
      // Optional array of validation errors
    ]
  }
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required or failed |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource already exists |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Server error |

## Rate Limiting

### General Rate Limits

- **Window**: 15 minutes
- **Max Requests**: 100 requests per window

### Authentication Rate Limits

- **Window**: 15 minutes
- **Max Requests**: 5 requests per window
- **Applies to**: `/api/auth/register`, `/api/auth/login`

When rate limit is exceeded:

```json
{
  "success": false,
  "error": {
    "message": "Too many requests, please try again later",
    "code": "RATE_LIMIT_EXCEEDED",
    "status": 429
  }
}
```

## Endpoints

### Authentication Endpoints

#### Register User

Create a new user account.

```http
POST /api/auth/register
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Validation Rules:**
- `email`: Valid email format (required)
- `password`: Minimum 8 characters, must contain uppercase, lowercase, and number (required)
- `firstName`: 1-100 characters (optional)
- `lastName`: 1-100 characters (optional)

**Success Response (201):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T10:00:00.000Z"
    },
    "accessToken": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

**Error Responses:**

- `400 VALIDATION_ERROR`: Invalid input data
- `409 CONFLICT`: Email already exists
- `429 RATE_LIMIT_EXCEEDED`: Too many registration attempts

---

#### Login

Authenticate user and receive tokens.

```http
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T10:00:00.000Z"
    },
    "accessToken": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

**Error Responses:**

- `401 UNAUTHORIZED`: Invalid credentials or account disabled
- `429 RATE_LIMIT_EXCEEDED`: Too many login attempts

---

#### Refresh Token

Obtain new access token using refresh token.

```http
POST /api/auth/refresh
```

**Request Body:**

```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T10:00:00.000Z"
    },
    "accessToken": "new_jwt_access_token",
    "refreshToken": "new_jwt_refresh_token"
  }
}
```

**Notes:**
- Old refresh token is automatically revoked
- New refresh token is issued (token rotation)

**Error Responses:**

- `401 UNAUTHORIZED`: Invalid, expired, or revoked refresh token

---

#### Logout

Revoke refresh token.

```http
POST /api/auth/logout
```

**Request Body:**

```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "message": "Logged out successfully"
  }
}
```

**Notes:**
- Refresh token is revoked and cannot be used again
- Access token remains valid until expiry (client should discard it)

---

#### Get Current User

Get authenticated user information.

```http
GET /api/auth/me
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T10:00:00.000Z"
    }
  }
}
```

**Error Responses:**

- `401 UNAUTHORIZED`: Invalid or missing token

---

### User Management Endpoints

All user management endpoints require authentication and appropriate permissions.

#### Get All Users

Retrieve list of all users. **Admin only**.

```http
GET /api/users
```

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "email": "user1@example.com",
        "role": "user",
        "firstName": "John",
        "lastName": "Doe",
        "isActive": true,
        "emailVerified": false,
        "createdAt": "2024-01-19T10:00:00.000Z",
        "updatedAt": "2024-01-19T10:00:00.000Z"
      },
      {
        "id": "uuid",
        "email": "admin@example.com",
        "role": "admin",
        "firstName": "Admin",
        "lastName": "User",
        "isActive": true,
        "emailVerified": true,
        "createdAt": "2024-01-19T09:00:00.000Z",
        "updatedAt": "2024-01-19T09:00:00.000Z"
      }
    ]
  }
}
```

**Error Responses:**

- `401 UNAUTHORIZED`: Not authenticated
- `403 FORBIDDEN`: Not an admin

---

#### Get User by ID

Retrieve specific user information. **Admin only**.

```http
GET /api/users/:id
```

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Path Parameters:**
- `id`: User UUID

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "user",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T10:00:00.000Z"
    }
  }
}
```

**Error Responses:**

- `400 VALIDATION_ERROR`: Invalid UUID format
- `401 UNAUTHORIZED`: Not authenticated
- `403 FORBIDDEN`: Not an admin
- `404 NOT_FOUND`: User not found

---

#### Update User

Update user information. **Admin or resource owner**.

```http
PATCH /api/users/:id
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Path Parameters:**
- `id`: User UUID

**Request Body:**

```json
{
  "firstName": "Updated",
  "lastName": "Name",
  "email": "newemail@example.com"
}
```

**Validation Rules:**
- `firstName`: 1-100 characters (optional)
- `lastName`: 1-100 characters (optional)
- `email`: Valid email format (optional)

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "newemail@example.com",
      "role": "user",
      "firstName": "Updated",
      "lastName": "Name",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-19T10:00:00.000Z",
      "updatedAt": "2024-01-19T11:00:00.000Z"
    }
  }
}
```

**Authorization:**
- Admin can update any user
- Regular user can only update their own profile

**Error Responses:**

- `400 VALIDATION_ERROR`: Invalid input data or UUID
- `401 UNAUTHORIZED`: Not authenticated
- `403 FORBIDDEN`: Not admin and not resource owner
- `404 NOT_FOUND`: User not found

---

#### Delete User

Delete a user. **Admin only**.

```http
DELETE /api/users/:id
```

**Headers:**
```
Authorization: Bearer <admin_access_token>
```

**Path Parameters:**
- `id`: User UUID

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "message": "User deleted successfully"
  }
}
```

**Error Responses:**

- `400 VALIDATION_ERROR`: Invalid UUID format
- `401 UNAUTHORIZED`: Not authenticated
- `403 FORBIDDEN`: Not an admin
- `404 NOT_FOUND`: User not found

---

### Health Check

#### Health Status

Check API health status.

```http
GET /api/health
```

**No authentication required.**

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-19T10:00:00.000Z",
    "uptime": 123456
  }
}
```

## Code Examples

### JavaScript/TypeScript

```typescript
// Register
const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'SecurePassword123!',
    firstName: 'John',
    lastName: 'Doe',
  }),
});

const { data } = await registerResponse.json();
const { accessToken, refreshToken } = data;

// Make authenticated request
const meResponse = await fetch('http://localhost:3000/api/auth/me', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
  },
});

const userData = await meResponse.json();
```

### cURL

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"SecurePassword123!"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"SecurePassword123!"}'

# Get current user (authenticated)
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Update user
curl -X PATCH http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Updated","lastName":"Name"}'
```

## Postman Collection

For easier testing, you can import the following Postman environment variables:

```json
{
  "base_url": "http://localhost:3000",
  "access_token": "",
  "refresh_token": "",
  "user_id": ""
}
```

Set tokens after login/register to automatically use them in authenticated requests.
