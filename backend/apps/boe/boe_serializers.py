"""
GlobSuite Bill of Entry (BOE) Management System
DRF Serializers
"""
from rest_framework import serializers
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
    BoeDutyComponent,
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


class BoeJurisdictionSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeJurisdiction
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoePartySerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeParty
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeTariffReferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeTariffReference
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeExchangeRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeExchangeRate
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeChecklistTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeChecklistTemplate
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeWorkflowDefinitionSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeWorkflowDefinition
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeRoleScopeSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source='user.email', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = BoeRoleScope
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeSupportElevationSerializer(serializers.ModelSerializer):
    support_user_email = serializers.CharField(source='support_user.email', read_only=True)
    target_company_name = serializers.CharField(source='target_company.name', read_only=True)

    class Meta:
        model = BoeSupportElevation
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'granted_at', 'created_at', 'updated_at')


class BoeContainerSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeContainer
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeShipmentSerializer(serializers.ModelSerializer):
    containers = BoeContainerSerializer(many=True, read_only=True)
    carrier_name = serializers.CharField(source='carrier_party.legal_name', read_only=True)

    class Meta:
        model = BoeShipment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeImportFileSerializer(serializers.ModelSerializer):
    importer_name = serializers.CharField(source='importer.legal_name', read_only=True)
    supplier_name = serializers.CharField(source='supplier.legal_name', read_only=True)
    broker_name = serializers.CharField(source='broker.legal_name', read_only=True)
    jurisdiction_term = serializers.CharField(source='jurisdiction.declaration_term', read_only=True)
    country_code = serializers.CharField(source='jurisdiction.country_code', read_only=True)
    shipments = BoeShipmentSerializer(many=True, read_only=True)

    class Meta:
        model = BoeImportFile
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeItemLineSerializer(serializers.ModelSerializer):
    tariff_description = serializers.CharField(source='tariff_reference.description', read_only=True)

    class Meta:
        model = BoeItemLine
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeDeclarationVersionSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = BoeDeclarationVersion
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeChecklistItemSerializer(serializers.ModelSerializer):
    linked_doc_status = serializers.CharField(source='linked_document.status', read_only=True)

    class Meta:
        model = BoeChecklistItem
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeDeclarationSerializer(serializers.ModelSerializer):
    importer_name = serializers.CharField(source='importer_party.legal_name', read_only=True)
    broker_name = serializers.CharField(source='broker_party.legal_name', read_only=True)
    supplier_name = serializers.CharField(source='supplier_party.legal_name', read_only=True)
    country_code = serializers.CharField(source='jurisdiction.country_code', read_only=True)
    import_ref = serializers.CharField(source='import_file.import_ref', read_only=True)
    item_lines = BoeItemLineSerializer(many=True, read_only=True)
    checklist_items = BoeChecklistItemSerializer(many=True, read_only=True)

    class Meta:
        model = BoeDeclaration
        fields = '__all__'
        read_only_fields = (
            'id', 'uuid', 'company', 'official_boe_number', 'official_customs_status',
            'current_version_no', 'approved_by', 'approved_at', 'closed_by', 'closed_at',
            'created_at', 'updated_at',
        )


class BoeDocumentVersionSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.username', read_only=True)

    class Meta:
        model = BoeDocumentVersion
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'storage_object_key', 'file_hash_sha256', 'created_at', 'updated_at')


class BoeDocumentSerializer(serializers.ModelSerializer):
    versions = BoeDocumentVersionSerializer(many=True, read_only=True)

    class Meta:
        model = BoeDocument
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'current_version_no', 'created_at', 'updated_at')


class BoeBrokerAssignmentSerializer(serializers.ModelSerializer):
    broker_name = serializers.CharField(source='broker_party.legal_name', read_only=True)
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeBrokerAssignment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeFilingEventSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeFilingEvent
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeCustomsQuerySerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeCustomsQuery
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeExaminationSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeExamination
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeDutyComponentSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeDutyComponent
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeAssessmentSerializer(serializers.ModelSerializer):
    components = BoeDutyComponentSerializer(many=True, read_only=True)
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeAssessment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoePaymentSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoePayment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'hold_released_by', 'hold_released_at', 'created_at', 'updated_at')


class BoeReleaseEventSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeReleaseEvent
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeDeliverySerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeDelivery
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeAmendmentSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeAmendment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'approved_by', 'approved_at', 'created_at', 'updated_at')


class BoeRefundClaimSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeRefundClaim
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'approved_by', 'created_at', 'updated_at')


class BoeAuditCaseSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeAuditCase
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeApprovalSerializer(serializers.ModelSerializer):
    boe_number = serializers.CharField(source='declaration.internal_boe_number', read_only=True)

    class Meta:
        model = BoeApproval
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeTaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeTask
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeCommentSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.username', read_only=True)

    class Meta:
        model = BoeComment
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'author', 'created_at', 'updated_at')


class BoeIntegrationConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeIntegrationConfig
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeIntegrationEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeIntegrationEvent
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeReportJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoeReportJob
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'created_at', 'updated_at')


class BoeAuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True)

    class Meta:
        model = BoeAuditLog
        fields = '__all__'
        read_only_fields = ('id', 'uuid', 'company', 'actor', 'created_at')
