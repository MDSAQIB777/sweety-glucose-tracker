import { useState } from "react";
import { api } from "./api";

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api(`/auth/${isNew ? "register" : "login"}`, { method: "POST", body: form });
      onLogin(data.token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {isNew && <input name="name" placeholder="Name" value={form.name} onChange={set} />}
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={set} />
      <input name="password" type="password" placeholder="Password" value={form.password} onChange={set} />
      {error && <p className="error">{error}</p>}
      <button>{isNew ? "Sign up" : "Log in"}</button>
      <button type="button" onClick={() => { setIsNew(!isNew); setError(""); }}>
        {isNew ? "I have an account" : "Create account"}
      </button>
    </form>
  );
}