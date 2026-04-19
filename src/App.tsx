import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SchoolProvider } from "@/contexts/SchoolContext";
import { TenantProvider } from "@/contexts/TenantContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import ProtectedRoute from "@/components/ProtectedRoute";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import RegisterSchool from "./pages/RegisterSchool";
import Help from "./pages/Help";
import FeedbackAdmin from "./pages/FeedbackAdmin";
import DirectorDashboard from "./pages/DirectorDashboard";
import CenseurDashboard from "./pages/CenseurDashboard";
import SecretaireDashboard from "./pages/SecretaireDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentProfile from "./pages/StudentProfile";
import ParentDashboard from "./pages/ParentDashboard";
import AccountantDashboard from "./pages/AccountantDashboard";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import ImportExport from "./pages/ImportExport";

import ReportCard from "./pages/ReportCard";
import Students from "./pages/Students";
import Classes from "./pages/Classes";
import Teachers from "./pages/Teachers";
import Subjects from "./pages/Subjects";
import Grades from "./pages/Grades";
import Attendance from "./pages/Attendance";
import Announcements from "./pages/Announcements";

import Statistics from "./pages/Statistics";
import EvaluationsPage from "./pages/EvaluationsPage";
import Deliberation from "./pages/Deliberation";
import Rankings from "./pages/Rankings";
import AcademicYears from "./pages/AcademicYears";
import LevelsClasses from "./pages/LevelsClasses";
import Schedule from "./pages/Schedule";
import NotificationCenter from "./pages/NotificationCenter";
import Payments from "./pages/Payments";
import Messaging from "./pages/Messaging";
import StudentCards from "./pages/StudentCards";
import SchoolSettings from "./pages/SchoolSettings";
import AuditLog from "./pages/AuditLog";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <SchoolProvider>
              <TenantProvider>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/register-school" element={<RegisterSchool />} />
                <Route path="/help" element={<Help />} />

                <Route
                  path="/feedback-admin"
                  element={
                    <ProtectedRoute allowedRoles={["directeur", "superadmin"]}>
                      <FeedbackAdmin />
                    </ProtectedRoute>
                  }
                />

                {/* Dashboard routes par rôle */}
                <Route path="/directeur" element={<ProtectedRoute allowedRoles={["directeur"]}><DirectorDashboard /></ProtectedRoute>} />
                <Route path="/censeur" element={<ProtectedRoute allowedRoles={["censeur"]}><CenseurDashboard /></ProtectedRoute>} />
                <Route path="/secretaire" element={<ProtectedRoute allowedRoles={["secretaire"]}><SecretaireDashboard /></ProtectedRoute>} />
                <Route path="/comptable" element={<ProtectedRoute allowedRoles={["comptable"]}><AccountantDashboard /></ProtectedRoute>} />
                <Route path="/enseignant" element={<ProtectedRoute allowedRoles={["enseignant"]}><TeacherDashboard /></ProtectedRoute>} />
                <Route path="/parent" element={<ProtectedRoute allowedRoles={["parent"]}><ParentDashboard /></ProtectedRoute>} />
                <Route path="/super-admin" element={<ProtectedRoute allowedRoles={["superadmin"]}><SuperAdminDashboard /></ProtectedRoute>} />
                <Route path="/import-export" element={<ProtectedRoute allowedRoles={["superadmin", "secretaire"]}><ImportExport /></ProtectedRoute>} />

                {/* Modules */}
                <Route path="/students" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "enseignant", "superadmin"]}><Students /></ProtectedRoute>} />
                <Route path="/students/:id" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "enseignant", "parent", "eleve"]}><StudentProfile /></ProtectedRoute>} />
                <Route path="/eleve/:id" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "enseignant", "parent", "eleve"]}><StudentProfile /></ProtectedRoute>} />
                <Route path="/classes" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "enseignant"]}><Classes /></ProtectedRoute>} />
                <Route path="/teachers" element={<ProtectedRoute allowedRoles={["directeur", "secretaire", "superadmin"]}><Teachers /></ProtectedRoute>} />
                <Route path="/subjects" element={<ProtectedRoute allowedRoles={["secretaire", "enseignant", "censeur"]}><Subjects /></ProtectedRoute>} />
                <Route path="/grades" element={<ProtectedRoute allowedRoles={["enseignant", "censeur"]}><Grades /></ProtectedRoute>} />
                <Route path="/attendance" element={<ProtectedRoute allowedRoles={["enseignant", "censeur"]}><Attendance /></ProtectedRoute>} />
                <Route path="/announcements" element={<ProtectedRoute allowedRoles={["directeur", "secretaire", "enseignant", "parent"]}><Announcements /></ProtectedRoute>} />
                
                <Route path="/statistics" element={<ProtectedRoute allowedRoles={["directeur", "superadmin"]}><Statistics /></ProtectedRoute>} />

                <Route path="/report/:id" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "enseignant", "parent"]}><ReportCard /></ProtectedRoute>} />

                <Route path="/interrogations" element={<ProtectedRoute allowedRoles={["enseignant", "censeur"]}><EvaluationsPage evalType="interrogation" /></ProtectedRoute>} />
                <Route path="/homeworks" element={<ProtectedRoute allowedRoles={["enseignant", "censeur"]}><EvaluationsPage evalType="devoir" /></ProtectedRoute>} />
                <Route path="/deliberation" element={<ProtectedRoute allowedRoles={["directeur", "censeur"]}><Deliberation /></ProtectedRoute>} />
                <Route path="/rankings" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "enseignant", "parent", "eleve"]}><Rankings /></ProtectedRoute>} />

                <Route path="/academic-years" element={<ProtectedRoute allowedRoles={["directeur"]}><AcademicYears /></ProtectedRoute>} />
                <Route path="/levels-classes" element={<ProtectedRoute allowedRoles={["directeur", "secretaire"]}><LevelsClasses /></ProtectedRoute>} />
                <Route path="/schedule" element={<ProtectedRoute allowedRoles={["censeur", "enseignant", "eleve"]}><Schedule /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "comptable", "enseignant", "parent", "eleve", "superadmin"]}><NotificationCenter /></ProtectedRoute>} />
                <Route path="/payments" element={<ProtectedRoute allowedRoles={["comptable", "directeur", "superadmin"]}><Payments /></ProtectedRoute>} />
                <Route path="/messaging" element={<ProtectedRoute allowedRoles={["directeur", "censeur", "secretaire", "enseignant", "parent"]}><Messaging /></ProtectedRoute>} />
                <Route path="/student-cards" element={<ProtectedRoute allowedRoles={["directeur"]}><StudentCards /></ProtectedRoute>} />
                <Route path="/school-settings" element={<ProtectedRoute allowedRoles={["directeur"]}><SchoolSettings /></ProtectedRoute>} />
                <Route path="/audit-log" element={<ProtectedRoute allowedRoles={["directeur", "superadmin"]}><AuditLog /></ProtectedRoute>} />

                <Route path="*" element={<NotFound />} />
              </Routes>
              </TenantProvider>
            </SchoolProvider>
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
