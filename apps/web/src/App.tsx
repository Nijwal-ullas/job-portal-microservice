import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOtp from './pages/auth/VerifyOtp';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Messages from './pages/shared/Messages';
import GuestRoute from './routes/GuestRoute';

import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerProfilePage from './pages/worker/WorkerProfile';
import JobsPage from './pages/worker/JobsPage';
import MyApplications from './pages/worker/MyApplications';
import ResumeATS from './pages/worker/ResumeATS';
import InterviewInstructions from './pages/worker/interview/InterviewInstructions';
import InterviewPreCheck from './pages/worker/interview/InterviewPreCheck';
import InterviewRoom from './pages/worker/interview/InterviewRoom';

import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import Applicants from './pages/recruiter/Applicants';
import CreateJob from './pages/recruiter/CreateJob';
import MyJobs from './pages/recruiter/MyJobs';
import JobDetails from './pages/recruiter/JobDetails';
import EditJob from './pages/recruiter/EditJob';
import RecruiterProfile from './pages/recruiter/RecruiterProfile';

import AdminDashboard from './pages/admin/AdminDashboard';
import Workers from './pages/admin/Workers';
import AdminLayout from './layouts/AdminLayout';
import WorkerDetails from './pages/admin/WorkerDetails';
import Recruiters from './pages/admin/Recruiters';
import RecruiterDetails from './pages/admin/RecruiterDetails';
import Jobs from './pages/admin/Jobs';
import Applications from './pages/admin/Applications';
import AdminProfile from './pages/admin/AdminProfile';

import TermsOfService from './pages/legal/TermsOfService';
import PrivacyPolicy from './pages/legal/PrivacyPolicy';

import { AuthProvider } from './context/AuthProvider';
import ProtectedRoute from './routes/ProtectedRoute';
import { InterviewSessionProvider } from './context/InterviewSessionProvider';
import { NotificationProvider } from './context/NotificationProvider';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NotificationProvider>
          <InterviewSessionProvider>
            <Routes>
              <Route path="/" element={<Home />} />

              <Route element={<GuestRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-otp" element={<VerifyOtp />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['WORKER']} />}>
                <Route path="/worker/dashboard" element={<WorkerDashboard />} />
                <Route path="/worker/jobs" element={<JobsPage />} />
                <Route path="/worker/applications" element={<MyApplications />} />
                <Route path="/worker/profile" element={<WorkerProfilePage />} />
                <Route path="/worker/resume" element={<ResumeATS />} />
                <Route
                  path="/worker/interview/:applicationId/instructions"
                  element={<InterviewInstructions />}
                />
                <Route path="/worker/messages" element={<Messages />} />
                <Route
                  path="/worker/interview/:applicationId/pre-check"
                  element={<InterviewPreCheck />}
                />
                <Route path="/worker/interview/:applicationId/room" element={<InterviewRoom />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['RECRUITER']} />}>
                <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
                <Route path="/recruiter/applicants" element={<Applicants />} />
                <Route path="/recruiter/jobs/create" element={<CreateJob />} />
                <Route path="/recruiter/jobs" element={<MyJobs />} />
                <Route path="/recruiter/jobs/:id" element={<JobDetails />} />
                <Route path="/recruiter/jobs/:id/edit" element={<EditJob />} />
                <Route path="/recruiter/profile" element={<RecruiterProfile />} />
                <Route path="/recruiter/messages" element={<Messages />} />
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
                  <Route path="profile" element={<AdminProfile />} />
                </Route>
              </Route>
            </Routes>
          </InterviewSessionProvider>
        </NotificationProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
