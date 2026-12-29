from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ('id', 'uuid', 'title', 'message', 'notification_type', 'is_read', 'read_at', 'action_url', 'created_at')
        read_only_fields = ('id', 'uuid', 'created_at')

