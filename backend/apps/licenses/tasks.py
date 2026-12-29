from celery import shared_task
from django.utils import timezone
from datetime import timedelta
import logging
from .models import License
from apps.notifications.models import Notification

logger = logging.getLogger('globsuite.celery')


@shared_task
def check_license_expiry():
    """
    Daily audit task checking expiring and expired licenses.
    Marks expired licenses and emits advance notifications.
    """
    now = timezone.now()
    seven_days = now + timedelta(days=7)

    # 1. Update licenses that have exceeded expiration and grace period
    expired_licenses = License.objects.filter(
        status='active',
        expires_at__lt=now
    )
    for lic in expired_licenses:
        if now > (lic.expires_at + timedelta(days=lic.grace_period_days)):
            lic.status = 'expired'
            lic.save(update_fields=['status', 'updated_at'])
            logger.info(f"License {lic.license_key} expired.")
        else:
            lic.status = 'grace_period'
            lic.save(update_fields=['status', 'updated_at'])

    # 2. Alert licenses expiring within 7 days
    expiring_soon = License.objects.filter(
        status='active',
        expires_at__gte=now,
        expires_at__lte=seven_days
    )
    for lic in expiring_soon:
        admin_user = lic.company.users.filter(is_company_admin=True).first()
        if admin_user:
            days_left = (lic.expires_at - now).days
            Notification.objects.get_or_create(
                user=admin_user,
                company=lic.company,
                notification_type='license_expiry',
                title=f"License Expiring in {days_left} Days",
                defaults={
                    'message': f"Your license {lic.license_key} for {lic.product.name} will expire on {lic.expires_at.strftime('%Y-%m-%d')}. Please renew promptly.",
                    'action_url': f"/portal/licenses/{lic.id}"
                }
            )

    return f"Processed {expired_licenses.count()} expired and {expiring_soon.count()} expiring licenses."

