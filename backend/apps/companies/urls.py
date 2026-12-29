from django.urls import path
from .views import (
    CompanyListView, CompanyDetailView, CompanyTypeListView,
    CompanyApproveView, CompanyRejectView, CompanySuspendView, CompanyActivateView,
    DistributionTreeView, PublicCompanySignupView
)

urlpatterns = [
    path('types/', CompanyTypeListView.as_view(), name='company_types'),
    path('signup/', PublicCompanySignupView.as_view(), name='company_signup'),
    path('tree/', DistributionTreeView.as_view(), name='distribution_tree'),
    path('', CompanyListView.as_view(), name='company_list_create'),
    path('<int:id>/', CompanyDetailView.as_view(), name='company_detail'),
    path('<int:id>/approve/', CompanyApproveView.as_view(), name='company_approve'),
    path('<int:id>/reject/', CompanyRejectView.as_view(), name='company_reject'),
    path('<int:id>/suspend/', CompanySuspendView.as_view(), name='company_suspend'),
    path('<int:id>/activate/', CompanyActivateView.as_view(), name='company_activate'),
]

