import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import CampaignForm from "./pages/CampaignForm";
import CampaignList from "./pages/CampaignList";
import AudiencePage from "./pages/AudiencePage";
import TemplatesPage from "./pages/TemplatesPage";
import Placeholder from "./pages/Placeholder";
import AppShell from "./components/AppShell";

function App() {
  const [loggedIn, setLoggedIn] = useState(
    !!localStorage.getItem("access_token")
  );
  const [refreshKey, setRefreshKey] = useState(0);

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setLoggedIn(false);
  }

  if (!loggedIn) {
    return <LoginPage onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell onLogout={handleLogout} />}>
          <Route path="/dashboard" element={<Placeholder title="Dashboard" />} />
          <Route
            path="/campaigns"
            element={
              <>
                <CampaignForm onSaved={() => setRefreshKey((k) => k + 1)} />
                <CampaignList refreshKey={refreshKey} />
              </>
            }
          />
          <Route path="/studio" element={<Placeholder title="Content Studio" />} />
          <Route path="/audiences" element={<AudiencePage />} />
          <Route path="/analytics" element={<Placeholder title="Analytics" />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/settings" element={<Placeholder title="Settings" />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;