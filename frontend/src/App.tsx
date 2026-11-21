import { useEffect, useState } from "react";
import { api } from "./api/client";
import LoginPage from "./pages/LoginPage";
import CampaignForm from "./pages/CampaignForm";
import CampaignList from "./pages/CampaignList";

type Health = { status: string; service: string };

function App() {
  const [loggedIn, setLoggedIn] = useState(
    !!localStorage.getItem("access_token")
  );
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!loggedIn) return;
    api
      .get<Health>("/health/")
      .then((res) => setHealth(res.data))
      .catch(() =>
        setError("Cannot reach the Django backend. Is it running on port 8000?")
      );
  }, [loggedIn]);

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setHealth(null);
    setError(null);
    setLoggedIn(false);
  }

  if (!loggedIn) {
    return <LoginPage onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <main style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>Multilingual Communication Platform</h1>
      <button onClick={handleLogout}>Logout</button>
      <h2>System status</h2>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {!error && !health && <p>Checking backend...</p>}
      {health && (
        <p style={{ color: "green" }}>
          Backend: {health.status} ({health.service})
        </p>
      )}
<CampaignForm onSaved={() => setRefreshKey((k) => k + 1)} />
<CampaignList refreshKey={refreshKey} />
    </main>
  );
}

export default App;