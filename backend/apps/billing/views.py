import uuid
from decimal import Decimal
from django.utils import timezone
from datetime import timedelta
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import PricingRule, CommissionRule, Invoice, CommissionTransaction, Payment
from .serializers import (
    PricingRuleSerializer, CommissionRuleSerializer, InvoiceSerializer,
    CommissionTransactionSerializer, PaymentSerializer
)
from apps.companies.models import Company
from apps.products.models import Product


class PricingRuleListView(generics.ListCreateAPIView):
    serializer_class = PricingRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return PricingRule.objects.filter(is_active=True).select_related('product')

    def perform_create(self, serializer):
        if not self.request.user.is_platform_admin:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only GlobSuite administrators can configure wholesale pricing rules.")
        serializer.save()


class CommissionRuleListView(generics.ListCreateAPIView):
    serializer_class = CommissionRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return CommissionRule.objects.all().select_related('distributor', 'product')
        if user.company:
            return CommissionRule.objects.filter(distributor=user.company).select_related('distributor', 'product')
        return CommissionRule.objects.none()


class InvoiceListView(generics.ListCreateAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return Invoice.objects.all().select_related('company')
        if user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return Invoice.objects.filter(company_id__in=downstream_ids).select_related('company')
        return Invoice.objects.none()

    def perform_create(self, serializer):
        invoice_number = f"INV-{timezone.now().year}-{uuid.uuid4().hex[:6].upper()}"
        due_date = timezone.now().date() + timedelta(days=15)
        serializer.save(invoice_number=invoice_number, due_date=due_date)


class PaymentProcessView(APIView):
    """
    Simulates payment capture and settles distributor commission automatically.
    """
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        invoice_id = request.data.get('invoice_id')
        payment_method = request.data.get('payment_method', 'credit_card')
        invoice = get_object_or_404(Invoice, id=invoice_id)

        if invoice.status == 'paid':
            return Response({'status': 'error', 'message': 'Invoice is already paid.'}, status=status.HTTP_400_BAD_REQUEST)

        tx_ref = f"TX-{timezone.now().year}-{uuid.uuid4().hex[:8].upper()}"

        payment = Payment.objects.create(
            invoice=invoice,
            company=invoice.company,
            transaction_reference=tx_ref,
            gateway_name='Stripe Direct',
            amount=invoice.total_amount,
            currency=invoice.currency,
            payment_method=payment_method,
            status='successful',
            verified_at=timezone.now()
        )

        invoice.status = 'paid'
        invoice.paid_date = timezone.now().date()
        invoice.save(update_fields=['status', 'paid_date', 'updated_at'])

        # Calculate commission for parent distributor if applicable
        customer_company = invoice.company
        parent_distributor = customer_company.parent_company
        if parent_distributor and parent_distributor.company_type.can_distribute:
            commission_rate = Decimal('0.15') # 15% default margin
            comm_amount = (invoice.subtotal * commission_rate).quantize(Decimal('0.01'))

            CommissionTransaction.objects.create(
                distributor=parent_distributor,
                source_company=customer_company,
                invoice=invoice,
                amount=comm_amount,
                currency=invoice.currency,
                status='approved',
                settled_at=timezone.now()
            )

        return Response({
            'status': 'success',
            'message': f'Payment {tx_ref} of {invoice.total_amount} {invoice.currency} processed successfully.',
            'payment': PaymentSerializer(payment).data
        })


class CommissionStatementListView(generics.ListAPIView):
    serializer_class = CommissionTransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return CommissionTransaction.objects.all().select_related('distributor', 'source_company', 'invoice')
        if user.company:
            return CommissionTransaction.objects.filter(distributor=user.company).select_related('distributor', 'source_company', 'invoice')
        return CommissionTransaction.objects.none()

