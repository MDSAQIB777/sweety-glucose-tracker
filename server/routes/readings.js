const express = require("express");
const pool = require("../db/pool");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
router.use(requireAuth);

const SLOTS = ["fasting", "after_breakfast", "after_lunch", "after_dinner"];
const COLS = "id, to_char(date, 'YYYY-MM-DD') AS date, slot, value";

const validDate = (d) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const validValue = (v) => Number.isInteger(v) && v > 0 && v <= 1000;
const validId = (id) => /^\d{1,9}$/.test(id);

router.get("/", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id = $1 ORDER BY readings.date DESC, id`,
    [req.userId]
  );
  res.json(rows);
});

router.post("/", async (req, res) => {
  const { date, slot, value } = req.body || {};
  if (!validDate(date) || !SLOTS.includes(slot) || !validValue(value)) {
    return res.status(400).json({ error: "Invalid date, slot or value" });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, date, slot, value) VALUES ($1, $2, $3, $4) RETURNING ${COLS}`,
      [req.userId, date, slot, value]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Reading already exists for this slot" });
    throw err;
  }
});

router.put("/:id", async (req, res) => {
  const { value } = req.body || {};
  if (!validId(req.params.id) || !validValue(value)) {
    return res.status(400).json({ error: "Invalid id or value" });
  }
  const { rows } = await pool.query(
    `UPDATE readings SET value = $1 WHERE id = $2 AND user_id = $3 RETURNING ${COLS}`,
    [value, req.params.id, req.userId]
  );
  if (!rows[0]) return res.status(404).json({ error: "Reading not found" });
  res.json(rows[0]);
});

router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  const { rowCount } = await pool.query(
    "DELETE FROM readings WHERE id = $1 AND user_id = $2",
    [req.params.id, req.userId]
  );
  if (!rowCount) return res.status(404).json({ error: "Reading not found" });
  res.status(204).end();
});

module.exports = router;