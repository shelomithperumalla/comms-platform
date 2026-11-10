import { useEffect, useState } from "react";
import { api } from "./api/client";

type Health = { status: string; service: string };

function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Health>("/health/")
      .then((res) => setHealth(res.data))
      .catch(() =>
        setError("Cannot reach the Django backend. Is it running on port 8000?")
      );
  }, []);

  return (
    <main style={{ padding: 32, fontFamily: "sans-serif" }}>
      <h1>Multilingual Communication Platform</h1>
      <h2>System status</h2>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {!error && !health && <p>Checking backend...</p>}
      {health && (
        <p style={{ color: "green" }}>
          Backend: {health.status} ({health.service})
        </p>
      )}
    </main>
  );
}

export default App;