from datetime import timedelta
from django.utils import timezone
from rest_framework import serializers

from .fms_models import (
    FmsDepot, FmsVehicleCategory, FmsVehicle, FmsTrailer,
    FmsDriver, FmsDriverQualification, FmsVehicleAssignment,
    FmsTrip, FmsTelematicsDevice, FmsGpsPosition, FmsGeofence,
    FmsMaintenancePlan, FmsWorkOrder, FmsInspection, FmsDefect,
    FmsFuelTransaction, FmsChargingSession, FmsComplianceDoc,
    FmsIncident, FmsFleetCost,
    FmsTrailerTelemetry, FmsDashcamEvent, FmsCabotagePermit,
    FmsEldLog, FmsTyreAsset, FmsTollCharge, FmsLeaseContract,
    FmsCarbonLedger, FmsYardMovement, FmsRoleScope,
    FmsIntegrationEndpoint, FmsAuditLog, FmsOfflineInspection,
    FmsFleetAlert, FmsRtiAsset,
    FmsTripReference, FmsVendorContract, FmsInsuranceClaim,
    FmsGeofenceEvent, FmsIntegrationMessage,
)


class FmsDepotSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsDepot
        fields = '__all__'
        read_only_fields = ('company',)


class FmsVehicleCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsVehicleCategory
        fields = '__all__'


class FmsVehicleSerializer(serializers.ModelSerializer):
    depot_name = serializers.CharField(source='depot.name', read_only=True)
    depot_city = serializers.CharField(source='depot.city', read_only=True)
    depot_timezone = serializers.CharField(source='depot.timezone', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    assigned_driver_name = serializers.CharField(source='assigned_driver.full_name', read_only=True)
    is_telematics_stale = serializers.SerializerMethodField()
    reason_for_edit = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = FmsVehicle
        fields = '__all__'
        read_only_fields = ('company',)

    def get_is_telematics_stale(self, obj):
        if not obj.last_telematics_update:
            return True
        return obj.last_telematics_update < (timezone.now() - timedelta(minutes=15))


class FmsTrailerSerializer(serializers.ModelSerializer):
    depot_name = serializers.CharField(source='depot.name', read_only=True)
    coupled_vehicle_plate = serializers.CharField(source='coupled_to_vehicle.plate_number', read_only=True)

    class Meta:
        model = FmsTrailer
        fields = '__all__'
        read_only_fields = ('company',)


class FmsDriverQualificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsDriverQualification
        fields = '__all__'


class FmsDriverSerializer(serializers.ModelSerializer):
    home_depot_name = serializers.CharField(source='home_depot.name', read_only=True)
    qualifications = FmsDriverQualificationSerializer(many=True, read_only=True)
    reason_for_edit = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = FmsDriver
        fields = '__all__'
        read_only_fields = ('company',)


class FmsVehicleAssignmentSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = FmsVehicleAssignment
        fields = '__all__'


class FmsTripSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)
    trailer_number = serializers.CharField(source='trailer.trailer_number', read_only=True)

    class Meta:
        model = FmsTrip
        fields = '__all__'
        read_only_fields = ('company',)


class FmsTelematicsDeviceSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsTelematicsDevice
        fields = '__all__'


class FmsGpsPositionSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    device_serial = serializers.CharField(source='device.device_serial', read_only=True)

    class Meta:
        model = FmsGpsPosition
        fields = '__all__'


class FmsGeofenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsGeofence
        fields = '__all__'


class FmsMaintenancePlanSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='vehicle_category.name', read_only=True)

    class Meta:
        model = FmsMaintenancePlan
        fields = '__all__'


class FmsDefectSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsDefect
        fields = '__all__'


class FmsWorkOrderSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    depot_name = serializers.CharField(source='depot.name', read_only=True)

    class Meta:
        model = FmsWorkOrder
        fields = '__all__'


class FmsInspectionSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)
    defects = FmsDefectSerializer(many=True, read_only=True)

    class Meta:
        model = FmsInspection
        fields = '__all__'


class FmsFuelTransactionSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = FmsFuelTransaction
        fields = '__all__'


class FmsChargingSessionSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)

    class Meta:
        model = FmsChargingSession
        fields = '__all__'


class FmsComplianceDocSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = FmsComplianceDoc
        fields = '__all__'


class FmsIncidentSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    vehicle_plate = serializers.CharField(source='vehicle.plate_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)
    trip_number = serializers.CharField(source='trip.trip_number', read_only=True)

    class Meta:
        model = FmsIncident
        fields = '__all__'


class FmsFleetCostSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    trip_number = serializers.CharField(source='trip.trip_number', read_only=True)

    class Meta:
        model = FmsFleetCost
        fields = '__all__'


class FmsTrailerTelemetrySerializer(serializers.ModelSerializer):
    trailer_number = serializers.CharField(source='trailer.trailer_number', read_only=True)

    class Meta:
        model = FmsTrailerTelemetry
        fields = '__all__'
        read_only_fields = ('company',)


class FmsDashcamEventSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = FmsDashcamEvent
        fields = '__all__'
        read_only_fields = ('company',)


class FmsCabotagePermitSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    trip_number = serializers.CharField(source='trip.trip_number', read_only=True)

    class Meta:
        model = FmsCabotagePermit
        fields = '__all__'
        read_only_fields = ('company',)


class FmsEldLogSerializer(serializers.ModelSerializer):
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsEldLog
        fields = '__all__'
        read_only_fields = ('company',)


class FmsTyreAssetSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsTyreAsset
        fields = '__all__'
        read_only_fields = ('company',)


class FmsTollChargeSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    trip_number = serializers.CharField(source='trip.trip_number', read_only=True)

    class Meta:
        model = FmsTollCharge
        fields = '__all__'
        read_only_fields = ('company',)


class FmsLeaseContractSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsLeaseContract
        fields = '__all__'
        read_only_fields = ('company',)


class FmsCarbonLedgerSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    trip_number = serializers.CharField(source='trip.trip_number', read_only=True)

    class Meta:
        model = FmsCarbonLedger
        fields = '__all__'
        read_only_fields = ('company',)


class FmsYardMovementSerializer(serializers.ModelSerializer):
    depot_code = serializers.CharField(source='depot.code', read_only=True)
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)

    class Meta:
        model = FmsYardMovement
        fields = '__all__'
        read_only_fields = ('company',)


class FmsRoleScopeSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    depot_code = serializers.CharField(source='depot.code', read_only=True)

    class Meta:
        model = FmsRoleScope
        fields = '__all__'
        read_only_fields = ('company',)


class FmsIntegrationEndpointSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsIntegrationEndpoint
        fields = '__all__'
        read_only_fields = ('company',)


class FmsAuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source='actor.username', read_only=True)

    class Meta:
        model = FmsAuditLog
        fields = '__all__'


class FmsOfflineInspectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsOfflineInspection
        fields = '__all__'
        read_only_fields = ('company',)


class FmsFleetAlertSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    depot_code = serializers.CharField(source='depot.code', read_only=True)

    class Meta:
        model = FmsFleetAlert
        fields = '__all__'
        read_only_fields = ('company',)


class FmsRtiAssetSerializer(serializers.ModelSerializer):
    fleet_number = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    depot_code = serializers.CharField(source='depot.code', read_only=True)

    class Meta:
        model = FmsRtiAsset
        fields = '__all__'
        read_only_fields = ('company',)


class FmsTripReferenceSerializer(serializers.ModelSerializer):
    vehicle_fleet = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    driver_name = serializers.CharField(source='driver.full_name', read_only=True)

    class Meta:
        model = FmsTripReference
        fields = '__all__'
        read_only_fields = ('company',)


class FmsVendorContractSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsVendorContract
        fields = '__all__'
        read_only_fields = ('company',)


class FmsInsuranceClaimSerializer(serializers.ModelSerializer):
    vehicle_fleet = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    incident_code = serializers.CharField(source='incident.incident_code', read_only=True)

    class Meta:
        model = FmsInsuranceClaim
        fields = '__all__'
        read_only_fields = ('company',)


class FmsGeofenceEventSerializer(serializers.ModelSerializer):
    vehicle_fleet = serializers.CharField(source='vehicle.fleet_number', read_only=True)
    geofence_name = serializers.CharField(source='geofence.name', read_only=True)

    class Meta:
        model = FmsGeofenceEvent
        fields = '__all__'
        read_only_fields = ('company',)


class FmsIntegrationMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = FmsIntegrationMessage
        fields = '__all__'
        read_only_fields = ('company',)
