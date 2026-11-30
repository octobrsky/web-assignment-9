import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book, VALID_GENRES } from "./models/Book.js";

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ["X-Total-Count", "Location"] }));
app.use(express.json());

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Malformed JSON in request body" });
  }
  return next(err);
});

function handleRouteError(err, res, next) {
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: "Validation failed", details });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return res.status(409).json({ error: `Duplicate value for ${fields.join(", ") || "unique field"}` });
  }
  return next(err);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find({}).sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    return res.status(200).json(author);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object" });
    }
    const author = new Author({ name: req.body.name, born: req.body.born });
    await author.save();
    return res.status(201).location(`/api/authors/${author.id}`).json(author);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.patch("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    if (Object.prototype.hasOwnProperty.call(req.body, "name")) author.name = req.body.name;
    if (Object.prototype.hasOwnProperty.call(req.body, "born")) author.born = req.body.born;
    await author.save();
    return res.status(200).json(author);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.delete("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    const bookCount = await Book.countDocuments({ author: author._id });
    if (bookCount > 0) {
      return res.status(409).json({ error: "Cannot delete author who still has books" });
    }
    await author.deleteOne();
    return res.status(204).end();
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

const ALLOWED_QUERY_KEYS = ["genre", "read", "author", "tag", "q", "sort", "order", "limit", "page"];
const VALID_SORT_FIELDS = ["title", "year", "rating", "createdAt"];

app.get("/api/books", async (req, res, next) => {
  try {
    for (const [key, val] of Object.entries(req.query)) {
      if (!ALLOWED_QUERY_KEYS.includes(key)) {
        return res.status(400).json({ error: `Unknown query parameter: ${key}` });
      }
      if (Array.isArray(val)) {
        return res.status(400).json({ error: `Repeated query parameter is not allowed: ${key}` });
      }
    }

    const filter = {};
    if (req.query.genre !== undefined) {
      if (!VALID_GENRES.includes(req.query.genre)) {
        return res.status(400).json({ error: `genre must be one of: ${VALID_GENRES.join(", ")}` });
      }
      filter.genre = req.query.genre;
    }
    if (req.query.read !== undefined) {
      if (req.query.read !== "true" && req.query.read !== "false") {
        return res.status(400).json({ error: "read must be 'true' or 'false'" });
      }
      filter.read = req.query.read === "true";
    }
    if (req.query.author !== undefined) {
      if (!mongoose.isObjectIdOrHexString(req.query.author)) {
        return res.status(400).json({ error: "author must be a valid author id" });
      }
      filter.author = req.query.author;
    }
    if (req.query.tag !== undefined) {
      const normalizedTag = String(req.query.tag).trim().toLowerCase();
      if (normalizedTag.length === 0 || normalizedTag.length > 20) {
        return res.status(400).json({ error: "tag must be between 1 and 20 characters" });
      }
      filter.tags = normalizedTag;
    }
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== "string") {
        return res.status(400).json({ error: "q must be a string" });
      }
      const trimmed = req.query.q.trim();
      if (trimmed.length > 0) {
        filter.title = { $regex: escapeRegex(trimmed), $options: "i" };
      }
    }

    const sortField = req.query.sort ?? "createdAt";
    if (!VALID_SORT_FIELDS.includes(sortField)) {
      return res.status(400).json({ error: `sort must be one of: ${VALID_SORT_FIELDS.join(", ")}` });
    }
    const orderParam = req.query.order ?? "asc";
    if (orderParam !== "asc" && orderParam !== "desc") {
      return res.status(400).json({ error: "order must be 'asc' or 'desc'" });
    }
    const sortDir = orderParam === "desc" ? -1 : 1;

    let limit = 10;
    if (req.query.limit !== undefined) {
      if (!/^[1-9]\d*$/.test(req.query.limit) || Number(req.query.limit) > 50) {
        return res.status(400).json({ error: "limit must be an integer between 1 and 50" });
      }
      limit = Number(req.query.limit);
    }

    let page = 1;
    if (req.query.page !== undefined) {
      if (!/^[1-9]\d*$/.test(req.query.page)) {
        return res.status(400).json({ error: "page must be a positive integer" });
      }
      page = Number(req.query.page);
    }

    const skip = (page - 1) * limit;
    const [books, totalCount] = await Promise.all([
      Book.find(filter).sort({ [sortField]: sortDir, _id: 1 }).skip(skip).limit(limit).populate("author", "name"),
      Book.countDocuments(filter)
    ]);

    res.set("X-Total-Count", String(totalCount));
    return res.status(200).json(books);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }
    const book = await Book.findById(req.params.id).populate("author", "name");
    if (!book) return res.status(404).json({ error: "Book not found" });
    return res.status(200).json(book);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

async function verifyAuthorExists(authorId) {
  if (!authorId || !mongoose.isObjectIdOrHexString(String(authorId))) return false;
  return Boolean(await Author.exists({ _id: authorId }));
}

app.post("/api/books", async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object" });
    }
    const { title, author, year, genre, read, rating, tags } = req.body;
    if (author !== undefined && !(await verifyAuthorExists(author))) {
      return res.status(400).json({ error: "Validation failed", details: ["Referenced author does not exist"] });
    }
    const book = new Book({ title, author, year, genre, read, rating, tags });
    await book.save();
    await book.populate("author", "name");
    return res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    const { title, author, year, genre, read, rating, tags } = req.body;
    if (author !== undefined && !(await verifyAuthorExists(author))) {
      return res.status(400).json({ error: "Validation failed", details: ["Referenced author does not exist"] });
    }

    book.title = title;
    book.author = author;
    book.year = year;
    book.genre = genre !== undefined ? genre : "other";
    book.read = read !== undefined ? read : false;
    book.rating = rating !== undefined ? rating : null;
    book.tags = tags !== undefined ? tags : [];

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Request body must be a JSON object" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    if (Object.prototype.hasOwnProperty.call(req.body, "author")) {
      if (!(await verifyAuthorExists(req.body.author))) {
        return res.status(400).json({ error: "Validation failed", details: ["Referenced author does not exist"] });
      }
      book.author = req.body.author;
    }

    for (const field of ["title", "year", "genre", "read", "rating", "tags"]) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        book[field] = req.body[field];
      }
    }

    await book.save();
    await book.populate("author", "name");
    return res.status(200).json(book);
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid book id" });
    }
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    await book.deleteOne();
    return res.status(204).end();
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const [summary] = await Book.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          read: { $sum: { $cond: ["$read", 1, 0] } },
          unread: { $sum: { $cond: ["$read", 0, 1] } },
          averageRating: { $avg: "$rating" }
        }
      }
    ]);
    const genreGroups = await Book.aggregate([{ $group: { _id: "$genre", count: { $sum: 1 } } }]);
    const byGenre = {};
    for (const g of genreGroups) byGenre[g._id] = g.count;

    return res.status(200).json({
      total: summary ? summary.total : 0,
      read: summary ? summary.read : 0,
      unread: summary ? summary.unread : 0,
      averageRating: summary && summary.averageRating !== null ? Number(summary.averageRating.toFixed(1)) : null,
      byGenre
    });
  } catch (err) {
    return handleRouteError(err, res, next);
  }
});

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => {
  console.error(err);
  return res.status(500).json({ error: "Something went wrong" });
});

async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([Author.init(), Book.init()]);
    console.log("Connected to MongoDB and ensured model indexes.");
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT} (CORS origin: ${CLIENT_ORIGIN})`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

startServer();
