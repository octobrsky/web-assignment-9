import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "./models/User.js";
import { Author } from "./models/Author.js";
import { Book, VALID_GENRES } from "./models/Book.js";
import { requestLogger, validateId } from "./middleware/request.js";
import { requireAuth, requireRole } from "./middleware/auth.js";

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

if (!MONGODB_URI) {
  console.error("Startup error: MONGODB_URI environment variable is required");
  process.exit(1);
}

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error("Startup error: JWT_SECRET must be defined and at least 32 characters long");
  process.exit(1);
}

const BCRYPT_COST = 12;
const DUMMY_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7u4yW5R9s4V0W5y8n3j2u9q8L7k6M5e";

const app = express();

// 1. CORS & JSON body parser (before requireAuth so preflight OPTIONS never needs a token)
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ["X-Total-Count", "Location"]
  })
);
app.use(express.json());

// 2. Request logger (never logs Authorization header or request body)
app.use(requestLogger);

// 3. Public authentication routes
app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    const details = [];

    if (typeof email !== "string" || !email.trim()) {
      details.push("Email must be a non-empty string");
    }
    if (typeof password !== "string") {
      details.push("Password must be a string");
    } else {
      if (password.length < 8) {
        details.push("Password must be at least 8 characters long");
      }
      if (Buffer.byteLength(password, "utf8") > 72) {
        details.push("Password must be at most 72 bytes in UTF-8");
      }
    }

    if (details.length > 0) {
      return res.status(400).json({ error: "Validation failed", details });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

    const created = await User.create({
      email: email.trim().toLowerCase(),
      passwordHash,
      role: "user"
    });

    res.set("Location", `/api/me`);
    return res.status(201).json(created.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    const details = [];

    if (typeof email !== "string" || !email.trim()) {
      details.push("Email must be a non-empty string");
    }
    if (typeof password !== "string" || password.length === 0) {
      details.push("Password must be a non-empty string");
    }

    if (details.length > 0) {
      return res.status(400).json({ error: "Validation failed", details });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");

    const hashToCompare = user ? user.passwordHash : DUMMY_HASH;
    const isMatch = await bcrypt.compare(password, hashToCompare);

    if (!user || !isMatch) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      JWT_SECRET,
      { algorithm: "HS256", expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      token,
      user: user.toJSON()
    });
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

// 4. Protected route prefix guards
app.use("/api/me", requireAuth);
app.use("/api/books", requireAuth);
app.use("/api/stats", requireAuth);
app.use("/api/authors", requireAuth);

app.get("/api/me", (req, res) => {
  return res.status(200).json(req.user.toJSON());
});

// 5. Books & stats routes (scoped to req.user._id)
function parsePositiveInt(value, fallback) {
  if (value === undefined) return fallback;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) return null;
  return num;
}

app.get("/api/books", async (req, res, next) => {
  try {
    const { q, genre, read, author, tag, sort = "createdAt", order = "asc" } = req.query;
    const filter = { owner: req.user._id };

    if (typeof q === "string" && q.trim().length > 0) {
      filter.title = { $regex: q.trim(), $options: "i" };
    }

    if (typeof genre === "string" && genre.trim().length > 0) {
      if (!VALID_GENRES.includes(genre.trim())) {
        return res.status(400).json({
          error: "Validation failed",
          details: [`Genre must be one of: ${VALID_GENRES.join(", ")}`]
        });
      }
      filter.genre = genre.trim();
    }

    if (read !== undefined && read !== "") {
      if (read === "true") filter.read = true;
      else if (read === "false") filter.read = false;
      else {
        return res.status(400).json({
          error: "Validation failed",
          details: ["Query parameter 'read' must be 'true' or 'false'"]
        });
      }
    }

    if (typeof author === "string" && author.trim().length > 0) {
      if (!mongoose.isObjectIdOrHexString(author.trim())) {
        return res.status(400).json({
          error: "Validation failed",
          details: ["Query parameter 'author' must be a valid ObjectId"]
        });
      }
      filter.author = new mongoose.Types.ObjectId(author.trim());
    }

    if (typeof tag === "string" && tag.trim().length > 0) {
      filter.tags = tag.trim().toLowerCase();
    }

    const allowedSortFields = {
      createdAt: "createdAt",
      title: "title",
      year: "year",
      rating: "rating"
    };
    const sortField = allowedSortFields[sort];
    if (!sortField) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Query parameter 'sort' must be one of: createdAt, title, year, rating"]
      });
    }

    let sortDirection;
    if (order === "asc") sortDirection = 1;
    else if (order === "desc") sortDirection = -1;
    else {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Query parameter 'order' must be 'asc' or 'desc'"]
      });
    }

    const page = parsePositiveInt(req.query.page, 1);
    const limit = parsePositiveInt(req.query.limit, 10);
    if (!page || !limit) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Query parameters 'page' and 'limit' must be positive integers"]
      });
    }

    const totalCount = await Book.countDocuments(filter);
    const skip = (page - 1) * limit;

    const books = await Book.find(filter)
      .populate("author", "name")
      .sort({ [sortField]: sortDirection, _id: 1 })
      .skip(skip)
      .limit(limit);

    res.set("X-Total-Count", String(totalCount));
    return res.status(200).json(books.map((b) => b.toJSON()));
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user._id);

    const [summaryResult, genreRows] = await Promise.all([
      Book.aggregate([
        { $match: { owner: ownerId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            read: { $sum: { $cond: [{ $eq: ["$read", true] }, 1, 0] } },
            unread: { $sum: { $cond: [{ $eq: ["$read", false] }, 1, 0] } },
            avgRating: { $avg: "$rating" }
          }
        }
      ]),
      Book.aggregate([
        { $match: { owner: ownerId } },
        { $group: { _id: "$genre", count: { $sum: 1 } } }
      ])
    ]);

    const byGenre = Object.fromEntries(VALID_GENRES.map((g) => [g, 0]));
    for (const row of genreRows) {
      if (row._id in byGenre) {
        byGenre[row._id] = row.count;
      }
    }

    const summary = summaryResult[0] || {
      total: 0,
      read: 0,
      unread: 0,
      avgRating: null
    };

    return res.status(200).json({
      total: summary.total,
      read: summary.read,
      unread: summary.unread,
      avgRating: summary.avgRating === null ? null : Number(summary.avgRating.toFixed(2)),
      byGenre
    });
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id }).populate(
      "author",
      "name"
    );
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    return res.status(200).json(book.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const { title, author, year, genre, read, rating, tags } = body;

    if (!author || !mongoose.isObjectIdOrHexString(String(author))) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Author must be a valid author ID"]
      });
    }

    const authorDoc = await Author.findById(author);
    if (!authorDoc) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Referenced author does not exist"]
      });
    }

    const created = await Book.create({
      title,
      author: authorDoc._id,
      owner: req.user._id,
      year,
      genre,
      read,
      rating,
      tags
    });

    await created.populate("author", "name");
    res.set("Location", `/api/books/${created._id}`);
    return res.status(201).json(created.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.put("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const { title, author, year, genre, read, rating, tags } = body;

    if (!author || !mongoose.isObjectIdOrHexString(String(author))) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Author must be a valid author ID"]
      });
    }

    const authorDoc = await Author.findById(author);
    if (!authorDoc) {
      return res.status(400).json({
        error: "Validation failed",
        details: ["Referenced author does not exist"]
      });
    }

    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    book.title = title;
    book.author = authorDoc._id;
    book.year = year;
    book.genre = genre === undefined ? "other" : genre;
    book.read = read === undefined ? false : read;
    book.rating = rating === undefined ? null : rating;
    book.tags = tags === undefined ? [] : tags;

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.patch("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const book = await Book.findOne({ _id: req.params.id, owner: req.user._id });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    if ("title" in body) book.title = body.title;
    if ("year" in body) book.year = body.year;
    if ("genre" in body) book.genre = body.genre;
    if ("read" in body) book.read = body.read;
    if ("rating" in body) book.rating = body.rating;
    if ("tags" in body) book.tags = body.tags;

    if ("author" in body) {
      if (!body.author || !mongoose.isObjectIdOrHexString(String(body.author))) {
        return res.status(400).json({
          error: "Validation failed",
          details: ["Author must be a valid author ID"]
        });
      }
      const authorDoc = await Author.findById(body.author);
      if (!authorDoc) {
        return res.status(400).json({
          error: "Validation failed",
          details: ["Referenced author does not exist"]
        });
      }
      book.author = authorDoc._id;
    }

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.delete("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const deleted = await Book.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) {
      return res.status(404).json({ error: "Book not found" });
    }
    return res.status(204).send();
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

// 6. Authors routes (GET and POST for any authenticated user; PATCH and DELETE admin only)
app.get("/api/authors", async (_req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1, _id: 1 });
    return res.status(200).json(authors.map((a) => a.toJSON()));
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/authors/:id", validateId, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }
    return res.status(200).json(author.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    const { name, born } = req.body ?? {};
    const created = await Author.create({ name, born });
    res.set("Location", `/api/authors/${created._id}`);
    return res.status(201).json(created.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.patch("/api/authors/:id", requireRole("admin"), validateId, async (req, res, next) => {
  try {
    const { name, born } = req.body ?? {};
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }
    if ("name" in (req.body ?? {})) author.name = name;
    if ("born" in (req.body ?? {})) author.born = born;
    await author.save();
    return res.status(200).json(author.toJSON());
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.delete("/api/authors/:id", requireRole("admin"), validateId, async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const bookCount = await Book.countDocuments({ author: author._id });
    if (bookCount > 0) {
      return res.status(409).json({
        error: "Cannot delete author who still has books"
      });
    }

    await author.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

// 7. Unknown /api route fallback
app.use("/api", (_req, res) => {
  return res.status(404).json({ error: "Not found" });
});

// 8. Malformed JSON & central error handler
function handleRouteError(err, res, next) {
  if (err?.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Validation failed", details });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ error: "Invalid identifier or field value" });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "A conflicting record already exists" });
  }
  return next(err);
}

app.use((err, _req, res, next) => {
  if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  return next(err);
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

async function start() {
  await mongoose.connect(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
