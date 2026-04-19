# ÉcoleManager — Architecture Technique

## 1️⃣ Vue d'ensemble

### Description

**ÉcoleManager** est une plateforme SaaS multi-établissements de gestion scolaire, conçue pour supporter **100 000+ écoles** avec isolation complète des données. Elle permet aux écoles de gérer élèves, enseignants, notes, absences, emplois du temps, paiements et communication parents.

### Stack technique

| Couche | Technologie |
|--------|-------------|
| **Frontend** | React 18 + TypeScript + Vite 5 |
| **UI** | Tailwind CSS 3 + shadcn/ui (Radix primitives) |
| **Routing** | React Router DOM v6 |
| **State/Data** | TanStack React Query v5 + état local (`useState`) |
| **Graphiques** | Recharts |
| **Animations** | Framer Motion |
| **PDF** | jsPDF + jspdf-autotable (frontend), ReportLab (backend) |
| **Toasts** | Sonner |
| **Formulaires** | React Hook Form + Zod |
| **Backend** | Django 5 + Django REST Framework |
| **Auth** | JWT (SimpleJWT) — access/refresh/blacklist |
| **Realtime** | Django Channels + WebSocket (ASGI/Daphne) |
| **DB** | PostgreSQL 16 (multi-tenant par `school_id`) |
| **Cache** | Redis 7 (sessions, cache, Channels layer, Celery broker) |
| **Files** | S3 / MinIO (épreuves, corrections, documents) |
| **Queue** | Celery 5 + Redis (notifications, emails, PDF) |
| **Infra** | Docker Compose (Daphne ASGI + PostgreSQL + Redis + Celery) |

---

## 2️⃣ Architecture globale

```
┌──────────────────────────────────────────────────────────────┐
│                     FRONTEND (React SPA)                      │
│  Pages (25+) → Hooks (React Query) → API Services             │
│  SchoolProvider → AuthProvider → ProtectedRoute               │
│  useRealtimeMessaging (WebSocket + fallback polling)          │
└─────────────────────┬──────────────┬─────────────────────────┘
                      │ HTTPS/JWT    │ WSS (WebSocket)
                      │ X-School-ID  │ ?token=<jwt>
┌─────────────────────▼──────────────▼─────────────────────────┐
│              BACKEND DJANGO (ASGI — Daphne)                   │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ Auth JWT │  │ Tenant       │  │ 19 ViewSets CRUD       │  │
│  │ (login,  │  │ Middleware   │  │ + Auth views           │  │
│  │  refresh,│  │ (X-School-ID)│  │ + Stats endpoints      │  │
│  │  logout  │  │              │  │ + Payment extras       │  │
│  │  blackl.)│  │              │  │ + Messaging ViewSet    │  │
│  └────┬─────┘  └──────┬───────┘  └───────────┬────────────┘  │
│       │               │                      │               │
│  ┌────▼───────────────▼──────────────────────▼────────────┐  │
│  │              PostgreSQL 16 (multi-tenant)               │  │
│  │    21 tables métier + school_id + index composés        │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌──────────┐  ┌─────────────────┐  ┌──────────────────────┐ │
│  │ Redis 7  │  │ Celery Workers  │  │ Django Channels      │ │
│  │ (cache + │  │ (5 tâches auto) │  │ (WebSocket consumer  │ │
│  │  broker +│  │ + Beat (cron)   │  │  + channel layer)    │ │
│  │  channels│  │                 │  │                      │ │
│  │  layer)  │  │                 │  │                      │ │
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
        ├── Notification
        ├── Conversation → ConversationParticipant[], Message[]
        └── UserRole (admin, teacher, parent, student, accountant, director, censeur, secretaire, superadmin)
```

---

## 4️⃣ Structure des dossiers

### Frontend

```
src/
├── api/
│   ├── client.ts                # ApiClient (JWT + X-School-ID + refresh + blacklist)
│   ├── types.ts                 # Interfaces TypeScript
│   ├── types/
│   │   ├── academic.ts          # Types académiques
│   │   └── messaging.ts         # Types messagerie
│   ├── authApi.ts               # Auth (login, logout avec blacklist, refresh, register)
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
│   ├── schedulesApi.ts          # Emplois du temps (jours FR : lundi→samedi)
│   ├── messagingApi.ts          # Messagerie (participant_ids: string[])
│   ├── announcementsApi.ts      # Annonces
│   ├── globalNotificationsApi.ts # Notifications (filtrage par user_id)
│   ├── notificationsApi.ts      # Notifications utilisateur
│   ├── paymentsApi.ts           # Paiements (+ defaulters, student-summary, stats enrichies)
│   └── index.ts                 # Barrel export
├── components/
│   ├── ui/                      # shadcn/ui (40+ composants)
│   ├── DashboardLayout.tsx      # Layout sidebar + navigation par rôle (9 rôles)
│   ├── ProtectedRoute.tsx       # Guard de route avec vérification rôle
│   ├── ErrorBoundary.tsx        # Boundary global pour erreurs React
│   ├── SchoolSelector.tsx       # Sélecteur d'école (multi-tenant)
│   ├── StatCard.tsx             # Carte statistique réutilisable
│   ├── ThemeToggle.tsx          # Toggle thème clair/sombre
│   ├── NavLink.tsx              # Wrapper NavLink
│   ├── censeur/                 # Composants censeur
│   ├── schedule/
│   │   ├── TimetableGrid.tsx    # Grille emploi du temps (drag & drop + conflits)
│   │   └── ScheduleCreateDialog.tsx
│   ├── messaging/
│   │   ├── ConversationList.tsx  # Liste conversations avec badges non-lus
│   │   ├── MessageThread.tsx     # Fil de messages avec auto-scroll
│   │   └── NewConversationDialog.tsx
│   ├── payments/
│   │   └── ParentPayments.tsx   # Vue paiements parent
│   ├── student-cards/           # Cartes scolaires + QR code
│   ├── student-profile/         # Composants profil élève détaillé
│   └── teacher/                 # Composants enseignant
├── contexts/
│   ├── AuthContext.tsx           # Provider auth (JWT, user, rôles, logout blacklist)
│   ├── SchoolContext.tsx         # Provider école (tenant, sélecteur)
│   └── TenantContext.tsx         # Provider tenant
├── pages/
│   ├── Landing.tsx              # Page d'accueil publique
│   ├── Login.tsx                # Connexion (9 accès rapide démo)
│   ├── ForgotPassword.tsx       # Mot de passe oublié
│   ├── ResetPassword.tsx        # Réinitialisation
│   ├── RegisterSchool.tsx       # Inscription école
│   ├── AdminDashboard.tsx       # Dashboard admin
│   ├── TeacherDashboard.tsx     # Dashboard enseignant
│   ├── ParentDashboard.tsx      # Dashboard parent
│   ├── AccountantDashboard.tsx  # Dashboard comptable
│   ├── DirectorDashboard.tsx    # Dashboard directeur
│   ├── SuperAdminDashboard.tsx  # Dashboard super-admin
│   ├── CenseurDashboard.tsx     # Dashboard censeur
│   ├── SecretaireDashboard.tsx  # Dashboard secrétaire
│   ├── Students.tsx             # Gestion élèves
│   ├── StudentProfile.tsx       # Profil élève détaillé
│   ├── StudentCards.tsx         # Cartes scolaires
│   ├── Teachers.tsx             # Gestion enseignants
│   ├── Classes.tsx              # Gestion classes
│   ├── Subjects.tsx             # Gestion matières
│   ├── Grades.tsx               # Gestion notes
│   ├── Attendance.tsx           # Gestion absences
│   ├── EvaluationsPage.tsx      # Interrogations & devoirs
│   ├── Deliberation.tsx         # Conseil de classe
│   ├── Rankings.tsx             # Classements
│   ├── ReportCard.tsx           # Bulletin PDF
│   ├── AcademicYears.tsx        # Années scolaires
│   ├── LevelsClasses.tsx        # Niveaux → classes
│   ├── Schedule.tsx             # Emploi du temps avancé
│   ├── Messaging.tsx            # Messagerie interne
│   ├── Announcements.tsx        # Annonces
│   ├── Statistics.tsx           # Statistiques avancées
│   ├── NotificationCenter.tsx   # Centre de notifications
│   ├── Payments.tsx             # Gestion paiements
│   ├── ImportExport.tsx         # Import/Export CSV
│   ├── SchoolSettings.tsx       # Paramètres école
│   ├── AuditLog.tsx             # Journal d'audit
│   ├── FeedbackAdmin.tsx        # Admin feedback
│   ├── Help.tsx                 # Aide / FAQ
│   └── NotFound.tsx             # Page 404
├── hooks/
│   ├── useApi.ts                # Hooks React Query pour toutes les API
│   ├── useAcademicApi.ts        # Hooks académiques
│   ├── useMessaging.ts          # Hooks messagerie
│   ├── useRealtimeMessaging.ts  # Hook WebSocket
│   └── useTenantData.ts         # Hook tenant
├── lib/
│   ├── utils.ts                 # cn() (clsx + tailwind-merge)
│   ├── jwt.ts                   # Utilitaires JWT (decode, expiry, validation)
│   ├── academicEngine.ts        # Moteur de calcul (moyennes, classements)
│   ├── auditLogger.ts           # Logger d'audit
│   ├── assignmentHistory.ts     # Historique affectations
│   ├── feedbackStorage.ts       # Stockage feedback
│   └── receiptPdf.ts            # Génération reçu PDF
├── data/
│   ├── mockData.ts              # Données fictives (fallback dev)
│   ├── academicMockData.ts      # Mock académiques
│   ├── studentCardsData.ts      # Mock cartes scolaires
│   ├── faqData.ts               # FAQ
│   └── tenantFixtures.ts        # Fixtures tenant
├── App.tsx                      # Routes principales (30+ routes)
├── index.css                    # Design tokens CSS (HSL)
└── main.tsx                     # Point d'entrée
```

### Backend

```
backends/
├── manage.py
├── Dockerfile                   # Image Python 3.12 slim
├── docker-compose.yml           # 5 services (Daphne ASGI, DB, Redis, Celery, Beat)
├── requirements.txt             # Dépendances Python
├── config/
│   ├── __init__.py              # Import celery_app
│   ├── settings.py              # DRF, JWT, CORS, DB, Celery, Redis, CHANNEL_LAYERS
│   ├── urls.py                  # Routes racine → apps.core.urls
│   ├── celery.py                # Configuration Celery
│   ├── wsgi.py
│   └── asgi.py                  # ProtocolTypeRouter (HTTP + WebSocket)
└── apps/core/
    ├── models.py                # 21 modèles (TenantModel + messagerie)
    ├── serializers.py           # Sérialiseurs DRF (+ messagerie + contacts)
    ├── views.py                 # ViewSets + auth + stats + paiements extras + messagerie
    ├── urls.py                  # Router DRF + endpoints auth/stats/messaging
    ├── permissions.py           # Permissions par rôle (IsDirecteur, IsCenseur, etc.)
    ├── services.py              # Services métier (moyennes, délibérations, classements)
    ├── middleware.py             # TenantMiddleware + JWTAuthMiddleware (WebSocket)
    ├── consumers.py             # MessagingConsumer (WebSocket)
    ├── routing.py               # WebSocket URL patterns
    ├── signals.py               # Auto-trigger Celery sur create
    ├── tasks.py                 # 5 tâches Celery
    ├── admin.py                 # Interface admin Django
    ├── apps.py                  # AppConfig
    └── migrations/
```

---

## 5️⃣ Modules fonctionnels (17 modules)

| # | Module | Route | Description |
|---|--------|-------|-------------|
| 1 | Années scolaires | `/academic-years` | Création, activation, archivage, système trim/sem |
| 2 | Niveaux & Classes | `/levels-classes` | Hiérarchie Niveau → Classe → Élèves |
| 3 | Emplois du temps | `/schedule` | Grille hebdomadaire lundi→samedi, filtres, drag & drop, conflits |
| 4 | Évaluations | `/interrogations`, `/homeworks` | Notes + upload épreuves/corrections |
| 5 | Délibérations | `/deliberation` | Moyennes pondérées, statut ADMIS/AJOURNÉ/REFUSÉ |
| 6 | Classements | `/rankings` | Par classe/niveau/trimestre |
| 7 | Bulletins | `/report/:id` | PDF avec moyennes, rang, mention |
| 8 | Gestion CRUD | `/students`, `/teachers`, `/subjects`, `/classes` | CRUD complet + recherche |
| 9 | Absences | `/attendance` | Enregistrement + notification parent auto |
| 10 | Annonces | `/announcements` | 5 catégories + ciblage par rôle |
| 11 | Statistiques | `/statistics` | 8 graphiques Recharts |
| 12 | Notifications | `/notifications` | Centre in-app, filtrage par user_id, polling 30s |
| 13 | Messagerie interne | `/messaging` | Multi-participants, WebSocket, badges non-lus |
| 14 | Paiements | `/payments` | KPI, reçus, impayés, defaulters, student-summary, stats enrichies |
| 15 | Import/Export CSV | `/import-export` | Élèves, notes, paiements avec validation |
| 16 | Gestion multi-école | `/super-admin` | Vue agrégée, comparaisons, KPI globaux |
| 17 | Cartes scolaires | `/student-cards` | QR code, photo, export PDF |

---

## 6️⃣ Authentification & Rôles (9 rôles)

### Rôles implémentés

| Rôle | Route par défaut | Accès principaux |
|------|------------------|------------------|
| `superadmin` | `/super-admin` | Vue multi-école, import/export, stats globales |
| `admin` | `/dashboard` | Gestion complète d'un établissement |
| `director` | `/director` | Pilotage, alertes, stats, délibérations |
| `censeur` | `/censeur` | Gestion pédagogique, affectations enseignants |
| `secretaire` | `/secretaire` | Gestion administrative, inscriptions |
| `teacher` | `/teacher` | Notes, absences, évaluations, emploi du temps |
| `accountant` | `/accountant` | Dashboard financier, paiements, reçus |
| `parent` | `/parent` | Suivi multi-enfants, graphiques, annonces |
| `student` | `/student/me` | Profil, notes, emploi du temps, classement |

### Sécurité

- **Table séparée** : `UserRole(user, school, role)` — un utilisateur peut avoir des rôles différents dans différentes écoles
- **JWT** : Access (30min) + Refresh (7j) avec rotation et blacklist sur logout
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

## 7️⃣ Base de données (21 tables)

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
| `schedules` | id, school_id, class_id, subject_id, teacher_id, day (FR), start, end, room |
| `deliberations` | id, school_id, class_id, term, validated, validated_at |
| `announcements` | id, school_id, title, content, author_id, target_roles[], category |
| `notifications` | id, school_id, user_id, title, message, type, read, link |
| `payments` | id, school_id, student_id, type, label, amount, amount_paid, status, due_date |
| `payment_receipts` | id, payment_id, receipt_number, amount |
| `conversations` | id, school_id, subject, created_at, updated_at |
| `conversation_participants` | id, conversation_id, user_id, user_name, user_role |
| `messages` | id, conversation_id, sender_id, sender_name, sender_role, content, read, created_at |

### Index critiques

```sql
CREATE INDEX idx_students_school ON students(school_id, current_class_id);
CREATE INDEX idx_evaluations_school ON evaluations(school_id, student_id, term);
CREATE INDEX idx_evaluations_type ON evaluations(school_id, subject_id, type);
CREATE INDEX idx_absences_school ON absences(school_id, student_id, date);
CREATE INDEX idx_schedules_school ON schedules(school_id, class_id, day);
CREATE INDEX idx_notifications_user ON notifications(school_id, user_id, read);
CREATE INDEX idx_messages_conv ON messages(conversation_id, created_at);
CREATE INDEX idx_conv_participants ON conversation_participants(conversation_id, user_id);
```

---

## 8️⃣ Tâches Celery (5 tâches)

| Tâche | Déclencheur | Description |
|-------|-------------|-------------|
| `send_grade_notification` | Signal `post_save` sur `Evaluation` | Notifie parent + élève |
| `send_absence_notification` | Signal `post_save` sur `Absence` | Notifie le parent |
| `send_announcement_notifications` | Signal `post_save` sur `Announcement` | Notifie par rôle |
| `check_overdue_payments` | Celery Beat (quotidien) | Détecte impayés, notifie parents |
| `generate_bulletin_pdf` | Appel explicite | Bulletin PDF (ReportLab) |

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

### CRUD (filtrés par `school_id` via `X-School-ID`)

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
| Emplois du temps | `/api/schedules/` | class_obj, teacher, day (FR) |
| Délibérations | `/api/deliberations/` | class_obj, term |
| Annonces | `/api/announcements/` | — |
| Notifications | `/api/notifications/` | read, type (filtré par user_id) |
| Paiements | `/api/payments/` | student, status, type |
| Reçus | `/api/payment-receipts/` | payment |

### Messagerie interne

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/messaging/conversations/` | Conversations de l'utilisateur |
| POST | `/api/messaging/conversations/` | Créer (participant_ids: string[], subject, initial_message) |
| GET | `/api/messaging/conversations/{id}/messages/` | Messages |
| POST | `/api/messaging/conversations/{id}/messages/` | Envoyer |
| POST | `/api/messaging/conversations/{id}/read/` | Marquer comme lu |
| GET | `/api/messaging/contacts/` | Contacts disponibles |

### Endpoints spéciaux

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/students/{id}/average/` | Moyenne élève (filtre: term) |
| GET | `/api/statistics/dashboard/` | Stats globales école |
| GET | `/api/statistics/performance/` | Performance par classe/matière |
| GET | `/api/statistics/attendance/` | Taux d'absentéisme |
| POST | `/api/notifications/mark_all_read/` | Marquer tout comme lu |
| POST | `/api/payments/{id}/record_payment/` | Enregistrer paiement |
| GET | `/api/payments/defaulters/` | Liste des élèves avec impayés |
| GET | `/api/payments/student_summary/{id}/` | Résumé paiements d'un élève |
| GET | `/api/payments/stats/` | Stats enrichies (collection_rate, by_type, by_class, monthly) |

---

## 🔟 Contrats d'interface Frontend/Backend

| Élément | Contrat aligné |
|---------|----------------|
| **Jours emploi du temps** | Français : `lundi`, `mardi`, `mercredi`, `jeudi`, `vendredi`, `samedi` |
| **Notifications** | Filtrées par `user` (pas `parent_id`) |
| **Messagerie participant_ids** | String (UUID ou ID converti en string) |
| **Paiements stats** | Inclut `collection_rate`, `paid_count`, `partial_count`, `pending_count`, `by_type`, `by_class`, `monthly` |
| **Header tenant** | `X-School-ID` (UUID) dans chaque requête |
| **Auth tokens** | Access (30min) + Refresh (7j) + Blacklist sur logout |

---

## 1️⃣1️⃣ Infrastructure Docker

### docker-compose.yml (5 services)

| Service | Image | Port | Description |
|---------|-------|------|-------------|
| `db` | postgres:16-alpine | 5432 | Base de données avec healthcheck |
| `redis` | redis:7-alpine | 6379 | Cache + broker Celery + Channels layer |
| `api` | Dockerfile custom | 8000 | Django + Daphne ASGI (HTTP + WebSocket) |
| `celery` | Dockerfile custom | — | Worker Celery (2 concurrency) |
| `celery-beat` | Dockerfile custom | — | Planificateur tâches périodiques |

### Démarrage

```bash
cd backends
docker compose up --build
# API REST : http://localhost:8000/api/
# WebSocket : ws://localhost:8000/ws/messaging/?token=<jwt>
```

---

## 1️⃣2️⃣ Performance & Scalabilité

| Métrique | Cible |
|----------|-------|
| Écoles simultanées | 100 000+ |
| Utilisateurs par école | 50 – 5 000 |
| Temps de réponse API (p95) | < 200ms |
| Uptime | 99.9% |

| Composant | Technique |
|-----------|-----------|
| **DB** | PostgreSQL partitionné + PgBouncer + read replicas |
| **Cache** | Redis pour sessions, dashboards, classements, channel layer |
| **Async** | Celery 5 tâches (notifications, PDF, paiements) |
| **Realtime** | Django Channels (WebSocket) + Redis channel layer |
| **CDN** | CloudFront / Cloudflare pour frontend et fichiers |
| **API** | Rate limiting par école (1000/h) + auth (20/min) |
| **Monitoring** | Prometheus + Grafana, Sentry |

---

## 1️⃣3️⃣ Design System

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

## 1️⃣4️⃣ Temps réel (WebSocket)

### Architecture

```
Frontend (useRealtimeMessaging)          Backend (Django Channels)
┌──────────────────────┐                ┌──────────────────────────┐
│ WebSocket client     │  WSS connect   │ Daphne ASGI Server       │
│ ?token=<jwt>         │ ─────────────► │ JWTAuthMiddleware        │
│                      │                │ → MessagingConsumer      │
│ Auto-reconnect       │  new_message   │   → group: user_{id}    │
│ (exp. backoff)       │ ◄───────────── │                          │
│                      │                │ REST POST /messages/     │
│ React Query cache    │  pong          │ → _broadcast_new_message │
│ invalidation         │ ◄───────────── │ → channel_layer.group_   │
│                      │                │   send() to participants │
│ Browser notifications│                │                          │
│ (Notification API)   │                │ Redis Channel Layer      │
│                      │  ping (30s)    │ (pub/sub entre workers)  │
│ Toast in-app         │ ──────────────►│                          │
└──────────────────────┘                └──────────────────────────┘
```

### Protocole WebSocket

| Direction | Type | Payload | Description |
|-----------|------|---------|-------------|
| Client → Server | `ping` | — | Heartbeat (toutes les 30s) |
| Client → Server | `mark_read` | `{conversation_id}` | Marquer messages comme lus |
| Server → Client | `connected` | `{user_id}` | Confirmation de connexion |
| Server → Client | `pong` | — | Réponse heartbeat |
| Server → Client | `new_message` | `{message: {...}}` | Nouveau message (broadcast) |
| Server → Client | `conversation_updated` | `{conversation: {...}}` | Conversation mise à jour |
| Server → Client | `read_confirmed` | `{conversation_id}` | Confirmation de lecture |

### Dégradation gracieuse

- **Avec backend WebSocket** : Connexion `wss://`, messages instantanés, notifications browser
- **Sans backend (mock)** : Fallback polling 10s via React Query `refetchInterval`
- **Indicateur visuel** : Icône Wifi (vert = connecté) / WifiOff (gris = polling)

---

## 1️⃣5️⃣ Roadmap

### ✅ Implémenté

- Landing page, login avec 9 rôles
- 9 dashboards (admin, teacher, parent, student, accountant, director, super-admin, censeur, secrétaire)
- CRUD complet : élèves, enseignants, matières, classes
- Évaluations avec upload documents
- Délibérations, classements, bulletins PDF
- Années scolaires, niveaux & classes
- Emplois du temps avancé (lundi→samedi, drag & drop, conflits)
- Annonces catégorisées avec ciblage par rôle
- Statistiques avancées (8 graphiques Recharts)
- Notifications (filtrage par user_id, polling 30s)
- Paiements (KPI, reçus, defaulters, student-summary, stats enrichies)
- Import/Export CSV avec validation
- Vue super-admin multi-école
- Cartes scolaires (QR code, PDF)
- Architecture multi-tenant (SchoolProvider + X-School-ID)
- Backend Django REST complet (21 modèles, ViewSets)
- Authentification JWT complète (login, refresh, logout blacklist)
- Messagerie interne (multi-participants, WebSocket, badges)
- 5 tâches Celery + signaux auto
- Docker Compose (5 services — Daphne ASGI)
- Alignement complet frontend/backend (jours FR, notifications user_id, paiements extras, messagerie UUID)

### 🔜 À implémenter

| Priorité | Module | Détail |
|----------|--------|--------|
| 🔴 Haute | Upload S3 | Presigned URLs pour épreuves/corrections |
| 🔴 Haute | Validation Zod | Formulaires notes, paiements, élèves |
| 🟡 Moyenne | Pagination frontend | Hook `usePagination` pour listes volumineuses |
| 🟡 Moyenne | Intégration Stripe | Paiements en ligne |
| 🟡 Moyenne | Tests unitaires | Django tests + Vitest frontend |
| 🟢 Basse | WhatsApp API | Notifications parents |
| 🟢 Basse | PWA | Mode hors-ligne, installation mobile |
| 🟢 Basse | i18n | Support multilingue |

---

*Document mis à jour le 10/04/2026 — Architecture complète avec alignements frontend/backend (jours FR, notifications user_id, paiements defaulters/student-summary/stats, messagerie UUID).*
