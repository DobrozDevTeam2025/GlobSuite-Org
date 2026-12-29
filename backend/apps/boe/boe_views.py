"""
GlobSuite Bill of Entry (BOE) Management System
DRF ViewSets, Workflow Actions, Secure File Downloads, Webhooks & Exports
"""
import base64
import uuid
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.boe.boe_adapters import BoeCustomsGatewayAdapter, BoePrivateStorageAdapter
from apps.boe.boe_models import (
    BoeAmendment,
    BoeApproval,
    BoeAssessment,
    BoeAuditCase,
    BoeAuditLog,
    BoeBrokerAssignment,
    BoeChecklistItem,
    BoeChecklistTemplate,
    BoeComment,
    BoeContainer,
    BoeCustomsQuery,
    BoeDeclaration,
    BoeDeclarationShipment,
    BoeDeclarationVersion,
    BoeDelivery,
    BoeDocument,
    BoeDocumentVersion,
    BoeExamination,
    BoeExchangeRate,
    BoeFilingEvent,
    BoeImportFile,
    BoeIntegrationConfig,
    BoeIntegrationEvent,
    BoeItemLine,
    BoeJurisdiction,
    BoeParty,
    BoePayment,
    BoeRefundClaim,
    BoeReleaseEvent,
    BoeReportJob,
    BoeRoleScope,
    BoeShipment,
    BoeSupportElevation,
    BoeTariffReference,
    BoeTask,
    BoeWorkflowDefinition,
)
from apps.boe.boe_permissions import BOE_PERMISSIONS, BOE_ROLE_MATRIX, BoeRbacService, BoeScopedPermission
from apps.boe.boe_serializers import (
    BoeAmendmentSerializer,
    BoeApprovalSerializer,
    BoeAssessmentSerializer,
    BoeAuditCaseSerializer,
    BoeAuditLogSerializer,
    BoeBrokerAssignmentSerializer,
    BoeChecklistItemSerializer,
    BoeChecklistTemplateSerializer,
    BoeCommentSerializer,
    BoeContainerSerializer,
    BoeCustomsQuerySerializer,
    BoeDeclarationSerializer,
    BoeDeclarationVersionSerializer,
    BoeDeliverySerializer,
    BoeDocumentSerializer,
    BoeDocumentVersionSerializer,
    BoeExaminationSerializer,
    BoeExchangeRateSerializer,
    BoeFilingEventSerializer,
    BoeImportFileSerializer,
    BoeIntegrationConfigSerializer,
    BoeIntegrationEventSerializer,
    BoeItemLineSerializer,
    BoeJurisdictionSerializer,
    BoePartySerializer,
    BoePaymentSerializer,
    BoeRefundClaimSerializer,
    BoeReleaseEventSerializer,
    BoeReportJobSerializer,
    BoeRoleScopeSerializer,
    BoeShipmentSerializer,
    BoeSupportElevationSerializer,
    BoeTariffReferenceSerializer,
    BoeTaskSerializer,
    BoeWorkflowDefinitionSerializer,
)
from apps.boe.boe_services import (
    BoeAmendmentRefundService,
    BoeAssessmentPaymentService,
    BoeAuditService,
    BoeBusinessError,
    BoeChecklistService,
    BoeDocumentService,
    BoeQueryExamService,
    BoeReleaseClosureService,
    BoeReportExportService,
    BoeValidationService,
    BoeWorkflowService,
)


def _client_ip(request):
    xff = request.META.get('HTTP_X_FORWARDED_FOR')
    if xff:
        return xff.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def _target_company(request):
    user = request.user
    elev_id = request.META.get('HTTP_X_BOE_ELEVATED_COMPANY')
    if user.is_platform_admin and elev_id:
        try:
            cid = int(elev_id)
            if BoeRbacService.get_active_elevation(user, cid):
                from apps.companies.models import Company
                return Company.objects.filter(id=cid).first()
        except ValueError:
            pass
    return getattr(user, 'company', None)


class BoeTenantScopedModelViewSet(viewsets.ModelViewSet):
    """Base ViewSet enforcing strict tenant isolation, safe company binding, and soft deletion."""
    permission_classes = [BoeScopedPermission]
    entity_kind = 'default'
    allow_global_templates = False

    def get_queryset(self):
        qs = super().get_queryset()
        if hasattr(qs.model, 'is_deleted'):
            qs = qs.filter(is_deleted=False)
        return BoeRbacService.scope_queryset(
            qs,
            self.request.user,
            entity_kind=self.entity_kind,
            allow_global_templates=self.allow_global_templates,
        )

    def perform_create(self, serializer):
        company = _target_company(self.request)
        if not company and not (self.allow_global_templates and self.request.user.is_platform_admin):
            raise BoeBusinessError("Authenticated user has no active tenant company scope.")
        instance = serializer.save(company=company)
        BoeAuditService.log(
            company=company,
            actor=self.request.user,
            action=f"{instance.__class__.__name__.upper()}_CREATED",
            entity_type=instance.__class__.__name__,
            entity_id=instance.id,
            ip_address=_client_ip(self.request),
        )

    def perform_destroy(self, instance):
        if hasattr(instance, 'soft_delete'):
            instance.soft_delete()
        else:
            instance.delete()
        BoeAuditService.log(
            company=getattr(instance, 'company', None),
            actor=self.request.user,
            action=f"{instance.__class__.__name__.upper()}_DELETED",
            entity_type=instance.__class__.__name__,
            entity_id=instance.id,
            ip_address=_client_ip(self.request),
        )

    def create(self, request, *args, **kwargs):
        try:
            return super().create(request, *args, **kwargs)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


# ==============================================================================
# 1. JURISDICTION, MASTER & REFERENCE DATA
# ==============================================================================

class BoeJurisdictionViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeJurisdiction.objects.all()
    serializer_class = BoeJurisdictionSerializer
    allow_global_templates = True
    allow_global_reference_read = True
    permission_map = {
        'GET': 'boe.view',
        'POST': 'reference_data.manage',
        'PUT': 'reference_data.manage',
        'PATCH': 'reference_data.manage',
        'DELETE': 'reference_data.manage',
        'approve': 'reference_data.manage',
    }

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        obj = self.get_object()
        obj.approval_status = 'APPROVED'
        obj.approved_by = request.user
        obj.approved_at = timezone.now()
        obj.save()
        return Response(BoeJurisdictionSerializer(obj).data)


class BoePartyViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeParty.objects.all()
    serializer_class = BoePartySerializer
    permission_map = {
        'GET': 'boe.view',
        'POST': 'reference_data.manage',
        'PUT': 'reference_data.manage',
        'PATCH': 'reference_data.manage',
        'DELETE': 'reference_data.manage',
        'screen': 'screening.review',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        party_type = self.request.query_params.get('party_type')
        if party_type:
            qs = qs.filter(party_type=party_type)
        return qs

    @action(detail=True, methods=['post'])
    def screen(self, request, pk=None):
        party = self.get_object()
        new_status = request.data.get('screening_status', 'CLEAR')
        source = request.data.get('screening_source', 'Sanctions & Restricted Party Watchlist')
        party.screening_status = new_status
        party.screening_source = source
        party.screened_at = timezone.now()
        party.save(update_fields=['screening_status', 'screening_source', 'screened_at', 'updated_at'])
        BoeAuditService.log(party.company, request.user, 'PARTY_SCREENED', 'BoeParty', party.id, after_data={'screening_status': new_status})
        return Response(BoePartySerializer(party).data)


class BoeTariffReferenceViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeTariffReference.objects.all()
    serializer_class = BoeTariffReferenceSerializer
    allow_global_templates = True
    allow_global_reference_read = True
    permission_map = {
        'GET': 'boe.view',
        'suggest': 'boe.view',
        'POST': 'reference_data.manage',
        'PUT': 'reference_data.manage',
        'PATCH': 'reference_data.manage',
        'DELETE': 'reference_data.manage',
        'approve': 'classification.review',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        q = self.request.query_params.get('search')
        country = self.request.query_params.get('country_code')
        if country:
            qs = qs.filter(country_code=country)
        if q:
            qs = qs.filter(Q(hs_code__icontains=q) | Q(description__icontains=q))
        return qs

    @action(detail=False, methods=['get'])
    def suggest(self, request):
        """Non-binding HS classification suggestion search requiring human confirmation."""
        desc = (request.query_params.get('description') or '').strip()
        country = (request.query_params.get('country_code') or '').strip()
        qs = self.get_queryset().filter(approval_status='APPROVED')
        if country:
            qs = qs.filter(country_code=country)
        if desc:
            terms = [t for t in desc.split() if len(t) > 2][:4]
            q_filter = Q()
            for t in terms:
                q_filter |= Q(description__icontains=t) | Q(hs_code__icontains=t)
            if terms:
                qs = qs.filter(q_filter)
        items = BoeTariffReferenceSerializer(qs[:10], many=True).data
        return Response({
            'is_non_binding_suggestion': True,
            'notice': 'Suggested classifications are non-binding aids. Qualified human confirmation is required.',
            'suggestions': items,
        })

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        ref = self.get_object()
        ref.approval_status = 'APPROVED'
        ref.approved_by = request.user
        ref.approved_at = timezone.now()
        ref.rationale = request.data.get('rationale', ref.rationale)
        ref.save()
        return Response(BoeTariffReferenceSerializer(ref).data)


class BoeExchangeRateViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeExchangeRate.objects.all()
    serializer_class = BoeExchangeRateSerializer
    allow_global_templates = True
    allow_global_reference_read = True
    permission_map = {'GET': 'boe.view', 'POST': 'reference_data.manage', 'PUT': 'reference_data.manage', 'PATCH': 'reference_data.manage'}


class BoeChecklistTemplateViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeChecklistTemplate.objects.all()
    serializer_class = BoeChecklistTemplateSerializer
    allow_global_templates = True
    allow_global_reference_read = True
    permission_map = {'GET': 'boe.view', 'POST': 'checklist.manage', 'PUT': 'checklist.manage', 'PATCH': 'checklist.manage', 'DELETE': 'checklist.manage'}


class BoeWorkflowDefinitionViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeWorkflowDefinition.objects.all()
    serializer_class = BoeWorkflowDefinitionSerializer
    allow_global_templates = True
    allow_global_reference_read = True
    permission_map = {'GET': 'boe.view', 'POST': 'template.manage', 'PUT': 'template.manage', 'PATCH': 'template.manage'}


# ==============================================================================
# 2. RBAC SCOPES & AUDITED SUPPORT ELEVATION
# ==============================================================================

class BoeRoleScopeViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeRoleScope.objects.select_related('user', 'customer_party').all()
    serializer_class = BoeRoleScopeSerializer
    permission_map = {
        'GET': 'boe.view',
        'my_access': None,
        'catalogue': None,
        'POST': 'role.assign',
        'PUT': 'role.assign',
        'PATCH': 'role.assign',
        'DELETE': 'role.assign',
    }

    @action(detail=False, methods=['get'])
    def my_access(self, request):
        company = _target_company(request)
        cid = company.id if company else None
        return Response({
            'user_id': request.user.id,
            'username': request.user.username,
            'company_id': cid,
            'roles': BoeRbacService.get_effective_roles(request.user, cid),
            'permissions': sorted(BoeRbacService.get_effective_permissions(request.user, cid)),
            'elevated': bool(request.user.is_platform_admin and cid and BoeRbacService.get_active_elevation(request.user, cid)),
        })

    @action(detail=False, methods=['get'])
    def catalogue(self, request):
        return Response({
            'roles': [{'code': code, 'label': label, 'permissions': BOE_ROLE_MATRIX.get(code, [])} for code, label in BoeRoleScope.BOE_ROLE_CHOICES],
            'permissions': BOE_PERMISSIONS,
        })


class BoeSupportElevationViewSet(viewsets.ModelViewSet):
    queryset = BoeSupportElevation.objects.select_related('support_user', 'target_company').all()
    serializer_class = BoeSupportElevationSerializer
    permission_classes = [BoeScopedPermission]
    required_permission = 'audit.view'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return self.queryset.filter(is_deleted=False)
        if user.company_id:
            return self.queryset.filter(target_company_id=user.company_id, is_deleted=False)
        return self.queryset.none()

    def perform_create(self, serializer):
        elev = serializer.save(authorized_by=self.request.user)
        BoeAuditService.log(
            company=elev.target_company,
            actor=self.request.user,
            action='SUPPORT_ELEVATION_GRANTED',
            entity_type='BoeSupportElevation',
            entity_id=elev.id,
            after_data={'support_user_id': elev.support_user_id, 'reason_code': elev.reason_code, 'expires_at': str(elev.expires_at)},
        )

    @action(detail=True, methods=['post'])
    def revoke(self, request, pk=None):
        elev = self.get_object()
        elev.is_active = False
        elev.revoked_at = timezone.now()
        elev.save()
        BoeAuditService.log(elev.target_company, request.user, 'SUPPORT_ELEVATION_REVOKED', 'BoeSupportElevation', elev.id)
        return Response(BoeSupportElevationSerializer(elev).data)


# ==============================================================================
# 3. IMPORT FILES, SHIPMENTS & CONTAINERS
# ==============================================================================

class BoeImportFileViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeImportFile.objects.select_related('jurisdiction', 'importer', 'supplier', 'broker').prefetch_related('shipments').all()
    serializer_class = BoeImportFileSerializer
    entity_kind = 'import_file'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'boe.create',
        'PUT': 'boe.edit_draft',
        'PATCH': 'boe.edit_draft',
        'DELETE': 'boe.archive',
        'advance_status': 'boe.edit_draft',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        wf = self.request.query_params.get('workflow_status')
        search = self.request.query_params.get('search')
        if wf and wf != 'ALL':
            qs = qs.filter(workflow_status=wf)
        if search:
            qs = qs.filter(Q(import_ref__icontains=search) | Q(booking_ref__icontains=search) | Q(purchase_order_ref__icontains=search))
        return qs

    @action(detail=True, methods=['post'])
    def advance_status(self, request, pk=None):
        imp = self.get_object()
        new_status = request.data.get('workflow_status')
        valid_codes = [c[0] for c in BoeImportFile.WORKFLOW_STATUS_CHOICES]
        if new_status not in valid_codes:
            return Response({'detail': 'Invalid import file workflow status.'}, status=status.HTTP_400_BAD_REQUEST)
        before = {'workflow_status': imp.workflow_status}
        imp.workflow_status = new_status
        if new_status == 'PRE_ALERT_RECEIVED' and not imp.pre_alert_received_at:
            imp.pre_alert_received_at = timezone.now()
        if new_status == 'ARRIVAL_CONFIRMED' and not imp.arrival_confirmed_at:
            imp.arrival_confirmed_at = timezone.now()
        imp.save()
        BoeAuditService.log(imp.company, request.user, 'IMPORT_FILE_STATUS_CHANGED', 'BoeImportFile', imp.id, before, {'workflow_status': new_status})
        return Response(BoeImportFileSerializer(imp).data)


class BoeShipmentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeShipment.objects.select_related('import_file', 'carrier_party').prefetch_related('containers').all()
    serializer_class = BoeShipmentSerializer
    permission_map = {'GET': 'boe.view', 'POST': 'boe.create', 'PUT': 'boe.edit_draft', 'PATCH': 'boe.edit_draft'}


class BoeContainerViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeContainer.objects.select_related('shipment').all()
    serializer_class = BoeContainerSerializer
    permission_map = {'GET': 'boe.view', 'POST': 'boe.create', 'PUT': 'boe.edit_draft', 'PATCH': 'boe.edit_draft'}


# ==============================================================================
# 4. BOE DECLARATIONS, ITEM LINES, VERSIONS & WORKFLOW ACTIONS
# ==============================================================================

class BoeDeclarationViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeDeclaration.objects.select_related(
        'jurisdiction', 'import_file', 'importer_party', 'broker_party', 'supplier_party'
    ).prefetch_related('item_lines', 'checklist_items').all()
    serializer_class = BoeDeclarationSerializer
    entity_kind = 'declaration'
    permission_map = {
        'GET': 'boe.view',
        'dashboard_metrics': 'boe.view',
        'register_export': 'report.view',
        'versions': 'boe.view',
        'POST': 'boe.create',
        'PUT': 'boe.edit_draft',
        'PATCH': 'boe.edit_draft',
        'DELETE': 'boe.archive',
        'validate_boe': 'declaration.validate',
        'sync_checklist': 'declaration.prepare',
        'submit_approval': 'boe.submit_review',
        'decide_approval': 'boe.approve',
        'assign_broker': 'boe.submit_review',
        'submit_gateway': 'declaration.submit',
        'calculate_estimate': 'duty.view',
        'record_official_assessment': 'customs.assessment.record',
        'reconcile_payments': 'duty.verify',
        'record_release': 'customs.release.confirm',
        'close_boe': 'boe.close',
        'link_shipment': 'declaration.prepare',
    }

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get('internal_status') and p.get('internal_status') != 'ALL':
            qs = qs.filter(internal_status=p['internal_status'])
        if p.get('official_customs_status') and p.get('official_customs_status') != 'ALL':
            qs = qs.filter(official_customs_status=p['official_customs_status'])
        if p.get('customs_office_code'):
            qs = qs.filter(customs_office_code=p['customs_office_code'])
        if p.get('country_code'):
            qs = qs.filter(jurisdiction__country_code=p['country_code'])
        if p.get('search'):
            s = p['search']
            qs = qs.filter(
                Q(internal_boe_number__icontains=s) |
                Q(official_boe_number__icontains=s) |
                Q(invoice_number__icontains=s) |
                Q(bl_awb_number__icontains=s) |
                Q(importer_party__legal_name__icontains=s)
            )
        return qs

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        BoeAuditService.log(instance.company, request.user, 'BOE_VIEWED', 'BoeDeclaration', instance.id, ip_address=_client_ip(request))
        return Response(self.get_serializer(instance).data)

    def perform_create(self, serializer):
        company = _target_company(self.request)
        if not company:
            raise BoeBusinessError("No tenant company associated with user.")
        imp_file = serializer.validated_data.get('import_file')
        if imp_file and imp_file.company_id != company.id:
            raise BoeBusinessError("Cross-tenant import file reference denied.")
        jurisdiction = serializer.validated_data.get('jurisdiction')
        decl_name = serializer.validated_data.get('declaration_name') or (jurisdiction.declaration_term if jurisdiction else 'Bill of Entry')
        instance = serializer.save(company=company, prepared_by=self.request.user, declaration_name=decl_name)
        BoeChecklistService.evaluate_and_sync_checklist(instance)
        BoeAuditService.log(company, self.request.user, 'BOE_CREATED', 'BoeDeclaration', instance.id, ip_address=_client_ip(self.request))

    @action(detail=False, methods=['get'])
    def dashboard_metrics(self, request):
        decls = self.get_queryset()
        company = _target_company(request)
        if not company:
            return Response({'open_boes': 0, 'total_declared_value': '0.00'})

        queries_qs = BoeRbacService.scope_queryset(BoeCustomsQuery.objects.filter(is_deleted=False), request.user, 'child_of_declaration')
        exams_qs = BoeRbacService.scope_queryset(BoeExamination.objects.filter(is_deleted=False), request.user, 'child_of_declaration')
        assess_qs = BoeRbacService.scope_queryset(BoeAssessment.objects.filter(is_deleted=False), request.user, 'child_of_declaration')
        payments_qs = BoeRbacService.scope_queryset(BoePayment.objects.filter(is_deleted=False), request.user, 'child_of_declaration')
        docs_qs = BoeRbacService.scope_queryset(BoeDocument.objects.filter(is_deleted=False), request.user, 'document')
        audit_cases_qs = BoeRbacService.scope_queryset(BoeAuditCase.objects.filter(is_deleted=False), request.user, 'child_of_declaration')

        official_total = assess_qs.filter(is_official=True).aggregate(s=Sum('total_duty_tax_amount'))['s'] or Decimal('0.00')
        estimated_total = assess_qs.filter(is_official=False).aggregate(s=Sum('total_duty_tax_amount'))['s'] or Decimal('0.00')
        verified_paid = payments_qs.filter(verification_status='VERIFIED').aggregate(s=Sum('amount'))['s'] or Decimal('0.00')

        status_breakdown = list(decls.values('internal_status').annotate(count=Count('id')).order_by('-count'))
        return Response({
            'open_boes': decls.exclude(internal_status__in=['CLOSED', 'ARCHIVED', 'WITHDRAWN']).count(),
            'total_boes': decls.count(),
            'total_declared_value': str(decls.aggregate(s=Sum('invoice_amount'))['s'] or Decimal('0.00')),
            'official_assessment_total': str(official_total),
            'internal_estimate_total': str(estimated_total),
            'verified_payments_total': str(verified_paid),
            'pending_duty_total': str(max(Decimal('0.00'), official_total - verified_paid)),
            'released_boes': decls.filter(official_customs_status='RELEASED').count(),
            'open_queries': queries_qs.exclude(status='CLOSED').count(),
            'overdue_queries': queries_qs.filter(Q(status='OVERDUE') | Q(response_deadline__lt=timezone.now())).exclude(status='CLOSED').count(),
            'active_examinations': exams_qs.exclude(status='CLOSED').count(),
            'active_holds': exams_qs.filter(hold_active=True).count() + payments_qs.filter(financial_hold_active=True).count(),
            'pending_documents': docs_qs.filter(status__in=['REQUESTED', 'PENDING_UPLOAD', 'CHANGES_REQUESTED']).count(),
            'open_audit_cases': audit_cases_qs.exclude(status='CLOSED').count(),
            'status_breakdown': status_breakdown,
        })

    @action(detail=True, methods=['post'])
    def sync_checklist(self, request, pk=None):
        decl = self.get_object()
        items = BoeChecklistService.evaluate_and_sync_checklist(decl)
        return Response(BoeChecklistItemSerializer(items, many=True).data)

    @action(detail=True, methods=['post'])
    def validate_boe(self, request, pk=None):
        decl = self.get_object()
        return Response(BoeValidationService.validate_declaration(decl, actor=request.user))

    @action(detail=True, methods=['post'])
    def submit_approval(self, request, pk=None):
        decl = self.get_object()
        try:
            updated = BoeWorkflowService.submit_for_internal_approval(decl, request.user)
            return Response(BoeDeclarationSerializer(updated).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def decide_approval(self, request, pk=None):
        decl = self.get_object()
        decision = request.data.get('decision', 'APPROVED')
        reason = request.data.get('reason', '')
        try:
            updated = BoeWorkflowService.decide_internal_approval(decl, request.user, decision, reason)
            return Response(BoeDeclarationSerializer(updated).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def assign_broker(self, request, pk=None):
        decl = self.get_object()
        broker_party_id = request.data.get('broker_party_id')
        broker = get_object_or_404(BoeParty, id=broker_party_id, company=decl.company)
        assigned_user = None
        if request.data.get('assigned_user_id'):
            from apps.accounts.models import PlatformUser
            assigned_user = PlatformUser.objects.filter(id=request.data['assigned_user_id'], company=decl.company).first()
        try:
            assignment = BoeWorkflowService.assign_broker(
                decl, broker, assigned_user, request.user,
                due_at=request.data.get('due_at'),
                instructions=request.data.get('instructions', ''),
            )
            return Response(BoeBrokerAssignmentSerializer(assignment).data, status=status.HTTP_201_CREATED)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def submit_gateway(self, request, pk=None):
        decl = self.get_object()
        try:
            event = BoeWorkflowService.submit_to_authorised_gateway(
                declaration=decl,
                actor=request.user,
                channel=request.data.get('submission_channel', 'CUSTOMS_GATEWAY'),
                provider_code=request.data.get('gateway_provider', 'MOCK_SINGLE_WINDOW'),
                idempotency_key=request.data.get('idempotency_key', ''),
            )
            return Response(BoeFilingEventSerializer(event).data, status=status.HTTP_201_CREATED)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def versions(self, request, pk=None):
        decl = self.get_object()
        return Response(BoeDeclarationVersionSerializer(decl.versions.all(), many=True).data)

    @action(detail=True, methods=['post'])
    def calculate_estimate(self, request, pk=None):
        decl = self.get_object()
        try:
            est = BoeAssessmentPaymentService.calculate_internal_estimate(decl, request.user)
            return Response(BoeAssessmentSerializer(est).data, status=status.HTTP_201_CREATED)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def record_official_assessment(self, request, pk=None):
        decl = self.get_object()
        try:
            assess = BoeAssessmentPaymentService.record_official_assessment(
                declaration=decl,
                assessment_kind=request.data.get('assessment_kind', 'FINAL_OFFICIAL'),
                assessment_reference=request.data.get('assessment_reference', ''),
                currency_code=request.data.get('currency_code', decl.jurisdiction.currency_code if decl.jurisdiction else 'USD'),
                assessed_customs_value=Decimal(str(request.data.get('assessed_customs_value', '0.00'))),
                components_data=request.data.get('components', []),
                payment_due_date=request.data.get('payment_due_date'),
                actor=request.user,
            )
            return Response(BoeAssessmentSerializer(assess).data, status=status.HTTP_201_CREATED)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get', 'post'])
    def reconcile_payments(self, request, pk=None):
        decl = self.get_object()
        return Response(BoeAssessmentPaymentService.reconcile_declaration_payments(decl))

    @action(detail=True, methods=['post'])
    def record_release(self, request, pk=None):
        decl = self.get_object()
        try:
            ev = BoeReleaseClosureService.record_release_event(
                declaration=decl,
                release_type=request.data['release_type'],
                release_reference=request.data['release_reference'],
                authority_or_issuer=request.data.get('authority_or_issuer', 'Customs / Port Authority'),
                is_partial_release=bool(request.data.get('is_partial_release', False)),
                released_lines_summary=request.data.get('released_lines_summary', []),
                source_response_ref=request.data.get('source_response_ref', ''),
                actor=request.user,
            )
            return Response(BoeReleaseEventSerializer(ev).data, status=status.HTTP_201_CREATED)
        except (BoeBusinessError, KeyError) as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def close_boe(self, request, pk=None):
        decl = self.get_object()
        try:
            closed = BoeReleaseClosureService.close_declaration(decl, request.user)
            return Response(BoeDeclarationSerializer(closed).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def link_shipment(self, request, pk=None):
        decl = self.get_object()
        shipment = get_object_or_404(BoeShipment, id=request.data.get('shipment_id'), company=decl.company)
        link, _ = BoeDeclarationShipment.objects.get_or_create(
            company=decl.company,
            declaration=decl,
            shipment=shipment,
            defaults={
                'allocated_packages': request.data.get('allocated_packages', shipment.package_count),
                'allocated_gross_weight_kg': request.data.get('allocated_gross_weight_kg', shipment.gross_weight_kg),
            },
        )
        return Response({'id': link.id, 'declaration_id': decl.id, 'shipment_id': shipment.id})

    @action(detail=False, methods=['get'])
    def register_export(self, request):
        """Permission-scoped CSV/XLSX/PDF export with applied filter, timezone & currency metadata."""
        fmt = (request.query_params.get('export_format') or request.query_params.get('fmt') or 'csv').lower()
        tz_name = request.query_params.get('timezone') or 'UTC'
        curr = request.query_params.get('currency') or 'USD'
        qs = self.get_queryset()
        headers, rows = BoeReportExportService.build_register_rows(qs)
        meta = {
            'report_type': 'BOE_REGISTER',
            'generated_at': timezone.now().isoformat(),
            'timezone': tz_name,
            'currency_basis': curr,
            'filters': dict(request.query_params),
        }
        company = _target_company(request)
        BoeAuditService.log(company, request.user, f'REPORT_EXPORT_{fmt.upper()}', 'BoeDeclaration', 'REGISTER', after_data={'row_count': len(rows)})

        if fmt == 'xlsx':
            data = BoeReportExportService.export_xlsx(headers, rows, meta)
            resp = HttpResponse(data, content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            resp['Content-Disposition'] = 'attachment; filename="boe_register.xlsx"'
            return resp
        if fmt == 'pdf':
            data = BoeReportExportService.export_pdf(headers, rows, meta)
            resp = HttpResponse(data, content_type='application/pdf')
            resp['Content-Disposition'] = 'attachment; filename="boe_register.pdf"'
            return resp

        data = BoeReportExportService.export_csv(headers, rows, meta)
        resp = HttpResponse(data, content_type='text/csv; charset=utf-8')
        resp['Content-Disposition'] = 'attachment; filename="boe_register.csv"'
        return resp


class BoeItemLineViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeItemLine.objects.select_related('declaration', 'tariff_reference').all()
    serializer_class = BoeItemLineSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'declaration.prepare',
        'PUT': 'declaration.prepare',
        'PATCH': 'declaration.prepare',
        'DELETE': 'declaration.prepare',
        'review_classification': 'classification.review',
        'review_valuation': 'valuation.review',
    }

    @action(detail=True, methods=['post'])
    def review_classification(self, request, pk=None):
        line = self.get_object()
        line.classification_review_status = request.data.get('status', 'APPROVED')
        line.classification_rationale = request.data.get('rationale', line.classification_rationale)
        line.classification_reviewed_by = request.user
        line.classification_reviewed_at = timezone.now()
        if request.data.get('hs_code'):
            line.hs_code = request.data['hs_code']
            line.is_ai_suggested = False
        line.save()
        BoeAuditService.log(line.company, request.user, 'CLASSIFICATION_REVIEWED', 'BoeItemLine', line.id, after_data={'hs_code': line.hs_code, 'status': line.classification_review_status})
        return Response(BoeItemLineSerializer(line).data)

    @action(detail=True, methods=['post'])
    def review_valuation(self, request, pk=None):
        line = self.get_object()
        line.valuation_review_status = request.data.get('status', 'APPROVED')
        line.valuation_reviewed_by = request.user
        if request.data.get('declared_customs_value') is not None:
            line.declared_customs_value = Decimal(str(request.data['declared_customs_value']))
        line.save()
        BoeAuditService.log(line.company, request.user, 'VALUATION_REVIEWED', 'BoeItemLine', line.id)
        return Response(BoeItemLineSerializer(line).data)


# ==============================================================================
# 5. DOCUMENTS, VERSIONS, OCR & CHECKLISTS
# ==============================================================================

class BoeDocumentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeDocument.objects.prefetch_related('versions').all()
    serializer_class = BoeDocumentSerializer
    entity_kind = 'document'
    permission_map = {
        'GET': 'document.view',
        'POST': 'document.upload',
        'PUT': 'document.replace',
        'PATCH': 'document.replace',
        'DELETE': 'document.archive',
        'upload_version': 'document.upload',
        'verify_ocr': 'declaration.validate',
        'signed_download': 'document.download',
        'download_version': 'document.download',
    }

    @action(detail=True, methods=['post'])
    def upload_version(self, request, pk=None):
        doc = self.get_object()
        uploaded = request.FILES.get('file')
        if uploaded:
            filename = uploaded.name
            mime_type = uploaded.content_type
            content_bytes = uploaded.read()
        else:
            filename = request.data.get('filename', 'document.txt')
            mime_type = request.data.get('mime_type', 'text/plain')
            b64 = request.data.get('content_base64')
            if b64:
                content_bytes = base64.b64decode(b64)
            else:
                content_bytes = (request.data.get('content_text') or '').encode('utf-8')

        if not content_bytes:
            return Response({'detail': 'File payload cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)

        run_ocr = str(request.data.get('run_ocr', 'false')).lower() in ('true', '1', 'yes')
        try:
            ver = BoeDocumentService.upload_document_version(
                document=doc, filename=filename, mime_type=mime_type, content_bytes=content_bytes, actor=request.user, run_ocr=run_ocr
            )
            return Response(BoeDocumentVersionSerializer(ver).data, status=status.HTTP_201_CREATED)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def verify_ocr(self, request, pk=None):
        doc = self.get_object()
        ver_id = request.data.get('version_id')
        ver = get_object_or_404(BoeDocumentVersion, id=ver_id, document=doc, company=doc.company)
        ver.ocr_status = 'VERIFIED'
        ver.ocr_verified_by = request.user
        ver.ocr_verified_at = timezone.now()
        ver.save(update_fields=['ocr_status', 'ocr_verified_by', 'ocr_verified_at', 'updated_at'])
        doc.status = 'APPROVED'
        doc.save(update_fields=['status', 'updated_at'])
        BoeAuditService.log(doc.company, request.user, 'OCR_VERIFIED', 'BoeDocumentVersion', ver.id)
        return Response(BoeDocumentVersionSerializer(ver).data)

    @action(detail=True, methods=['get'])
    def signed_download(self, request, pk=None):
        doc = self.get_object()
        ver = doc.versions.order_by('-version_number').first()
        if not ver:
            return Response({'detail': 'No uploaded file version available.'}, status=status.HTTP_404_NOT_FOUND)
        token = BoePrivateStorageAdapter.generate_signed_token(doc.company_id, ver.id, request.user.id)
        return Response({
            'download_token': token,
            'download_url': f"/api/v1/boe/documents/{doc.id}/download_version/?token={token}",
            'expires_in_seconds': 300,
        })

    @action(detail=True, methods=['get'])
    def download_version(self, request, pk=None):
        doc = self.get_object()
        token = request.query_params.get('token')
        if token:
            try:
                cid, vid, _ = BoePrivateStorageAdapter.verify_signed_token(token)
                if cid != doc.company_id:
                    return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
                ver = get_object_or_404(BoeDocumentVersion, id=vid, document=doc, company=doc.company)
            except Exception:
                return Response({'detail': 'Invalid or expired download token.'}, status=status.HTTP_403_FORBIDDEN)
        else:
            ver = doc.versions.order_by('-version_number').first()
            if not ver:
                return Response({'detail': 'No file version found.'}, status=status.HTTP_404_NOT_FOUND)

        content = BoePrivateStorageAdapter.read_bytes(doc.company_id, ver.storage_object_key)
        BoeAuditService.log(
            doc.company, request.user, 'DOCUMENT_DOWNLOADED', 'BoeDocumentVersion', ver.id,
            after_data={'filename': ver.original_filename}, ip_address=_client_ip(request)
        )
        resp = HttpResponse(content, content_type=ver.mime_type or 'application/octet-stream')
        resp['Content-Disposition'] = f'attachment; filename="{ver.original_filename}"'
        return resp


class BoeChecklistItemViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeChecklistItem.objects.select_related('declaration', 'linked_document').all()
    serializer_class = BoeChecklistItemSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'checklist.manage',
        'PATCH': 'checklist.manage',
        'waive': 'compliance.override',
    }

    @action(detail=True, methods=['post'])
    def waive(self, request, pk=None):
        item = self.get_object()
        reason = (request.data.get('waiver_reason') or '').strip()
        if not reason:
            return Response({'detail': 'Waiver reason is required.'}, status=status.HTTP_400_BAD_REQUEST)
        item.completion_status = 'WAIVED'
        item.waiver_reason = reason
        item.verified_by = request.user
        item.verified_at = timezone.now()
        item.save()
        BoeAuditService.log(item.company, request.user, 'CHECKLIST_ITEM_WAIVED', 'BoeChecklistItem', item.id, after_data={'reason': reason})
        return Response(BoeChecklistItemSerializer(item).data)


# ==============================================================================
# 6. BROKER, FILING, QUERIES & EXAMINATIONS
# ==============================================================================

class BoeBrokerAssignmentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeBrokerAssignment.objects.select_related('declaration', 'broker_party').all()
    serializer_class = BoeBrokerAssignmentSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'boe.view', 'POST': 'boe.submit_review', 'PATCH': 'declaration.prepare'}


class BoeFilingEventViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeFilingEvent.objects.select_related('declaration').all()
    serializer_class = BoeFilingEventSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'declaration.view_official_response', 'POST': 'declaration.submit'}


class BoeCustomsQueryViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeCustomsQuery.objects.select_related('declaration').all()
    serializer_class = BoeCustomsQuerySerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'customs.query.respond',
        'PATCH': 'customs.query.respond',
        'draft_response': 'customs.query.respond',
        'approve_response': 'boe.approve',
        'close_query': 'customs.query.respond',
    }

    @action(detail=True, methods=['post'])
    def draft_response(self, request, pk=None):
        q = self.get_object()
        q.draft_response = request.data.get('draft_response', '')
        q.response_prepared_by = request.user
        q.status = 'RESPONSE_DRAFTED'
        q.save()
        return Response(BoeCustomsQuerySerializer(q).data)

    @action(detail=True, methods=['post'])
    def approve_response(self, request, pk=None):
        q = self.get_object()
        if q.response_prepared_by_id and q.response_prepared_by_id == request.user.id:
            return Response({'detail': 'Maker-checker violation: preparer cannot approve query response.'}, status=status.HTTP_400_BAD_REQUEST)
        q.approved_response = request.data.get('approved_response') or q.draft_response
        q.approved_by = request.user
        q.status = 'APPROVED'
        q.save()
        return Response(BoeCustomsQuerySerializer(q).data)

    @action(detail=True, methods=['post'])
    def close_query(self, request, pk=None):
        q = self.get_object()
        ev_doc = None
        if request.data.get('closure_evidence_doc_id'):
            ev_doc = get_object_or_404(BoeDocument, id=request.data['closure_evidence_doc_id'], company=q.company)
        try:
            closed = BoeQueryExamService.close_query(q, request.data.get('closure_outcome', ''), ev_doc, request.user)
            return Response(BoeCustomsQuerySerializer(closed).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class BoeExaminationViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeExamination.objects.select_related('declaration').all()
    serializer_class = BoeExaminationSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'customs.examination.update',
        'PATCH': 'customs.examination.update',
        'close_examination': 'customs.examination.update',
    }

    @action(detail=True, methods=['post'])
    def close_examination(self, request, pk=None):
        exam = self.get_object()
        rep_doc = None
        if request.data.get('report_document_id'):
            rep_doc = get_object_or_404(BoeDocument, id=request.data['report_document_id'], company=exam.company)
        if 'hold_active' in request.data:
            exam.hold_active = bool(request.data['hold_active'])
        try:
            closed = BoeQueryExamService.close_examination(exam, request.data.get('findings', ''), rep_doc, request.user)
            return Response(BoeExaminationSerializer(closed).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


# ==============================================================================
# 7. ASSESSMENTS, PAYMENTS, RELEASE & DELIVERY
# ==============================================================================

class BoeAssessmentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeAssessment.objects.select_related('declaration').prefetch_related('components').all()
    serializer_class = BoeAssessmentSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'duty.view', 'POST': 'customs.assessment.record'}


class BoePaymentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoePayment.objects.select_related('declaration', 'assessment').all()
    serializer_class = BoePaymentSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'duty.view',
        'POST': 'payment.record',
        'PATCH': 'payment.record',
        'verify_payment': 'duty.verify',
        'release_hold': 'financial_hold.release',
    }

    def perform_create(self, serializer):
        company = _target_company(self.request)
        payment = serializer.save(company=company, recorded_by=self.request.user)
        BoeAssessmentPaymentService.reconcile_declaration_payments(payment.declaration)
        BoeAuditService.log(company, self.request.user, 'PAYMENT_RECORDED', 'BoePayment', payment.id, after_data={'amount': str(payment.amount)})

    @action(detail=True, methods=['post'])
    def verify_payment(self, request, pk=None):
        payment = self.get_object()
        payment.verification_status = request.data.get('verification_status', 'VERIFIED')
        payment.bank_confirmation_ref = request.data.get('bank_confirmation_ref', payment.bank_confirmation_ref)
        payment.verified_by = request.user
        payment.save()
        recon = BoeAssessmentPaymentService.reconcile_declaration_payments(payment.declaration)
        BoeAuditService.log(payment.company, request.user, 'PAYMENT_VERIFIED', 'BoePayment', payment.id, after_data=recon)
        return Response({'payment': BoePaymentSerializer(payment).data, 'reconciliation': recon})

    @action(detail=True, methods=['post'])
    def release_hold(self, request, pk=None):
        payment = self.get_object()
        try:
            updated = BoeAssessmentPaymentService.release_financial_hold(payment, request.user, request.data.get('reason', ''))
            return Response(BoePaymentSerializer(updated).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class BoeReleaseEventViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeReleaseEvent.objects.select_related('declaration').all()
    serializer_class = BoeReleaseEventSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'boe.view', 'POST': 'customs.release.confirm'}


class BoeDeliveryViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeDelivery.objects.select_related('declaration').all()
    serializer_class = BoeDeliverySerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'boe.view', 'POST': 'customs.release.confirm', 'PATCH': 'customs.release.confirm'}


# ==============================================================================
# 8. AMENDMENTS, REFUND CLAIMS & POST-CLEARANCE AUDIT
# ==============================================================================

class BoeAmendmentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeAmendment.objects.select_related('declaration').all()
    serializer_class = BoeAmendmentSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {
        'GET': 'boe.view',
        'POST': 'declaration.amend',
        'PATCH': 'declaration.amend',
        'decide': 'boe.approve',
    }

    def perform_create(self, serializer):
        company = _target_company(self.request)
        decl = serializer.validated_data['declaration']
        if decl.company_id != company.id:
            raise BoeBusinessError("Cross-tenant declaration reference denied.")
        orig = {
            'invoice_amount': str(decl.invoice_amount),
            'freight_amount': str(decl.freight_amount),
            'insurance_amount': str(decl.insurance_amount),
            'incoterm': decl.incoterm,
            'customs_procedure_code': decl.customs_procedure_code,
        }
        amend = serializer.save(company=company, requested_by=self.request.user, original_values=orig)
        BoeAuditService.log(company, self.request.user, 'AMENDMENT_REQUESTED', 'BoeAmendment', amend.id)

    @action(detail=True, methods=['post'])
    def decide(self, request, pk=None):
        amend = self.get_object()
        try:
            updated = BoeAmendmentRefundService.approve_amendment(
                amend, request.user, request.data.get('decision', 'APPROVED'), request.data.get('reason', '')
            )
            return Response(BoeAmendmentSerializer(updated).data)
        except BoeBusinessError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class BoeRefundClaimViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeRefundClaim.objects.select_related('declaration').all()
    serializer_class = BoeRefundClaimSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'duty.view', 'POST': 'refund.manage', 'PATCH': 'refund.manage'}

    def create(self, request, *args, **kwargs):
        company = _target_company(request)
        decl = get_object_or_404(BoeDeclaration, id=request.data.get('declaration'), company=company)
        try:
            claim = BoeAmendmentRefundService.create_refund_claim(decl, request.data, request.user)
            return Response(BoeRefundClaimSerializer(claim).data, status=status.HTTP_201_CREATED)
        except (BoeBusinessError, KeyError) as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class BoeAuditCaseViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeAuditCase.objects.select_related('declaration').all()
    serializer_class = BoeAuditCaseSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'audit.view', 'POST': 'compliance.override', 'PATCH': 'compliance.override'}


# ==============================================================================
# 9. COMMENTS, TASKS, APPROVALS, INTEGRATIONS, REPORTS & AUDIT LOGS
# ==============================================================================

class BoeCommentViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeComment.objects.select_related('author', 'declaration').all()
    serializer_class = BoeCommentSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'boe.view', 'POST': 'boe.view'}

    def get_queryset(self):
        qs = super().get_queryset()
        company = _target_company(self.request)
        roles = BoeRbacService.get_effective_roles(self.request.user, company.id if company else None)
        if 'IMPORTER_CUSTOMER' in roles and len(roles) == 1:
            qs = qs.filter(visibility='CUSTOMER_VISIBLE')
        decl_id = self.request.query_params.get('declaration_id')
        if decl_id:
            qs = qs.filter(declaration_id=decl_id)
        return qs

    def perform_create(self, serializer):
        company = _target_company(self.request)
        roles = BoeRbacService.get_effective_roles(self.request.user, company.id if company else None)
        vis = serializer.validated_data.get('visibility', 'INTERNAL')
        if 'IMPORTER_CUSTOMER' in roles and len(roles) == 1:
            vis = 'CUSTOMER_VISIBLE'
        serializer.save(company=company, author=self.request.user, visibility=vis)


class BoeTaskViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeTask.objects.all()
    serializer_class = BoeTaskSerializer
    permission_map = {'GET': 'boe.view', 'POST': 'boe.edit_draft', 'PATCH': 'boe.edit_draft'}


class BoeApprovalViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeApproval.objects.select_related('declaration').all()
    serializer_class = BoeApprovalSerializer
    entity_kind = 'child_of_declaration'
    permission_map = {'GET': 'boe.view'}


class BoeIntegrationConfigViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeIntegrationConfig.objects.all()
    serializer_class = BoeIntegrationConfigSerializer
    permission_map = {
        'GET': 'boe.view',
        'POST': 'integration.manage',
        'PUT': 'integration.manage',
        'PATCH': 'integration.manage',
        'health_check': 'integration.manage',
    }

    @action(detail=True, methods=['post'])
    def health_check(self, request, pk=None):
        cfg = self.get_object()
        cfg.last_health_check_at = timezone.now()
        cfg.health_status = 'CONFIGURED_SANDBOX' if cfg.is_sandbox else 'OFFLINE'
        cfg.save(update_fields=['last_health_check_at', 'health_status', 'updated_at'])
        return Response(BoeIntegrationConfigSerializer(cfg).data)

    @action(detail=True, methods=['post'], permission_classes=[AllowAny])
    def webhook(self, request, pk=None):
        """Verified webhook receiver for customs/broker status updates."""
        cfg = get_object_or_404(BoeIntegrationConfig, id=pk, is_deleted=False)
        sig = request.META.get('HTTP_X_BOE_SIGNATURE', '')
        secret = cfg.webhook_secret_ref or 'sandbox-webhook-secret'
        if not BoeCustomsGatewayAdapter.verify_webhook_signature(secret, request.body, sig):
            return Response({'detail': 'Invalid webhook signature.'}, status=status.HTTP_403_FORBIDDEN)

        idem = request.data.get('idempotency_key') or f"WH-{uuid.uuid4().hex[:12]}"
        ev = BoeIntegrationEvent.objects.create(
            company=cfg.company,
            config=cfg,
            direction='INBOUND_WEBHOOK',
            correlation_id=request.data.get('correlation_id', ''),
            idempotency_key=idem,
            event_name=request.data.get('event_name', 'STATUS_UPDATE'),
            payload_json=request.data,
            status='SUCCESS',
        )
        return Response({'received': True, 'event_id': ev.id})


class BoeIntegrationEventViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeIntegrationEvent.objects.select_related('config').all()
    serializer_class = BoeIntegrationEventSerializer
    permission_map = {'GET': 'integration.manage', 'POST': 'integration.manage'}


class BoeReportJobViewSet(BoeTenantScopedModelViewSet):
    queryset = BoeReportJob.objects.all()
    serializer_class = BoeReportJobSerializer
    permission_map = {'GET': 'report.view', 'POST': 'report.view', 'download': 'report.view'}

    def perform_create(self, serializer):
        company = _target_company(self.request)
        job = serializer.save(company=company, requested_by=self.request.user, status='QUEUED')
        from apps.boe.boe_tasks import generate_async_report_task
        generate_async_report_task(job.id)
        job.refresh_from_db()

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        job = self.get_object()
        if not job.file_object_key:
            return Response({'detail': 'Report file not yet generated.'}, status=status.HTTP_404_NOT_FOUND)
        content = BoePrivateStorageAdapter.read_bytes(job.company_id, job.file_object_key)
        ext = job.export_format.lower()
        ct_map = {
            'csv': 'text/csv',
            'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'pdf': 'application/pdf',
        }
        resp = HttpResponse(content, content_type=ct_map.get(ext, 'application/octet-stream'))
        resp['Content-Disposition'] = f'attachment; filename="{job.report_type.lower()}_{job.id}.{ext}"'
        return resp


class BoeAuditLogViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = BoeAuditLog.objects.select_related('actor').all()
    serializer_class = BoeAuditLogSerializer
    permission_classes = [BoeScopedPermission]
    required_permission = 'audit.view'

    def get_queryset(self):
        return BoeRbacService.scope_queryset(self.queryset, self.request.user, entity_kind='audit')
