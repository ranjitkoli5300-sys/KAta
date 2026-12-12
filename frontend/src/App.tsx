import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext.tsx';
import Layout from './components/layout/Layout.tsx';
import { ProtectedRoute, AdminRoute } from './routes/ProtectedRoute.tsx';

import Home from './pages/Home.tsx';
import ExploreEvents from './pages/ExploreEvents.tsx';
import Login from './pages/Login.tsx';
import Register from './pages/Register.tsx';
import EventDetails from './pages/EventDetails.tsx';
import MyBookings from './pages/MyBookings.tsx';
import Profile from './pages/Profile.tsx';
import AdminDashboard from './pages/AdminDashboard.tsx';
import ManageEvents from './pages/ManageEvents.tsx';
import NotFound from './pages/NotFound.tsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors theme="dark" />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<ExploreEvents />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute>
                  <MyBookings />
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
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <AdminRoute>
                  <ManageEvents />
                </AdminRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
