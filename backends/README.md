# Backend ÉcoleManager — Django REST API

## Démarrage rapide

```bash
cd backends

# Installer les dépendances
pip install -r requirements.txt

# Configurer la base de données PostgreSQL
export DB_NAME=ecolemanager
export DB_USER=postgres
export DB_PASSWORD=postgres
export SECRET_KEY='votre-clé-secrète'

# Appliquer les migrations
python manage.py migrate

# Créer un super-utilisateur
python manage.py createsuperuser

# Lancer le serveur
python manage.py runserver 8000
```

## Structure

```
backends/
├── manage.py                  # CLI Django
├── config/                    # Configuration projet
│   ├── settings.py            # Paramètres (DRF, JWT, CORS, DB)
│   ├── urls.py                # Routes racine
│   ├── wsgi.py / asgi.py      # Serveurs
├── apps/core/                 # Application principale
│   ├── models.py              # 18 modèles (multi-tenant)
│   ├── serializers.py         # Sérialiseurs DRF
│   ├── views.py               # ViewSets + Auth
│   ├── urls.py                # Routes API (router DRF)
│   ├── middleware.py           # TenantMiddleware (X-School-ID)
│   ├── admin.py               # Interface admin Django
│   └── migrations/
└── requirements.txt
```

## API Endpoints

Authentification : `/api/auth/token/`, `/api/auth/me/`, `/api/auth/register/`

CRUD automatique via le router DRF pour : `schools`, `students`, `teachers`, `classes`, `subjects`, `evaluations`, `absences`, `schedules`, `announcements`, `library`, `notifications`, `payments`, etc.

## Multi-Tenant

Toutes les requêtes sont filtrées par école via le header `X-School-ID`. Le `TenantMiddleware` intercepte ce header et le `TenantManager` filtre automatiquement les querysets.
