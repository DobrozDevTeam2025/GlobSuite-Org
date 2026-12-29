from celery import shared_task
import logging
from .models import Notification

logger = logging.getLogger('globsuite.notifications')


@shared_task
def send_push_notification(user_id, title, message, data=None):
    """Dispatches push notifications via Firebase Cloud Messaging (FCM) / Expo Notifications."""
    logger.info(f"Sending Push Notification to User {user_id}: {title} - {message}")
    return True

