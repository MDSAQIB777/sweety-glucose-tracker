const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const bcrypt = require("bcrypt");
const pool = require("./db/pool");

const DEMO = { name: "Demo User", email: "demo@sweety.app", password: "Demo@1234" };
const BASE = { fasting: 90, after_breakfast: 130, after_lunch: 140, after_dinner: 135 };

async function seed() {
  const hash = await bcrypt.hash(DEMO.password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;
  await pool.query("DELETE FROM readings WHERE user_id = $1", [userId]);

  // From the 1st of last month up to yesterday, so today stays free for the demo
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [y, m] = today.split("-").map(Number);
  const end = Date.parse(today);

  for (let t = Date.UTC(y, m - 2, 1), day = 0; t < end; t += 86400000, day++) {
    const date = new Date(t).toISOString().slice(0, 10);
    for (const [slot, base] of Object.entries(BASE)) {
      await pool.query(
        "INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4)",
        [userId, date, slot, base + ((day * 7) % 30)]
      );
    }
  }
  console.log(`Seeded ${DEMO.email} / ${DEMO.password}`);
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());