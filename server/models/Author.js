import mongoose from "mongoose";
import { applyToJSON } from "./toJSON.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Author name must be at least 1 character"],
      maxlength: [100, "Author name must be at most 100 characters"]
    },
    born: {
      type: Number,
      min: [1000, "Birth year must be at least 1000"],
      validate: [
        {
          validator: (v) => v === undefined || v === null || Number.isInteger(v),
          message: "Birth year must be an integer"
        },
        {
          validator: (v) => v === undefined || v === null || v <= new Date().getFullYear(),
          message: "Birth year cannot be in the future"
        }
      ]
    }
  },
  {
    timestamps: true,
    strict: true
  }
);

authorSchema.index({ name: 1 }, { unique: true });

applyToJSON(authorSchema);

export const Author = mongoose.model("Author", authorSchema);
