import time
import uuid
from django.utils.deprecation import MiddlewareMixin


class SecurityHeadersAndTelemetryMiddleware(MiddlewareMixin):
    """
    Applies OWASP defensive response headers, correlation IDs, and captures
    security-sensitive API activity events into sec_api_activity_logs.
    """
    TRACKED_PREFIXES = ('/api/v1/auth/', '/api/v1/security/', '/api/v1/roles/', '/api/v1/companies/', '/api/v1/audit-logs/')

    def process_request(self, request):
        request._sec_start_time = time.monotonic()
        request.correlation_id = request.META.get('HTTP_X_CORRELATION_ID') or uuid.uuid4().hex

    def process_response(self, request, response):
        corr_id = getattr(request, 'correlation_id', uuid.uuid4().hex)
        response['X-Correlation-ID'] = corr_id
        response['X-Content-Type-Options'] = 'nosniff'
        response['X-Frame-Options'] = 'DENY'
        response['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response['Permissions-Policy'] = 'camera=(self), geolocation=(self), microphone=()'
        response['Content-Security-Policy'] = (
            "default-src 'self'; "
            "img-src 'self' data: https:; "
            "style-src 'self' 'unsafe-inline'; "
            "script-src 'self'; "
            "frame-ancestors 'none'; "
            "base-uri 'self'"
        )
        response['Cache-Control'] = 'no-store' if request.path.startswith('/api/v1/') else response.get('Cache-Control', 'no-cache')

        path = request.path or ''
        if any(path.startswith(p) for p in self.TRACKED_PREFIXES) or response.status_code in (401, 403, 429):
            try:
                from apps.security.models import SecApiActivityLog
                duration = int((time.monotonic() - getattr(request, '_sec_start_time', time.monotonic())) * 1000)
                user = getattr(request, 'user', None)
                uid = user if (user and getattr(user, 'is_authenticated', False)) else None
                cid = getattr(uid, 'company', None) if uid else None
                SecApiActivityLog.objects.create(
                    correlation_id=corr_id,
                    user=uid,
                    company=cid,
                    method=(request.method or 'GET')[:12],
                    path=path[:255],
                    status_code=response.status_code,
                    ip_address=(request.META.get('REMOTE_ADDR') or '')[:64],
                    duration_ms=max(0, duration),
                )
            except Exception:
                pass
        return response
