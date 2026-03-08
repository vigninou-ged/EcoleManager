import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, BarChart3, Users, Shield, ArrowRight, BookOpen, Bell } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  { icon: Users, title: "Gestion des élèves", desc: "Suivi complet des élèves, classes et inscriptions." },
  { icon: BarChart3, title: "Notes & Performance", desc: "Saisie des notes, moyennes et graphiques de performance." },
  { icon: Bell, title: "Notifications parents", desc: "Alertes automatiques pour absences et nouvelles notes." },
  { icon: BookOpen, title: "Bulletins scolaires", desc: "Génération de bulletins PDF avec moyennes par matière." },
  { icon: Shield, title: "Accès sécurisé", desc: "Rôles distincts : admin, enseignant, parent, élève." },
  
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5 } }),
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-foreground">ÉcoleManager</span>
          </div>
          <Link to="/login">
            <Button>
              Connexion
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-20 lg:py-32 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <GraduationCap className="w-4 h-4" />
            Plateforme de gestion scolaire
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold text-foreground tracking-tight max-w-3xl mx-auto leading-tight">
            Simplifiez la gestion de votre école
          </h1>
          <p className="text-lg text-muted-foreground mt-6 max-w-xl mx-auto">
            Gérez les élèves, suivez les notes, gérez les absences et informez les parents — tout en un seul endroit.
          </p>
          <div className="flex gap-4 justify-center mt-10">
            <Link to="/login">
              <Button size="lg">
                Accéder au dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="glass-card p-6"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © 2026 ÉcoleManager — Plateforme de gestion scolaire
        </div>
      </footer>
    </div>
  );
}
