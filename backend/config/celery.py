import os
from celery import Celery
from celery.schedules import crontab

# Set default Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('globsuite')

# Using a string here means the worker doesn't have to serialize
# the configuration object to child processes.
app.config_from_object('django.conf:settings', namespace='CELERY')

# Load task modules from all registered Django apps.
app.autodiscover_tasks()

# Celery Beat Scheduled Tasks
app.conf.beat_schedule = {
    'check-license-expiry-daily': {
        'task': 'apps.licenses.tasks.check_license_expiry',
        'schedule': crontab(hour=0, minute=0),
    },
    'check-subscription-renewals-daily': {
        'task': 'apps.subscriptions.tasks.check_subscription_renewals',
        'schedule': crontab(hour=1, minute=0),
    },
    'audit-commission-accruals-weekly': {
        'task': 'apps.billing.tasks.audit_commission_accruals',
        'schedule': crontab(day_of_week='monday', hour=3, minute=0),
    },
}

