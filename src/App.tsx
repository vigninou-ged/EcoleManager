import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SchoolProvider } from "@/contexts/SchoolContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentProfile from "./pages/StudentProfile";
import ParentDashboard from "./pages/ParentDashboard";
import AccountantDashboard from "./pages/AccountantDashboard";
import DirectorDashboard from "./pages/DirectorDashboard";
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
import Library from "./pages/Library";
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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SchoolProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />

              {/* Protected routes */}
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
              <Route path="/teacher" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><TeacherDashboard /></ProtectedRoute>} />
              <Route path="/parent" element={<ProtectedRoute allowedRoles={["admin", "parent"]}><ParentDashboard /></ProtectedRoute>} />
              <Route path="/accountant" element={<ProtectedRoute allowedRoles={["admin", "accountant"]}><AccountantDashboard /></ProtectedRoute>} />
              <Route path="/director" element={<ProtectedRoute allowedRoles={["admin", "director"]}><DirectorDashboard /></ProtectedRoute>} />
              <Route path="/super-admin" element={<ProtectedRoute allowedRoles={["superadmin"]}><SuperAdminDashboard /></ProtectedRoute>} />
              <Route path="/import-export" element={<ProtectedRoute allowedRoles={["superadmin", "admin"]}><ImportExport /></ProtectedRoute>} />
              <Route path="/students" element={<ProtectedRoute allowedRoles={["admin", "teacher", "director"]}><Students /></ProtectedRoute>} />
              <Route path="/students/:id" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "student"]}><StudentProfile /></ProtectedRoute>} />
              <Route path="/student/:id" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "student"]}><StudentProfile /></ProtectedRoute>} />
              <Route path="/classes" element={<ProtectedRoute allowedRoles={["admin", "teacher", "director"]}><Classes /></ProtectedRoute>} />
              <Route path="/teachers" element={<ProtectedRoute allowedRoles={["admin", "director"]}><Teachers /></ProtectedRoute>} />
              <Route path="/subjects" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><Subjects /></ProtectedRoute>} />
              <Route path="/grades" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><Grades /></ProtectedRoute>} />
              <Route path="/attendance" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><Attendance /></ProtectedRoute>} />
              <Route path="/announcements" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "director"]}><Announcements /></ProtectedRoute>} />
              <Route path="/library" element={<ProtectedRoute allowedRoles={["admin", "teacher", "student"]}><Library /></ProtectedRoute>} />
              <Route path="/statistics" element={<ProtectedRoute allowedRoles={["admin", "director"]}><Statistics /></ProtectedRoute>} />

              <Route path="/report/:id" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent"]}><ReportCard /></ProtectedRoute>} />

              <Route path="/interrogations" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><EvaluationsPage evalType="interrogation" /></ProtectedRoute>} />
              <Route path="/homeworks" element={<ProtectedRoute allowedRoles={["admin", "teacher"]}><EvaluationsPage evalType="devoir" /></ProtectedRoute>} />
              <Route path="/deliberation" element={<ProtectedRoute allowedRoles={["admin", "director"]}><Deliberation /></ProtectedRoute>} />
              <Route path="/rankings" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "student", "director"]}><Rankings /></ProtectedRoute>} />

              <Route path="/academic-years" element={<ProtectedRoute allowedRoles={["admin"]}><AcademicYears /></ProtectedRoute>} />
              <Route path="/levels-classes" element={<ProtectedRoute allowedRoles={["admin"]}><LevelsClasses /></ProtectedRoute>} />
              <Route path="/schedule" element={<ProtectedRoute allowedRoles={["admin", "teacher", "student"]}><Schedule /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "student", "accountant", "director"]}><NotificationCenter /></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute allowedRoles={["admin", "accountant", "superadmin"]}><Payments /></ProtectedRoute>} />
              <Route path="/messaging" element={<ProtectedRoute allowedRoles={["admin", "teacher", "parent", "student", "director"]}><Messaging /></ProtectedRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </SchoolProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
