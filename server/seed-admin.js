import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "./models/User.js";

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const BCRYPT_COST = 12;

if (!MONGODB_URI) {
  console.error("Seed-admin error: MONGODB_URI environment variable is required");
  process.exit(1);
}

if (typeof ADMIN_EMAIL !== "string" || !ADMIN_EMAIL.trim()) {
  console.error("Seed-admin error: ADMIN_EMAIL environment variable is required");
  process.exit(1);
}

if (typeof ADMIN_PASSWORD !== "string" || ADMIN_PASSWORD.length < 8) {
  console.error("Seed-admin error: ADMIN_PASSWORD environment variable is required (min 8 chars)");
  process.exit(1);
}

async function runSeedAdmin() {
  await mongoose.connect(MONGODB_URI);
  await User.syncIndexes();

  const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_COST);

  await User.findOneAndUpdate(
    { email: normalizedEmail },
    { email: normalizedEmail, passwordHash, role: "admin" },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  console.log(`Admin account ready for ${normalizedEmail}`);
}

runSeedAdmin()
  .catch((err) => {
    console.error("Seed-admin failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
