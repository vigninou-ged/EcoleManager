# ÉcoleManager — Architecture Technique

## 1️⃣ Vue d'ensemble

### Description

**ÉcoleManager** est une plateforme SaaS multi-établissements de gestion scolaire, conçue pour supporter **100 000+ écoles** avec isolation complète des données. Elle permet aux écoles de gérer élèves, enseignants, notes, absences, emplois du temps, paiements et communication parents.

### Stack technique

| Couche         | Technologie                                        |
|----------------|-----------------------------------------------------|
| **Frontend**   | React 18 + TypeScript + Vite 5                      |
| **UI**         | Tailwind CSS 3 + shadcn/ui (Radix primitives)       |
| **Routing**    | React Router DOM v6                                  |
| **State/Data** | TanStack React Query + état local (`useState`)       |
| **Graphiques** | Recharts                                             |
| **Animations** | Framer Motion                                        |
| **PDF**        | jsPDF + jspdf-autotable (frontend), ReportLab (backend) |
| **Toasts**     | Sonner                                               |
| **Formulaires**| React Hook Form + Zod                                |
| **Backend**    | Django 5 + Django REST Framework                     |
| **Auth**       | JWT (SimpleJWT)                                      |
| **DB**         | PostgreSQL 16 (partitionné par tenant)               |
| **Cache**      | Redis 7 (sessions, cache requêtes fréquentes)        |
| **Files**      | S3 / MinIO (épreuves, corrections, documents)        |
| **Queue**      | Celery 5 + Redis (notifications, emails, PDF)        |
| **Infra**      | Docker Compose (API + PostgreSQL + Redis + Celery)   |

---

## 2️⃣ Architecture globale

```
┌──────────────────────────────────────────────────────────────┐
│                     FRONTEND (React SPA)                      │
│  Pages (20+) → Hooks (React Query) → API Services             │
│  SchoolProvider → AuthProvider → ProtectedRoute               │
└─────────────────────┬────────────────────────────────────────┘
                      │ HTTPS / JWT + X-School-ID
┌─────────────────────▼────────────────────────────────────────┐
│                  BACKEND DJANGO REST                          │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ Auth JWT │  │ Tenant       │  │ 18 ViewSets CRUD       │  │
│  │ (login,  │  │ Middleware   │  │ + Auth views           │  │
│  │  refresh,│  │ (X-School-ID)│  │ + Stats endpoints      │  │
│  │  me)     │  │              │  │                        │  │
│  └────┬─────┘  └──────┬───────┘  └───────────┬────────────┘  │
│       │               │                      │               │
│  ┌────▼───────────────▼──────────────────────▼────────────┐  │
│  │              PostgreSQL 16 (multi-tenant)               │  │
│  │    18 tables métier + school_id + index composés        │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌──────────┐  ┌─────────────────┐  ┌──────────────────────┐ │
│  │ Redis 7  │  │ Celery Workers  │  │ S3 / MinIO           │ │
│  │ (cache + │  │ (5 tâches auto) │  │ (épreuves, bulletins)│ │
│  │  broker) │  │ + Beat (cron)   │  │                      │ │
│  └──────────┘  └─────────────────┘  └──────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

---

## 3️⃣ Architecture Multi-Tenant (100K+ écoles)

### Stratégie d'isolation

**Approche : Shared Database, Shared Schema avec `school_id`**

Chaque table métier porte une colonne `school_id` (UUID, indexé). Un `TenantMiddleware` Django injecte le `school_id` depuis le header HTTP `X-School-ID`. Un `TenantManager` filtre automatiquement tous les querysets.

```python
class TenantMiddleware:
    def __call__(self, request):
        school_id = request.headers.get('X-School-ID')
        _thread_local.school = School.objects.get(id=school_id)
        response = self.get_response(request)
        _thread_local.school = None
        return response

class TenantManager(models.Manager):
    def get_queryset(self):
        school = get_current_school()
        return super().get_queryset().filter(school=school)
```

### Frontend — SchoolProvider

Le `SchoolContext` fournit un sélecteur d'école visible dans le header. Le choix est persisté dans `localStorage` et l'`ApiClient` injecte automatiquement `X-School-ID` dans chaque requête.

### Scalabilité PostgreSQL

| Technique | Détail |
|-----------|--------|
| **Partitionnement** | Tables partitionnées par `school_id` (hash, 256 partitions) |
| **Index composés** | `(school_id, id)`, `(school_id, class_id)`, etc. |
| **Connection pooling** | PgBouncer (transaction mode, 1000+ connexions) |
| **Read replicas** | Réplicas en lecture pour dashboards et statistiques |

### Hiérarchie des entités

```
Platform (SaaS)
  └── School (tenant)
        ├── AcademicYear
        ├── Level → Class → Student[], Teacher[] (assignments), Schedule[]
        ├── Subject (matières + coefficients)
        ├── Evaluation → EvaluationDocument
        ├── Absence
        ├── Deliberation
        ├── Payment → PaymentReceipt
        ├── Announcement
        ├── LibraryResource
        ├── Notification
        └── UserRole (admin, teacher, parent, student, accountant, director, superadmin)
```

---

## 4️⃣ Structure des dossiers

### Frontend

```
src/
├── api/
│   ├── client.ts                # ApiClient (JWT + X-School-ID + refresh)
│   ├── types.ts                 # Interfaces TypeScript
│   ├── authApi.ts               # Auth (login, logout, refresh, register)
│   ├── studentsApi.ts           # CRUD étudiants
│   ├── gradesApi.ts             # CRUD notes
│   ├── subjectsApi.ts           # CRUD matières
│   ├── teachersApi.ts           # CRUD enseignants
│   ├── attendanceApi.ts         # CRUD absences
│   ├── evaluationsApi.ts        # Interrogations & devoirs
│   ├── evaluationDocsApi.ts     # Upload épreuves/corrections
│   ├── deliberationsApi.ts      # Délibérations & bulletins
│   ├── academicYearsApi.ts      # Années scolaires
│   ├── levelsApi.ts             # Niveaux & classes
│   ├── schedulesApi.ts          # Emplois du temps
│   ├── announcementsApi.ts      # Annonces
│   ├── libraryApi.ts            # Bibliothèque
│   ├── globalNotificationsApi.ts # Notifications
│   ├── paymentsApi.ts           # Paiements scolaires
│   └── index.ts                 # Barrel export
├── components/
│   ├── ui/                      # shadcn/ui (40+ composants)
│   ├── DashboardLayout.tsx      # Layout sidebar + navigation par rôle (7 rôles)
│   ├── ProtectedRoute.tsx       # Guard de route avec vérification rôle
│   ├── SchoolSelector.tsx       # Sélecteur d'école (multi-tenant)
│   ├── StatCard.tsx             # Carte statistique réutilisable
│   └── NavLink.tsx              # Wrapper NavLink
├── contexts/
│   ├── AuthContext.tsx           # Provider auth (JWT, user, rôles)
│   └── SchoolContext.tsx         # Provider école (tenant, sélecteur)
├── pages/
│   ├── Landing.tsx              # Page d'accueil publique
│   ├── Login.tsx                # Connexion (7 accès rapide démo)
│   ├── AdminDashboard.tsx       # Dashboard admin
│   ├── TeacherDashboard.tsx     # Dashboard enseignant
│   ├── ParentDashboard.tsx      # Dashboard parent (multi-enfants + graphiques)
│   ├── AccountantDashboard.tsx  # Dashboard comptable (KPI financiers)
│   ├── DirectorDashboard.tsx    # Dashboard directeur (pilotage + alertes)
│   ├── SuperAdminDashboard.tsx  # Dashboard super-admin (vue multi-école)
│   ├── ImportExport.tsx         # Import/Export CSV (élèves, notes, paiements)
│   ├── StudentProfile.tsx       # Profil élève détaillé
│   ├── Students.tsx             # Gestion élèves (CRUD)
│   ├── Teachers.tsx             # Gestion enseignants
│   ├── Classes.tsx              # Gestion classes
│   ├── Subjects.tsx             # Gestion matières
│   ├── Grades.tsx               # Gestion notes
│   ├── Attendance.tsx           # Gestion absences
│   ├── EvaluationsPage.tsx      # Interrogations & devoirs + upload docs
│   ├── Deliberation.tsx         # Conseil de classe & validation
│   ├── Rankings.tsx             # Classements par classe/niveau
│   ├── ReportCard.tsx           # Bulletin scolaire + export PDF
│   ├── AcademicYears.tsx        # Gestion années scolaires
│   ├── LevelsClasses.tsx        # Hiérarchie niveaux → classes
│   ├── Schedule.tsx             # Emplois du temps hebdomadaires
│   ├── Announcements.tsx        # Annonces (catégorisées + ciblage rôle)
│   ├── Library.tsx              # Bibliothèque de ressources
│   ├── Statistics.tsx           # Statistiques avancées (8 graphiques)
│   ├── NotificationCenter.tsx   # Centre de notifications
│   ├── Payments.tsx             # Gestion paiements (KPI + CRUD)
│   └── NotFound.tsx             # Page 404
├── hooks/
│   ├── useApi.ts                # Hooks React Query pour toutes les API
│   └── useAcademicApi.ts        # Hooks académiques
├── lib/
│   ├── utils.ts                 # cn() (clsx + tailwind-merge)
│   └── academicEngine.ts        # Moteur de calcul (moyennes, classements)
├── data/
│   ├── mockData.ts              # Données fictives (fallback dev)
│   └── academicMockData.ts      # Mock académiques avancées
├── App.tsx                      # Routes principales (30+ routes)
├── index.css                    # Design tokens CSS (HSL)
└── main.tsx                     # Point d'entrée
```

### Backend

```
backends/
├── manage.py
├── Dockerfile                   # Image Python 3.12 slim
├── docker-compose.yml           # 5 services (API, DB, Redis, Celery, Beat)
├── requirements.txt             # 11 dépendances
├── config/
│   ├── __init__.py              # Import celery_app
│   ├── settings.py              # DRF, JWT, CORS, DB, Celery, Redis
│   ├── urls.py                  # Routes racine → apps.core.urls
│   ├── celery.py                # Configuration Celery
│   ├── wsgi.py
│   └── asgi.py
└── apps/core/
    ├── models.py                # 18 modèles (TenantModel base class)
    ├── serializers.py           # 20 sérialiseurs DRF
    ├── views.py                 # 18 ViewSets + 4 auth views + stats
    ├── urls.py                  # Router DRF + endpoints auth/stats
    ├── middleware.py             # TenantMiddleware (X-School-ID)
    ├── signals.py               # Auto-trigger Celery sur create
    ├── tasks.py                 # 5 tâches Celery
    ├── admin.py                 # Interface admin Django
    ├── apps.py                  # AppConfig + signal ready()
    └── migrations/
```

---

## 5️⃣ Modules fonctionnels (15 modules)

| # | Module | Route | Description |
|---|--------|-------|-------------|
| 1 | Années scolaires | `/academic-years` | Création, activation, archivage, système trim/sem |
| 2 | Niveaux & Classes | `/levels-classes` | Hiérarchie Niveau → Classe → Élèves |
| 3 | Emplois du temps | `/schedule` | Grille hebdomadaire, filtres classe/enseignant |
| 4 | Évaluations | `/interrogations`, `/homeworks` | Notes + upload épreuves/corrections |
| 5 | Délibérations | `/deliberation` | Moyennes pondérées, statut ADMIS/AJOURNÉ/REFUSÉ |
| 6 | Classements | `/rankings` | Par classe/niveau/trimestre |
| 7 | Bulletins | `/report/:id` | PDF avec moyennes, rang, mention |
| 8 | Gestion CRUD | `/students`, `/teachers`, `/subjects`, `/classes` | CRUD complet + recherche |
| 9 | Absences | `/attendance` | Enregistrement + notification parent auto |
| 10 | Annonces | `/announcements` | 5 catégories + ciblage par rôle |
| 11 | Bibliothèque | `/library` | Ressources pédagogiques par matière |
| 12 | Statistiques | `/statistics` | 8 graphiques Recharts (performance, absentéisme) |
| 13 | Notifications | `/notifications` | Centre in-app, filtres type/lu, polling 30s |
| 14 | Paiements | `/payments` | Frais scolaires, paiements partiels, reçus, KPI |
| 15 | Import/Export CSV | `/import-export` | Élèves, notes, paiements avec validation |

---

## 6️⃣ Authentification & Rôles (7 rôles)

### Rôles implémentés

| Rôle | Route par défaut | Accès principaux |
|------|------------------|------------------|
| `superadmin` | `/super-admin` | Vue multi-école, import/export, paiements, stats, enseignants |
| `admin` | `/dashboard` | Gestion complète d'un établissement |
| `director` | `/director` | Pilotage, alertes, stats, délibérations, classements |
| `teacher` | `/teacher` | Notes, absences, évaluations, emploi du temps |
| `accountant` | `/accountant` | Dashboard financier, paiements, notifications |
| `parent` | `/parent` | Suivi multi-enfants, graphiques, annonces |
| `student` | `/student/me` | Profil, notes, emploi du temps, classement |

### Sécurité

- **Table séparée** : `UserRole(user, school, role)` — un utilisateur peut avoir des rôles différents dans différentes écoles
- **JWT** : Access (30min) + Refresh (7j) avec rotation et blacklist
- **ProtectedRoute** : Vérification rôle côté frontend + redirect automatique
- **TenantMiddleware** : Isolation données par école côté backend
- **CORS** : Origins configurables par variable d'environnement
- **Throttling** : 1000 req/h par école, 20 req/min pour l'auth

### Mock users (développement)

| Email | Mot de passe | Rôle |
|-------|-------------|------|
| `admin@ecole.fr` | `admin123` | admin |
| `leclerc@ecole.fr` | `teacher123` | teacher |
| `fatou@parent.fr` | `parent123` | parent |
| `aminata@ecole.fr` | `student123` | student |
| `comptable@ecole.fr` | `comptable123` | accountant |
| `directeur@ecole.fr` | `directeur123` | director |
| `superadmin@ecole.fr` | `super123` | superadmin |

---

## 7️⃣ Base de données (18 tables)

### Tables principales

| Table | Colonnes clés |
|-------|---------------|
| `schools` | id, name, code, city, type, academic_system, is_active |
| `users` | id, email, name, is_active (Django auth) |
| `user_roles` | id, user_id, school_id, role |
| `academic_years` | id, school_id, label, system_type, is_active, archived |
| `levels` | id, school_id, name, order |
| `classes` | id, school_id, level_id, name, academic_year_id |
| `students` | id, school_id, user_id, class_id, parent_id, name, email |
| `teachers` | id, school_id, user_id, name, email |
| `teacher_assignments` | id, teacher_id, class_id, subject_id |
| `subjects` | id, school_id, name, coefficient |
| `evaluations` | id, school_id, student_id, subject_id, grade, type, term, date |
| `evaluation_documents` | id, evaluation_id, file_url, doc_type, uploaded_by |
| `absences` | id, school_id, student_id, date, reason |
| `schedules` | id, school_id, class_id, subject_id, teacher_id, day, start, end, room |
| `deliberations` | id, school_id, class_id, term, validated, validated_at |
| `announcements` | id, school_id, title, content, author_id, target_roles[], category |
| `library_resources` | id, school_id, title, file_url, subject_id, uploaded_by |
| `notifications` | id, school_id, user_id, title, message, type, read, link |
| `payments` | id, school_id, student_id, type, label, amount, amount_paid, status, due_date |
| `payment_receipts` | id, payment_id, receipt_number, amount |

### Index critiques

```sql
CREATE INDEX idx_students_school ON students(school_id, current_class_id);
CREATE INDEX idx_evaluations_school ON evaluations(school_id, student_id, term);
CREATE INDEX idx_evaluations_type ON evaluations(school_id, subject_id, type);
CREATE INDEX idx_absences_school ON absences(school_id, student_id, date);
CREATE INDEX idx_schedules_school ON schedules(school_id, class_id, day);
CREATE INDEX idx_notifications_user ON notifications(school_id, user_id, read);
```

---

## 8️⃣ Tâches Celery (5 tâches)

| Tâche | Déclencheur | Description |
|-------|-------------|-------------|
| `send_grade_notification` | Signal `post_save` sur `Evaluation` | Notifie parent + élève (in-app + email) |
| `send_absence_notification` | Signal `post_save` sur `Absence` | Notifie le parent (in-app + email) |
| `send_announcement_notifications` | Signal `post_save` sur `Announcement` | Notifie les utilisateurs ciblés par rôle |
| `check_overdue_payments` | Celery Beat (quotidien) | Détecte impayés, met à jour statut, notifie parents |
| `generate_bulletin_pdf` | Appel explicite | Génère bulletin PDF (ReportLab), calcule moyennes et classement |

### Signaux Django

Les tâches `send_grade_notification`, `send_absence_notification` et `send_announcement_notifications` sont déclenchées automatiquement via `signals.py` → `post_save`.

---

## 9️⃣ API REST — Endpoints

### Authentification

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/token/` | Login → JWT (access + refresh + user) |
| POST | `/api/auth/token/refresh/` | Refresh token |
| POST | `/api/auth/token/blacklist/` | Logout (blacklist refresh) |
| GET | `/api/auth/me/` | Utilisateur courant + rôle |
| POST | `/api/auth/register/` | Inscription |

### CRUD (filtrés par `school_id` automatiquement)

| Ressource | Endpoint | Filtres |
|-----------|----------|---------|
| Écoles | `/api/schools/` | — |
| Rôles | `/api/roles/` | user, role |
| Années scolaires | `/api/academic-years/` | is_active, archived |
| Niveaux | `/api/levels/` | — |
| Classes | `/api/classes/` | level, academic_year |
| Élèves | `/api/students/` | current_class, parent, search |
| Enseignants | `/api/teachers/` | search |
| Affectations | `/api/teacher-assignments/` | teacher, class_obj, subject |
| Matières | `/api/subjects/` | — |
| Évaluations | `/api/evaluations/` | student, subject, term, type |
| Documents | `/api/evaluation-docs/` | evaluation |
| Absences | `/api/absences/` | student, date |
| Emplois du temps | `/api/schedules/` | class_obj, teacher, day |
| Délibérations | `/api/deliberations/` | class_obj, term |
| Annonces | `/api/announcements/` | — |
| Bibliothèque | `/api/library/` | subject |
| Notifications | `/api/notifications/` | read, type |
| Paiements | `/api/payments/` | student, status, type |
| Reçus | `/api/payment-receipts/` | payment |

### Endpoints spéciaux

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/students/{id}/average/` | Moyenne élève (filtre: term) |
| GET | `/api/statistics/dashboard/` | Stats globales école |
| POST | `/api/notifications/mark_all_read/` | Marquer tout comme lu |
| POST | `/api/payments/{id}/record_payment/` | Enregistrer paiement partiel/total |

---

## 🔟 Infrastructure Docker

### docker-compose.yml (5 services)

| Service | Image | Port | Description |
|---------|-------|------|-------------|
| `db` | postgres:16-alpine | 5432 | Base de données avec healthcheck |
| `redis` | redis:7-alpine | 6379 | Cache + broker Celery |
| `api` | Dockerfile custom | 8000 | Django + gunicorn (4 workers) |
| `celery` | Dockerfile custom | — | Worker Celery (2 concurrency) |
| `celery-beat` | Dockerfile custom | — | Planificateur tâches périodiques |

### Démarrage

```bash
cd backends
docker compose up --build
# API disponible sur http://localhost:8000/api/
```

---

## 1️⃣1️⃣ Performance & Scalabilité

| Métrique | Cible |
|----------|-------|
| Écoles simultanées | 100 000+ |
| Utilisateurs par école | 50 – 5 000 |
| Temps de réponse API (p95) | < 200ms |
| Uptime | 99.9% |

| Composant | Technique |
|-----------|-----------|
| **DB** | PostgreSQL partitionné + PgBouncer + read replicas |
| **Cache** | Redis pour sessions, dashboards, classements |
| **Async** | Celery 5 tâches (notifications, PDF, paiements) |
| **CDN** | CloudFront / Cloudflare pour frontend et fichiers |
| **API** | Rate limiting par école (1000/h) + auth (20/min) |
| **Monitoring** | Prometheus + Grafana, Sentry |

---

## 1️⃣2️⃣ Design System

### Tokens CSS (`index.css`)

- **Primary** : `221 83% 53%` (bleu)
- **Success** : `142 71% 45%` (vert)
- **Warning** : `38 92% 50%` (orange)
- **Destructive** : `0 84% 60%` (rouge)
- **Background** : `220 20% 97%` (gris très clair)

### Classes utilitaires

`.glass-card`, `.stat-card`, `.page-header`, `.page-subtitle`

### Composants shadcn/ui

40+ composants : Button, Input, Select, Dialog, Label, Textarea, Badge, Card, Table, Tabs, Tooltip, Toast, Progress, ScrollArea, DropdownMenu, Sheet, etc.

---

## 1️⃣3️⃣ Roadmap

### ✅ Implémenté (Lots 1–5 + Backend)

- Landing page, login avec 7 rôles
- 7 dashboards (admin, teacher, parent, student, accountant, director, super-admin)
- CRUD complet : élèves, enseignants, matières, classes
- Évaluations (interrogations + devoirs) avec upload documents
- Délibérations, classements, bulletins PDF
- Années scolaires, niveaux & classes, emplois du temps
- Annonces catégorisées avec ciblage par rôle
- Bibliothèque de ressources pédagogiques
- Statistiques avancées (8 graphiques Recharts)
- Centre de notifications (polling 30s, filtres, mark all read)
- Paiements scolaires (KPI, partiel/total, reçus)
- Import/Export CSV (élèves, notes, paiements) avec validation
- Vue super-admin multi-école (comparaisons, KPI globaux)
- Architecture multi-tenant (SchoolProvider + X-School-ID)
- Backend Django REST complet (18 modèles, 18 ViewSets)
- 5 tâches Celery (notifications auto, PDF bulletins, paiements en retard)
- Docker Compose (5 services)
- Authentification JWT avec protection routes + refresh auto

### 🔜 À implémenter

| Priorité | Module | Détail |
|----------|--------|--------|
| 🔴 Haute | Upload S3 | Presigned URLs pour épreuves/corrections |
| 🟡 Moyenne | Notifications temps réel | WebSocket / SSE |
| 🟡 Moyenne | Messagerie interne | Chat entre rôles |
| 🟡 Moyenne | Emploi du temps drag & drop | Interface visuelle avancée |
| 🟡 Moyenne | Intégration Stripe | Paiements en ligne |
| 🟢 Basse | WhatsApp API | Notifications parents |
| 🟢 Basse | PWA | Mode hors-ligne, installation mobile |
| 🟢 Basse | i18n | Support multilingue |

---

*Document mis à jour le 08/03/2026 — Architecture complète Lots 1–5 + Backend Django + Celery + Docker.*
