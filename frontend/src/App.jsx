
import { Navigate, Route, Routes } from "react-router-dom";

import { useAuth } from "./context/useAuth";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import AddEndpoint from "./pages/AddEndpoint.jsx";
import EditEndpoint from "./pages/EditEndpoint.jsx";
import IncidentManagement from "./pages/IncidentManagement.jsx";

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F5F3]">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-[#087F70]" />
    </div>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  return (
    <Navigate
      to={user ? "/dashboard" : "/login"}
      replace
    />
  );
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>

      <Route
        path="/"
        element={<HomeRedirect />}
      />

      <Route
        path="/login"
        element={
          <GuestRoute>
            <Login />
          </GuestRoute>
        }
      />

      <Route
        path="/register"
        element={
          <GuestRoute>
            <Register />
          </GuestRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
  path="/endpoints/new"
  element={
    <ProtectedRoute>
      <AddEndpoint />
    </ProtectedRoute>
  }
/>

     <Route
  path="/endpoints/:id/edit"
  element={
    <ProtectedRoute>
      <EditEndpoint />
    </ProtectedRoute>
  }
/>

<Route
  path="/incidents"
  element={
    <ProtectedRoute>
      <IncidentManagement />
    </ProtectedRoute>
  }
/>

      <Route
        path="*"
        element={<HomeRedirect />}
      />

    </Routes>
  );
}

export default App;
