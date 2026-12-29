from django.urls import path
from .views import (
    SubscriptionPlanListView, SubscriptionListView, SubscribePlanView
)

urlpatterns = [
    path('plans/', SubscriptionPlanListView.as_view(), name='subscription_plans'),
    path('', SubscriptionListView.as_view(), name='subscription_list'),
    path('subscribe/', SubscribePlanView.as_view(), name='subscribe_plan'),
]

