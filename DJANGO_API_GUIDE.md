# Guide Backend Django REST — ÉcoleManager

## Architecture Multi-Tenant pour 100K+ écoles

### Prérequis

```
Python 3.12+
Django 5.x
Django REST Framework 3.15+
PostgreSQL 16+
Redis 7+
Celery 5+
Django Channels + Daphne (ASGI)
```

### Variables d'environnement

```env
# Frontend
VITE_API_BASE_URL=http://localhost:8000/api

# Backend
DATABASE_URL=postgres://user:pass@localhost:5432/ecolemanager
REDIS_URL=redis://localhost:6379/0
SECRET_KEY=...
AWS_S3_BUCKET=ecolemanager-files
```

---

## 1️⃣ TenantModel (Base class)

```python
class TenantModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    school = models.ForeignKey(School, on_delete=models.CASCADE, db_index=True)
    objects = TenantManager()       # Filtre automatique par école
    all_objects = models.Manager()  # Sans filtre

    class Meta:
        abstract = True

class TenantManager(models.Manager):
    def get_queryset(self):
        from .middleware import get_current_school
        school = get_current_school()
        if school:
            return super().get_queryset().filter(school=school)
        return super().get_queryset()
```

---

## 2️⃣ Middleware Tenant

```python
_thread_local = threading.local()

def get_current_school():
    return getattr(_thread_local, 'school', None)

class TenantMiddleware:
    def __call__(self, request):
        if request.user.is_authenticated:
            school_id = request.headers.get('X-School-ID')
            if school_id:
                _thread_local.school = School.objects.get(id=school_id)
            else:
                role = request.user.roles.first()
                _thread_local.school = role.school if role else None
        response = self.get_response(request)
        _thread_local.school = None
        return response
```

---

## 3️⃣ Modèles Django (21 tables)

### École (Tenant)

```python
class School(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=20, unique=True, db_index=True)
    city = models.CharField(max_length=100, blank=True)
    type = models.CharField(choices=[('public', 'Public'), ('private', 'Privé')])
    academic_system = models.CharField(choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')])
    is_active = models.BooleanField(default=True)
```

### Utilisateurs & Rôles

```python
class UserRole(models.Model):
    ROLE_CHOICES = [
        ('admin', 'Admin'), ('teacher', 'Enseignant'), ('parent', 'Parent'),
        ('student', 'Élève'), ('accountant', 'Comptable'), ('director', 'Directeur'),
        ('censeur', 'Censeur'), ('secretaire', 'Secrétaire'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='roles')
    school = models.ForeignKey(School, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)

    class Meta:
        unique_together = ('user', 'school', 'role')
```

### Année scolaire

```python
class AcademicYear(TenantModel):
    label = models.CharField(max_length=20)  # "2025-2026"
    system_type = models.CharField(choices=[('trimester', 'Trimestre'), ('semester', 'Semestre')])
    is_active = models.BooleanField(default=False)
    archived = models.BooleanField(default=False)
```

### Niveaux & Classes

```python
class Level(TenantModel):
    name = models.CharField(max_length=50)
    order = models.IntegerField()

class Class(TenantModel):
    level = models.ForeignKey(Level, on_delete=models.CASCADE)
    name = models.CharField(max_length=50)
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE)
```

### Élèves & Enseignants

```python
class Student(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True)
    name = models.CharField(max_length=200)
    email = models.EmailField()
    current_class = models.ForeignKey(Class, on_delete=models.SET_NULL, null=True)
    parent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='children')

class Teacher(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=200)
    email = models.EmailField()

class TeacherAssignment(TenantModel):
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    subject = models.ForeignKey('Subject', on_delete=models.CASCADE)
```

### Matières & Évaluations

```python
class Subject(TenantModel):
    name = models.CharField(max_length=100)
    coefficient = models.DecimalField(max_digits=3, decimal_places=1, default=1)

class Evaluation(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    grade = models.DecimalField(max_digits=4, decimal_places=2)
    type = models.CharField(choices=[('interrogation', 'Interrogation'), ('devoir', 'Devoir')])
    term = models.IntegerField()
    date = models.DateField()

class EvaluationDocument(models.Model):
    evaluation = models.ForeignKey(Evaluation, on_delete=models.CASCADE)
    file_url = models.URLField()
    doc_type = models.CharField(choices=[('epreuve', 'Épreuve'), ('correction', 'Correction')])
```

### Emplois du temps (jours en français)

```python
class Schedule(TenantModel):
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE)
    teacher = models.ForeignKey(Teacher, on_delete=models.CASCADE)
    day = models.CharField(choices=[
        ('lundi', 'Lundi'), ('mardi', 'Mardi'), ('mercredi', 'Mercredi'),
        ('jeudi', 'Jeudi'), ('vendredi', 'Vendredi'), ('samedi', 'Samedi'),
    ])
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=50)
```

### Absences, Délibérations, Annonces

```python
class Absence(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    date = models.DateField()
    reason = models.CharField(max_length=200)

class Deliberation(TenantModel):
    class_obj = models.ForeignKey(Class, on_delete=models.CASCADE)
    term = models.IntegerField()
    validated = models.BooleanField(default=False)

class Announcement(TenantModel):
    title = models.CharField(max_length=200)
    content = models.TextField()
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    target_roles = models.JSONField(default=list)
```

### Notifications (filtrées par user_id)

```python
class Notification(TenantModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    message = models.CharField(max_length=500)
    type = models.CharField(choices=[
        ('grade', 'Note'), ('absence', 'Absence'),
        ('bulletin', 'Bulletin'), ('announcement', 'Annonce'),
    ])
    read = models.BooleanField(default=False)
```

### Paiements (avec defaulters & student-summary)

```python
class Payment(TenantModel):
    student = models.ForeignKey(Student, on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    type = models.CharField(choices=[('tuition', 'Scolarité'), ('fee', 'Frais'), ('other', 'Autre')])
    status = models.CharField(choices=[('pending', 'En attente'), ('paid', 'Payé'), ('overdue', 'En retard')])
    paid_at = models.DateTimeField(null=True)

class PaymentReceipt(models.Model):
    payment = models.OneToOneField(Payment, on_delete=models.CASCADE)
    receipt_number = models.CharField(max_length=50, unique=True)
```

### Messagerie (participant_ids en string/UUID)

```python
class Conversation(TenantModel):
    subject = models.CharField(max_length=200)

class ConversationParticipant(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    user_name = models.CharField(max_length=200)
    user_role = models.CharField(max_length=20)

class Message(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE)
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    sender_name = models.CharField(max_length=200)
    sender_role = models.CharField(max_length=20)
    content = models.TextField()
    read = models.BooleanField(default=False)
```

---

## 4️⃣ Endpoints API

### Authentification (JWT)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/token/` | Login → `{ access, refresh, user }` |
| POST | `/api/auth/token/refresh/` | Refresh token |
| POST | `/api/auth/token/blacklist/` | Logout (blacklist refresh) |
| GET | `/api/auth/me/` | Utilisateur courant + rôles |
| POST | `/api/auth/register/` | Inscription |
| POST | `/api/auth/password-reset/` | Reset password |
| POST | `/api/auth/password-reset/confirm/` | Confirmer reset |

### Écoles (Multi-tenant)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/schools/` | Écoles de l'utilisateur |
| POST | `/api/schools/` | Créer une école |
| GET | `/api/schools/{id}/` | Détail |
| PUT | `/api/schools/{id}/` | Modifier |

### CRUD standard (filtrés par school_id via X-School-ID)

| Ressource | Endpoint | Filtres |
|-----------|----------|---------|
| Années scolaires | `/api/academic-years/` | `is_active`, `archived` |
| Niveaux | `/api/levels/` | — |
| Classes | `/api/classes/` | `level`, `academic_year` |
| Élèves | `/api/students/` | `current_class`, `parent`, `search` |
| Enseignants | `/api/teachers/` | `search` |
| Affectations | `/api/teacher-assignments/` | `teacher`, `class_obj`, `subject` |
| Matières | `/api/subjects/` | — |
| Évaluations | `/api/evaluations/` | `student`, `subject`, `term`, `type` |
| Documents | `/api/evaluation-docs/` | `evaluation` |
| Absences | `/api/absences/` | `student`, `date` |
| Emplois du temps | `/api/schedules/` | `class_obj`, `teacher`, `day` |
| Délibérations | `/api/deliberations/` | `class_obj`, `term` |
| Annonces | `/api/announcements/` | — |
| Notifications | `/api/notifications/` | `read`, `type` (filtré par `user_id`) |
| Paiements | `/api/payments/` | `student`, `status`, `type` |
| Reçus | `/api/payment-receipts/` | `payment` |
| Rôles | `/api/roles/` | `user`, `role` |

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
| GET | `/api/students/{id}/average/` | Moyenne élève (filtre: `term`) |
| GET | `/api/statistics/dashboard/` | Stats globales école |
| GET | `/api/statistics/performance/` | Performance par classe/matière |
| GET | `/api/statistics/attendance/` | Taux d'absentéisme |
| POST | `/api/notifications/mark_all_read/` | Marquer tout comme lu |
| POST | `/api/payments/{id}/record_payment/` | Enregistrer paiement |
| GET | `/api/payments/defaulters/` | Liste des impayés |
| GET | `/api/payments/student_summary/{id}/` | Résumé paiements d'un élève |
| GET | `/api/payments/stats/` | Stats enrichies (collection_rate, by_type, by_class, monthly) |

---

## 5️⃣ Configuration Django

### settings.py

```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_THROTTLE_RATES': {
        'school_api': '1000/hour',
        'auth': '20/minute',
    },
}

MIDDLEWARE = [
    ...
    'apps.core.middleware.TenantMiddleware',
]
```

### CORS

```python
CORS_ALLOWED_ORIGINS = [
    "http://localhost:8080",
    "https://ecolemanager.com",
]
```

---

## 6️⃣ Tâches asynchrones (Celery)

| Tâche | Déclencheur | Description |
|-------|-------------|-------------|
| `send_grade_notification` | Signal `post_save` Evaluation | Notifie parent + élève |
| `send_absence_notification` | Signal `post_save` Absence | Notifie le parent |
| `send_announcement_notifications` | Signal `post_save` Announcement | Notifie par rôle |
| `check_overdue_payments` | Celery Beat (quotidien) | Détecte impayés |
| `generate_bulletin_pdf` | Appel explicite | Bulletin PDF (ReportLab) |

---

## 7️⃣ Alignements critiques Frontend/Backend

| Élément | Contrat |
|---------|---------|
| **Jours emploi du temps** | Français : `lundi`, `mardi`, `mercredi`, `jeudi`, `vendredi`, `samedi` |
| **Notifications** | Filtrées par `user` (pas `parent_id`) |
| **Messagerie participant_ids** | String (UUID ou ID converti) |
| **Paiements stats** | Inclut `collection_rate`, `by_type`, `by_class`, `monthly` |
| **Header tenant** | `X-School-ID` (UUID) |
| **Auth tokens** | Access (30min) + Refresh (7j) + Blacklist logout |

---

## 8️⃣ Scalabilité — Checklist

| ✅ | Technique |
|----|-----------|
| ✅ | Isolation multi-tenant par `school_id` + TenantMiddleware |
| ✅ | Index composés sur toutes les tables |
| ✅ | JWT avec refresh + blacklist |
| ✅ | Rate limiting par scope |
| ☐ | Partitionnement PostgreSQL par `school_id` (hash) |
| ☐ | PgBouncer en mode transaction |
| ☐ | Read replicas pour lecture |
| ☐ | CDN pour fichiers statiques |
| ☐ | Monitoring Prometheus + Grafana |
| ☐ | Sentry pour le tracking d'erreurs |

---

*Mis à jour le 10/04/2026 — Alignement complet frontend/backend (jours FR, notifications user_id, paiements defaulters/student-summary, messagerie UUID).*
