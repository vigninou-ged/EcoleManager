import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  GraduationCap, BarChart3, Users, Shield, ArrowRight, BookOpen, Bell,
  Cloud, Lock, Building2, LayoutDashboard, CheckCircle2, Zap
} from "lucide-react";
import { motion } from "framer-motion";

const features = [
  { icon: Cloud, title: "Plateforme Cloud", desc: "Accédez à votre espace de gestion depuis n'importe où, à tout moment, sans installation." },
  { icon: Lock, title: "Accès Sécurisé", desc: "Chaque école dispose d'un espace isolé. Les données sont protégées et strictement séparées." },
  { icon: Building2, title: "Multi-Établissements", desc: "Plusieurs écoles sur une même plateforme, chacune avec son propre environnement privé." },
  { icon: Users, title: "Gestion Complète", desc: "Élèves, enseignants, classes, notes, absences et paiements — tout centralisé." },
  { icon: LayoutDashboard, title: "Tableau de Bord Intelligent", desc: "Statistiques en temps réel et vue d'ensemble de votre établissement." },
  { icon: Bell, title: "Notifications Parents", desc: "Alertes automatiques pour absences, nouvelles notes et annonces importantes." },
];

const steps = [
  { num: "01", title: "Inscription", desc: "Votre école crée son compte sur la plateforme en quelques minutes." },
  { num: "02", title: "Espace Dédié", desc: "Un espace privé et sécurisé est automatiquement créé pour votre établissement." },
  { num: "03", title: "Administration", desc: "Gérez toute votre école depuis un tableau de bord centralisé et intuitif." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.5 } }),
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-foreground">ÉcoleManager</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/help">
              <Button variant="ghost" size="sm">
                Aide
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline">
                Se connecter
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-20 lg:py-32 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Building2 className="w-4 h-4" />
            Solution SaaS Multi-Établissements
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold text-foreground tracking-tight max-w-4xl mx-auto leading-tight">
            La plateforme SaaS de gestion scolaire pour les établissements modernes
          </h1>
          <p className="text-lg text-muted-foreground mt-6 max-w-2xl mx-auto">
            Chaque école crée son espace privé et sécurisé. Gérez élèves, enseignants, notes, absences et paiements — le tout depuis une seule plateforme cloud.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10">
            <Link to="/register-school">
              <Button size="lg" className="w-full sm:w-auto">
                <Building2 className="w-4 h-4 mr-2" />
                Créer l'espace de mon école
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Se connecter à mon établissement
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Comment ça marche */}
      <section className="bg-muted/50 border-y border-border py-20">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
            <h2 className="text-3xl font-bold text-foreground">Comment ça marche ?</h2>
            <p className="text-muted-foreground mt-3 max-w-lg mx-auto">Trois étapes simples pour digitaliser la gestion de votre établissement.</p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((s, i) => (
              <motion.div key={s.num} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="text-center">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-primary font-bold text-lg">{s.num}</span>
                </div>
                <h3 className="font-semibold text-foreground text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Avantages */}
      <section className="container mx-auto px-4 py-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-14">
          <h2 className="text-3xl font-bold text-foreground">Pourquoi choisir ÉcoleManager ?</h2>
          <p className="text-muted-foreground mt-3 max-w-lg mx-auto">Une plateforme pensée pour les établissements qui veulent simplifier leur gestion quotidienne.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div key={f.title} custom={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="rounded-xl border border-border bg-card p-6 hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary/5 border-y border-border py-16">
        <div className="container mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              Prêt à digitaliser votre établissement ?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Rejoignez les écoles qui font confiance à ÉcoleManager pour gérer leur quotidien.
            </p>
            <Link to="/login">
              <Button size="lg">
                Commencer maintenant
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-semibold text-foreground mb-3">Navigation</h4>
              <div className="space-y-2 text-sm">
                <Link to="/" className="block text-muted-foreground hover:text-primary transition-colors">Accueil</Link>
                <Link to="/help" className="block text-muted-foreground hover:text-primary transition-colors">Aide</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Accès</h4>
              <div className="space-y-2 text-sm">
                <Link to="/login" className="block text-muted-foreground hover:text-primary transition-colors">Connexion</Link>
                <Link to="/register-school" className="block text-muted-foreground hover:text-primary transition-colors">Inscription</Link>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Plateforme</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>SaaS Multi-Écoles</div>
                <div>Hébergement Cloud</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-3">Support</h4>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>Centre d'aide</div>
                <div>Documentation</div>
              </div>
            </div>
          </div>
          <div className="text-center text-sm text-muted-foreground pt-8 border-t border-border">
            © 2026 ÉcoleManager — Plateforme SaaS de gestion scolaire multi-établissements
          </div>
        </div>
      </footer>
    </div>
  );
}
