from django.urls import path
from .views import (
    PricingRuleListView, CommissionRuleListView, InvoiceListView,
    PaymentProcessView, CommissionStatementListView
)

urlpatterns = [
    path('pricing-rules/', PricingRuleListView.as_view(), name='pricing_rules'),
    path('commission-rules/', CommissionRuleListView.as_view(), name='commission_rules'),
    path('invoices/', InvoiceListView.as_view(), name='invoice_list_create'),
    path('payments/process/', PaymentProcessView.as_view(), name='payment_process'),
    path('commissions/', CommissionStatementListView.as_view(), name='commission_statements'),
]

