import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/UI";

// Shared
import LoginPage from "../pages/shared/LoginPage";
import CommunityHubPage from "../pages/shared/CommunityHubPage";

// Admin
import AdminDashboard from "../pages/admin/AdminDashboard";
import ResidentsPage from "../pages/admin/ResidentsPage";
import FlatsPage from "../pages/admin/FlatsPage";
import StaffPage from "../pages/admin/StaffPage";
import MaintenancePage from "../pages/admin/MaintenancePage";
import PaymentsPage from "../pages/admin/PaymentsPage";
import ExpensesPage from "../pages/admin/ExpensesPage";
import ComplaintsPage from "../pages/admin/ComplaintsPage";
import NoticesPage from "../pages/admin/NoticesPage";
import EventsPage from "../pages/admin/EventsPage";
import VisitorsPage from "../pages/admin/VisitorsPage";
import AmenitiesPage from "../pages/admin/AmenitiesPage";
import PollsPage from "../pages/admin/PollsPage";
import ReportsPage from "../pages/admin/ReportsPage";
import SettingsPage from "../pages/admin/SettingsPage";

// Resident
import ResidentDashboard from "../pages/resident/ResidentDashboard";
import ResidentProfile from "../pages/resident/ResidentProfile";
import ResidentBills from "../pages/resident/ResidentBills";
import ResidentComplaints from "../pages/resident/ResidentComplaints";
import ResidentNotices from "../pages/resident/ResidentNotices";
import ResidentEvents from "../pages/resident/ResidentEvents";
import ResidentVisitors from "../pages/resident/ResidentVisitors";
import ResidentAmenities from "../pages/resident/ResidentAmenities";
import ResidentPolls from "../pages/resident/ResidentPolls";

// Security
import SecurityDashboard from "../pages/security/SecurityDashboard";
import VisitorCheckIn from "../pages/security/VisitorCheckIn";
import VisitorHistory from "../pages/security/VisitorHistory";
import FlatsDirectory from "../pages/security/FlatsDirectory";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their respective home
    if (user.role === "admin") return <Navigate to="/admin/dashboard" replace />;
    if (user.role === "resident") return <Navigate to="/resident/dashboard" replace />;
    if (user.role === "security") return <Navigate to="/security/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
}

function RoleHomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (user.role === "resident") return <Navigate to="/resident/dashboard" replace />;
  if (user.role === "security") return <Navigate to="/security/dashboard" replace />;
  return <Navigate to="/login" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RoleHomeRedirect />} />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/residents"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ResidentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/flats"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <FlatsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <StaffPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/maintenance"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <MaintenancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <PaymentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/expenses"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ExpensesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/amenities"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AmenitiesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/polls"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <PollsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/community"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <CommunityHubPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/complaints"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ComplaintsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/notices"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <NoticesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <EventsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/visitors"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <VisitorsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Resident Routes */}
      <Route
        path="/resident/dashboard"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/profile"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/bills"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentBills />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/complaints"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentComplaints />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/notices"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentNotices />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/events"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentEvents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/visitors"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentVisitors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/amenities"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentAmenities />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/polls"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <ResidentPolls />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resident/community"
        element={
          <ProtectedRoute allowedRoles={["resident"]}>
            <CommunityHubPage />
          </ProtectedRoute>
        }
      />

      {/* Security Routes */}
      <Route
        path="/security/dashboard"
        element={
          <ProtectedRoute allowedRoles={["security"]}>
            <SecurityDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security/checkin"
        element={
          <ProtectedRoute allowedRoles={["security"]}>
            <VisitorCheckIn />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security/visitors"
        element={
          <ProtectedRoute allowedRoles={["security"]}>
            <VisitorHistory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security/flats"
        element={
          <ProtectedRoute allowedRoles={["security"]}>
            <FlatsDirectory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/security/community"
        element={
          <ProtectedRoute allowedRoles={["security"]}>
            <CommunityHubPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
