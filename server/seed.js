import mongoose from "mongoose";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Author.init();
    await Book.init();

    await Book.deleteMany({});
    await Author.deleteMany({});

    const authors = await Author.create([
      { name: "Frank Herbert", born: 1920 },
      { name: "Ursula K. Le Guin", born: 1929 },
      { name: "Stephen Hawking", born: 1942 },
      { name: "Yuval Noah Harari", born: 1976 },
      { name: "Patrick Rothfuss", born: 1973 }
    ]);

    const byName = Object.fromEntries(authors.map((a) => [a.name, a._id]));

    await Book.create([
      {
        title: "Dune",
        author: byName["Frank Herbert"],
        year: 1965,
        genre: "science",
        read: true,
        rating: 5,
        tags: ["sci-fi", "classic", "arrakis"]
      },
      {
        title: "Dune Messiah",
        author: byName["Frank Herbert"],
        year: 1969,
        genre: "science",
        read: true,
        rating: 4,
        tags: ["sci-fi", "sequel"]
      },
      {
        title: "The Left Hand of Darkness",
        author: byName["Ursula K. Le Guin"],
        year: 1969,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["hainish", "classic"]
      },
      {
        title: "The Dispossessed",
        author: byName["Ursula K. Le Guin"],
        year: 1974,
        genre: "fiction",
        read: false,
        rating: null,
        tags: ["utopia"]
      },
      {
        title: "A Brief History of Time",
        author: byName["Stephen Hawking"],
        year: 1988,
        genre: "science",
        read: true,
        rating: 5,
        tags: ["physics", "cosmology"]
      },
      {
        title: "Sapiens",
        author: byName["Yuval Noah Harari"],
        year: 2011,
        genre: "history",
        read: true,
        rating: 4,
        tags: ["anthropology", "history"]
      },
      {
        title: "Homo Deus",
        author: byName["Yuval Noah Harari"],
        year: 2015,
        genre: "non-fiction",
        read: false,
        rating: null,
        tags: []
      },
      {
        title: "The Name of the Wind",
        author: byName["Patrick Rothfuss"],
        year: 2007,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["magic", "kingkiller"]
      }
    ]);

    console.log("Database seeded successfully: 5 authors and 8 books inserted.");
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
