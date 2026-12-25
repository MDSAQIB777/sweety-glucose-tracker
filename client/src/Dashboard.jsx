import { useEffect, useState } from "react";
import { api } from "./api";

const SLOTS = {
  fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};
const today = () => new Date().toLocaleDateString("en-CA");
const show = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Stats({ title, s }) {
  return (
    <section>
      <h3>{title}</h3>
      {s.count ? (
        <p>Highest: {s.highest} · Lowest: {s.lowest} · Average: {s.average.toFixed(1)} · Readings: {s.count}</p>
      ) : (
        <p>No readings yet for this period.</p>
      )}
    </section>
  );
}

export default function Dashboard({ onLogout }) {
  const [date, setDate] = useState(today());
  const [form, setForm] = useState({ date: today(), slot: "fasting", value: "" });
  const [editId, setEditId] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    api(`/reports?date=${date}`)
      .then((d) => !ignore && setReport(d))
      .catch((e) => { if (!ignore) { setReport(null); setError(e.message); } });
    return () => { ignore = true; };
  }, [date, version]);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const reset = (d, slot = "fasting") => { setEditId(null); setError(""); setForm({ date: d, slot, value: "" }); };

  async function save(e) {
    e.preventDefault();
    const body = { ...form, value: form.value === "" ? "" : Number(form.value) };
    try {
      await api(editId ? `/readings/${editId}` : "/readings", { method: editId ? "PUT" : "POST", body });
      setDate(form.date);
      setVersion((v) => v + 1);
      reset(form.date, form.slot);
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this reading?")) return;
    try {
      await api(`/readings/${id}`, { method: "DELETE" });
      reset(date);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  const [y, m] = date.split("-").map(Number);

  return (
    <>
      <button onClick={onLogout}>Log out</button>

      <form onSubmit={save} noValidate>
        <h2>{editId ? "Edit reading" : "Add reading"}</h2>
        <input type="date" name="date" max={today()} value={form.date} onChange={set} />
        <select name="slot" value={form.slot} onChange={set}>
          {Object.entries(SLOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="number" name="value" placeholder="mg/dl" value={form.value} onChange={set} />
        {error && <p className="error">{error}</p>}
        <button>{editId ? "Update" : "Add"}</button>
        {editId && <button type="button" onClick={() => reset(date)}>Cancel</button>}
      </form>

      <h2>Reports</h2>
      <label>
        Selected date{" "}
        <input type="date" max={today()} value={date}
          onChange={(e) => { setDate(e.target.value); reset(e.target.value); }} />
      </label>

      {report && (
        <>
          <Stats title={`Daily: ${show(date)}`} s={report.daily} />
          <ul>
            {report.daily.readings.map((r) => (
              <li key={r.id}>
                {SLOTS[r.slot]}: {r.value} mg/dl{" "}
                <button onClick={() => { setEditId(r.id); setError(""); setForm({ date, slot: r.slot, value: String(r.value) }); }}>Edit</button>
                <button onClick={() => remove(r.id)}>Delete</button>
              </li>
            ))}
          </ul>
          <Stats title={`Month-to-date: ${show(date.slice(0, 8) + "01")} – ${show(date)}`} s={report.monthToDate} />
          <Stats title={`Monthly: ${show(Date.UTC(y, m - 2, 1))} – ${show(Date.UTC(y, m - 1, 0))}`} s={report.previousMonth} />
        </>
      )}
    </>
  );
}