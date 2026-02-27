import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "@/components/custom/Header";
import Dashboard from "@/pages/Dashboard";
import CodingPage from "@/pages/CodingPage";
import AptitudePage from "@/pages/AptitudePage";
import CommunicationPage from "@/pages/CommunicationPage";
import ProfilePage from "@/pages/ProfilePage";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="min-h-screen bg-[#050505]">
      <BrowserRouter>
        <Header />
        <main className="pt-20">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/coding" element={<CodingPage />} />
            <Route path="/aptitude" element={<AptitudePage />} />
            <Route path="/communication" element={<CommunicationPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Routes>
        </main>
        <Toaster position="bottom-right" theme="dark" />
      </BrowserRouter>
    </div>
  );
}

export default App;
