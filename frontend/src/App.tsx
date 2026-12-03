import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { AdminBookingsPage } from './features/admin/pages/AdminBookingsPage'
import { AdminCategoriesPage } from './features/admin/pages/AdminCategoriesPage'
import { AdminDashboardPage } from './features/admin/pages/AdminDashboardPage'
import { AdminServicesPage } from './features/admin/pages/AdminServicesPage'
import { AdminTechniciansPage } from './features/admin/pages/AdminTechniciansPage'
import { AdminUsersPage } from './features/admin/pages/AdminUsersPage'
import { AccountPage } from './features/auth/pages/AccountPage'
import { ForgotPasswordPage } from './features/auth/pages/ForgotPasswordPage'
import { LoginPage } from './features/auth/pages/LoginPage'
import { RegisterPage } from './features/auth/pages/RegisterPage'
import { ResetPasswordPage } from './features/auth/pages/ResetPasswordPage'
import { VerifyEmailPage } from './features/auth/pages/VerifyEmailPage'
import { GuestOnly, RequireAuth, RequireRole } from './features/auth/RouteGuards'
import { BookingDetailPage } from './features/bookings/pages/BookingDetailPage'
import { MyBookingsPage } from './features/bookings/pages/MyBookingsPage'
import { NewBookingPage } from './features/bookings/pages/NewBookingPage'
import { BrowsePage } from './features/catalog/pages/BrowsePage'
import { ServicesPage } from './features/catalog/pages/ServicesPage'
import { TechnicianProfilePage } from './features/catalog/pages/TechnicianProfilePage'
import {
  TechnicianDashboardPage,
  TechnicianJobsPage,
} from './features/technician/pages/TechnicianJobsPage'
import { TechnicianProfileSettingsPage } from './features/technician/pages/TechnicianProfileSettingsPage'
import { TechnicianSchedulePage } from './features/technician/pages/TechnicianSchedulePage'
import { TechnicianServicesPage } from './features/technician/pages/TechnicianServicesPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />

        {/* Public auth pages */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Signed-in pages */}
        <Route element={<RequireAuth />}>
          <Route path="/account" element={<AccountPage />} />

          <Route element={<RequireRole roles={['customer']} />}>
            <Route path="/dashboard" element={<MyBookingsPage />} />
            <Route path="/book/new" element={<NewBookingPage />} />
            <Route path="/bookings/:bookingId" element={<BookingDetailPage />} />
          </Route>

          <Route element={<RequireRole roles={['technician']} />}>
            <Route path="/technician" element={<TechnicianDashboardPage />} />
            <Route path="/technician/jobs" element={<TechnicianJobsPage />} />
            <Route path="/technician/profile" element={<TechnicianProfileSettingsPage />} />
            <Route path="/technician/services" element={<TechnicianServicesPage />} />
            <Route path="/technician/schedule" element={<TechnicianSchedulePage />} />
          </Route>

          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/technicians" element={<AdminTechniciansPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/services" element={<AdminServicesPage />} />
            <Route path="/admin/bookings" element={<AdminBookingsPage />} />
          </Route>
        </Route>

        {/* Catalog module */}
        <Route path="/browse" element={<BrowsePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/technicians/:technicianId" element={<TechnicianProfilePage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
