from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import exception_handler
from rest_framework import status
import logging

logger = logging.getLogger('globsuite.api')


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({
            'count': self.page.paginator.count,
            'total_pages': self.page.paginator.num_pages,
            'current_page': self.page.number,
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'results': data
        })


def custom_exception_handler(exc, context):
    """
    Standardizes error responses across all GlobSuite APIs.
    Format:
    {
        "status": "error",
        "code": "ERROR_CODE",
        "message": "Human-readable summary",
        "errors": [ ... detailed field errors ... ]
    }
    """
    response = exception_handler(exc, context)

    if response is not None:
        customized_data = {
            'status': 'error',
            'status_code': response.status_code,
            'message': 'An error occurred during request processing.',
            'errors': response.data
        }

        if isinstance(response.data, dict) and 'detail' in response.data:
            customized_data['message'] = str(response.data['detail'])
            customized_data['errors'] = response.data['detail']

        response.data = customized_data
    else:
        logger.error(f"Unhandled Server Error: {str(exc)}", exc_info=True)
        return Response({
            'status': 'error',
            'status_code': 500,
            'message': 'Internal Server Error. Please contact GlobSuite administrator.',
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return response

