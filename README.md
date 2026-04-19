# ÉcoleManager — Plateforme SaaS de Gestion Scolaire

Application web complète de gestion scolaire multi-établissements, conçue pour supporter 100 000+ écoles avec isolation des données par tenant.

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Frontend | React 18 + TypeScript + Vite 5 + Tailwind CSS 3 + shadcn/ui |
| Backend | Django 5 + Django REST Framework + SimpleJWT |
| Base de données | PostgreSQL 16 (multi-tenant par `school_id`) |
| Cache / Broker | Redis 7 |
| Temps réel | Django Channels + WebSocket (Daphne ASGI) |
| Tâches async | Celery 5 |
| Infra | Docker Compose (5 services) |

## Démarrage rapide

### Frontend

```bash
npm install
npm run dev
# → http://localhost:8080
```

### Backend

```bash
cd backends
cp .env.example .env  # Configurer les variables d'environnement
docker compose up --build
# → API REST : http://localhost:8000/api/
# → WebSocket : ws://localhost:8000/ws/messaging/?token=<jwt>
```

### Variables d'environnement

```env
# Frontend
VITE_API_BASE_URL=http://localhost:8000/api

# Backend
DATABASE_URL=postgres://user:pass@localhost:5432/ecolemanager
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=<django-secret-key>
```

## Rôles utilisateur (9 rôles)

| Rôle | Dashboard | Description |
|------|-----------|-------------|
| Super Admin | `/super-admin` | Vue multi-école, import/export global |
| Admin | `/dashboard` | Gestion complète d'un établissement |
| Directeur | `/director` | Pilotage, alertes, statistiques |
| Censeur | `/censeur` | Gestion pédagogique, affectations |
| Secrétaire | `/secretaire` | Gestion administrative |
| Enseignant | `/teacher` | Notes, absences, évaluations |
| Comptable | `/accountant` | Dashboard financier, paiements |
| Parent | `/parent` | Suivi multi-enfants |
| Élève | `/student/me` | Profil, notes, emploi du temps |

## Comptes démo

| Email | Mot de passe | Rôle |
|-------|-------------|------|
| `admin@ecole.fr` | `admin123` | admin |
| `leclerc@ecole.fr` | `teacher123` | teacher |
| `fatou@parent.fr` | `parent123` | parent |
| `aminata@ecole.fr` | `student123` | student |
| `comptable@ecole.fr` | `comptable123` | accountant |
| `directeur@ecole.fr` | `directeur123` | director |
| `superadmin@ecole.fr` | `super123` | superadmin |

## Modules (17)

1. Années scolaires (trimestre/semestre)
2. Niveaux & Classes
3. Emplois du temps (lundi→samedi, drag & drop, conflits)
4. Évaluations (interrogations + devoirs + upload docs)
5. Délibérations (moyennes pondérées, mentions)
6. Classements (par classe/niveau/trimestre)
7. Bulletins scolaires (PDF)
8. CRUD élèves, enseignants, matières, classes
9. Absences (+ notification auto parent)
10. Annonces (5 catégories, ciblage par rôle)
11. Statistiques avancées (8 graphiques Recharts)
12. Notifications (filtrage par user_id, polling 30s)
13. Messagerie interne (multi-participants, WebSocket, badges)
14. Paiements (KPI, reçus, impayés, defaulters, student-summary)
15. Import/Export CSV
16. Gestion multi-école (Super Admin)
17. Cartes scolaires (QR code, PDF)

## Documentation

- [`info.md`](info.md) — Présentation fonctionnelle
- [`architecture.md`](architecture.md) — Architecture technique détaillée
- [`DJANGO_API_GUIDE.md`](DJANGO_API_GUIDE.md) — Guide API backend Django
- [`backends/README.md`](backends/README.md) — Guide de déploiement backend

## Liens

*Mis à jour le 10/04/2026*
