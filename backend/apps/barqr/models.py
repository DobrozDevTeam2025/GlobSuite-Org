"""
Proxy model definition for apps.barqr importing models from barqr_models.py
"""
from apps.barqr.barqr_models import (
    BarqrScheme,
    BarqrNumberingProfile,
    BarqrIdentifier,
    BarqrLabelTemplate,
    BarqrPrintJob,
    BarqrScanEvent,
    BarqrHandlingUnitRelation,
    BarqrExceptionCase,
    BarqrDevice,
    BarqrPublicVerification
)

__all__ = [
    'BarqrScheme',
    'BarqrNumberingProfile',
    'BarqrIdentifier',
    'BarqrLabelTemplate',
    'BarqrPrintJob',
    'BarqrScanEvent',
    'BarqrHandlingUnitRelation',
    'BarqrExceptionCase',
    'BarqrDevice',
    'BarqrPublicVerification',
]
