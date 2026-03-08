"""
Signaux Django — Déclenche les tâches Celery automatiquement
lors de la création de notes, absences et annonces.
"""
from django.db.models.signals import post_save
from django.dispatch import receiver


@receiver(post_save, sender='apps.core.Evaluation')
def on_evaluation_created(sender, instance, created, **kwargs):
    """Envoie une notification au parent quand une note est saisie."""
    if created:
        from .tasks import send_grade_notification
        send_grade_notification.delay(str(instance.id))


@receiver(post_save, sender='apps.core.Absence')
def on_absence_created(sender, instance, created, **kwargs):
    """Envoie une notification au parent quand une absence est enregistrée."""
    if created:
        from .tasks import send_absence_notification
        send_absence_notification.delay(str(instance.id))


@receiver(post_save, sender='apps.core.Announcement')
def on_announcement_created(sender, instance, created, **kwargs):
    """Notifie les utilisateurs ciblés quand une annonce est publiée."""
    if created:
        from .tasks import send_announcement_notifications
        send_announcement_notifications.delay(str(instance.id))
