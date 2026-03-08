import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, Bell,
  FileText, Menu, X, LogOut, ChevronRight, BarChart3, Calendar,
  Megaphone, Library, BookMarked, ClipboardList, PenTool, Trophy, Scale,
  CalendarDays, Layers, Clock, CreditCard, Building2, Briefcase, MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import SchoolSelector from "@/components/SchoolSelector";
import type { UserRole } from "@/api/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { label: "Vue Globale", href: "/super-admin", icon: Building2, roles: ["superadmin"] },
  { label: "Import / Export", href: "/import-export", icon: FileText, roles: ["superadmin", "admin"] },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["admin"] },
  { label: "Dashboard Enseignant", href: "/teacher", icon: BookOpen, roles: ["teacher"] },
  { label: "Suivi Enfant", href: "/parent", icon: Users, roles: ["parent"] },
  { label: "Mon Profil", href: "/student/me", icon: GraduationCap, roles: ["student"] },
  { label: "Comptabilité", href: "/accountant", icon: CreditCard, roles: ["accountant"] },
  { label: "Pilotage", href: "/director", icon: Briefcase, roles: ["director"] },
  { label: "Élèves", href: "/students", icon: Users, roles: ["admin", "teacher", "director", "superadmin"] },
  { label: "Classes", href: "/classes", icon: GraduationCap, roles: ["admin", "teacher", "director"] },
  { label: "Enseignants", href: "/teachers", icon: BookOpen, roles: ["admin", "director", "superadmin"] },
  { label: "Matières", href: "/subjects", icon: BookMarked, roles: ["admin", "teacher"] },
  { label: "Notes", href: "/grades", icon: FileText, roles: ["admin", "teacher"] },
  { label: "Interrogations", href: "/interrogations", icon: ClipboardList, roles: ["admin", "teacher"] },
  { label: "Devoirs", href: "/homeworks", icon: PenTool, roles: ["admin", "teacher"] },
  { label: "Classement", href: "/rankings", icon: Trophy, roles: ["admin", "teacher", "parent", "student", "director"] },
  { label: "Délibération", href: "/deliberation", icon: Scale, roles: ["admin", "director"] },
  { label: "Absences", href: "/attendance", icon: Calendar, roles: ["admin", "teacher"] },
  { label: "Annonces", href: "/announcements", icon: Megaphone, roles: ["admin", "teacher", "parent", "director"] },
  { label: "Bibliothèque", href: "/library", icon: Library, roles: ["admin", "teacher", "student"] },
  { label: "Emploi du temps", href: "/schedule", icon: Clock, roles: ["admin", "teacher", "student"] },
  { label: "Messagerie", href: "/messaging", icon: MessageSquare, roles: ["admin", "teacher", "parent", "student", "director"] },
  { label: "Années scolaires", href: "/academic-years", icon: CalendarDays, roles: ["admin"] },
  { label: "Niveaux & Classes", href: "/levels-classes", icon: Layers, roles: ["admin"] },
  { label: "Statistiques", href: "/statistics", icon: BarChart3, roles: ["admin", "director", "superadmin"] },
  { label: "Paiements", href: "/payments", icon: CreditCard, roles: ["admin", "accountant", "superadmin"] },
  { label: "Notifications", href: "/notifications", icon: Bell, roles: ["admin", "teacher", "parent", "student", "accountant", "director", "superadmin"] },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: UserRole;
}

export default function DashboardLayout({ children, role: propRole }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const role: UserRole = user?.role || propRole || "admin";
  const filteredNav = navItems.filter(item => item.roles.includes(role));

  const roleLabels: Record<UserRole, string> = {
    admin: "Administration",
    teacher: "Enseignant",
    parent: "Parent",
    student: "Élève",
    accountant: "Comptabilité",
    director: "Direction",
    superadmin: "Super Admin",
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login");
  };

  const allRoles: UserRole[] = ["superadmin", "admin", "teacher", "parent", "student", "accountant", "director"];
  const roleRoutes: Record<UserRole, string> = {
    admin: "/dashboard",
    teacher: "/teacher",
    parent: "/parent",
    student: "/student/st1",
    accountant: "/accountant",
    director: "/director",
    superadmin: "/super-admin",
  };

  return (
    <div className="min-h-screen bg-background flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-foreground/20 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-border">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg text-foreground">ÉcoleManager</span>
            </Link>
            <p className="text-xs text-muted-foreground mt-2">{roleLabels[role]}</p>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {filteredNav.map((item) => {
              const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.label + item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                  {isActive && <ChevronRight className="w-3 h-3 ml-auto" />}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-border">
            <div className="space-y-1 mb-3">
              <p className="text-xs text-muted-foreground px-3 mb-2">Changer de rôle (démo)</p>
              {allRoles.map(r => (
                <button
                  key={r}
                  onClick={() => {
                    navigate(roleRoutes[r]);
                    setSidebarOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 rounded-md text-xs transition-colors",
                    role === r ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-accent"
                  )}
                >
                  {roleLabels[r]}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card flex items-center px-4 lg:px-8 gap-4">
          <button className="lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-foreground" />
          </button>
          <SchoolSelector compact />
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden sm:inline">{user?.name}</span>
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xs font-semibold text-primary">{role[0].toUpperCase()}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
