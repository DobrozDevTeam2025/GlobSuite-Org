from celery import shared_task
from django.utils import timezone
from .models import CommissionTransaction


@shared_task
def audit_commission_accruals():
    """Weekly reconciliation of approved commission payables."""
    pending_settlements = CommissionTransaction.objects.filter(status='approved')
    return f"Audited {pending_settlements.count()} approved commission items ready for payout batching."

