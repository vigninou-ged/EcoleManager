"""
Tâches Celery — ÉcoleManager
Notifications automatiques (notes, absences) et génération de bulletins PDF.
"""
import io
import uuid
import logging
from datetime import datetime
from celery import shared_task
from django.contrib.auth.models import User
from django.db.models import Avg, Count, F, Q
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)


# ─── Notification : Nouvelle note ────────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_grade_notification(self, evaluation_id: str):
    """
    Notifie le parent quand une note est saisie pour son enfant.
    Crée une notification in-app et envoie un email.
    """
    from .models import Evaluation, Notification

    try:
        evaluation = Evaluation.all_objects.select_related(
            'student', 'subject', 'student__parent', 'school'
        ).get(id=evaluation_id)
    except Evaluation.DoesNotExist:
        logger.warning(f"Evaluation {evaluation_id} introuvable")
        return

    student = evaluation.student
    parent = student.parent

    message = (
        f"Nouvelle note pour {student.name} en {evaluation.subject.name} : "
        f"{evaluation.grade}/20 ({evaluation.get_type_display()}, Trimestre {evaluation.term})"
    )

    # Notification in-app pour le parent
    if parent:
        Notification.all_objects.create(
            school=evaluation.school,
            user=parent,
            title="Nouvelle note",
            message=message,
            type="grade",
            link=f"/student/{student.id}",
        )

        # Email au parent
        _send_email_safe(
            parent.email,
            f"Nouvelle note — {student.name}",
            message,
        )

    # Notification in-app pour l'élève (si compte actif)
    if student.user:
        Notification.all_objects.create(
            school=evaluation.school,
            user=student.user,
            title="Nouvelle note",
            message=f"Vous avez reçu {evaluation.grade}/20 en {evaluation.subject.name}",
            type="grade",
            link=f"/student/{student.id}",
        )

    logger.info(f"Notification note envoyée — {student.name} ({evaluation.subject.name}: {evaluation.grade})")
    return {"status": "ok", "student": student.name, "grade": float(evaluation.grade)}


# ─── Notification : Nouvelle absence ─────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_absence_notification(self, absence_id: str):
    """
    Notifie le parent quand une absence est enregistrée.
    """
    from .models import Absence, Notification

    try:
        absence = Absence.all_objects.select_related(
            'student', 'student__parent', 'school'
        ).get(id=absence_id)
    except Absence.DoesNotExist:
        logger.warning(f"Absence {absence_id} introuvable")
        return

    student = absence.student
    parent = student.parent
    reason = absence.reason or "Non précisé"

    message = (
        f"Absence enregistrée pour {student.name} le {absence.date.strftime('%d/%m/%Y')}. "
        f"Motif : {reason}"
    )

    if parent:
        Notification.all_objects.create(
            school=absence.school,
            user=parent,
            title="Absence signalée",
            message=message,
            type="absence",
            link=f"/student/{student.id}",
        )

        _send_email_safe(
            parent.email,
            f"Absence — {student.name}",
            message,
        )

    logger.info(f"Notification absence envoyée — {student.name} ({absence.date})")
    return {"status": "ok", "student": student.name, "date": str(absence.date)}


# ─── Notification : Paiement en retard ───────────────────────

@shared_task
def check_overdue_payments():
    """
    Tâche périodique — Vérifie les paiements en retard et notifie les parents.
    À planifier via Celery Beat (quotidien).
    """
    from .models import Payment, Notification

    today = timezone.now().date()
    overdue = Payment.all_objects.filter(
        status__in=['pending', 'partial'],
        due_date__lt=today,
    ).select_related('student', 'student__parent', 'school')

    count = 0
    for payment in overdue:
        if payment.status != 'overdue':
            payment.status = 'overdue'
            payment.save(update_fields=['status'])

        parent = payment.student.parent
        if parent:
            # Éviter les doublons de notification (1 par paiement par jour)
            exists = Notification.all_objects.filter(
                user=parent,
                type='payment',
                link=f"/payments",
                created_at__date=today,
            ).exists()
            if not exists:
                Notification.all_objects.create(
                    school=payment.school,
                    user=parent,
                    title="Paiement en retard",
                    message=f"Le paiement « {payment.label} » de {payment.amount} FCFA pour {payment.student.name} est en retard.",
                    type="payment",
                    link="/payments",
                )
                count += 1

    logger.info(f"Paiements en retard vérifiés : {overdue.count()} trouvés, {count} notifications envoyées")
    return {"overdue_count": overdue.count(), "notifications_sent": count}


# ─── Génération de bulletin PDF ──────────────────────────────

@shared_task(bind=True, max_retries=2, default_retry_delay=120)
def generate_bulletin_pdf(self, student_id: str, term: int):
    """
    Génère le bulletin scolaire PDF d'un élève pour un trimestre donné.
    Retourne le contenu base64 du PDF (à stocker sur S3 en production).
    """
    from .models import Student, Evaluation, Subject, Notification
    import base64

    try:
        student = Student.all_objects.select_related(
            'current_class', 'current_class__level', 'school'
        ).get(id=student_id)
    except Student.DoesNotExist:
        logger.warning(f"Étudiant {student_id} introuvable")
        return

    school = student.school
    class_obj = student.current_class
    if not class_obj:
        return {"error": "Élève sans classe"}

    # Récupérer toutes les évaluations du trimestre
    evaluations = Evaluation.all_objects.filter(
        school=school,
        student=student,
        term=term,
    ).select_related('subject')

    # Calculer les moyennes par matière
    subjects_data = {}
    for ev in evaluations:
        sid = str(ev.subject.id)
        if sid not in subjects_data:
            subjects_data[sid] = {
                'name': ev.subject.name,
                'coefficient': float(ev.subject.coefficient),
                'interrogations': [],
                'devoirs': [],
            }
        if ev.type == 'interrogation':
            subjects_data[sid]['interrogations'].append(float(ev.grade))
        else:
            subjects_data[sid]['devoirs'].append(float(ev.grade))

    bulletin_rows = []
    total_weighted = 0
    total_coeff = 0

    for sid, data in subjects_data.items():
        avg_interro = sum(data['interrogations']) / len(data['interrogations']) if data['interrogations'] else 0
        avg_devoir = sum(data['devoirs']) / len(data['devoirs']) if data['devoirs'] else 0
        # Moyenne matière = (interro + devoir) / 2
        avg_subject = (avg_interro + avg_devoir) / 2 if (data['interrogations'] or data['devoirs']) else 0

        bulletin_rows.append({
            'subject': data['name'],
            'coefficient': data['coefficient'],
            'avg_interrogation': round(avg_interro, 2),
            'avg_devoir': round(avg_devoir, 2),
            'avg_subject': round(avg_subject, 2),
        })
        total_weighted += avg_subject * data['coefficient']
        total_coeff += data['coefficient']

    moyenne_generale = round(total_weighted / total_coeff, 2) if total_coeff > 0 else 0

    # Classement dans la classe
    classmates = Student.all_objects.filter(school=school, current_class=class_obj)
    rankings = []
    for mate in classmates:
        mate_evals = Evaluation.all_objects.filter(school=school, student=mate, term=term)
        mate_avg = _compute_general_average(mate_evals)
        rankings.append({'student_id': str(mate.id), 'average': mate_avg})

    rankings.sort(key=lambda x: x['average'], reverse=True)
    rank = next((i + 1 for i, r in enumerate(rankings) if r['student_id'] == str(student.id)), 0)
    total_students = len(rankings)

    # Déterminer le statut
    if moyenne_generale >= 10:
        status_label = "ADMIS"
    elif moyenne_generale >= 8:
        status_label = "AJOURNÉ"
    else:
        status_label = "REFUSÉ"

    # Générer le PDF
    pdf_bytes = _build_bulletin_pdf(
        school_name=school.name,
        student_name=student.name,
        class_name=class_obj.name,
        term=term,
        rows=bulletin_rows,
        moyenne=moyenne_generale,
        rank=rank,
        total=total_students,
        status=status_label,
    )

    pdf_b64 = base64.b64encode(pdf_bytes).decode('utf-8')

    # Notifier le parent
    if student.parent:
        Notification.all_objects.create(
            school=school,
            user=student.parent,
            title="Bulletin disponible",
            message=f"Le bulletin du Trimestre {term} de {student.name} est disponible.",
            type="bulletin",
            link=f"/report/{student.id}",
        )

    logger.info(f"Bulletin PDF généré — {student.name} T{term} (moy: {moyenne_generale})")
    return {
        "student": student.name,
        "term": term,
        "moyenne": moyenne_generale,
        "rank": rank,
        "total_students": total_students,
        "status": status_label,
        "pdf_size_bytes": len(pdf_bytes),
    }


# ─── Notification : Annonce publiée ──────────────────────────

@shared_task
def send_announcement_notifications(announcement_id: str):
    """
    Notifie tous les utilisateurs ciblés quand une annonce est publiée.
    """
    from .models import Announcement, Notification, UserRole

    try:
        announcement = Announcement.all_objects.select_related('school', 'author').get(id=announcement_id)
    except Announcement.DoesNotExist:
        return

    target_roles = announcement.target_roles or []
    if not target_roles:
        return

    # Trouver tous les utilisateurs ciblés dans cette école
    user_roles = UserRole.objects.filter(
        school=announcement.school,
        role__in=target_roles,
    ).select_related('user')

    count = 0
    for ur in user_roles:
        if ur.user == announcement.author:
            continue
        Notification.all_objects.create(
            school=announcement.school,
            user=ur.user,
            title=f"Annonce : {announcement.title}",
            message=announcement.content[:200],
            type="announcement",
            link="/announcements",
        )
        count += 1

    logger.info(f"Annonce '{announcement.title}' — {count} notifications envoyées")
    return {"announcement": announcement.title, "notifications_sent": count}


# ─── Helpers ─────────────────────────────────────────────────

def _compute_general_average(evaluations) -> float:
    """Calcule la moyenne générale pondérée à partir des évaluations."""
    subjects = {}
    for ev in evaluations.select_related('subject'):
        sid = str(ev.subject.id)
        if sid not in subjects:
            subjects[sid] = {'coeff': float(ev.subject.coefficient), 'grades': []}
        subjects[sid]['grades'].append(float(ev.grade))

    total_weighted = 0
    total_coeff = 0
    for data in subjects.values():
        avg = sum(data['grades']) / len(data['grades'])
        total_weighted += avg * data['coeff']
        total_coeff += data['coeff']

    return round(total_weighted / total_coeff, 2) if total_coeff > 0 else 0


def _build_bulletin_pdf(school_name, student_name, class_name, term, rows, moyenne, rank, total, status) -> bytes:
    """
    Construit un bulletin PDF en mémoire avec ReportLab.
    Retourne les bytes du fichier PDF.
    """
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.units import cm
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
    except ImportError:
        # Fallback: retourner un PDF minimal si reportlab n'est pas installé
        logger.warning("reportlab non installé — génération PDF simplifiée")
        return _build_simple_pdf(school_name, student_name, class_name, term, rows, moyenne, rank, total, status)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=1.5 * cm, bottomMargin=1.5 * cm)
    styles = getSampleStyleSheet()
    elements = []

    # En-tête
    elements.append(Paragraph(f"<b>{school_name}</b>", styles['Title']))
    elements.append(Paragraph(f"Bulletin Scolaire — Trimestre {term}", styles['Heading2']))
    elements.append(Spacer(1, 0.5 * cm))
    elements.append(Paragraph(f"<b>Élève :</b> {student_name}", styles['Normal']))
    elements.append(Paragraph(f"<b>Classe :</b> {class_name}", styles['Normal']))
    elements.append(Spacer(1, 0.8 * cm))

    # Tableau des notes
    table_data = [['Matière', 'Coeff.', 'Moy. Interro', 'Moy. Devoir', 'Moy. Matière']]
    for row in rows:
        table_data.append([
            row['subject'],
            str(row['coefficient']),
            f"{row['avg_interrogation']}/20",
            f"{row['avg_devoir']}/20",
            f"{row['avg_subject']}/20",
        ])

    t = Table(table_data, colWidths=[6 * cm, 2 * cm, 3 * cm, 3 * cm, 3 * cm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4F46E5')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5FF')]),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 1 * cm))

    # Résumé
    elements.append(Paragraph(f"<b>Moyenne Générale :</b> {moyenne}/20", styles['Heading3']))
    elements.append(Paragraph(f"<b>Classement :</b> {rank}e sur {total} élèves", styles['Normal']))
    elements.append(Paragraph(f"<b>Décision :</b> {status}", styles['Normal']))
    elements.append(Spacer(1, 1.5 * cm))
    elements.append(Paragraph(
        f"Document généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')}",
        styles['Normal']
    ))

    doc.build(elements)
    return buffer.getvalue()


def _build_simple_pdf(school_name, student_name, class_name, term, rows, moyenne, rank, total, status) -> bytes:
    """Fallback PDF sans reportlab — texte brut encodé comme pseudo-PDF."""
    lines = [
        f"BULLETIN SCOLAIRE — {school_name}",
        f"Trimestre {term}",
        f"Élève : {student_name} | Classe : {class_name}",
        "",
        "Matière | Coeff | Interro | Devoir | Moyenne",
        "-" * 50,
    ]
    for row in rows:
        lines.append(
            f"{row['subject']} | {row['coefficient']} | {row['avg_interrogation']} | "
            f"{row['avg_devoir']} | {row['avg_subject']}"
        )
    lines.extend([
        "",
        f"Moyenne Générale : {moyenne}/20",
        f"Classement : {rank}e / {total}",
        f"Décision : {status}",
        f"Généré le {datetime.now().strftime('%d/%m/%Y')}",
    ])
    return "\n".join(lines).encode('utf-8')


def _send_email_safe(to_email: str, subject: str, body: str):
    """Envoie un email sans lever d'exception en cas d'échec."""
    if not to_email:
        return
    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@ecolemanager.com'),
            recipient_list=[to_email],
            fail_silently=True,
        )
    except Exception as e:
        logger.error(f"Erreur envoi email à {to_email}: {e}")
