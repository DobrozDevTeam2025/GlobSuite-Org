from rest_framework import serializers

from .freight_models import (
    FreightAgentSettlement, FreightAirShipment, FreightAtaCarnet,
    FreightAuditLog, FreightBooking, FreightBranch, FreightBuyerPo,
    FreightCarbonLedger, FreightCargoLine, FreightCassReconciliation,
    FreightCbamEudrRecord, FreightChargeCode, FreightClaim, FreightContainer,
    FreightCustomsDeclaration, FreightDgDeclaration, FreightDocument,
    FreightDutyDrawback, FreightEnquiry, FreightException, FreightFxContract,
    FreightGeneralAverage, FreightHouseShipment, FreightIntegrationEndpoint,
    FreightInvoice, FreightJobCost, FreightLcAudit, FreightMasterJob,
    FreightMilestone, FreightOceanShipment, FreightOsraDispute,
    FreightPartner, FreightPcsGateToken, FreightQuotation,
    FreightQuotationLine, FreightRateCard, FreightRegulatoryManifest,
    FreightRoadRailShipment, FreightRoleScope, FreightTariffRate,
    FreightTelemetryInbox, FreightTransportLeg, FreightUldPlan,
    FreightVgmSubmission,
)


class FreightPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightPartner
        fields = '__all__'
        read_only_fields = ('company',)


class FreightCargoLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightCargoLine
        fields = '__all__'


class FreightHouseShipmentSerializer(serializers.ModelSerializer):
    shipper_name = serializers.ReadOnlyField(source='shipper.company_name')
    consignee_name = serializers.ReadOnlyField(source='consignee.company_name')
    cargo_lines = FreightCargoLineSerializer(many=True, read_only=True)

    class Meta:
        model = FreightHouseShipment
        fields = '__all__'
        read_only_fields = ('company',)


class FreightContainerSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightContainer
        fields = '__all__'


class FreightTransportLegSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightTransportLeg
        fields = '__all__'


class FreightOceanShipmentSerializer(serializers.ModelSerializer):
    shipping_line_name = serializers.ReadOnlyField(source='shipping_line.company_name')

    class Meta:
        model = FreightOceanShipment
        fields = '__all__'


class FreightAirShipmentSerializer(serializers.ModelSerializer):
    airline_name = serializers.ReadOnlyField(source='airline.company_name')

    class Meta:
        model = FreightAirShipment
        fields = '__all__'


class FreightRoadRailShipmentSerializer(serializers.ModelSerializer):
    transporter_name = serializers.ReadOnlyField(source='transporter.company_name')

    class Meta:
        model = FreightRoadRailShipment
        fields = '__all__'


class FreightCustomsDeclarationSerializer(serializers.ModelSerializer):
    broker_name = serializers.ReadOnlyField(source='broker.company_name')
    reason_for_edit = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = FreightCustomsDeclaration
        fields = '__all__'
        read_only_fields = ('company',)


class FreightDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightDocument
        fields = '__all__'
        read_only_fields = ('company',)


class FreightMilestoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightMilestone
        fields = '__all__'


class FreightExceptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightException
        fields = '__all__'


class FreightChargeCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightChargeCode
        fields = '__all__'


class FreightJobCostSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightJobCost
        fields = '__all__'


class FreightInvoiceSerializer(serializers.ModelSerializer):
    partner_name = serializers.ReadOnlyField(source='partner.company_name')
    reason_for_edit = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = FreightInvoice
        fields = '__all__'
        read_only_fields = ('company',)


class FreightClaimSerializer(serializers.ModelSerializer):
    claimant_name = serializers.ReadOnlyField(source='claimant.company_name')

    class Meta:
        model = FreightClaim
        fields = '__all__'
        read_only_fields = ('company',)


class FreightQuotationLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightQuotationLine
        fields = '__all__'


class FreightQuotationSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    lines = FreightQuotationLineSerializer(many=True, read_only=True)

    class Meta:
        model = FreightQuotation
        fields = '__all__'
        read_only_fields = ('company',)


class FreightEnquirySerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    quotations = FreightQuotationSerializer(many=True, read_only=True)

    class Meta:
        model = FreightEnquiry
        fields = '__all__'
        read_only_fields = ('company',)


class FreightTariffRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightTariffRate
        fields = '__all__'


class FreightRateCardSerializer(serializers.ModelSerializer):
    carrier_name = serializers.ReadOnlyField(source='carrier.company_name')
    tariff_rates = FreightTariffRateSerializer(many=True, read_only=True)

    class Meta:
        model = FreightRateCard
        fields = '__all__'
        read_only_fields = ('company',)


class FreightBookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.ReadOnlyField(source='customer.company_name')
    carrier_name = serializers.ReadOnlyField(source='carrier.company_name')

    class Meta:
        model = FreightBooking
        fields = '__all__'
        read_only_fields = ('company',)


class FreightMasterJobSerializer(serializers.ModelSerializer):
    carrier_name = serializers.ReadOnlyField(source='carrier.company_name')
    house_shipments = FreightHouseShipmentSerializer(many=True, read_only=True)
    containers = FreightContainerSerializer(many=True, read_only=True)
    legs = FreightTransportLegSerializer(many=True, read_only=True)
    ocean_details = FreightOceanShipmentSerializer(read_only=True)
    air_details = FreightAirShipmentSerializer(read_only=True)
    road_rail_details = FreightRoadRailShipmentSerializer(read_only=True)
    milestones = FreightMilestoneSerializer(many=True, read_only=True)
    exceptions = FreightExceptionSerializer(many=True, read_only=True)
    documents = FreightDocumentSerializer(many=True, read_only=True)
    reason_for_edit = serializers.CharField(write_only=True, required=False, allow_blank=True)
    branch_timezone = serializers.SerializerMethodField()

    class Meta:
        model = FreightMasterJob
        fields = '__all__'
        read_only_fields = ('company',)

    def get_branch_timezone(self, obj):
        br = FreightBranch.objects.filter(branch_code=obj.branch_code).first()
        return br.timezone if br else 'Europe/Berlin'


# Enterprise Expansion Serializers
class FreightBranchSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightBranch
        fields = '__all__'
        read_only_fields = ('company',)


class FreightBuyerPoSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightBuyerPo
        fields = '__all__'
        read_only_fields = ('company',)


class FreightUldPlanSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightUldPlan
        fields = '__all__'
        read_only_fields = ('company',)


class FreightPcsGateTokenSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightPcsGateToken
        fields = '__all__'
        read_only_fields = ('company',)


class FreightRegulatoryManifestSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightRegulatoryManifest
        fields = '__all__'
        read_only_fields = ('company',)


class FreightCbamEudrRecordSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightCbamEudrRecord
        fields = '__all__'
        read_only_fields = ('company',)


class FreightOsraDisputeSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightOsraDispute
        fields = '__all__'
        read_only_fields = ('company',)


class FreightDutyDrawbackSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightDutyDrawback
        fields = '__all__'
        read_only_fields = ('company',)


class FreightAtaCarnetSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightAtaCarnet
        fields = '__all__'
        read_only_fields = ('company',)


class FreightDgDeclarationSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightDgDeclaration
        fields = '__all__'
        read_only_fields = ('company',)


class FreightVgmSubmissionSerializer(serializers.ModelSerializer):
    container_number = serializers.ReadOnlyField(source='container.container_number')

    class Meta:
        model = FreightVgmSubmission
        fields = '__all__'
        read_only_fields = ('company',)


class FreightLcAuditSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightLcAudit
        fields = '__all__'
        read_only_fields = ('company',)


class FreightGeneralAverageSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightGeneralAverage
        fields = '__all__'
        read_only_fields = ('company',)


class FreightCarbonLedgerSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightCarbonLedger
        fields = '__all__'
        read_only_fields = ('company',)


class FreightAgentSettlementSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')
    agent_name = serializers.ReadOnlyField(source='overseas_agent.company_name')

    class Meta:
        model = FreightAgentSettlement
        fields = '__all__'
        read_only_fields = ('company',)


class FreightFxContractSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightFxContract
        fields = '__all__'
        read_only_fields = ('company',)


class FreightCassReconciliationSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightCassReconciliation
        fields = '__all__'
        read_only_fields = ('company',)


class FreightRoleScopeSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    partner_name = serializers.ReadOnlyField(source='partner.company_name')

    class Meta:
        model = FreightRoleScope
        fields = '__all__'
        read_only_fields = ('company',)


class FreightIntegrationEndpointSerializer(serializers.ModelSerializer):
    class Meta:
        model = FreightIntegrationEndpoint
        fields = '__all__'
        read_only_fields = ('company',)


class FreightAuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.ReadOnlyField(source='actor.username')

    class Meta:
        model = FreightAuditLog
        fields = '__all__'


class FreightTelemetryInboxSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='master_job.job_number')

    class Meta:
        model = FreightTelemetryInbox
        fields = '__all__'
        read_only_fields = ('company',)
