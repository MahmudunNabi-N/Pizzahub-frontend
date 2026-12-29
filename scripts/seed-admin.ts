import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const uri = process.env.MONGODB_URI;
const name = process.env.ADMIN_NAME;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!uri || !name || !email || !password) {
  console.error("Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in client/.env.local");
  process.exit(1);
}
if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
  console.error("Admin password must be at least 10 characters and include uppercase, lowercase and a number.");
  process.exit(1);
}

async function main() {
  const mongoUri = uri as string;
  const adminName = name as string;
  const adminEmail = (email as string).toLowerCase();
  const adminPassword = password as string;
  const [{ MongoClient, ObjectId }, { auth }] = await Promise.all([import("mongodb"), import("../src/lib/auth")]);
  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB_NAME || "pizzahub");
    const existing = await db.collection("users").findOne({ email: adminEmail });
    if (existing) {
      await db.collection("users").updateOne({ _id: existing._id }, { $set: { role: "admin", isBlocked: false } });
      console.log("Existing user promoted to admin. Use the account's current password.");
    } else {
      const result = await auth.api.signUpEmail({ body: { name: adminName, email: adminEmail, password: adminPassword } });
      const adminId = ObjectId.isValid(result.user.id) ? new ObjectId(result.user.id) : (result.user.id as never);
      await db.collection("users").updateOne({ _id: adminId }, { $set: { role: "admin", isBlocked: false, subscriptionPlan: "free" } });
      console.log("Admin account created. Keep credentials private.");
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Failed to seed admin:", error instanceof Error ? error.message : error);
  process.exit(1);
});
