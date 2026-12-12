import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import CampaignForm from "./pages/CampaignForm";
import CampaignList from "./pages/CampaignList";
import AudiencePage from "./pages/AudiencePage";
import TemplatesPage from "./pages/TemplatesPage";
import Placeholder from "./pages/Placeholder";
import AppShell from "./components/AppShell";
import Dashboard from "./pages/Dashboard";
import ContentStudio from "./pages/ContentStudio";
import AnalyticsPage from "./pages/AnalyticsPage";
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
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/campaigns" element={<CampaignList />} />
          <Route path="/campaigns/new" element={<CampaignForm />} />
          <Route path="/studio" element={<ContentStudio />} />
          <Route path="/audiences" element={<AudiencePage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/settings" element={<Placeholder title="Settings" />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;