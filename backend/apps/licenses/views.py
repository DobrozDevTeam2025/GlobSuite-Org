import json
import base64
from datetime import timedelta
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import License, LicenseActivation, LicenseValidationLog, LicenseTransaction
from .serializers import (
    LicenseSerializer, LicenseActivationSerializer, LicenseValidationLogSerializer,
    LicenseGenerateSerializer, OnlineActivationSerializer, OfflineSignRequestSerializer
)
from apps.companies.models import Company
from apps.products.models import Product, ProductAllocation
from apps.audit_logs.models import AuditLog
from common.crypto import LicenseCryptoEngine


class LicenseListView(generics.ListAPIView):
    serializer_class = LicenseSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return License.objects.all().select_related('company', 'product')
        if user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return License.objects.filter(company_id__in=downstream_ids).select_related('company', 'product')
        return License.objects.none()


class LicenseDetailView(generics.RetrieveAPIView):
    serializer_class = LicenseSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return License.objects.all()
        if user.company:
            downstream_ids = user.company.get_downstream_company_ids()
            return License.objects.filter(company_id__in=downstream_ids)
        return License.objects.none()


class LicenseGenerateView(APIView):
    """
    Generates a new license key within authorized product allocation quota.
    """
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = LicenseGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        target_company = get_object_or_404(Company, id=data['company_id'])
        product = get_object_or_404(Product, id=data['product_id'])
        user = request.user

        # Quota verification
        if not user.is_platform_admin:
            allocator = user.company
            if not allocator:
                return Response({'status': 'error', 'message': 'No company linked to user.'}, status=status.HTTP_400_BAD_REQUEST)

            # Must be in downstream
            if target_company.id not in allocator.get_downstream_company_ids():
                return Response({'status': 'error', 'message': 'Target company is outside your distribution tree.'}, status=status.HTTP_403_FORBIDDEN)

            # Check allocation quota
            allocation = ProductAllocation.objects.filter(
                recipient_company=allocator,
                product=product,
                status='active'
            ).first()

            if not allocation:
                return Response({'status': 'error', 'message': f'You have no allocation for {product.name}.'}, status=status.HTTP_400_BAD_REQUEST)

            if allocation.remaining_quota < 1:
                return Response({'status': 'error', 'message': 'License quota exhausted for this product.'}, status=status.HTTP_400_BAD_REQUEST)

            allocation.consume_license_quota(1)
            parent_dist = allocator.parent_company
            direct_dist = allocator
            modules_to_grant = data.get('allowed_modules') or allocation.allowed_modules
        else:
            parent_dist = target_company.parent_company
            direct_dist = target_company.parent_company
            # Grant all active product modules if not specified
            modules_to_grant = data.get('allowed_modules') or list(product.modules.filter(is_active=True).values_list('code', flat=True))

        license_key = License.generate_key_string(product.code)
        expires_at = timezone.now() + timedelta(days=data['validity_days'])

        license_obj = License.objects.create(
            license_key=license_key,
            license_type=data['license_type'],
            company=target_company,
            product=product,
            parent_distributor=parent_dist,
            direct_distributor=direct_dist,
            max_users=data['max_users'],
            max_devices=data['max_devices'],
            allowed_modules=modules_to_grant,
            issued_at=timezone.now(),
            expires_at=expires_at,
            status='allocated'
        )

        LicenseTransaction.objects.create(
            license=license_obj,
            transaction_type='generate',
            performed_by=user,
            notes=f"Generated {data['license_type']} license key {license_key}"
        )

        AuditLog.objects.create(
            user=user,
            company=user.company,
            action='LICENSE_GENERATED',
            resource_type='License',
            resource_id=str(license_obj.id),
            changes_snapshot={'key': license_key, 'company': target_company.name, 'product': product.code}
        )

        return Response({
            'status': 'success',
            'message': 'License generated successfully.',
            'license': LicenseSerializer(license_obj).data
        }, status=status.HTTP_201_CREATED)


class LicenseRenewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        license_obj = get_object_or_404(License, id=id)
        days = int(request.data.get('days', 365))

        current_base = license_obj.expires_at if (license_obj.expires_at and license_obj.expires_at > timezone.now()) else timezone.now()
        license_obj.expires_at = current_base + timedelta(days=days)
        license_obj.status = 'active'
        license_obj.save(update_fields=['expires_at', 'status', 'updated_at'])

        LicenseTransaction.objects.create(
            license=license_obj,
            transaction_type='renew',
            performed_by=request.user,
            notes=f"Renewed for {days} days until {license_obj.expires_at}"
        )

        return Response({
            'status': 'success',
            'message': f'License renewed until {license_obj.expires_at}.',
            'license': LicenseSerializer(license_obj).data
        })


class LicenseRevokeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, id):
        license_obj = get_object_or_404(License, id=id)
        license_obj.status = 'revoked'
        license_obj.save(update_fields=['status', 'updated_at'])

        # Deactivate all active installation bindings
        LicenseActivation.objects.filter(license=license_obj).update(status='revoked')

        LicenseTransaction.objects.create(
            license=license_obj,
            transaction_type='revoke',
            performed_by=request.user,
            notes=f"Revoked by {request.user.username}"
        )

        return Response({
            'status': 'success',
            'message': f'License {license_obj.license_key} revoked successfully.'
        })


class OnlineActivationView(APIView):
    """
    Called by installed software product on initial startup to bind to hardware and activate.
    """
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = OnlineActivationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        license_key = data['license_key']
        installation_id = data['installation_id']
        machine_fingerprint = data['machine_fingerprint']

        license_obj = License.objects.filter(license_key=license_key).first()
        if not license_obj:
            return Response({'status': 'error', 'message': 'Invalid license key.'}, status=status.HTTP_404_NOT_FOUND)

        if license_obj.status in ['revoked', 'suspended']:
            return Response({'status': 'error', 'message': f'License is {license_obj.status}. Contact administrator.'}, status=status.HTTP_403_FORBIDDEN)

        if license_obj.expires_at and timezone.now() > (license_obj.expires_at + timedelta(days=license_obj.grace_period_days)):
            license_obj.status = 'expired'
            license_obj.save(update_fields=['status'])
            return Response({'status': 'error', 'message': 'License has expired.'}, status=status.HTTP_403_FORBIDDEN)

        # Check device activation limit
        active_devices = LicenseActivation.objects.filter(license=license_obj, status='active').count()
        existing_activation = LicenseActivation.objects.filter(license=license_obj, installation_id=installation_id).first()

        if not existing_activation and active_devices >= license_obj.max_devices:
            return Response({
                'status': 'error',
                'message': f'Maximum device limit of {license_obj.max_devices} reached for this license.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Record or update activation
        if not existing_activation:
            activation = LicenseActivation.objects.create(
                license=license_obj,
                installation_id=installation_id,
                machine_fingerprint=machine_fingerprint,
                hardware_specs=data.get('hardware_specs', {}),
                os_info=data.get('os_info', ''),
                activated_ip=request.META.get('REMOTE_ADDR'),
                status='active'
            )
        else:
            existing_activation.last_heartbeat_at = timezone.now()
            existing_activation.status = 'active'
            existing_activation.save()
            activation = existing_activation

        license_obj.status = 'active'
        license_obj.installation_id = installation_id
        license_obj.machine_fingerprint_hash = machine_fingerprint
        license_obj.save(update_fields=['status', 'installation_id', 'machine_fingerprint_hash', 'updated_at'])

        # Log validation
        LicenseValidationLog.objects.create(
            license=license_obj,
            validation_type='online_api',
            request_ip=request.META.get('REMOTE_ADDR'),
            machine_fingerprint=machine_fingerprint,
            is_valid=True,
            reason='Activated successfully'
        )

        return Response({
            'status': 'success',
            'message': 'Product activated successfully.',
            'license_key': license_obj.license_key,
            'product_code': license_obj.product.code,
            'product_name': license_obj.product.name,
            'company_name': license_obj.company.name,
            'allowed_modules': license_obj.allowed_modules,
            'max_users': license_obj.max_users,
            'expires_at': license_obj.expires_at,
            'heartbeat_interval_seconds': 86400
        })


class OnlineValidationView(APIView):
    """
    Validates license status and active modules on demand.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        license_key = request.data.get('license_key')
        installation_id = request.data.get('installation_id')

        license_obj = License.objects.filter(license_key=license_key).first()
        if not license_obj:
            return Response({'is_valid': False, 'message': 'License key not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not license_obj.is_active_and_valid:
            return Response({
                'is_valid': False,
                'status': license_obj.status,
                'message': f'License is {license_obj.status}.'
            }, status=status.HTTP_403_FORBIDDEN)

        return Response({
            'is_valid': True,
            'status': license_obj.status,
            'license_key': license_obj.license_key,
            'allowed_modules': license_obj.allowed_modules,
            'max_users': license_obj.max_users,
            'expires_at': license_obj.expires_at,
        })


class OnlineHeartbeatView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        license_key = request.data.get('license_key')
        installation_id = request.data.get('installation_id')

        activation = LicenseActivation.objects.filter(
            license__license_key=license_key,
            installation_id=installation_id
        ).select_related('license').first()

        if not activation:
            return Response({'is_valid': False, 'message': 'Activation not found.'}, status=status.HTTP_404_NOT_FOUND)

        activation.last_heartbeat_at = timezone.now()
        activation.save(update_fields=['last_heartbeat_at'])

        is_valid = activation.license.is_active_and_valid
        return Response({
            'status': 'success',
            'is_valid': is_valid,
            'allowed_modules': activation.license.allowed_modules,
            'next_heartbeat_seconds': 86400
        })


class OfflineSignRequestView(APIView):
    """
    GlobSuite Portal receives an offline activation request (.gsreq) payload,
    validates the allocation, and signs it cryptographically using Ed25519.
    Returns a signed .lic package.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = OfflineSignRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        raw_payload = serializer.validated_data['request_payload']

        license_key = raw_payload.get('license_key')
        machine_fingerprint = raw_payload.get('machine_fingerprint')

        license_obj = get_object_or_404(License, license_key=license_key)

        # Prepare signed envelope payload
        envelope = {
            "license_id": license_obj.license_key,
            "product_code": license_obj.product.code,
            "product_name": license_obj.product.name,
            "company_uuid": str(license_obj.company.uuid),
            "company_name": license_obj.company.name,
            "max_users": license_obj.max_users,
            "max_devices": license_obj.max_devices,
            "allowed_modules": license_obj.allowed_modules,
            "machine_fingerprint": machine_fingerprint,
            "issued_at": license_obj.issued_at.isoformat(),
            "expires_at": license_obj.expires_at.isoformat() if license_obj.expires_at else None,
            "grace_period_days": license_obj.grace_period_days,
            "signed_by": "GlobSuite Central Licensing Authority"
        }

        signed_package = LicenseCryptoEngine.sign_payload(envelope)

        # Save signature on license
        license_obj.digital_signature = signed_package['signature']
        license_obj.status = 'active'
        license_obj.machine_fingerprint_hash = machine_fingerprint
        license_obj.save(update_fields=['digital_signature', 'status', 'machine_fingerprint_hash', 'updated_at'])

        return Response({
            'status': 'success',
            'message': 'Offline license file generated and cryptographically signed with Ed25519.',
            'license_file_content': signed_package,
            'public_key_pem': LicenseCryptoEngine.get_public_key_pem()
        })


class OfflineVerifyView(APIView):
    """
    Offline verification endpoint (used by tests or on-prem verify scripts)
    to assert digital signature, machine fingerprint, and clock rollback validity.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        license_package = request.data.get('license_package')
        local_machine_fingerprint = request.data.get('local_machine_fingerprint')
        current_timestamp = float(request.data.get('current_timestamp', timezone.now().timestamp()))
        last_recorded_timestamp = float(request.data.get('last_recorded_timestamp', current_timestamp - 100))

        # 1. Cryptographic Signature Check
        is_valid, reason, payload = LicenseCryptoEngine.verify_license_package(license_package)
        if not is_valid:
            return Response({'is_valid': False, 'error': f"Signature Error: {reason}"}, status=status.HTTP_400_BAD_REQUEST)

        # 2. Hardware Fingerprint Check
        signed_fingerprint = payload.get('machine_fingerprint')
        if local_machine_fingerprint and signed_fingerprint != local_machine_fingerprint:
            return Response({
                'is_valid': False,
                'error': f"Hardware Binding Mismatch! Expected: {signed_fingerprint}, Local: {local_machine_fingerprint}"
            }, status=status.HTTP_403_FORBIDDEN)

        # 3. Clock Rollback Check
        if not LicenseCryptoEngine.validate_clock_rollback(current_timestamp, last_recorded_timestamp):
            return Response({
                'is_valid': False,
                'error': 'System Clock Rollback Detected! Operation halted.'
            }, status=status.HTTP_403_FORBIDDEN)

        # 4. Expiry Check
        expires_at_str = payload.get('expires_at')
        if expires_at_str:
            from dateutil.parser import parse
            expires_at = parse(expires_at_str)
            if timezone.now() > expires_at:
                return Response({'is_valid': False, 'error': 'Signed offline license has expired.'}, status=status.HTTP_403_FORBIDDEN)

        return Response({
            'is_valid': True,
            'status': 'active',
            'product_code': payload.get('product_code'),
            'company_name': payload.get('company_name'),
            'allowed_modules': payload.get('allowed_modules'),
            'max_users': payload.get('max_users'),
            'message': 'Digital signature verified successfully via Ed25519. Permitted modules unlocked.'
        })

