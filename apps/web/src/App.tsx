import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import GuestRoute from './routes/GuestRoute';

import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerProfilePage from './pages/worker/WorkerProfile';
import JobsPage from './pages/worker/JobsPage';
import MyApplications from './pages/worker/MyApplications';

import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import Applicants from './pages/recruiter/Applicants';
import CreateJob from './pages/recruiter/CreateJob';
import MyJobs from './pages/recruiter/MyJobs';
import EditJob from './pages/recruiter/EditJob';

import AdminDashboard from './pages/admin/AdminDashboard';
import Workers from './pages/admin/Workers';
import AdminLayout from './layouts/AdminLayout';
import WorkerDetails from './pages/admin/WorkerDetails';
import Recruiters from './pages/admin/Recruiters';
import RecruiterDetails from './pages/admin/RecruiterDetails';
import Jobs from './pages/admin/Jobs';
import Applications from './pages/admin/Applications';

import { AuthProvider } from './context/AuthProvider';
import ProtectedRoute from './routes/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['WORKER']} />}>
            <Route path="/worker/dashboard" element={<WorkerDashboard />} />
            <Route path="/worker/jobs" element={<JobsPage />} />
            <Route path="/worker/applications" element={<MyApplications />} />
            <Route path="/worker/profile" element={<WorkerProfilePage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['RECRUITER']} />}>
            <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
            <Route path="/recruiter/applicants" element={<Applicants />} />
            <Route path="/recruiter/jobs/create" element={<CreateJob />} />
            <Route path="/recruiter/jobs" element={<MyJobs />} />
            <Route path="/recruiter/jobs/:id/edit" element={<EditJob />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="workers" element={<Workers />} />
              <Route path="workers/:id" element={<WorkerDetails />} />
              <Route path="recruiters" element={<Recruiters />} />
              <Route path="recruiters/:id" element={<RecruiterDetails />} />
              <Route path="jobs" element={<Jobs />} />
              <Route path="applications" element={<Applications />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
