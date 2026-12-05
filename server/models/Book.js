import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

export const VALID_GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
      minlength: [1, "Title must be at least 1 character"],
      maxlength: [100, "Title must be at most 100 characters"]
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"]
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"]
    },
    year: {
      type: Number,
      required: [true, "Publication year is required"],
      min: [1000, "Year must be at least 1000"],
      validate: [
        {
          validator: Number.isInteger,
          message: "Year must be an integer"
        },
        {
          validator: (v) => v <= new Date().getFullYear(),
          message: "Year cannot be in the future"
        }
      ]
    },
    genre: {
      type: String,
      enum: {
        values: VALID_GENRES,
        message: `Genre must be one of: ${VALID_GENRES.join(", ")}`
      },
      default: "other"
    },
    read: {
      type: Boolean,
      default: false
    },
    rating: {
      type: Number,
      default: null,
      validate: {
        validator: function (val) {
          if (val === null || val === undefined) return true;
          if (!Number.isInteger(val) || val < 1 || val > 5) return false;
          return this.read === true;
        },
        message: "Rating must be an integer from 1 to 5 and is only allowed when read is true"
      }
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, "Each tag must be at least 1 character"],
          maxlength: [20, "Each tag must be at most 20 characters"]
        }
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: "A book can have at most 5 tags"
      }
    }
  },
  {
    timestamps: true,
    strict: true
  }
);

bookSchema.index(
  { title: 1, author: 1, owner: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

applyToJSON(bookSchema);

export const Book = mongoose.model("Book", bookSchema);
