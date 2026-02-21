import { Navigate, Route, Routes } from "react-router-dom";
import { useApp } from "./context/AppContext";
import ProtectedRoute from "./components/shared/ProtectedRoute";
import MainLayout from "./components/layout/MainLayout";
import WalkthroughModal from "./components/shared/WalkthroughModal";
import ChatDrawer from "./components/shared/ChatDrawer";
import FirstLoginModal from "./components/auth/FirstLoginModal";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import HomePage from "./pages/dashboard/HomePage";
import ResourcesPage from "./pages/resources/ResourcesPage";
import ApplicantProfilePage from "./pages/resources/ApplicantProfilePage";
import JobsPage from "./pages/jobs/JobsPage";
import JobDetailsPage from "./pages/jobs/JobDetailsPage";
import LeadsPage from "./pages/leads/LeadsPage";
import TicketsPage from "./pages/tickets/TicketsPage";
import ReportingPage from "./pages/reporting/ReportingPage";
import ContactsPage from "./pages/contacts/ContactsPage";
import ProfilePage from "./pages/profile/ProfilePage";

function GuestOnlyRoute({ children }) {
  const { isAuthenticated } = useApp();
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function NotFound() {
  return (
    <div className="empty-state">
      <h3>Page not found</h3>
      <p>The page you requested does not exist.</p>
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isFirstLoginRequired, showTutorial, markTutorialComplete } = useApp();

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <LoginPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <RegisterPage />
            </GuestOnlyRoute>
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/resources/:applicantId" element={<ApplicantProfilePage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailsPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/reporting" element={<ReportingPage />} />
            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:userId" element={<ProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />}
        />
      </Routes>

      {isAuthenticated && isFirstLoginRequired && <FirstLoginModal />}
      {isAuthenticated && !isFirstLoginRequired && showTutorial && (
        <WalkthroughModal onClose={markTutorialComplete} />
      )}
      {isAuthenticated && <ChatDrawer />}
    </>
  );
}
