from celery import shared_task
from django.utils import timezone
from datetime import timedelta
from .models import Subscription
from apps.notifications.models import Notification


@shared_task
def check_subscription_renewals():
    now = timezone.now()
    renewal_window = now + timedelta(days=14)

    renewing_subscriptions = Subscription.objects.filter(
        status='active',
        end_date__gte=now,
        end_date__lte=renewal_window,
        auto_renew=True
    )

    for sub in renewing_subscriptions:
        admin_user = sub.company.users.filter(is_company_admin=True).first()
        if admin_user:
            Notification.objects.get_or_create(
                user=admin_user,
                company=sub.company,
                notification_type='info',
                title="Upcoming Subscription Auto-Renewal",
                defaults={
                    'message': f"Your subscription to {sub.plan.name} is scheduled for renewal on {sub.end_date.strftime('%Y-%m-%d')}.",
                    'action_url': f"/portal/billing/subscriptions"
                }
            )

    return f"Notified {renewing_subscriptions.count()} upcoming renewals."

