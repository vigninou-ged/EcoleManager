import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, BookOpen, GraduationCap, Bell,
  FileText, Menu, X, LogOut, ChevronRight, BarChart3, Calendar,
  Megaphone, BookMarked, ClipboardList, PenTool, Trophy, Scale,
  CalendarDays, Layers, Clock, CreditCard, Building2, Briefcase, MessageSquare,
  Eye, ShieldCheck, FolderOpen, IdCard, Settings, HelpCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import SchoolSelector from "@/components/SchoolSelector";
import ThemeToggle from "@/components/ThemeToggle";
import type { UserRole } from "@/api/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  // Dashboards
  { label: "Vue Globale", href: "/super-admin", icon: Building2, roles: ["superadmin"] },
  { label: "Pilotage", href: "/directeur", icon: Briefcase, roles: ["directeur"] },
  { label: "Suivi Pédagogique", href: "/censeur", icon: Eye, roles: ["censeur"] },
  { label: "Secrétariat", href: "/secretaire", icon: FolderOpen, roles: ["secretaire"] },
  { label: "Comptabilité", href: "/comptable", icon: CreditCard, roles: ["comptable"] },
  { label: "Espace Enseignant", href: "/enseignant", icon: BookOpen, roles: ["enseignant"] },
  { label: "Suivi Enfant", href: "/parent", icon: Users, roles: ["parent"] },
  { label: "Mon Profil", href: "/eleve/me", icon: GraduationCap, roles: ["eleve"] },

  // Modules
  { label: "Import / Export", href: "/import-export", icon: FileText, roles: ["superadmin", "secretaire"] },
  { label: "Élèves", href: "/students", icon: Users, roles: ["directeur", "censeur", "secretaire", "enseignant", "superadmin"] },
  { label: "Classes", href: "/classes", icon: GraduationCap, roles: ["directeur", "censeur", "secretaire", "enseignant"] },
  { label: "Enseignants", href: "/teachers", icon: BookOpen, roles: ["directeur", "secretaire", "superadmin"] },
  { label: "Matières", href: "/subjects", icon: BookMarked, roles: ["secretaire", "enseignant", "censeur"] },
  { label: "Notes", href: "/grades", icon: FileText, roles: ["enseignant", "censeur"] },
  { label: "Interrogations", href: "/interrogations", icon: ClipboardList, roles: ["enseignant", "censeur"] },
  { label: "Devoirs", href: "/homeworks", icon: PenTool, roles: ["enseignant", "censeur"] },
  { label: "Classement", href: "/rankings", icon: Trophy, roles: ["directeur", "censeur", "enseignant", "parent", "eleve"] },
  { label: "Délibération", href: "/deliberation", icon: Scale, roles: ["directeur", "censeur"] },
  { label: "Absences", href: "/attendance", icon: Calendar, roles: ["enseignant", "censeur"] },
  { label: "Annonces", href: "/announcements", icon: Megaphone, roles: ["directeur", "secretaire", "enseignant", "parent"] },
  
  { label: "Emploi du temps", href: "/schedule", icon: Clock, roles: ["censeur", "enseignant", "eleve"] },
  { label: "Messagerie", href: "/messaging", icon: MessageSquare, roles: ["directeur", "censeur", "secretaire", "enseignant", "parent"] },
  { label: "Années scolaires", href: "/academic-years", icon: CalendarDays, roles: ["directeur"] },
  { label: "Niveaux & Classes", href: "/levels-classes", icon: Layers, roles: ["directeur", "secretaire"] },
  { label: "Paramètres école", href: "/school-settings", icon: Settings, roles: ["directeur"] },
  { label: "Statistiques", href: "/statistics", icon: BarChart3, roles: ["directeur", "superadmin"] },
  { label: "Paiements", href: "/payments", icon: CreditCard, roles: ["comptable", "directeur", "superadmin"] },
  { label: "Notifications", href: "/notifications", icon: Bell, roles: ["directeur", "censeur", "secretaire", "comptable", "enseignant", "parent", "eleve", "superadmin"] },
  { label: "Feedback FAQ", href: "/feedback-admin", icon: MessageSquare, roles: ["directeur", "superadmin"] },
  { label: "Audit Sécurité", href: "/audit-log", icon: ShieldCheck, roles: ["directeur", "superadmin"] },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: UserRole;
}

export default function DashboardLayout({ children, role: propRole }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const role: UserRole = user?.role || propRole || "directeur";
  const filteredNav = navItems.filter(item => item.roles.includes(role));

  const roleLabels: Record<UserRole, string> = {
    directeur: "Direction",
    censeur: "Censeur",
    secretaire: "Secrétariat",
    comptable: "Comptabilité",
    enseignant: "Enseignant",
    parent: "Parent",
    eleve: "Élève",
    superadmin: "Super Admin",
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const allRoles: UserRole[] = ["superadmin", "directeur", "censeur", "secretaire", "comptable", "enseignant", "parent", "eleve"];
  const roleRoutes: Record<UserRole, string> = {
    directeur: "/directeur",
    censeur: "/censeur",
    secretaire: "/secretaire",
    comptable: "/comptable",
    enseignant: "/enseignant",
    parent: "/parent",
    eleve: "/eleve/me",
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
            <Link to="/help">
              <Button variant="ghost" size="sm">
                <HelpCircle className="w-4 h-4 mr-2" />
                Aide
              </Button>
            </Link>
            <ThemeToggle />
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
