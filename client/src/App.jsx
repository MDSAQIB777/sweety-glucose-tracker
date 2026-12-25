import { useState } from "react";
import Auth from "./Auth";
import Dashboard from "./Dashboard";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const login = (t) => { localStorage.setItem("token", t); setToken(t); };
  const logout = () => { localStorage.removeItem("token"); setToken(null); };

  return (
    <main>
      <h1>Sweety</h1>
      {token ? <Dashboard onLogout={logout} /> : <Auth onLogin={login} />}
    </main>
  );
}