"""
Proxy model registry for apps.bsnt importing from bsnt_models.py
"""
from apps.bsnt.bsnt_models import (
    BsntProductTrackingPolicy,
    BsntBatch,
    BsntBatchGenealogy,
    BsntSerialNumber,
    BsntTraceabilityEvent,
    BsntReservationAllocation,
    BsntInspection,
    BsntCertificate,
    BsntRecallCase,
    BsntRecallAffectedUnit,
    BsntReturnRepair,
    BsntApprovalRequest,
    BsntSensorConditionEvent,
    BsntIdentifierException,
)

__all__ = [
    'BsntProductTrackingPolicy',
    'BsntBatch',
    'BsntBatchGenealogy',
    'BsntSerialNumber',
    'BsntTraceabilityEvent',
    'BsntReservationAllocation',
    'BsntInspection',
    'BsntCertificate',
    'BsntRecallCase',
    'BsntRecallAffectedUnit',
    'BsntReturnRepair',
    'BsntApprovalRequest',
    'BsntSensorConditionEvent',
    'BsntIdentifierException',
]
