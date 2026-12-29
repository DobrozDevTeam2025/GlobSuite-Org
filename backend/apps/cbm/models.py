"""
Proxy model definition for apps.cbm importing models from cbm_models.py
"""
from apps.cbm.cbm_models import (
    CbmEnquiry,
    CbmQuotation,
    CbmBooking,
    CbmCargoLine,
    CbmCapacityHold,
    CbmCarrierSubmission,
    CbmCutoffSchedule,
    CbmDocument,
    CbmAmendment,
    CbmHandover
)

__all__ = [
    'CbmEnquiry',
    'CbmQuotation',
    'CbmBooking',
    'CbmCargoLine',
    'CbmCapacityHold',
    'CbmCarrierSubmission',
    'CbmCutoffSchedule',
    'CbmDocument',
    'CbmAmendment',
    'CbmHandover',
]
