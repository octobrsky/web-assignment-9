import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI = process.env.MONGODB_URI;
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const BCRYPT_COST = 12;

if (!MONGODB_URI) {
  console.error("Seed error: MONGODB_URI environment variable is required");
  process.exit(1);
}

if (!SEED_PASSWORD || typeof SEED_PASSWORD !== "string" || SEED_PASSWORD.length < 8) {
  console.error("Seed error: SEED_PASSWORD environment variable must be at least 8 characters");
  process.exit(1);
}

async function runSeed() {
  await mongoose.connect(MONGODB_URI);

  await Promise.all([
    Book.deleteMany({}),
    Author.deleteMany({}),
    User.deleteMany({})
  ]);

  await Promise.all([
    User.syncIndexes(),
    Author.syncIndexes(),
    Book.syncIndexes()
  ]);

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, BCRYPT_COST);

  const [alice, bob, adminUser] = await User.create([
    { email: "alice@example.com", passwordHash, role: "user" },
    { email: "bob@example.com", passwordHash, role: "user" },
    { email: "admin@example.com", passwordHash, role: "admin" }
  ]);

  const authors = await Author.create([
    { name: "Frank Herbert", born: 1920 },
    { name: "Ursula K. Le Guin", born: 1929 },
    { name: "Yuval Noah Harari", born: 1976 },
    { name: "Patrick Rothfuss", born: 1973 },
    { name: "George Orwell", born: 1903 }
  ]);

  const byName = Object.fromEntries(authors.map((a) => [a.name, a._id]));

  await Book.create([
    {
      title: "Dune",
      author: byName["Frank Herbert"],
      owner: alice._id,
      year: 1965,
      genre: "science",
      read: true,
      rating: 5,
      tags: ["sci-fi", "classic"]
    },
    {
      title: "The Left Hand of Darkness",
      author: byName["Ursula K. Le Guin"],
      owner: alice._id,
      year: 1969,
      genre: "fantasy",
      read: true,
      rating: 4,
      tags: ["speculative", "award"]
    },
    {
      title: "Sapiens",
      author: byName["Yuval Noah Harari"],
      owner: alice._id,
      year: 2011,
      genre: "history",
      read: false,
      rating: null,
      tags: ["anthropology"]
    },
    {
      title: "Nineteen Eighty-Four",
      author: byName["George Orwell"],
      owner: alice._id,
      year: 1949,
      genre: "fiction",
      read: false,
      rating: null,
      tags: []
    },
    {
      title: "The Name of the Wind",
      author: byName["Patrick Rothfuss"],
      owner: bob._id,
      year: 2007,
      genre: "fantasy",
      read: true,
      rating: 5,
      tags: ["epic", "magic"]
    },
    {
      title: "A Wizard of Earthsea",
      author: byName["Ursula K. Le Guin"],
      owner: bob._id,
      year: 1968,
      genre: "fantasy",
      read: true,
      rating: 3,
      tags: ["coming-of-age"]
    },
    {
      title: "Homo Deus",
      author: byName["Yuval Noah Harari"],
      owner: bob._id,
      year: 2015,
      genre: "non-fiction",
      read: false,
      rating: null,
      tags: ["future"]
    },
    {
      title: "Dune Messiah",
      author: byName["Frank Herbert"],
      owner: bob._id,
      year: 1969,
      genre: "science",
      read: false,
      rating: null,
      tags: []
    }
  ]);

  console.log("Seed completed: 3 users, 5 authors, and 8 books inserted.");
}

runSeed()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
