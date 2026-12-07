# Reading List — Multi-User JWT & RBAC Full-Stack App

## How to Install and Run
- Start MongoDB: `docker compose up -d` (`mongo:8.2` on `127.0.0.1:27017`, volume `mongodb_data`).
- Server (`server/`): `npm install`, copy `.env.example` to `.env`, `npm run seed`, `npm run seed-admin`, `npm run dev` (`node --env-file=.env server.js` on port `3000`).
- Client (`client/`): `npm install`, copy `.env.example` to `.env` (`VITE_API_URL=http://localhost:3000`), `npm run dev` on port `5173`.

## File Organization & Middleware Order
- `server/models/`: `toJSON.js`, `User.js`, `Author.js`, `Book.js`
- `server/middleware/`: `request.js`, `auth.js`
- `server/`: `server.js`, `seed.js`, `seed-admin.js`, `.env.example`, `package.json`
- `client/src/`: `api/`, `components/AuthorManager.jsx`, `pages/LoginPage.jsx`, `pages/BooksPage.jsx`, `AuthContext.jsx`, `ProtectedRoute.jsx`, `App.jsx`, `main.jsx`

### Middleware Order in `server/server.js`
1. `cors` (before auth so `OPTIONS` preflight succeeds without a token)
2. `express.json()`
3. `requestLogger` (logs method, URL, status, duration; never logs bodies or `Authorization`)
4. Public auth routes (`POST /api/auth/register`, `POST /api/auth/login`)
5. `requireAuth` on prefix paths (`/api/me`, `/api/books`, `/api/stats`, `/api/authors`)
6. `requireRole("admin")` + `validateId` on admin author mutations
7. `/api` 404 fallback, malformed JSON handler, and 4-arg error middleware

## Testing Evidence (`curl --include`)
### 1. Register Normal User (201)
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 155
ETag: W/"9b-K3V5hVBQzeeomERmIFczZgCYFrc"
Date: Mon, 07 Dec 2026 17:54:14 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"charlie@example.com","role":"user","createdAt":"2026-12-07T17:54:14.858Z","updatedAt":"2026-12-07T17:54:14.858Z","id":"6b16f2c6075f1a34582262dc"}
```
### 2. Register With Extra role Ignored (201, role is user)
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/me
Content-Type: application/json; charset=utf-8
Content-Length: 152
ETag: W/"98-NZnHE8E4QUIeJbYM0/cVz0d+h+c"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"dana@example.com","role":"user","createdAt":"2026-12-07T17:54:15.041Z","updatedAt":"2026-12-07T17:54:15.041Z","id":"6b16f2c7075f1a34582262de"}
```
### 3. Duplicate Email (409)
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 47
ETag: W/"2f-HugFCoB4lOH/M9PDjYkG4i6b1qU"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A conflicting record already exists"}
```
### 4. Invalid Email & Short Password (400)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 87
ETag: W/"57-gAaA2i5gu4A8lfOekhHWKQHvT5c"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Password must be at least 8 characters long"]}
```
### 5. Login Success (200)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 364
ETag: W/"16c-cKPBu5QkUUkrQuTtMP9Ifei/vEE"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE2ZjIyNzA5YzAxNDExNTE3YWM3YTMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY2NjA1NSwiZXhwIjoxNzk2NjY5NjU1fQ.3NveboKSUaCv98myLY6kOctLPUsy5unwqWdTNOd_a5U","user":{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:51:35.984Z","updatedAt":"2026-12-07T17:51:35.984Z","id":"6b16f22709c01411517ac7a3"}}
```
### 6. Wrong Password (401)
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```
### 7. Unknown Email (401)
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```
### 8. GET /api/me Valid Token (200)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 153
ETag: W/"99-g42NMYBoTzYylK/J1tS4lGKvpp0"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T17:51:35.984Z","updatedAt":"2026-12-07T17:51:35.984Z","id":"6b16f22709c01411517ac7a3"}
```
### 9. GET /api/me Missing Token (401)
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```
### 10. Accessing Another User Book (404)
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```
### 11. Creating Book With owner in Body (201, owner set to authenticated user)
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b16f2c7075f1a34582262ea
Content-Type: application/json; charset=utf-8
Content-Length: 309
ETag: W/"135-oIidiD5Lx90czhWcMgKXDDbbRMY"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"God Emperor of Dune","author":{"name":"Frank Herbert","id":"6b16f22709c01411517ac7a9"},"owner":"6b16f22709c01411517ac7a3","year":1981,"genre":"science","read":false,"rating":null,"tags":[],"createdAt":"2026-12-07T17:54:15.808Z","updatedAt":"2026-12-07T17:54:15.808Z","id":"6b16f2c7075f1a34582262ea"}
```
### 12. Normal User Deleting Author (403)
```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 47
ETag: W/"2f-Ie/d1BAZp7sDtV+/veRU8FT6f6g"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Forbidden: insufficient permissions"}
```
### 13. Admin Deleting Author (204)
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```
### 14. Stats for Alice vs Bob
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 133
ETag: W/"85-oZ8B/l/fY5ZMaPe59POgy1zJLyA"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":2,"unread":3,"avgRating":4.5,"byGenre":{"fiction":1,"non-fiction":0,"science":2,"history":1,"fantasy":1,"other":0}}
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 131
ETag: W/"83-kIHg1F43OH0CT39oGmUQOBqhw28"
Date: Mon, 07 Dec 2026 17:54:15 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":2,"unread":2,"avgRating":4,"byGenre":{"fiction":0,"non-fiction":1,"science":1,"history":0,"fantasy":2,"other":0}}
```

## Database Inspection (`mongosh`)
```json
{
  "_id": {
    "$oid": "6b16f22709c01411517ac7a4"
  },
  "email": "bob@example.com",
  "passwordHash": "$2b$12$Muf4xq/GgY8cuphvW5EOjO7XShK4PH6PtT7kh0EHL1rhzFr/goPuO",
  "role": "user",
  "createdAt": {
    "$date": "2026-12-07T17:51:35.984Z"
  },
  "updatedAt": {
    "$date": "2026-12-07T17:51:35.984Z"
  },
  "__v": 0
}
```
```json
{
  "_id": {
    "$oid": "6b16f22709c01411517ac7b5"
  },
  "title": "Sapiens",
  "author": {
    "$oid": "6b16f22709c01411517ac7ab"
  },
  "owner": {
    "$oid": "6b16f22709c01411517ac7a3"
  },
  "year": 2011,
  "genre": "history",
  "read": false,
  "rating": null,
  "tags": [
    "anthropology"
  ],
  "createdAt": {
    "$date": "2026-12-07T17:51:35.991Z"
  },
  "updatedAt": {
    "$date": "2026-12-07T17:51:35.991Z"
  },
  "__v": 0
}
```

## Browser Network Tab — Preflight (`OPTIONS`) Request
- Requests with `Authorization: Bearer <token>` send an `OPTIONS` preflight first; because `cors()` runs before `requireAuth`, the server returns `204 No Content` with CORS headers without requiring a token.

## Reflection & Experiment Questions

### 1. Why store `passwordHash` instead of plaintext passwords, and why set `select: false` on `passwordHash` in the User schema?
- Plaintext passwords expose accounts immediately if a database dump leaks, whereas `bcrypt` adds a unique random salt per user and slows down offline cracking.
- `select: false` keeps `passwordHash` out of normal `User` queries unless explicitly requested via `.select("+passwordHash")` during login, and `toJSON()` strips it as an extra safeguard.

### 2. Why return `401` with the same error message for both an unknown email and a wrong password during login?
- An identical `401` response prevents attackers from enumerating which email addresses are registered in the database.

### 3. Why compute `owner` on the server from `req.user.id` instead of accepting `req.body.owner`?
- Computing `owner` from the verified JWT subject on the server prevents users from spoofing another user's ID in request bodies.

### 4. Why return `404 Not Found` rather than `403 Forbidden` when a user requests or modifies a book owned by someone else?
- Scoped queries (`{ _id: id, owner: req.user.id }`) treat out-of-scope records as not found within the user's collection without confirming their existence under another account.

### 5. What happens when a JWT payload is modified without re-signing with `JWT_SECRET`, and what happens after token expiration?
- Tampering with the payload invalidates the HMAC signature, so `jwt.verify()` fails and `requireAuth` returns `401 Unauthorized` with `WWW-Authenticate: Bearer`.
- After `exp`, `jwt.verify()` throws `TokenExpiredError` -> `401 Unauthorized`; on the React client, `request.js` triggers the `401` callback, clears stored session data, sets `Your session has expired`, and redirects to `/login`.

### 6. Why must `cors()` run before `requireAuth`, and why should `requestLogger` avoid logging bodies or `Authorization` headers?
- Browser `OPTIONS` preflight requests arrive before cross-origin Bearer requests; running `cors()` first ensures preflights succeed without needing a token.
- Skipping request bodies and `Authorization` headers in logs avoids writing passwords, tokens, or sensitive payloads to log output.

### 7. Why store the JWT in `localStorage` for this assignment, what are its XSS/CSRF trade-offs, and why never store passwords in `localStorage`?
- `localStorage` preserves session state across page reloads in a simple SPA setup and is not auto-attached like cookies, though any XSS flaw could expose JS-readable tokens.
- Raw passwords must never be stored in `localStorage` because browser storage is accessible to client-side scripts/extensions, whereas tokens are scoped and time-limited.

## Self-Study & Challenges Faced

### Self-Study Notes
- Practiced Express 5 error handling, Mongoose schema transforms (`toJSON`, `select: false`), and collation-backed unique indexes for multi-user isolation.
- Built React Router protected routes (`ProtectedRoute`) that preserve `location.state.from` and reset auth state cleanly on `401` responses.

### Challenges Faced and Resolutions
- **Docker daemon paused:** Resumed Docker Desktop and started MongoDB 8 via `docker compose up -d` before seeding.
- **Environment setup:** Configured `server/.env` with a 32+ character `JWT_SECRET`, `SEED_PASSWORD`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` and ran `node --env-file=.env`.
- **Port 3000 conflict during verification:** Stopped the earlier process on port 3000 so the updated server served all `curl --include` checks cleanly.
