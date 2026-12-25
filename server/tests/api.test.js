const request = require("supertest");
const app = require("../app");
const pool = require("../db/pool");

const emails = [`a${Date.now()}@test.com`, `b${Date.now()}@test.com`];
let a, b;

const register = async (email) => {
  const res = await request(app).post("/api/auth/register")
    .send({ name: "Test", email, password: "password123" });
  return `Bearer ${res.body.token}`;
};
const add = (date, slot, value) =>
  request(app).post("/api/readings").set("Authorization", a).send({ date, slot, value });

beforeAll(async () => {
  a = await register(emails[0]);
  b = await register(emails[1]);
});
afterAll(async () => {
  await pool.query("DELETE FROM users WHERE email = ANY($1)", [emails]);
  await pool.end();
});

test("rejects out-of-range values and future dates", async () => {
  const low = await add("2026-09-01", "fasting", 39);
  expect(low.body.error).toBe("Value must be between 40 and 600 mg/dl.");
  const future = await add("2099-01-01", "fasting", 100);
  expect(future.body.error).toBe("Date cannot be in the future.");
});

test("enforces one per slot and 4 per day", async () => {
  for (const slot of ["fasting", "after_breakfast", "after_lunch"]) await add("2026-09-02", slot, 100);
  const dup = await add("2026-09-02", "after_lunch", 110);
  expect(dup.body.error).toBe("You already have an After lunch reading for this date.");
  await add("2026-09-02", "after_dinner", 100);
  const fifth = await add("2026-09-02", "fasting", 100);
  expect(fifth.body.error).toBe("You can add only 4 readings per day.");
});

test("users cannot delete each other's readings", async () => {
  const { body } = await add("2026-09-03", "fasting", 100);
  const res = await request(app).delete(`/api/readings/${body.id}`).set("Authorization", b);
  expect(res.status).toBe(404);
});

test("reports use the correct date ranges", async () => {
  await add("2026-10-01", "fasting", 110);
  await add("2026-10-15", "fasting", 121);
  await add("2026-10-16", "fasting", 200);
  const { body } = await request(app).get("/api/reports?date=2026-10-15").set("Authorization", a);
  expect(body.daily.count).toBe(1);
  expect(body.monthToDate).toEqual({ count: 2, highest: 121, lowest: 110, average: 115.5 });
  expect(body.previousMonth).toEqual({ count: 5, highest: 100, lowest: 100, average: 100 });
});