import { useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { ChatbotWidget } from "@/components/ChatbotWidget";
import { Navbar } from "@/components/Navbar";
import { ToastContainer } from "@/components/ToastContainer";
import { AppProvider } from "@/contexts/AppContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { DashboardPage } from "@/pages/DashboardPage";
import type { AppView, DashboardTab } from "@/types/api";
import { LandingView } from "@/views/LandingView";

function AppShell() {
  const [view, setView] = useState<AppView>("landing");
  const [activeTab, setActiveTab] = useState<DashboardTab>("profile");

  const handleEnterDashboard = (tab: DashboardTab = "profile") => {
    setActiveTab(tab);
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <Navbar
        view={view}
        onNav={(nextView) => {
          setView(nextView);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onAfterUpload={() => setActiveTab("profile")}
      />

      {view === "landing" ? (
        <LandingView onEnterDashboard={handleEnterDashboard} />
      ) : (
        <DashboardPage activeTab={activeTab} onTabChange={handleTabChange} />
      )}

      <AuthModal />
      <ChatbotWidget view={view} />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ToastProvider>
  );
}
