const express = require("express");
const pool = require("../db/pool");
const requireAuth = require("../middleware/requireAuth");
const validDate = require("../utils/validDate");

const router = express.Router();
router.use(requireAuth);

const LABELS = {
  fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};
const COLS = "id, to_char(date, 'YYYY-MM-DD') AS date, slot, value";
const validId = (id) => /^\d{1,9}$/.test(id);
const duplicate = (slot) =>
  `You already have ${slot === "fasting" ? "a" : "an"} ${LABELS[slot]} reading for this date.`;

function validate({ date, slot, value }) {
  if (!validDate(date)) return "Please select a valid date.";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  if (date > today) return "Date cannot be in the future.";
  if (!Object.hasOwn(LABELS, slot)) return "Please select a time slot.";
  if (value === undefined || value === null || value === "") return "Please enter a glucose value.";
  if (!Number.isInteger(value) || value < 40 || value > 600) return "Value must be between 40 and 600 mg/dl.";
}

router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id = $1 ORDER BY readings.date DESC, id`,
    [req.userId]
  );
  res.json(rows);
});

router.post("/", async (req, res) => {
  const body = req.body || {};
  const error = validate(body);
  if (error) return res.status(400).json({ error });
  const { date, slot, value } = body;

  const count = await pool.query(
    "SELECT COUNT(*)::int AS n FROM readings WHERE user_id = $1 AND date = $2",
    [req.userId, date]
  );
  if (count.rows[0].n >= 4) return res.status(409).json({ error: "You can add only 4 readings per day." });

  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4) RETURNING ${COLS}`,
      [req.userId, date, slot, value]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: duplicate(slot) });
    throw err;
  }
});

router.put("/:id", async (req, res) => {
  const body = req.body || {};
  const error = validId(req.params.id) ? validate(body) : "Invalid id.";
  if (error) return res.status(400).json({ error });
  const { date, slot, value } = body;
  try {
    const { rows } = await pool.query(
      `UPDATE readings SET date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5 RETURNING ${COLS}`,
      [date, slot, value, req.params.id, req.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: "Reading not found." });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: duplicate(slot) });
    throw err;
  }
});

router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid id." });
  const { rowCount } = await pool.query(
    "DELETE FROM readings WHERE id = $1 AND user_id = $2",
    [req.params.id, req.userId]
  );
  if (!rowCount) return res.status(404).json({ error: "Reading not found." });
  res.status(204).end();
});

module.exports = router;