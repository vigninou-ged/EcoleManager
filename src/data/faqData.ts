import type { LucideIcon } from "lucide-react";
import { Building2, GraduationCap, Shield, Users } from "lucide-react";

export interface FaqQuestion {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface FaqCategory {
  category: string;
  categoryTitle: string;
  categoryIcon: LucideIcon;
  categoryDescription: string;
  questions: FaqQuestion[];
}

// Source of truth for the Help/FAQ page (and the admin feedback dashboard)
export const faqData: FaqCategory[] = [
  {
    category: "inscription",
    categoryTitle: "Inscription & Démarrage",
    categoryIcon: Building2,
    categoryDescription: "Comment créer l'espace de votre établissement",
    questions: [
      {
        id: "inscription-1",
        question: "Comment créer l'espace de mon école ?",
        answer:
          'Cliquez sur "Créer l\'espace de mon école" depuis l\'accueil. Vous devrez renseigner les informations de base de votre établissement : nom, adresse, téléphone et email. Un espace privé et sécurisé sera automatiquement créé.',
        keywords: ["créer", "espace", "école", "inscription", "compte", "établissement", "informations"],
      },
      {
        id: "inscription-2",
        question: "Combien de temps prend l'inscription ?",
        answer:
          "L'inscription complète prend environ 5-10 minutes. Vous devez remplir 4 étapes : informations de l'école, compte directeur, configuration initiale et validation finale.",
        keywords: ["temps", "inscription", "étapes", "durée", "minutes", "directeur", "validation"],
      },
      {
        id: "inscription-3",
        question: "Puis-je modifier les informations après inscription ?",
        answer:
          "Oui, toutes les informations peuvent être modifiées depuis les paramètres de l'école une fois connecté en tant que directeur.",
        keywords: ["modifier", "informations", "paramètres", "école", "directeur", "changer"],
      },
    ],
  },
  {
    category: "fonctionnalites",
    categoryTitle: "Fonctionnalités Principales",
    categoryIcon: GraduationCap,
    categoryDescription: "Découvrez ce que vous pouvez faire avec ÉcoleManager",
    questions: [
      {
        id: "fonc-1",
        question: "Quels modules sont inclus ?",
        answer:
          "ÉcoleManager inclut la gestion des élèves, enseignants, classes, emplois du temps, notes, absences, délibérations, paiements, messagerie et notifications automatiques aux parents.",
        keywords: [
          "modules",
          "élèves",
          "enseignants",
          "classes",
          "emplois du temps",
          "notes",
          "absences",
          "paiements",
          "messagerie",
          "notifications",
        ],
      },
      {
        id: "fonc-2",
        question: "Comment fonctionnent les bulletins de notes ?",
        answer:
          "Les bulletins sont générés automatiquement avec les notes saisies par les enseignants. Ils incluent moyennes, appréciations, absences et sont exportables en PDF.",
        keywords: ["bulletins", "notes", "enseignants", "moyennes", "appréciations", "PDF", "export"],
      },
      {
        id: "fonc-3",
        question: "Les parents reçoivent-ils des notifications ?",
        answer:
          "Oui, les parents reçoivent des notifications automatiques pour les nouvelles notes, absences, annonces et messages de l'établissement.",
        keywords: ["parents", "notifications", "notes", "absences", "annonces", "messages", "automatiques"],
      },
    ],
  },
  {
    category: "roles",
    categoryTitle: "Rôles et Permissions",
    categoryIcon: Users,
    categoryDescription: "Comprendre les différents niveaux d'accès",
    questions: [
      {
        id: "roles-1",
        question: "Quels sont les différents rôles ?",
        answer:
          "Les rôles disponibles sont : Directeur (accès complet), Censeur (pédagogie), Secrétaire (administration), Comptable (finances), Enseignant (sa classe), Parent (ses enfants).",
        keywords: [
          "rôles",
          "directeur",
          "censeur",
          "secrétaire",
          "comptable",
          "enseignant",
          "parent",
          "permissions",
          "accès",
        ],
      },
      {
        id: "roles-2",
        question: "Comment ajouter un nouvel utilisateur ?",
        answer:
          'Seuls le directeur et le secrétaire peuvent créer de nouveaux comptes utilisateurs. Allez dans la section appropriée (Enseignants, Parents) et cliquez sur "Ajouter".',
        keywords: ["ajouter", "utilisateur", "directeur", "secrétaire", "comptes", "enseignants", "parents"],
      },
      {
        id: "roles-3",
        question: "Peut-on modifier les permissions d'un rôle ?",
        answer:
          "Les permissions des rôles sont prédéfinies pour garantir la sécurité. Seul le directeur peut modifier le rôle d'un utilisateur existant.",
        keywords: ["modifier", "permissions", "rôles", "sécurité", "directeur", "utilisateur"],
      },
    ],
  },
  {
    category: "securite",
    categoryTitle: "Sécurité et Confidentialité",
    categoryIcon: Shield,
    categoryDescription: "Protection des données de votre établissement",
    questions: [
      {
        id: "sec-1",
        question: "Mes données sont-elles sécurisées ?",
        answer:
          "Oui, chaque école dispose d'un espace totalement isolé. Vos données sont chiffrées et hébergées sur des serveurs sécurisés. Aucune école ne peut accéder aux données d'une autre.",
        keywords: ["données", "sécurisées", "école", "isolé", "chiffrées", "serveurs", "hébergement"],
      },
      {
        id: "sec-2",
        question: "Que se passe-t-il en cas de panne ?",
        answer:
          "Notre infrastructure cloud garantit une haute disponibilité. Des sauvegardes automatiques sont effectuées quotidiennement et peuvent être restaurées en cas de besoin.",
        keywords: ["panne", "infrastructure", "cloud", "disponibilité", "sauvegardes", "restauration"],
      },
      {
        id: "sec-3",
        question: "Puis-je exporter mes données ?",
        answer:
          "Absolument. Vous pouvez exporter toutes vos données (élèves, notes, etc.) au format Excel ou CSV depuis le module Import/Export.",
        keywords: ["exporter", "données", "élèves", "notes", "Excel", "CSV", "import", "export"],
      },
    ],
  },
];
