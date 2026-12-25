const express = require("express");
const pool = require("../db/pool");
const requireAuth = require("../middleware/requireAuth");
const validDate = require("../utils/validDate");

const router = express.Router();
router.use(requireAuth);

async function stats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count, MAX(value) AS highest, MIN(value) AS lowest,
            ROUND(AVG(value), 1)::float AS average
     FROM readings WHERE user_id = $1 AND date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  return rows[0];
}

router.get("/", async (req, res) => {
  const { date } = req.query;
  if (!validDate(date)) return res.status(400).json({ error: "Please select a valid date." });

  const [y, m] = date.split("-").map(Number);
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

  const { rows: readings } = await pool.query(
    `SELECT id, slot, value FROM readings WHERE user_id = $1 AND date = $2
     ORDER BY array_position(ARRAY['fasting','after_breakfast','after_lunch','after_dinner'], slot::text)`,
    [req.userId, date]
  );

  res.json({
    daily: { ...(await stats(req.userId, date, date)), readings },
    monthToDate: await stats(req.userId, date.slice(0, 8) + "01", date),
    previousMonth: await stats(req.userId, iso(Date.UTC(y, m - 2, 1)), iso(Date.UTC(y, m - 1, 0))),
  });
});

module.exports = router;