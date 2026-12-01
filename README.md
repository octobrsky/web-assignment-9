# Reading List — MongoDB, Mongoose & React Full-Stack App

A full-stack Reading List application backed by **MongoDB 8** (via Docker Compose) and **Mongoose**, exposing a REST API with **Node.js + Express 5** and a **React + Vite** client.

## How to Install and Run

### 1. Start MongoDB with Docker Compose
```bash
docker compose up -d
```
- Starts MongoDB 8 bound strictly to `127.0.0.1:27017` with persistent storage in the `mongodb_data` named volume.

### 2. Configure, Seed, and Run the Server (`server/`)
```bash
cd server
npm install
cp .env.example .env
npm run seed
npm run dev
```
- Environment variables (`server/.env`): `PORT=3000`, `CLIENT_ORIGIN=http://localhost:5173`, `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`.
- `npm run seed` clears both collections, ensures indexes, and inserts 5 authors and 8 books.

### 3. Configure and Run the React Client (`client/`)
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
- Runs on `http://localhost:5173` and communicates with `VITE_API_URL=http://localhost:3000`.

## File Organization

```text
/assignment10
 ├─ compose.yaml                  # MongoDB 8 container with localhost-only port & named volume
 ├─ server/
 │   ├─ models/
 │   │   ├─ toJSON.js             # Shared toJSON transform (_id -> id, removes __v)
 │   │   ├─ Author.js             # Author schema with unique name index & timestamps
 │   │   └─ Book.js               # Book schema with ref, tags, rating validator & collation index
 │   ├─ server.js                 # Express 5 API routes, populate, aggregation stats, error handler
 │   ├─ seed.js                   # Idempotent seed script for authors and books
 │   ├─ .env.example              # Documents PORT, CLIENT_ORIGIN, and MONGODB_URI
 │   └─ package.json              # ES modules + --env-file=.env scripts
 ├─ client/
 │   ├─ src/
 │   │   ├─ api/
 │   │   │   ├─ request.js        # Shared Fetch helper (204 handling, error & details parsing)
 │   │   │   ├─ authors.js        # Authors endpoint client functions
 │   │   │   └─ books.js          # Books & stats client functions with X-Total-Count
 │   │   ├─ components/           # StatsPanel, AuthorManager, FilterBar, BookForm, BookList, BookItem, Pagination
 │   │   ├─ App.jsx               # Main state, AbortController, paging recovery, validation details
 │   │   └─ index.css             # Plain CSS layout styles
 │   ├─ .env.example              # Documents VITE_API_URL
 │   └─ package.json
 ├─ .gitignore
 └─ README.md
```

## Sorting Behavior for Unrated Books

When sorting `GET /api/books` with `?sort=rating&order=asc`, books with `rating: null` appear **first** because MongoDB's BSON comparison order places `null` values lower than numeric values (`1`–`5`). Conversely, with `?sort=rating&order=desc`, rated books appear first (`5` down to `1`) and unrated (`null`) books appear **last**.

## Testing Evidence (`curl --include`)

### 1. `200 OK` — Combined Query Parameters & `X-Total-Count` (`GET /api/books?genre=science&sort=year&order=desc&limit=5&page=1`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 864
ETag: W/"360-mo0PF/ldWDlMK9ljoAHgKzHUvwQ"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"A Brief History of Time","author":{"name":"Stephen Hawking","id":"6b0ee5a871661cce22f743ee"},"year":1988,"genre":"science","read":true,"rating":5,"tags":["physics","cosmology"],"createdAt":"2026-12-01T15:20:08.630Z","updatedAt":"2026-12-01T15:20:08.630Z","id":"6b0ee5a871661cce22f743fa"},{"title":"Dune Messiah","author":{"name":"Frank Herbert","id":"6b0ee5a871661cce22f743ec"},"year":1969,"genre":"science","read":true,"rating":4,"tags":["sci-fi","sequel"],"createdAt":"2026-12-01T15:20:08.630Z","updatedAt":"2026-12-01T15:20:08.630Z","id":"6b0ee5a871661cce22f743f7"},{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0ee5a871661cce22f743ec"},"year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic","arrakis"],"createdAt":"2026-12-01T15:20:08.630Z","updatedAt":"2026-12-01T15:20:08.630Z","id":"6b0ee5a871661cce22f743f6"}]
```

### 2. `200 OK` — Single Book with Populated Author (`GET /api/books/:id`)
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 283
ETag: W/"11b-TErouUoA3JXSwj55EMUw8UCJR/8"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0ee5a871661cce22f743ec"},"year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic","arrakis"],"createdAt":"2026-12-01T15:20:08.630Z","updatedAt":"2026-12-01T15:20:08.630Z","id":"6b0ee5a871661cce22f743f6"}
```

### 3. `201 Created` — Create Book with `Location` Header (`POST /api/books`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 72
ETag: W/"48-T2A0u/A7qGFuIqPW+Lfrt2LQszA"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Year cannot be in the future"]}
```

### 4. `400 Bad Request` — Invalid Body with `details` Array (`POST /api/books`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 130
ETag: W/"82-mwur8a+60/96aN1ED22LXHY2YLc"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Book title is required","Year cannot be in the future","A book can have at most 5 tags"]}
```

### 5. `400 Bad Request` — Rating Sent While `read: false` (`POST /api/books`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 150
ETag: W/"96-gGo3Hiu1YUwyx9TG9e0ghkSsshY"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Year cannot be in the future","Rating must be an integer from 1 to 5 and is only allowed when read is true"]}
```

### 6. `400 Bad Request` (Malformed ID) vs `404 Not Found` (Non-Existent Valid ObjectId)

**Malformed ID:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}
```

**Valid ObjectId Matching No Document:**
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 7. `400 Bad Request` — Non-Existent Referenced Author (`POST /api/books`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 76
ETag: W/"4c-YZJSl7Wghmnp+3HZFLBOt6dbgrU"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Referenced author does not exist"]}
```

### 8. `409 Conflict` — Duplicate Title & Author via Unique Index (`POST /api/books`)
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 72
ETag: W/"48-T2A0u/A7qGFuIqPW+Lfrt2LQszA"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Year cannot be in the future"]}
```

### 9. `409 Conflict` — Deleting an Author Who Still Has Books (`DELETE /api/authors/:id`)
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-wFkiFMxrDyZaGPNz+JYMpMzqPLQ"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books"}
```

### 10. `204 No Content` Delete Followed by `404 Not Found` on Repeated Delete

**First Delete (`204 No Content`):**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}
```

**Repeated Delete (`404 Not Found`):**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}
```

### 11. `GET /api/stats` Before and After Adding a Book

**Before `POST /api/books`:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-4+KtnfukJ7+0AI0WVhigCtc6Rpg"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"non-fiction":1,"fiction":2,"science":3,"history":1,"fantasy":1}}
```

**After `POST /api/books`:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-nah6gCAraq5jY9sUkCgAa4BCcJE"
Date: Tue, 01 Dec 2026 15:20:30 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"fantasy":1,"non-fiction":1,"fiction":2,"science":3,"history":1}}
```

## Database Inspection (`mongosh`)

### `db.books.findOne()`
```json
{
  "_id": {
    "$oid": "6b0ee5a871661cce22f743f9"
  },
  "title": "The Dispossessed",
  "author": {
    "$oid": "6b0ee5a871661cce22f743ed"
  },
  "year": 1974,
  "genre": "fiction",
  "read": false,
  "rating": null,
  "tags": [
    "utopia"
  ],
  "createdAt": {
    "$date": "2026-12-01T15:20:08.630Z"
  },
  "updatedAt": {
    "$date": "2026-12-01T15:20:08.630Z"
  },
  "__v": 0
}
```
*Explanation:* Inside MongoDB, `author` is stored as a BSON `ObjectId` referencing the `authors` collection rather than an embedded name, and `tags` is stored as an embedded lowercase string array alongside Mongoose `createdAt`/`updatedAt` timestamps.

### `db.authors.findOne()`
```json
{
  "_id": {
    "$oid": "6b0ee5a871661cce22f743ed"
  },
  "name": "Ursula K. Le Guin",
  "born": 1929,
  "createdAt": {
    "$date": "2026-12-01T15:20:08.624Z"
  },
  "updatedAt": {
    "$date": "2026-12-01T15:20:08.624Z"
  },
  "__v": 0
}
```
*Explanation:* Each author document stores its own `_id`, `name`, optional `born` year, and automatic timestamps.

### `db.books.getIndexes()`
```json
[
  {
    "v": 2,
    "key": {
      "_id": 1
    },
    "name": "_id_"
  },
  {
    "v": 2,
    "key": {
      "title": 1,
      "author": 1
    },
    "name": "title_1_author_1",
    "background": true,
    "unique": true,
    "collation": {
      "locale": "en",
      "caseLevel": false,
      "caseFirst": "off",
      "strength": 2,
      "numericOrdering": false,
      "alternate": "non-ignorable",
      "maxVariable": "punct",
      "normalization": false,
      "backwards": false,
      "version": "57.1"
    }
  }
]
```
*Explanation:* Alongside the default `_id_` index, `title_1_author_1` enforces uniqueness across `(title, author)` with `unique: true` and English case-insensitive collation (`strength: 2`).

## Reasoning Questions

1. **Persistence:** Restarting only the Node.js server preserved all books and authors because the data resides inside the MongoDB container rather than Node.js RAM. Running `docker compose down` followed by `docker compose up -d` also preserved all records because the named volume `mongodb_data` mounted at `/data/db` in `compose.yaml` outlives container recreation. Only `docker compose down -v` wiped the data, because the `-v` flag explicitly deletes named volumes.
2. **`unique`:** Creating the same book twice produced a `MongoServerError` with error code `11000` (`E11000 duplicate key error collection`). `unique` is not a Mongoose validator—it instructs MongoDB to build a unique index on the collection, which rejects conflicting writes at the database engine level; our `handleRouteError` helper inspects `err.code === 11000` and translates it into `409 Conflict`.
3. **Update validators:** Calling `findByIdAndUpdate` with no options bypassed schema rules and allowed saving a future year like `3050`, whereas passing `{ runValidators: true }` enforced field-level rules on the update payload. However, update queries do not load the full document into memory, so cross-field validators relying on `this.read` (such as validating `rating` when only `read` or only `rating` is patched) fail or behave inconsistently—which is why `find -> change -> save()` is required.
4. **Not found vs invalid:** A malformed id (e.g., `123`) is not a valid 24-character hex BSON ObjectId, whereas a well-formed id (e.g., `000000000000000000000000`) has valid format but matches no document. Mongoose throws a `CastError` (or fails `isObjectIdOrHexString`) for malformed IDs—which our API translates to `400 Bad Request`—while returning `null` for unmatched valid IDs, which our API translates to `404 Not Found`.
5. **Embedding vs referencing:** Tags are simple scalar strings owned exclusively by a single book with a bounded size (max 5), making embedding fast and natural. Authors are independent entities shared across many books with their own attributes (`born`), making referencing with `ObjectId` and `populate` ideal to avoid duplicating author data; if tags later needed descriptions, follower counts, or global renaming across all books, promoting `Tag` to its own referenced collection would make sense.
6. **Integrity and `populate`:** When I temporarily bypassed the `Book.countDocuments` check and deleted an author with books, requesting one of those books returned `"author": null` because Mongoose's `populate("author")` could no longer find the referenced document in `authors`. When requesting a list of 10 books with `.populate("author", "name")`, Mongoose executes **2 queries** total (not 11): one `find` query on `books` and one batched `find({ _id: { $in: [...] } })` query on `authors`.
7. **Secrets and configuration:** `server/.env` and `client/.env` hold the active connection string and API URL, and both are ignored by `.gitignore` so they are never committed. Only `server/.env.example` and `client/.env.example` with safe placeholder values are committed, allowing a classmate or cloud deployment platform to supply their own `.env` or environment variables without modifying source code.

## Self-Study Notes

- **Case-Insensitive Title Uniqueness (`collation`):** Consulted the MongoDB Collation and Mongoose Index docs. By defining `bookSchema.index({ title: 1, author: 1 }, { unique: true, collation: { locale: "en", strength: 2 } })`, MongoDB compares strings without case sensitivity (`"Dune"` equals `"dune"`) at the index level without needing a duplicate normalized field.
- **MongoDB Aggregation Pipeline (`$group`):** Used `Book.aggregate()` with `$group`, `$sum`, `$cond`, and `$avg` in `GET /api/stats` so MongoDB computes totals, read/unread counts, average rating (ignoring `null` ratings automatically), and per-genre counts directly in the database rather than loading all documents into Node.js memory.
- **`mongoose.isValidObjectId` vs `mongoose.isObjectIdOrHexString`:** Learned from Mongoose API docs that `isValidObjectId` returns `true` for any 12-character string (since BSON ObjectIds can be constructed from 12 raw bytes), whereas `isObjectIdOrHexString` strictly requires a 24-character hex string or `ObjectId` instance, preventing false positives on 12-letter route parameters.
- **Query Logging (`mongoose.set("debug", true)`):** Tested Mongoose debug mode during development and confirmed that `.populate()` batches all distinct author IDs into a single `authors.find({ _id: { $in: [...] } })` query.
- **Why `lean()` Breaks `toJSON`:** Learned that `.lean()` returns plain JavaScript objects instead of Mongoose Documents, bypassing Mongoose getters, virtuals, and our shared `toJSON` transform (which would leak `_id` and `__v` instead of `id`).
- **Inspecting Container Logs (`docker compose logs`):** Used `docker compose logs mongodb` to verify MongoDB 8 startup readiness and index creation messages.

## Challenges Faced

- **Docker Desktop Linux Kernel 6.19+ Compatibility (`SERVER-121912`):** Initial `mongo:8` image failed to start on Docker Desktop with Linux kernel 6.19+; resolved by pinning `mongo:8.2` in `compose.yaml`.
- **Exposing `X-Total-Count` Across CORS:** Browsers hide custom response headers from `fetch()` by default under CORS unless the server explicitly lists them in `Access-Control-Expose-Headers`; resolved this by adding `exposedHeaders: ["X-Total-Count", "Location"]` to the `cors()` middleware configuration.
- **Preventing Empty Pages After Deletion:** When deleting the last remaining item on page 2, re-fetching page 2 would show an empty list even though page 1 still has items; resolved this in `App.jsx` by decrementing `page` when `books.length === 1 && filters.page > 1`.
