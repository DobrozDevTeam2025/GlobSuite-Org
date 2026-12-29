from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import SubscriptionPlan, Subscription
from .serializers import SubscriptionPlanSerializer, SubscriptionSerializer
from apps.companies.models import Company


class SubscriptionPlanListView(generics.ListCreateAPIView):
    serializer_class = SubscriptionPlanSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        product_id = self.request.query_params.get('product_id')
        queryset = SubscriptionPlan.objects.filter(is_active=True)
        if product_id:
            queryset = queryset.filter(product_id=product_id)
        return queryset

    def perform_create(self, serializer):
        if not self.request.user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only GlobSuite administrators can configure subscription plans.")
        serializer.save()


class SubscriptionListView(generics.ListAPIView):
    serializer_class = SubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Subscription.objects.all().select_related('company', 'plan')
        if user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return Subscription.objects.filter(company_id__in=downstream_ids).select_related('company', 'plan')
        return Subscription.objects.none()


class SubscribePlanView(APIView):
    """
    Subscribes a company to a plan, calculating term dates based on billing cycle.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        company_id = request.data.get('company_id')
        plan_id = request.data.get('plan_id')

        company = get_object_or_404(Company, id=company_id)
        plan = get_object_or_404(SubscriptionPlan, id=plan_id)

        user = request.user
        if not user.is_platform_admin and user.company.id != company.id and company.id not in user.company.get_downstream_company_ids():
            return Response({'status': 'error', 'message': 'Unauthorized.'}, status=status.HTTP_403_FORBIDDEN)

        start_date = timezone.now()
        end_date = Subscription.calculate_end_date(start_date, plan.billing_cycle)

        subscription = Subscription.objects.create(
            company=company,
            plan=plan,
            start_date=start_date,
            end_date=end_date,
            status='active',
            auto_renew=True
        )

        return Response({
            'status': 'success',
            'message': f'Subscribed {company.name} to {plan.name}.',
            'subscription': SubscriptionSerializer(subscription).data
        }, status=status.HTTP_201_CREATED)

