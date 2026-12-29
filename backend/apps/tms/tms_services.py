from decimal import Decimal
from django.utils import timezone
from .tms_models import (
    TmsCustomer, TmsEnquiry, TmsQuotation, TmsQuotationItem, TmsBooking,
    TmsCarrier, TmsVehicle, TmsDriver, TmsShipment, TmsShipmentLeg,
    TmsTrip, TmsTrackingEvent, TmsStatusHistory, TmsCustomsDeclaration,
    TmsPodRecord, TmsCustomerInvoice, TmsVendorBill, TmsShipmentProfitability
)


class TmsLifecycleService:
    """
    Automates and enforces the full lifecycle pipeline of GlobSuite TMS:
    Enquiry -> Quotation -> Booking -> Shipment -> Planning -> Allocation ->
    Pickup -> In-Transit -> Customs -> Delivery -> POD -> Invoice -> Vendor Bill -> Profitability.
    """

    @staticmethod
    def approve_quotation(quotation: TmsQuotation, user=None):
        quotation.status = 'ACCEPTED'
        quotation.approved_by = user
        quotation.save(update_fields=['status', 'approved_by', 'updated_at'])

        if quotation.enquiry:
            quotation.enquiry.status = 'WON'
            quotation.enquiry.save(update_fields=['status', 'updated_at'])

        return quotation

    @staticmethod
    def convert_booking_to_master_shipment(booking: TmsBooking, user=None):
        """
        Creates a live master shipment directly from an approved booking.
        """
        enquiry = booking.quotation.enquiry if booking.quotation else None
        shipment_num = f"GS-SHP-{timezone.now().strftime('%Y%m%d')}-{TmsShipment.objects.count() + 101}"

        shipment = TmsShipment.objects.create(
            company=booking.company,
            customer=booking.customer,
            booking=booking,
            enquiry=enquiry,
            shipment_number=shipment_num,
            waybill_number=f"AWB-{timezone.now().strftime('%m%d')}-{TmsShipment.objects.count() + 500}",
            transport_mode=enquiry.transport_mode if enquiry else 'ROAD_FTL',
            status='SHIPMENT_CREATED',
            shipper_name=enquiry.shipper_name if enquiry else booking.customer.name,
            shipper_address=booking.customer.billing_address or "Main Logistics Depot",
            consignee_name=enquiry.consignee_name if enquiry else "Global Consignee Corp",
            consignee_address="Port Hub Delivery Warehouse, Berth 12",
            origin_hub=enquiry.origin_city if enquiry else "Rotterdam Port Terminal",
            origin_country=enquiry.origin_country if enquiry else "Netherlands",
            destination_hub=enquiry.destination_city if enquiry else "Felixstowe Logistics Hub",
            destination_country=enquiry.destination_country if enquiry else "United Kingdom",
            package_count=enquiry.package_count if enquiry else 10,
            package_type=enquiry.package_type if enquiry else "Euro Pallets",
            gross_weight_kg=enquiry.gross_weight_kg if enquiry else Decimal('18500.00'),
            chargeable_weight_kg=enquiry.gross_weight_kg if enquiry else Decimal('18500.00'),
            volume_cbm=enquiry.volume_cbm if enquiry else Decimal('55.000'),
            currency='USD',
            incoterm=enquiry.incoterm if enquiry else 'DAP',
            etd=timezone.now() + timezone.timedelta(days=1),
            eta=timezone.now() + timezone.timedelta(days=5),
        )

        booking.status = 'SHIPMENT_CREATED'
        booking.save(update_fields=['status', 'updated_at'])

        shipment.update_status(
            'SHIPMENT_CREATED',
            remarks=f"Master shipment instantiated from confirmed booking {booking.booking_number}",
            user=user,
            trigger_action="BOOKING_CONVERSION"
        )

        # Initialize Profitability record
        quote_revenue = booking.quotation.total_amount if booking.quotation else Decimal('3800.00')
        TmsShipmentProfitability.objects.get_or_create(
            shipment=shipment,
            defaults={
                'total_revenue': quote_revenue,
                'carrier_direct_cost': quote_revenue * Decimal('0.65'),
                'customs_clearance_cost': Decimal('150.00'),
                'handling_terminal_cost': Decimal('120.00'),
                'other_expenses': Decimal('50.00'),
            }
        )
        shipment.profitability.calculate_margin()

        return shipment

    @staticmethod
    def plan_routing_and_allocate(shipment: TmsShipment, carrier: TmsCarrier, vehicle: TmsVehicle = None, driver: TmsDriver = None, user=None):
        shipment.assigned_carrier = carrier
        shipment.assigned_vehicle = vehicle
        shipment.assigned_driver = driver
        shipment.status = 'CARRIER_ALLOCATED'
        shipment.save(update_fields=['assigned_carrier', 'assigned_vehicle', 'assigned_driver', 'status', 'updated_at'])

        if vehicle:
            vehicle.status = 'ASSIGNED'
            vehicle.save(update_fields=['status'])
        if driver:
            driver.status = 'ON_TRIP'
            driver.save(update_fields=['status'])

        # Auto create 2 standard legs: Pickup & Main Carriage
        TmsShipmentLeg.objects.get_or_create(
            shipment=shipment,
            leg_sequence=1,
            defaults={
                'leg_type': 'PICKUP_HAUL',
                'origin_location': f"{shipment.origin_hub} Shipper Dock",
                'destination_location': f"{shipment.origin_hub} Consolidation Hub",
                'transport_mode': shipment.transport_mode,
                'carrier': carrier,
                'vehicle': vehicle,
                'driver': driver,
                'scheduled_etd': shipment.etd,
                'status': 'PENDING'
            }
        )

        TmsShipmentLeg.objects.get_or_create(
            shipment=shipment,
            leg_sequence=2,
            defaults={
                'leg_type': 'MAIN_LINEHAUL',
                'origin_location': f"{shipment.origin_hub} Consolidation Hub",
                'destination_location': f"{shipment.destination_hub} Delivery Terminal",
                'transport_mode': shipment.transport_mode,
                'carrier': carrier,
                'vehicle': vehicle,
                'driver': driver,
                'scheduled_eta': shipment.eta,
                'status': 'PENDING'
            }
        )

        shipment.update_status(
            'CARRIER_ALLOCATED',
            remarks=f"Allocated Carrier {carrier.name}, Vehicle {vehicle.plate_number if vehicle else 'TBD'}, Driver {driver.full_name if driver else 'TBD'}",
            user=user,
            trigger_action="TRANSPORT_PLANNING"
        )
        return shipment

    @staticmethod
    def post_milestone_and_progress(shipment: TmsShipment, milestone_code, milestone_name, location, description="", lat=None, lng=None, user=None):
        event = TmsTrackingEvent.objects.create(
            shipment=shipment,
            milestone_code=milestone_code,
            milestone_name=milestone_name,
            location=location,
            latitude=lat,
            longitude=lng,
            description=description,
            created_by=user,
            event_time=timezone.now()
        )

        shipment.current_location = location
        # Map milestone code to shipment status
        status_map = {
            'PICKED_UP': 'PICKED_UP',
            'DEPARTED_HUB': 'IN_TRANSIT',
            'IN_TRANSIT': 'IN_TRANSIT',
            'CUSTOMS_BORDER': 'CUSTOMS_INSPECTION',
            'CUSTOMS_CLEARED': 'CUSTOMS_CLEARED',
            'OUT_FOR_DELIVERY': 'OUT_FOR_DELIVERY',
            'DELIVERED': 'DELIVERED',
        }
        if milestone_code in status_map:
            shipment.update_status(
                status_map[milestone_code],
                remarks=f"Milestone reached: {milestone_name} @ {location}. {description}",
                user=user,
                trigger_action="MILESTONE_TELEMATICS"
            )

        return event

    @staticmethod
    def record_pod_and_verify(shipment: TmsShipment, delivered_to_name, condition='INTACT', remarks="", signature="data:image/svg+xml;utf8,<svg></svg>", lat=None, lng=None, user=None):
        pod, _ = TmsPodRecord.objects.get_or_create(
            shipment=shipment,
            defaults={
                'company': shipment.company,
                'pod_number': f"POD-{shipment.shipment_number[-8:]}",
                'delivered_to_name': delivered_to_name,
                'cargo_condition': condition,
                'remarks': remarks,
                'recipient_signature': signature,
                'gps_latitude': lat,
                'gps_longitude': lng,
                'verification_status': 'VERIFIED',
                'verified_by': user,
                'verified_at': timezone.now()
            }
        )

        shipment.actual_delivery = timezone.now()
        shipment.update_status(
            'POD_VERIFIED',
            remarks=f"ePOD digitally signed by {delivered_to_name}. Condition: {condition}. Verified by operations.",
            user=user,
            trigger_action="EPOD_VERIFICATION"
        )

        return pod

    @staticmethod
    def generate_final_invoices_and_settlement(shipment: TmsShipment, user=None):
        # 1. Customer Invoice
        rev_amount = shipment.profitability.total_revenue if hasattr(shipment, 'profitability') else Decimal('4200.00')
        tax_amount = rev_amount * Decimal('0.05')
        inv, _ = TmsCustomerInvoice.objects.get_or_create(
            shipment=shipment,
            defaults={
                'company': shipment.company,
                'customer': shipment.customer,
                'invoice_number': f"INV-{timezone.now().strftime('%Y%m')}-{shipment.id + 2000}",
                'issue_date': timezone.now().date(),
                'due_date': timezone.now().date() + timezone.timedelta(days=30),
                'subtotal': rev_amount,
                'tax_amount': tax_amount,
                'grand_total': rev_amount + tax_amount,
                'paid_amount': rev_amount + tax_amount,
                'payment_status': 'PAID',
                'currency': shipment.currency,
                'payment_reference': f"WIRE-TXN-{shipment.id * 8831}"
            }
        )

        # 2. Vendor Bill for Carrier
        if shipment.assigned_carrier:
            direct_cost = shipment.profitability.carrier_direct_cost if hasattr(shipment, 'profitability') else Decimal('2800.00')
            bill, _ = TmsVendorBill.objects.get_or_create(
                shipment=shipment,
                defaults={
                    'company': shipment.company,
                    'carrier': shipment.assigned_carrier,
                    'bill_number': f"VBL-{timezone.now().strftime('%Y%m')}-{shipment.id + 4000}",
                    'carrier_invoice_no': f"CAR-INV-{shipment.id * 142}",
                    'bill_date': timezone.now().date(),
                    'due_date': timezone.now().date() + timezone.timedelta(days=15),
                    'freight_cost': direct_cost,
                    'detention_cost': Decimal('0.00'),
                    'total_bill_amount': direct_cost,
                    'payment_status': 'PAID',
                    'currency': shipment.currency,
                    'approved_by': user
                }
            )

        # 3. Recalculate Profitability and Lock
        if hasattr(shipment, 'profitability'):
            shipment.profitability.financial_status = 'AUDITED_LOCKED'
            shipment.profitability.calculate_margin()

        shipment.update_status(
            'PROFITABILITY_CLOSED',
            remarks="Full operational and commercial lifecycle concluded. Customer paid; vendor settled; profitability locked.",
            user=user,
            trigger_action="FINANCIAL_AUDIT_CLOSURE"
        )

        return inv

