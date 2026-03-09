import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { GraduationCap, Mail, Lock, Eye, EyeOff, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import type { UserRole } from "@/api/types";
import { toast } from "sonner";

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

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const handleLoginSuccess = (loggedUser: { role: UserRole }) => {
    navigate(from || defaultRoutes[loggedUser.role] || "/directeur", { replace: true });
    toast.success("Connexion réussie");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    setIsSubmitting(true);
    try {
      await login(email, password);
      // After login, get user from authApi.getMe via context reload
      // We need to read from the token to get role for redirect
      const token = localStorage.getItem("access_token");
      if (token) {
        const userId = token.split("_")[2];
        const roleMap: Record<string, UserRole> = {
          u1: "directeur", u2: "censeur", u3: "secretaire", u4: "comptable",
          u5: "enseignant", u6: "parent", u7: "eleve", u8: "superadmin"
        };
        const role = roleMap[userId] || "directeur";
        navigate(from || defaultRoutes[role], { replace: true });
      }
      toast.success("Connexion réussie");
    } catch (err: any) {
      toast.error(err.message || "Erreur de connexion");
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickLogin = async (email: string, password: string) => {
    setEmail(email);
    setPassword(password);
    setIsSubmitting(true);
    try {
      await login(email, password);
      const token = localStorage.getItem("access_token");
      if (token) {
        const userId = token.split("_")[2];
        const roleMap: Record<string, UserRole> = {
          u1: "directeur", u2: "censeur", u3: "secretaire", u4: "comptable",
          u5: "enseignant", u6: "parent", u7: "eleve", u8: "superadmin"
        };
        const role = roleMap[userId] || "directeur";
        navigate(defaultRoutes[role], { replace: true });
      }
      toast.success("Connexion réussie");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Help Link - Top Right */}
      <div className="absolute top-4 right-4">
        <Link to="/help">
          <Button variant="ghost" size="sm">
            <HelpCircle className="w-4 h-4 mr-2" />
            Aide
          </Button>
        </Link>
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-bold text-2xl text-foreground">ÉcoleManager</span>
          </div>
          <p className="text-muted-foreground">Connectez-vous à votre espace</p>
        </div>

        <div className="glass-card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="email">Email</Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="votre@email.fr"
                  className="pl-9"
                  autoComplete="email"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9 pr-9"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </div>

        {/* Demo credentials */}
        <div className="glass-card p-6 mt-4">
          <p className="text-xs text-muted-foreground mb-3 font-medium">Accès rapide (démo) :</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("directeur@ecole.fr", "directeur123")}>
              Directeur
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("censeur@ecole.fr", "censeur123")}>
              Censeur
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("secretaire@ecole.fr", "secretaire123")}>
              Secrétaire
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("comptable@ecole.fr", "comptable123")}>
              Comptable
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("leclerc@ecole.fr", "teacher123")}>
              Enseignant
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("fatou@parent.fr", "parent123")}>
              Parent
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("aminata@ecole.fr", "student123")}>
              Élève
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => quickLogin("superadmin@ecole.fr", "super123")}>
              Super Admin
            </Button>
          </div>
        </div>

        {/* Footer Links */}
        <div className="text-center mt-6 space-y-2">
          <div className="flex justify-center gap-4 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary transition-colors">Accueil</Link>
            <span>•</span>
            <Link to="/register-school" className="hover:text-primary transition-colors">Inscription école</Link>
            <span>•</span>
            <Link to="/help" className="hover:text-primary transition-colors">Centre d'aide</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
