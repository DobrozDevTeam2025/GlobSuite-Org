from datetime import timedelta
import hashlib
import secrets
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import models
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from apps.audit_logs.models import AuditLog
from apps.security.models import SecLoginEvent, SecMfaChallenge, SecPasswordResetToken, SecUserSession
from apps.security.sec_validators import SecTotpService
from .models import PlatformUser
from .serializers import (
    LoginSerializer,
    MFASerializer,
    PasswordChangeSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    PlatformUserCreateSerializer,
    PlatformUserSerializer,
)


def _client_ip(request) -> str:
    xff = request.META.get('HTTP_X_FORWARDED_FOR', '')
    if xff:
        return xff.split(',')[0].strip()[:64]
    return (request.META.get('REMOTE_ADDR') or '')[:64]


def _ua(request) -> str:
    return (request.META.get('HTTP_USER_AGENT') or '')[:500]


def _issue_session_tokens(user: PlatformUser, request):
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)
    refresh_token = str(refresh)
    jti = str(refresh.get('jti', ''))

    SecUserSession.objects.create(
        user=user,
        company=user.company,
        jti=jti,
        ip_address=_client_ip(request),
        user_agent=_ua(request),
        expires_at=timezone.now() + timedelta(days=7),
    )

    if user.is_platform_admin:
        portal_type = 'super_admin'
        dashboard_url = '/admin/dashboard'
    elif user.company and user.company.company_type.can_distribute:
        portal_type = 'distributor'
        dashboard_url = '/distributor/dashboard'
    else:
        portal_type = 'customer'
        dashboard_url = '/tenant/dashboard'

    return access_token, refresh_token, portal_type, dashboard_url


def _record_login_event(user, company, identifier, event_type, success, request, failure_reason=''):
    ip = _client_ip(request)
    recent_failures = SecLoginEvent.objects.filter(
        ip_address=ip, success=False, timestamp__gte=timezone.now() - timedelta(minutes=15)
    ).count()
    suspicious = (not success and recent_failures >= 2) or event_type == 'LOCKOUT_TRIGGERED'

    SecLoginEvent.objects.create(
        user=user,
        company=company,
        identifier_attempted=(identifier or '')[:200],
        event_type=event_type,
        success=success,
        ip_address=ip,
        user_agent=_ua(request),
        device_summary=('Mobile' if 'Mobile' in _ua(request) else 'Web Browser'),
        is_suspicious=suspicious,
        failure_reason=(failure_reason or '')[:255],
    )
    AuditLog.objects.create(
        user=user,
        company=company,
        action='USER_LOGIN' if success else event_type,
        resource_type='PlatformUser',
        resource_id=str(user.id) if user else 'UNKNOWN',
        ip_address=ip or None,
        user_agent=_ua(request),
        changes_snapshot={'identifier': identifier, 'success': success, 'suspicious': suspicious},
    )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_login'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        username_or_email = serializer.validated_data['username_or_email']
        password = serializer.validated_data['password']

        user = PlatformUser.objects.filter(
            models.Q(email__iexact=username_or_email) | models.Q(username__iexact=username_or_email)
        ).first()

        if not user:
            _record_login_event(None, None, username_or_email, 'LOGIN_FAILED', False, request, 'Unknown account identifier')
            return Response({
                'status': 'error',
                'message': 'Invalid username/email or password.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        if user.is_locked_out:
            remaining = max(1, (user.lockout_until - timezone.now()).seconds // 60 + 1)
            _record_login_event(user, user.company, username_or_email, 'LOCKOUT_TRIGGERED', False, request, 'Account locked')
            return Response({
                'status': 'error',
                'message': f'Account temporarily locked due to multiple failed attempts. Try again in {remaining} minutes.'
            }, status=status.HTTP_429_TOO_MANY_REQUESTS)

        if not user.check_password(password):
            user.record_failed_attempt()
            ev_type = 'LOCKOUT_TRIGGERED' if user.is_locked_out else 'LOGIN_FAILED'
            _record_login_event(user, user.company, username_or_email, ev_type, False, request, 'Invalid password')
            return Response({
                'status': 'error',
                'message': 'Invalid username/email or password.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            _record_login_event(user, user.company, username_or_email, 'LOGIN_FAILED', False, request, 'Inactive user')
            return Response({
                'status': 'error',
                'message': 'Account is inactive or disabled. Contact administrator.'
            }, status=status.HTTP_403_FORBIDDEN)

        user.reset_failed_attempts()
        user.last_login_at = timezone.now()
        user.save(update_fields=['last_login_at'])

        if user.mfa_enabled:
            otp_hash = ''
            if not user.mfa_secret:
                raw_otp = f"{secrets.randbelow(900000) + 100000}"
                salt = secrets.token_hex(8)
                otp_hash = f"{salt}${hashlib.sha256(f'{salt}:{raw_otp}'.encode('utf-8')).hexdigest()}"
            challenge = SecMfaChallenge.objects.create(
                user=user,
                otp_hash=otp_hash,
                expires_at=timezone.now() + timedelta(minutes=5),
            )
            return Response({
                'status': 'mfa_required',
                'mfa_token': str(challenge.challenge_token),
                'message': 'MFA verification code required.',
            })

        access_token, refresh_token, portal_type, dashboard_url = _issue_session_tokens(user, request)
        _record_login_event(user, user.company, username_or_email, 'LOGIN_SUCCESS', True, request)

        return Response({
            'status': 'success',
            'access': access_token,
            'refresh': refresh_token,
            'user': PlatformUserSerializer(user).data,
            'portal_type': portal_type,
            'dashboard_url': dashboard_url,
        })


class MFAVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_login'

    def post(self, request):
        serializer = MFASerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data['code'].strip()
        token = serializer.validated_data['mfa_token'].strip()

        challenge = SecMfaChallenge.objects.select_related('user').filter(
            challenge_token=token,
            verified_at__isnull=True,
            expires_at__gt=timezone.now(),
        ).first() if len(token) >= 32 else None

        if not challenge:
            return Response({'status': 'error', 'message': 'Invalid or expired MFA session.'}, status=status.HTTP_400_BAD_REQUEST)

        user = challenge.user
        if not user.is_active or user.is_locked_out:
            return Response({'status': 'error', 'message': 'Account inactive or locked.'}, status=status.HTTP_403_FORBIDDEN)

        if challenge.attempts >= challenge.max_attempts:
            return Response({'status': 'error', 'message': 'Maximum MFA verification attempts exceeded.'}, status=status.HTTP_429_TOO_MANY_REQUESTS)

        valid = False
        if user.mfa_secret:
            valid = SecTotpService.verify_code(user.mfa_secret, code)
        elif challenge.otp_hash and '$' in challenge.otp_hash:
            salt, expected = challenge.otp_hash.split('$', 1)
            actual = hashlib.sha256(f'{salt}:{code}'.encode('utf-8')).hexdigest()
            valid = secrets.compare_digest(actual, expected)

        if not valid:
            challenge.attempts += 1
            challenge.save(update_fields=['attempts'])
            _record_login_event(user, user.company, user.email, 'MFA_FAILED', False, request, 'Invalid MFA OTP')
            return Response({'status': 'error', 'message': 'Invalid verification code.'}, status=status.HTTP_400_BAD_REQUEST)

        challenge.verified_at = timezone.now()
        challenge.save(update_fields=['verified_at'])

        access_token, refresh_token, portal_type, dashboard_url = _issue_session_tokens(user, request)
        _record_login_event(user, user.company, user.email, 'MFA_VERIFIED', True, request)

        return Response({
            'status': 'success',
            'access': access_token,
            'refresh': refresh_token,
            'user': PlatformUserSerializer(user).data,
            'portal_type': portal_type,
            'dashboard_url': dashboard_url,
        })


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_str = request.data.get('refresh')
        if refresh_str:
            try:
                tok = RefreshToken(refresh_str)
                jti = str(tok.get('jti', ''))
                tok.blacklist()
                SecUserSession.objects.filter(user=request.user, jti=jti, is_revoked=False).update(
                    is_revoked=True, revoked_at=timezone.now(), revoked_reason='User Logout'
                )
            except Exception:
                pass
        _record_login_event(request.user, request.user.company, request.user.email, 'LOGOUT', True, request)
        return Response({'status': 'success', 'message': 'Logged out securely.'})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_reset'

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
        user = PlatformUser.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            raw_token = secrets.token_urlsafe(24)
            tok_hash = hashlib.sha256(raw_token.encode('utf-8')).hexdigest()
            SecPasswordResetToken.objects.create(
                token_hash=tok_hash,
                user=user,
                requested_ip=_client_ip(request),
                expires_at=timezone.now() + timedelta(minutes=15),
            )
            AuditLog.objects.create(
                user=user, company=user.company, action='PASSWORD_RESET_REQUESTED',
                resource_type='PlatformUser', resource_id=str(user.id), ip_address=_client_ip(request) or None,
            )
        return Response({
            'status': 'success',
            'message': 'If an active account matches that email, password reset instructions have been queued by your tenant mail policy.',
        })


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth_reset'

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
        reset_code = serializer.validated_data['reset_code'].strip()
        new_password = serializer.validated_data['new_password']

        user = PlatformUser.objects.filter(email__iexact=email, is_active=True).first()
        if not user:
            return Response({'status': 'error', 'message': 'Invalid or expired reset code.'}, status=status.HTTP_400_BAD_REQUEST)

        tok_hash = hashlib.sha256(reset_code.encode('utf-8')).hexdigest()
        rec = SecPasswordResetToken.objects.filter(
            user=user, token_hash=tok_hash, used_at__isnull=True, expires_at__gt=timezone.now()
        ).first()
        if not rec:
            return Response({'status': 'error', 'message': 'Invalid or expired reset code.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_password(new_password, user)
        except DjangoValidationError as exc:
            return Response({'status': 'error', 'message': ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.reset_failed_attempts()
        user.save()

        rec.used_at = timezone.now()
        rec.save(update_fields=['used_at'])

        # Revoke all active refresh tokens upon password reset
        for ot in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=ot)
        SecUserSession.objects.filter(user=user, is_revoked=False).update(
            is_revoked=True, revoked_at=timezone.now(), revoked_reason='Password Reset'
        )
        _record_login_event(user, user.company, user.email, 'PASSWORD_RESET', True, request)

        return Response({'status': 'success', 'message': 'Password reset completed and active sessions revoked.'})


class PasswordChangeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data['current_password']):
            return Response({'status': 'error', 'message': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(serializer.validated_data['new_password'], user)
        except DjangoValidationError as exc:
            return Response({'status': 'error', 'message': ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(serializer.validated_data['new_password'])
        user.save()
        AuditLog.objects.create(
            user=user, company=user.company, action='PASSWORD_CHANGED',
            resource_type='PlatformUser', resource_id=str(user.id), ip_address=_client_ip(request) or None,
        )
        return Response({'status': 'success', 'message': 'Password updated successfully.'})


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        serializer = PlatformUserSerializer(user)
        company_data = None
        licensed_modules = []

        if user.company:
            from apps.companies.serializers import CompanySerializer
            from apps.licenses.models import License
            company_data = CompanySerializer(user.company).data
            active_licenses = License.objects.filter(company=user.company, status='active')
            for lic in active_licenses:
                licensed_modules.extend(lic.allowed_modules or [])
            licensed_modules = list(set(licensed_modules))

        return Response({
            'user': serializer.data,
            'company': company_data,
            'licensed_modules': licensed_modules,
            'is_platform_admin': user.is_platform_admin,
            'is_company_admin': user.is_company_admin,
        })


class UserListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        return PlatformUserCreateSerializer if self.request.method == 'POST' else PlatformUserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return PlatformUser.objects.all()
        if user.company:
            return PlatformUser.objects.filter(company=user.company)
        return PlatformUser.objects.filter(id=user.id)

    def perform_create(self, serializer):
        user = self.request.user
        if not (user.is_platform_admin or user.is_company_admin):
            raise PermissionDenied("Only Platform Admins or Company Admins can create users.")
        if not user.is_platform_admin:
            if serializer.validated_data.get('is_platform_admin') or serializer.validated_data.get('platform_role'):
                raise PermissionDenied("Company Admins cannot grant Platform Admin privileges.")
            created = serializer.save(company=user.company, is_platform_admin=False, platform_role=None)
        else:
            created = serializer.save()

        AuditLog.objects.create(
            user=user, company=created.company or user.company, action='USER_CREATED',
            resource_type='PlatformUser', resource_id=str(created.id),
            ip_address=_client_ip(self.request) or None,
            changes_snapshot={'email': created.email, 'company_role': created.company_role},
        )


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PlatformUserSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'id'

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_admin:
            return PlatformUser.objects.all()
        if user.company and user.is_company_admin:
            return PlatformUser.objects.filter(company=user.company)
        return PlatformUser.objects.filter(id=user.id)

    def perform_update(self, serializer):
        actor = self.request.user
        target = self.get_object()
        privileged_fields = ('is_platform_admin', 'platform_role', 'is_company_admin', 'company_role', 'is_active', 'is_verified', 'allowed_modules', 'company')

        if not actor.is_platform_admin:
            if not actor.is_company_admin:
                # Regular user can only update their own non-privileged profile fields
                for field in privileged_fields:
                    if field in serializer.validated_data and serializer.validated_data[field] != getattr(target, field):
                        raise PermissionDenied(f"Insufficient privilege to modify '{field}'.")
            else:
                if target.company_id != actor.company_id:
                    raise PermissionDenied("Cannot modify users outside your company.")
                if serializer.validated_data.get('is_platform_admin') or serializer.validated_data.get('platform_role'):
                    raise PermissionDenied("Company Admins cannot grant Platform Admin privileges.")
                if 'company' in serializer.validated_data and serializer.validated_data['company'] != actor.company:
                    raise PermissionDenied("Cannot reassign user to a different tenant company.")

        updated = serializer.save()
        AuditLog.objects.create(
            user=actor, company=updated.company or actor.company, action='USER_UPDATED',
            resource_type='PlatformUser', resource_id=str(updated.id),
            ip_address=_client_ip(self.request) or None,
        )

    def perform_destroy(self, instance):
        actor = self.request.user
        if not (actor.is_platform_admin or (actor.is_company_admin and instance.company_id == actor.company_id)):
            raise PermissionDenied("Only authorized administrators can delete users.")
        if instance.id == actor.id:
            raise PermissionDenied("You cannot delete your own active session account.")
        AuditLog.objects.create(
            user=actor, company=instance.company or actor.company, action='USER_DELETED',
            resource_type='PlatformUser', resource_id=str(instance.id),
            changes_snapshot={'email': instance.email},
        )
        instance.delete()
