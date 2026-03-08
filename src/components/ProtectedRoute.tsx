import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import type { UserRole } from "@/api/types";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    const defaultRoutes: Record<UserRole, string> = {
      directeur: "/directeur",
      censeur: "/censeur",
      secretaire: "/secretaire",
      comptable: "/comptable",
      enseignant: "/enseignant",
      parent: "/parent",
      eleve: "/eleve/me",
      superadmin: "/super-admin",
    };
    return <Navigate to={defaultRoutes[user.role] || "/directeur"} replace />;
  }

  return <>{children}</>;
}
