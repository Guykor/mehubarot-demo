import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { CommunityProvider } from "@/contexts/CommunityContext";
import { useDebug } from "@/hooks/useDebug";
import { DebugIndicator } from "@/components/DebugIndicator";
import { DebugToolbar } from "@/components/DebugToolbar";
import Home from "./pages/Home";
import Onboarding from "./pages/Onboarding";
import MyNetwork from "./pages/MyNetwork";
import NetworkView from "./pages/NetworkView";
import Analytics from "./pages/Analytics";
import Profile from "./pages/Profile";
import ParticipantProfile from "./pages/ParticipantProfile";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import About from "./pages/About";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function RedirectPreserveQuery({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isDebugMode } = useDebug();

  // Allow access in debug mode without authentication
  if (isDebugMode) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, permissionsChecked } = useDebug();

  if (loading || !permissionsChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Password-recovery links can return with either:
  // - hash tokens (access_token/refresh_token) and optionally type=recovery
  // - query code= (PKCE)
  // We must not redirect away from /auth while these callback params are present.
  const isAuthCallback =
    location.pathname === "/auth" &&
    (location.hash.includes("type=recovery") ||
      location.search.includes("type=recovery") ||
      location.hash.includes("access_token=") ||
      location.hash.includes("refresh_token=") ||
      location.search.includes("code=") ||
      location.search.includes("token_hash=") ||
      location.search.includes("recovery=1"));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/auth"
        element={user && !isAuthCallback ? <Navigate to="/" replace /> : <Auth />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />
      <Route
        path="/network"
        element={
          <ProtectedRoute>
            <MyNetwork />
          </ProtectedRoute>
        }
      />
      <Route path="/my-network" element={<RedirectPreserveQuery to="/network" />} />
      <Route
        path="/network-view"
        element={
          <ProtectedRoute>
            <NetworkView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute>
            <Analytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/participant/:id"
        element={
          <ProtectedRoute>
            <ParticipantProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Admin />
          </AdminRoute>
        }
      />
      <Route path="/about" element={<About />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<TermsOfService />} />
      {/* Community-scoped routes: same tree, prefixed with /c/:slug */}
      <Route path="/c/:slug/*" element={<AppRoutes />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <CommunityProvider>
            <AppRoutes />
            <DebugIndicator />
            <DebugToolbar />
          </CommunityProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
