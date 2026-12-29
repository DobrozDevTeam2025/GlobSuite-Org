from rest_framework import serializers
from apps.dms.dms_models import (
    DmsHub, DmsDeliveryZone, DmsServiceCatalogue, DmsDeliverySlot,
    DmsDriver, DmsCarrierPartner, DmsRouteWave, DmsDeliveryJob,
    DmsDeliveryStop, DmsDeliveryPackage, DmsManifest, DmsTrackingEvent,
    DmsPodRecord, DmsDeliveryAttempt, DmsExceptionCase, DmsReturn,
    DmsCodCollection, DmsCharge, DmsPudoLocker, DmsRtiAsset,
    DmsIotTelemetry, DmsHazmatDeclaration, DmsEldLog, DmsCarbonLedger,
    DmsIntakeItem, DmsHubScanEvent, DmsClaim, DmsMarketplaceBid,
    DmsRoleScope, DmsIntegrationEndpoint, DmsAuditLog, DmsPublicTrackToken,
    DmsOfflineSyncEvent, DmsAutomationPolicy, DmsAutomationRunLog,
    DmsNotificationEvent
)


class DmsHubSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsHub
        fields = '__all__'
        read_only_fields = ('company',)


class DmsDeliveryZoneSerializer(serializers.ModelSerializer):
    hub_name = serializers.ReadOnlyField(source='hub.name')

    class Meta:
        model = DmsDeliveryZone
        fields = '__all__'


class DmsServiceCatalogueSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsServiceCatalogue
        fields = '__all__'
        read_only_fields = ('company',)


class DmsDeliverySlotSerializer(serializers.ModelSerializer):
    hub_code = serializers.ReadOnlyField(source='hub.code')

    class Meta:
        model = DmsDeliverySlot
        fields = '__all__'


class DmsDriverSerializer(serializers.ModelSerializer):
    hub_name = serializers.ReadOnlyField(source='hub.name')

    class Meta:
        model = DmsDriver
        fields = '__all__'


class DmsCarrierPartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsCarrierPartner
        fields = '__all__'
        read_only_fields = ('company',)


class DmsDeliveryPackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsDeliveryPackage
        fields = '__all__'


class DmsDeliveryStopSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')
    consignee_name = serializers.ReadOnlyField(source='job.consignee_name')
    delivery_address = serializers.ReadOnlyField(source='job.delivery_address')

    class Meta:
        model = DmsDeliveryStop
        fields = '__all__'


class DmsTrackingEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsTrackingEvent
        fields = '__all__'


class DmsPodRecordSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsPodRecord
        fields = '__all__'


class DmsDeliveryAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsDeliveryAttempt
        fields = '__all__'


class DmsIotTelemetrySerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsIotTelemetry
        fields = '__all__'
        read_only_fields = ('company',)


class DmsHazmatDeclarationSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsHazmatDeclaration
        fields = '__all__'
        read_only_fields = ('company',)


class DmsCarbonLedgerSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsCarbonLedger
        fields = '__all__'
        read_only_fields = ('company',)


class DmsDeliveryJobSerializer(serializers.ModelSerializer):
    service_name = serializers.ReadOnlyField(source='service.name')
    hub_code = serializers.ReadOnlyField(source='hub.code')
    hub_timezone = serializers.ReadOnlyField(source='hub.timezone')
    driver_name = serializers.ReadOnlyField(source='assigned_driver.name')
    carrier_name = serializers.ReadOnlyField(source='assigned_carrier.name')
    slot_name = serializers.ReadOnlyField(source='delivery_slot.slot_name')
    zone_code = serializers.ReadOnlyField(source='delivery_zone.zone_code')
    packages = DmsDeliveryPackageSerializer(many=True, read_only=True)
    stops = DmsDeliveryStopSerializer(many=True, read_only=True)
    tracking_events = DmsTrackingEventSerializer(many=True, read_only=True)
    pod_record = DmsPodRecordSerializer(read_only=True)
    iot_telemetry = DmsIotTelemetrySerializer(many=True, read_only=True)
    hazmat_declaration = DmsHazmatDeclarationSerializer(read_only=True)
    carbon_record = DmsCarbonLedgerSerializer(read_only=True)

    class Meta:
        model = DmsDeliveryJob
        fields = '__all__'
        read_only_fields = ('company', 'is_deleted', 'archived_at')


class DmsManifestSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsManifest
        fields = '__all__'


class DmsRouteWaveSerializer(serializers.ModelSerializer):
    hub_name = serializers.ReadOnlyField(source='hub.name')
    hub_code = serializers.ReadOnlyField(source='hub.code')
    wave_code = serializers.ReadOnlyField(source='wave_number')
    driver_name = serializers.ReadOnlyField(source='driver.name')
    carrier_name = serializers.ReadOnlyField(source='carrier.name')
    manifest = DmsManifestSerializer(read_only=True)

    class Meta:
        model = DmsRouteWave
        fields = '__all__'


class DmsExceptionCaseSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')
    consignee_name = serializers.ReadOnlyField(source='job.consignee_name')
    case_code = serializers.ReadOnlyField(source='case_number')
    description = serializers.ReadOnlyField(source='resolution_notes')

    class Meta:
        model = DmsExceptionCase
        fields = '__all__'


class DmsReturnSerializer(serializers.ModelSerializer):
    hub_code = serializers.ReadOnlyField(source='hub.code')

    class Meta:
        model = DmsReturn
        fields = '__all__'
        read_only_fields = ('company',)


class DmsCodCollectionSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')
    driver_name = serializers.ReadOnlyField(source='driver.name')

    class Meta:
        model = DmsCodCollection
        fields = '__all__'


class DmsChargeSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsCharge
        fields = '__all__'


class DmsPudoLockerSerializer(serializers.ModelSerializer):
    hub_code = serializers.ReadOnlyField(source='hub.code')

    class Meta:
        model = DmsPudoLocker
        fields = '__all__'
        read_only_fields = ('company',)


class DmsRtiAssetSerializer(serializers.ModelSerializer):
    hub_code = serializers.ReadOnlyField(source='hub.code')

    class Meta:
        model = DmsRtiAsset
        fields = '__all__'
        read_only_fields = ('company',)


class DmsEldLogSerializer(serializers.ModelSerializer):
    driver_name = serializers.ReadOnlyField(source='driver.name')

    class Meta:
        model = DmsEldLog
        fields = '__all__'
        read_only_fields = ('company',)


class DmsIntakeItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsIntakeItem
        fields = '__all__'
        read_only_fields = ('company',)


class DmsHubScanEventSerializer(serializers.ModelSerializer):
    package_barcode = serializers.ReadOnlyField(source='package.package_barcode')
    hub_code = serializers.ReadOnlyField(source='hub.code')

    class Meta:
        model = DmsHubScanEvent
        fields = '__all__'
        read_only_fields = ('company',)


class DmsClaimSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsClaim
        fields = '__all__'
        read_only_fields = ('company',)


class DmsMarketplaceBidSerializer(serializers.ModelSerializer):
    carrier_name = serializers.ReadOnlyField(source='carrier.name')
    wave_number = serializers.ReadOnlyField(source='wave.wave_number')

    class Meta:
        model = DmsMarketplaceBid
        fields = '__all__'
        read_only_fields = ('company',)


class DmsRoleScopeSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    user_email = serializers.ReadOnlyField(source='user.email')

    class Meta:
        model = DmsRoleScope
        fields = '__all__'
        read_only_fields = ('company',)


class DmsIntegrationEndpointSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsIntegrationEndpoint
        fields = '__all__'
        read_only_fields = ('company',)


class DmsAuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.ReadOnlyField(source='actor.email')

    class Meta:
        model = DmsAuditLog
        fields = '__all__'
        read_only_fields = ('company', 'actor')


class DmsPublicTrackTokenSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsPublicTrackToken
        fields = '__all__'
        read_only_fields = ('company',)


class DmsOfflineSyncEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsOfflineSyncEvent
        fields = '__all__'
        read_only_fields = ('company',)


class DmsAutomationPolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = DmsAutomationPolicy
        fields = '__all__'
        read_only_fields = ('company', 'updated_at')


class DmsAutomationRunLogSerializer(serializers.ModelSerializer):
    triggered_by_email = serializers.ReadOnlyField(source='triggered_by.email')

    class Meta:
        model = DmsAutomationRunLog
        fields = '__all__'
        read_only_fields = ('company', 'triggered_by')


class DmsNotificationEventSerializer(serializers.ModelSerializer):
    job_number = serializers.ReadOnlyField(source='job.job_number')

    class Meta:
        model = DmsNotificationEvent
        fields = '__all__'
        read_only_fields = ('company',)
