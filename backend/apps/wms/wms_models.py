import uuid
from decimal import Decimal
from django.db import models
from django.utils import timezone
from common.models import TenantAwareModel, BaseModel


# ==========================================
# 1. WMS WAREHOUSE & HIERARCHY
# ==========================================
class WmsWarehouse(TenantAwareModel):
    WAREHOUSE_TYPES = (
        ('DISTRIBUTION_CENTER', 'Regional Distribution Center'),
        ('3PL_MULTI_TENANT', '3PL / 4PL Multi-Client Facility'),
        ('BONDED_CUSTOMS', 'Customs Bonded Warehouse'),
        ('COLD_STORAGE', 'Cold Chain & Temperature Controlled'),
        ('CROSS_DOCK', 'High-Velocity Cross-Dock Hub'),
        ('FULFILLMENT', 'E-Commerce Fulfilment Center'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_warehouses',
        db_index=True
    )
    code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=255)
    warehouse_type = models.CharField(max_length=32, choices=WAREHOUSE_TYPES, default='3PL_MULTI_TENANT')
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=64, default='Germany')
    postal_code = models.CharField(max_length=30, blank=True)
    total_area_sqm = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('15000.00'))
    capacity_pallet_positions = models.PositiveIntegerField(default=12000)
    is_bonded = models.BooleanField(default=False)
    is_temperature_controlled = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'wms_warehouses'
        ordering = ['name']
        unique_together = ('company', 'code')

    def __str__(self):
        return f"{self.name} ({self.code})"


class WmsZone(BaseModel):
    ZONE_TYPES = (
        ('RECEIVING_STAGING', 'Inbound Receiving & Staging'),
        ('STORAGE_RACK', 'High-Bay Pallet Rack Storage'),
        ('BULK_FLOOR', 'Bulk Floor Stacking'),
        ('COLD_CHAIN', 'Cold Room (-18°C to +4°C)'),
        ('HAZMAT_SECURE', 'Dangerous Goods & Hazmat Secure'),
        ('PICKING_FORWARD', 'Forward Pick & Gravity Flow'),
        ('PACKING_STAGING', 'Packing & Sorting Area'),
        ('CROSS_DOCK', 'High-Velocity Cross-Dock'),
        ('DISPATCH_DOCK', 'Outbound Staging & Dispatch Docks'),
        ('RETURNS_QUARANTINE', 'Returns Assessment & Quarantine'),
    )

    TEMPERATURE_CLASSES = (
        ('AMBIENT', 'Ambient Controlled (+15°C to +25°C)'),
        ('CHILLED', 'Chilled Refrigerated (+2°C to +8°C)'),
        ('FROZEN', 'Deep Frozen (-18°C to -25°C)'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='zones'
    )
    code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=150)
    zone_type = models.CharField(max_length=32, choices=ZONE_TYPES, default='STORAGE_RACK')
    temperature_class = models.CharField(max_length=20, choices=TEMPERATURE_CLASSES, default='AMBIENT')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'wms_zones'
        ordering = ['warehouse', 'code']
        unique_together = ('warehouse', 'code')

    def __str__(self):
        return f"[{self.warehouse.code}] Zone {self.code} - {self.name}"


class WmsBin(BaseModel):
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='bins'
    )
    zone = models.ForeignKey(
        WmsZone,
        on_delete=models.CASCADE,
        related_name='bins'
    )
    bin_code = models.CharField(max_length=64, db_index=True)  # e.g. A01-R02-S03-B01
    aisle = models.CharField(max_length=20, default='A01')
    rack = models.CharField(max_length=20, default='R01')
    shelf = models.CharField(max_length=20, default='S01')
    bin_tier = models.CharField(max_length=20, default='B01')
    max_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1500.00'))
    max_volume_cbm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('2.40'))
    is_occupied = models.BooleanField(default=False)
    is_blocked = models.BooleanField(default=False)
    putaway_sequence = models.PositiveIntegerField(default=100)
    pick_sequence = models.PositiveIntegerField(default=100)

    class Meta:
        db_table = 'wms_bins'
        ordering = ['bin_code']
        unique_together = ('warehouse', 'bin_code')

    def __str__(self):
        return f"{self.warehouse.code} / {self.bin_code}"


# ==========================================
# 2. WMS MASTER DATA (Items & Handling Units)
# ==========================================
class WmsItem(TenantAwareModel):
    UOM_CHOICES = (
        ('EACH', 'Each / Single Unit'),
        ('CASE', 'Case / Carton Pack'),
        ('PALLET', 'Full Standard Pallet'),
        ('KG', 'Kilogram (Weight-based)'),
        ('M3', 'Cubic Meter (Volume-based)'),
    )

    STORAGE_CLASSES = (
        ('STANDARD', 'Standard Ambient Dry'),
        ('COLD_CHAIN', 'Temperature Controlled Cold Chain'),
        ('HAZMAT', 'Dangerous Goods / Chemical Hazmat'),
        ('BONDED', 'Customs Bonded Goods'),
        ('HIGH_VALUE', 'High Value / Secure Cage'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_items',
        db_index=True
    )
    client_owner_name = models.CharField(max_length=255, blank=True, help_text="3PL Inventory Owner Client")
    sku_code = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=255)
    barcode_gtin = models.CharField(max_length=64, db_index=True, blank=True)
    category = models.CharField(max_length=100, default='General Merchandise')
    uom = models.CharField(max_length=20, choices=UOM_CHOICES, default='EACH')
    length_cm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('30.00'))
    width_cm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('20.00'))
    height_cm = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('15.00'))
    weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('2.50'))
    volume_cbm = models.DecimalField(max_digits=8, decimal_places=4, default=Decimal('0.0090'))
    shelf_life_days = models.PositiveIntegerField(default=365)
    is_perishable = models.BooleanField(default=False)
    requires_lot = models.BooleanField(default=True)
    requires_serial = models.BooleanField(default=False)
    storage_class = models.CharField(max_length=32, choices=STORAGE_CLASSES, default='STANDARD')
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'wms_items'
        ordering = ['sku_code']
        unique_together = ('company', 'sku_code')

    def __str__(self):
        return f"{self.sku_code} - {self.name}"


class WmsLpn(BaseModel):
    LPN_TYPES = (
        ('EURO_PALLET', 'Standard Euro Pallet (120x80cm)'),
        ('IND_PALLET', 'Industrial Pallet (120x100cm)'),
        ('CARTON_BOX', 'Master Outer Carton Box'),
        ('PLASTIC_TOTE', 'Reusable Plastic Tote'),
        ('IBC_CONTAINER', 'Intermediate Bulk Container (IBC)'),
    )

    LPN_STATUSES = (
        ('RECEIVED', 'Received at Dock'),
        ('STAGED', 'Staged for Put-Away'),
        ('PUTAWAY', 'Put-Away in Storage Bin'),
        ('PICKED', 'Picked for Order'),
        ('DISPATCHED', 'Dispatched / Loaded'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='lpns'
    )
    lpn_code = models.CharField(max_length=64, unique=True, db_index=True)  # SSCC / LPN
    lpn_type = models.CharField(max_length=32, choices=LPN_TYPES, default='EURO_PALLET')
    current_bin = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='lpns'
    )
    status = models.CharField(max_length=32, choices=LPN_STATUSES, default='RECEIVED')
    tare_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal('25.00'))
    total_weight_kg = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('450.00'))

    class Meta:
        db_table = 'wms_lpns'
        ordering = ['lpn_code']

    def __str__(self):
        return f"{self.lpn_code} [{self.status}]"


# ==========================================
# 3. WMS INVENTORY & IMMUTABLE LEDGER
# ==========================================
class WmsInventoryBalance(BaseModel):
    STOCK_STATUSES = (
        ('AVAILABLE', 'Available for Allocation / Pick'),
        ('ALLOCATED', 'Allocated to Outbound Orders'),
        ('PICKED', 'Picked & Staged at Packing'),
        ('QUARANTINE', 'Quality Quarantine / Inspection'),
        ('QUALITY_HOLD', 'Quality Control Hold'),
        ('DAMAGED', 'Damaged / Non-conforming'),
        ('EXPIRED', 'Expired Shelf-Life Blocked'),
        ('BLOCKED', 'Customs / Administrative Hold'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='inventory_balances'
    )
    zone = models.ForeignKey(
        WmsZone,
        on_delete=models.CASCADE,
        related_name='inventory_balances'
    )
    bin = models.ForeignKey(
        WmsBin,
        on_delete=models.CASCADE,
        related_name='inventory_balances'
    )
    lpn = models.ForeignKey(
        WmsLpn,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='inventory_balances'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='inventory_balances'
    )
    client_owner_name = models.CharField(max_length=255, blank=True)
    lot_number = models.CharField(max_length=100, db_index=True, blank=True)
    serial_number = models.CharField(max_length=100, db_index=True, blank=True)
    manufacture_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True, db_index=True)
    quantity_on_hand = models.PositiveIntegerField(default=0)
    quantity_allocated = models.PositiveIntegerField(default=0)
    quantity_available = models.PositiveIntegerField(default=0)
    stock_status = models.CharField(max_length=32, choices=STOCK_STATUSES, default='AVAILABLE', db_index=True)

    class Meta:
        db_table = 'wms_inventory_balances'
        ordering = ['bin', 'item']

    def __str__(self):
        return f"{self.item.sku_code} @ {self.bin.bin_code}: OnHand={self.quantity_on_hand}, Avail={self.quantity_available} [{self.stock_status}]"

    def recalculate_available(self):
        if self.stock_status == 'AVAILABLE':
            self.quantity_available = max(0, self.quantity_on_hand - self.quantity_allocated)
        else:
            self.quantity_available = 0
        self.save(update_fields=['quantity_available', 'updated_at'])


class WmsInventoryLedger(BaseModel):
    TRANSACTION_TYPES = (
        ('RECEIPT', 'Inbound Goods Receipt'),
        ('PUTAWAY', 'Directed Put-Away Move'),
        ('REPLENISHMENT', 'Forward Pick Replenishment'),
        ('INTERNAL_TRANSFER', 'Bin-to-Bin Movement'),
        ('ALLOCATION', 'Order Stock Allocation'),
        ('PICK', 'Wave / Order Picking'),
        ('PACK', 'Cartonisation & Packing'),
        ('DISPATCH', 'Outbound Goods Dispatch'),
        ('ADJUSTMENT_PLUS', 'Cycle Count Variance (+Plus)'),
        ('ADJUSTMENT_MINUS', 'Cycle Count Variance (-Minus)'),
        ('HOLD', 'Stock Quarantine Hold'),
        ('RELEASE', 'Quarantine Hold Release'),
        ('RETURN', 'RMA Reverse Logistics Restock'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='ledger_entries'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='ledger_entries'
    )
    bin_source = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='source_ledger_entries'
    )
    bin_destination = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='destination_ledger_entries'
    )
    lpn = models.CharField(max_length=64, blank=True)
    lot_number = models.CharField(max_length=100, blank=True)
    transaction_type = models.CharField(max_length=32, choices=TRANSACTION_TYPES, db_index=True)
    quantity = models.IntegerField(help_text="Signed quantity (+ for inbound/gain, - for outbound/pick)")
    reference_doc_type = models.CharField(max_length=50, blank=True)  # e.g. ASN, ORDER, COUNT
    reference_doc_number = models.CharField(max_length=100, blank=True)
    reason_code = models.CharField(max_length=100, blank=True)
    operator = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'wms_inventory_ledgers'
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.transaction_type}: {self.quantity} x {self.item.sku_code} ({self.reference_doc_number})"


# ==========================================
# 4. WMS INBOUND (ASNs, Docks & Receipts)
# ==========================================
class WmsDock(BaseModel):
    DOCK_TYPES = (
        ('INBOUND_RECEIVING', 'Inbound Goods Receiving Dock'),
        ('OUTBOUND_DISPATCH', 'Outbound Shipping Dispatch Dock'),
        ('CROSS_DOCK_DUAL', 'Dual-Purpose Cross-Dock Door'),
    )

    DOCK_STATUSES = (
        ('AVAILABLE', 'Available / Free'),
        ('OCCUPIED', 'Vehicle Docked / Working'),
        ('MAINTENANCE', 'Dock Leveler Maintenance'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='docks'
    )
    dock_number = models.CharField(max_length=30, db_index=True)
    dock_type = models.CharField(max_length=32, choices=DOCK_TYPES, default='INBOUND_RECEIVING')
    status = models.CharField(max_length=32, choices=DOCK_STATUSES, default='AVAILABLE')

    class Meta:
        db_table = 'wms_docks'
        ordering = ['warehouse', 'dock_number']
        unique_together = ('warehouse', 'dock_number')

    def __str__(self):
        return f"{self.warehouse.code} - Dock {self.dock_number} ({self.status})"


class WmsAsn(TenantAwareModel):
    ASN_STATUSES = (
        ('DRAFT', 'Draft ASN'),
        ('SUBMITTED', 'Submitted by Supplier'),
        ('CONFIRMED', 'Appointment Confirmed'),
        ('ARRIVED', 'Vehicle Arrived at Gate'),
        ('RECEIVING', 'Receiving In Progress'),
        ('COMPLETED', 'Receipt Fully Completed'),
        ('DISCREPANCY', 'Discrepancy / Damage Noted'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_asns',
        db_index=True
    )
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='asns'
    )
    asn_number = models.CharField(max_length=64, unique=True, db_index=True)
    po_number = models.CharField(max_length=64, blank=True, db_index=True)
    client_owner_name = models.CharField(max_length=255, blank=True)
    supplier_name = models.CharField(max_length=255)
    carrier_name = models.CharField(max_length=150, blank=True)
    expected_delivery_date = models.DateField()
    actual_arrival_date = models.DateField(null=True, blank=True)
    assigned_dock = models.ForeignKey(
        WmsDock,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='asns'
    )
    status = models.CharField(max_length=32, choices=ASN_STATUSES, default='CONFIRMED', db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'wms_asns'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.asn_number} - {self.supplier_name} ({self.status})"


class WmsAsnLine(BaseModel):
    asn = models.ForeignKey(
        WmsAsn,
        on_delete=models.CASCADE,
        related_name='lines'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='asn_lines'
    )
    expected_quantity = models.PositiveIntegerField(default=1)
    received_quantity = models.PositiveIntegerField(default=0)
    lot_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'wms_asn_lines'

    def __str__(self):
        return f"{self.asn.asn_number}: {self.item.sku_code} (Exp: {self.expected_quantity}, Rec: {self.received_quantity})"


class WmsReceipt(TenantAwareModel):
    RECEIPT_STATUSES = (
        ('IN_PROGRESS', 'Unloading & Scan In Progress'),
        ('INSPECTION', 'Quality & Sampling Inspection'),
        ('PUTAWAY_PENDING', 'Awaiting Put-Away Staging'),
        ('COMPLETED', 'Fully Received & Stock Posted'),
        ('DISCREPANCY_HOLD', 'Discrepancy Hold'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_receipts',
        db_index=True
    )
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='receipts'
    )
    asn = models.ForeignKey(
        WmsAsn,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='receipts'
    )
    receipt_number = models.CharField(max_length=64, unique=True, db_index=True)
    dock = models.ForeignKey(
        WmsDock,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='receipts'
    )
    vehicle_plate = models.CharField(max_length=64, blank=True)
    driver_name = models.CharField(max_length=150, blank=True)
    seal_number = models.CharField(max_length=100, blank=True)
    container_number = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=32, choices=RECEIPT_STATUSES, default='IN_PROGRESS')
    idempotency_key = models.CharField(max_length=128, blank=True, default='', db_index=True)
    received_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='wms_receipts_conducted'
    )
    receiving_start = models.DateTimeField(default=timezone.now)
    receiving_end = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_receipts'
        ordering = ['-receiving_start']

    def __str__(self):
        return f"{self.receipt_number} [{self.status}]"


class WmsReceiptLine(BaseModel):
    CARGO_CONDITIONS = (
        ('INTACT', 'Goods In Good Condition (Intact)'),
        ('DAMAGED_CRUSHED', 'Outer Packaging Crushed / Torn'),
        ('WET_LEAKAGE', 'Liquid Staining / Wet Damage'),
        ('TEMP_EXCURSION', 'Temperature Deviation Excursion'),
    )

    receipt = models.ForeignKey(
        WmsReceipt,
        on_delete=models.CASCADE,
        related_name='lines'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='receipt_lines'
    )
    lpn = models.ForeignKey(
        WmsLpn,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='receipt_lines'
    )
    quantity_received = models.PositiveIntegerField(default=1)
    quantity_damaged = models.PositiveIntegerField(default=0)
    quantity_shortage = models.PositiveIntegerField(default=0)
    lot_number = models.CharField(max_length=100, blank=True)
    serial_number = models.CharField(max_length=100, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    cargo_condition = models.CharField(max_length=32, choices=CARGO_CONDITIONS, default='INTACT')
    destination_bin = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='receipt_lines'
    )

    class Meta:
        db_table = 'wms_receipt_lines'

    def __str__(self):
        return f"{self.receipt.receipt_number}: {self.item.sku_code} x {self.quantity_received}"


# ==========================================
# 5. WMS OUTBOUND (Orders, Waves & Dispatch)
# ==========================================
class WmsOrder(TenantAwareModel):
    ORDER_TYPES = (
        ('SALES_ORDER', 'B2B Sales Order Delivery'),
        ('REPLENISHMENT_TRANSFER', 'Internal Branch Transfer'),
        ('ECOMMERCE_FULFILLMENT', 'B2C Direct-To-Consumer'),
        ('CROSS_DOCK_TRANSIT', 'Cross-Dock Direct Transit'),
    )

    ORDER_STATUSES = (
        ('DRAFT', 'Draft Order'),
        ('VALIDATED', 'Order Validated'),
        ('ALLOCATED', 'Inventory Allocated (FEFO/FIFO)'),
        ('WAVE_PLANNED', 'Included in Pick Wave'),
        ('PICKING', 'Picking In Progress'),
        ('PACKING', 'Packing & Verification'),
        ('STAGED', 'Staged at Dispatch Dock'),
        ('DISPATCHED', 'Dispatched & Shipped'),
        ('CANCELLED', 'Cancelled'),
    )

    PRIORITY_LEVELS = (
        ('STANDARD', 'Standard Fulfillment'),
        ('EXPEDITED', 'Expedited Same-Day'),
        ('CRITICAL_EMERGENCY', 'Critical AOG / Hospital Emergency'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_orders',
        db_index=True
    )
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='orders'
    )
    order_number = models.CharField(max_length=64, unique=True, db_index=True)
    order_type = models.CharField(max_length=32, choices=ORDER_TYPES, default='SALES_ORDER')
    client_owner_name = models.CharField(max_length=255, blank=True)
    customer_name = models.CharField(max_length=255)
    ship_to_address = models.TextField()
    carrier_name = models.CharField(max_length=150, blank=True)
    requested_ship_date = models.DateField()
    actual_dispatch_date = models.DateField(null=True, blank=True)
    priority = models.CharField(max_length=20, choices=PRIORITY_LEVELS, default='STANDARD')
    status = models.CharField(max_length=32, choices=ORDER_STATUSES, default='VALIDATED', db_index=True)
    idempotency_key = models.CharField(max_length=128, blank=True, default='', db_index=True)
    total_lines = models.PositiveIntegerField(default=1)
    total_units = models.PositiveIntegerField(default=1)
    staging_dock = models.ForeignKey(
        WmsDock,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='outbound_orders'
    )

    class Meta:
        db_table = 'wms_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_number} - {self.customer_name} ({self.status})"


class WmsOrderLine(BaseModel):
    order = models.ForeignKey(
        WmsOrder,
        on_delete=models.CASCADE,
        related_name='lines'
    )
    line_number = models.PositiveIntegerField(default=1)
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='order_lines'
    )
    ordered_quantity = models.PositiveIntegerField(default=1)
    allocated_quantity = models.PositiveIntegerField(default=0)
    picked_quantity = models.PositiveIntegerField(default=0)
    packed_quantity = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'wms_order_lines'
        ordering = ['line_number']

    def __str__(self):
        return f"{self.order.order_number} Line {self.line_number}: {self.item.sku_code} (Ord: {self.ordered_quantity})"


class WmsWave(BaseModel):
    WAVE_TYPES = (
        ('DISCRETE', 'Single Order Discrete Wave'),
        ('BATCH_PICK', 'Multi-Order Batch Consolidate'),
        ('ZONE_WAVE', 'Zone Routing Workload Wave'),
        ('CARRIER_CUTOFF', 'Carrier Cut-Off Scheduled Wave'),
    )

    WAVE_STATUSES = (
        ('PLANNED', 'Wave Planned'),
        ('RELEASED', 'Released to Floor Pickers'),
        ('IN_PROGRESS', 'Active Picking In Progress'),
        ('COMPLETED', 'Wave Completed & Consolidated'),
        ('CANCELLED', 'Cancelled'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='waves'
    )
    wave_number = models.CharField(max_length=64, unique=True, db_index=True)
    wave_type = models.CharField(max_length=32, choices=WAVE_TYPES, default='BATCH_PICK')
    status = models.CharField(max_length=32, choices=WAVE_STATUSES, default='PLANNED')
    orders_count = models.PositiveIntegerField(default=1)
    total_picks = models.PositiveIntegerField(default=1)

    class Meta:
        db_table = 'wms_waves'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.wave_number} [{self.status}]"


# ==========================================
# 6. WMS TASKS (Mobile Execution Engine)
# ==========================================
class WmsTask(BaseModel):
    TASK_TYPES = (
        ('RECEIVE', 'Inbound Dock Scan Receipt'),
        ('INSPECT', 'Quality Inspection Sampling'),
        ('PUTAWAY', 'Directed Put-Away to Storage Bin'),
        ('REPLENISH', 'Forward Pick Bin Replenishment'),
        ('PICK', 'Wave / Order Line Picking'),
        ('PACK', 'Carton Packaging & Dimensioning'),
        ('STAGE', 'Dispatch Staging Movement'),
        ('LOAD', 'Vehicle Scan-To-Load'),
        ('CYCLE_COUNT', 'Blind Stocktake Cycle Count'),
    )

    TASK_STATUSES = (
        ('PENDING', 'Pending Assignment'),
        ('ASSIGNED', 'Assigned to Operator'),
        ('IN_PROGRESS', 'Active In Progress'),
        ('COMPLETED', 'Completed & Verified'),
        ('EXCEPTION', 'Exception / Short Pick Noted'),
        ('CANCELLED', 'Cancelled'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='tasks'
    )
    task_number = models.CharField(max_length=64, unique=True, db_index=True)
    task_type = models.CharField(max_length=32, choices=TASK_TYPES, default='PUTAWAY')
    status = models.CharField(max_length=32, choices=TASK_STATUSES, default='PENDING', db_index=True)
    source_bin = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='source_tasks'
    )
    dest_bin = models.ForeignKey(
        WmsBin,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='dest_tasks'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='tasks'
    )
    lpn = models.ForeignKey(
        WmsLpn,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks'
    )
    lot_number = models.CharField(max_length=100, blank=True)
    quantity_requested = models.PositiveIntegerField(default=1)
    quantity_confirmed = models.PositiveIntegerField(default=0)
    assigned_user = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='wms_assigned_tasks'
    )
    wave = models.ForeignKey(
        WmsWave,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks'
    )
    order = models.ForeignKey(
        WmsOrder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks'
    )
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_tasks'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.task_number}: {self.task_type} {self.item.sku_code} ({self.status})"


# ==========================================
# 7. WMS CYCLE COUNTS, HOLDS & RETURNS
# ==========================================
class WmsCountPlan(BaseModel):
    COUNT_TYPES = (
        ('ABC_CYCLE', 'ABC Velocity Cycle Count'),
        ('LOCATION_WALL', 'Wall-To-Wall Location Count'),
        ('ITEM_RANDOM', 'Random SKU Audit'),
        ('DISCREPANCY', 'Discrepancy Investigation Triggered'),
    )

    COUNT_STATUSES = (
        ('PLANNED', 'Count Plan Scheduled'),
        ('COUNTING', 'Active Blind Counting'),
        ('RECOUNT_REQUIRED', 'Variance Recount Required'),
        ('PENDING_APPROVAL', 'Variance Approval Pending'),
        ('POSTED', 'Ledger Adjustment Posted'),
        ('CANCELLED', 'Cancelled'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='count_plans'
    )
    count_number = models.CharField(max_length=64, unique=True, db_index=True)
    count_type = models.CharField(max_length=32, choices=COUNT_TYPES, default='ABC_CYCLE')
    status = models.CharField(max_length=32, choices=COUNT_STATUSES, default='PLANNED')
    assigned_user = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='wms_counts_assigned'
    )
    total_locations = models.PositiveIntegerField(default=1)
    variance_count = models.PositiveIntegerField(default=0)
    approved_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='wms_counts_approved'
    )

    class Meta:
        db_table = 'wms_count_plans'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.count_number} [{self.count_type}] - {self.status}"


class WmsCountLine(BaseModel):
    count_plan = models.ForeignKey(
        WmsCountPlan,
        on_delete=models.CASCADE,
        related_name='lines'
    )
    bin = models.ForeignKey(
        WmsBin,
        on_delete=models.CASCADE,
        related_name='count_lines'
    )
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='count_lines'
    )
    expected_qty = models.IntegerField(default=0)
    counted_qty = models.IntegerField(default=0)
    variance_qty = models.IntegerField(default=0)
    lot_number = models.CharField(max_length=100, blank=True)
    is_reconciled = models.BooleanField(default=False)

    class Meta:
        db_table = 'wms_count_lines'

    def save(self, *args, **kwargs):
        self.variance_qty = self.counted_qty - self.expected_qty
        super().save(*args, **kwargs)


class WmsInventoryHold(BaseModel):
    HOLD_TYPES = (
        ('QUALITY_QUARANTINE', 'Quality Control Quarantine'),
        ('CUSTOMS_BONDED', 'Customs Clearance Pending'),
        ('DAMAGED_INVESTIGATION', 'Physical Damage Inspection'),
        ('RECALL_ALERT', 'Manufacturer Recall Batch Hold'),
    )

    HOLD_STATUSES = (
        ('ACTIVE', 'Active Hold (Allocation Blocked)'),
        ('RELEASE_PENDING', 'Release Approval Pending'),
        ('RELEASED', 'Released to Available Stock'),
        ('SCRAPPED', 'Disposed / Scrapped from Ledger'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='inventory_holds'
    )
    hold_number = models.CharField(max_length=64, unique=True, db_index=True)
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.CASCADE,
        related_name='holds'
    )
    lpn = models.ForeignKey(
        WmsLpn,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='holds'
    )
    bin = models.ForeignKey(
        WmsBin,
        on_delete=models.CASCADE,
        related_name='holds'
    )
    lot_number = models.CharField(max_length=100, blank=True)
    hold_type = models.CharField(max_length=32, choices=HOLD_TYPES, default='QUALITY_QUARANTINE')
    reason = models.TextField()
    status = models.CharField(max_length=32, choices=HOLD_STATUSES, default='ACTIVE')
    released_by = models.ForeignKey(
        'accounts.PlatformUser',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='wms_holds_released'
    )
    released_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_inventory_holds'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.hold_number}: {self.item.sku_code} ({self.status})"


class WmsRma(TenantAwareModel):
    DISPOSITIONS = (
        ('PENDING_INSPECTION', 'Pending Quality Assessment'),
        ('RESTOCK_AVAILABLE', 'Restock to Available Inventory'),
        ('QUARANTINE_REWORK', 'Quarantine for Minor Rework'),
        ('RETURN_TO_VENDOR', 'Return to Supplier (RTV)'),
        ('SCRAP_RECYCLE', 'Scrap & Environmental Recycle'),
    )

    RMA_STATUSES = (
        ('REQUESTED', 'RMA Return Authorized'),
        ('ARRIVED', 'Returned Goods Received'),
        ('INSPECTED', 'Quality Inspection Complete'),
        ('CLOSED', 'Disposition Executed & Closed'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_rmas',
        db_index=True
    )
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='rmas'
    )
    rma_number = models.CharField(max_length=64, unique=True, db_index=True)
    original_order_ref = models.CharField(max_length=100, blank=True)
    customer_name = models.CharField(max_length=255)
    carrier_name = models.CharField(max_length=150, blank=True)
    item = models.ForeignKey(
        WmsItem,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='rmas'
    )
    quantity = models.DecimalField(max_digits=14, decimal_places=3, default=Decimal('1.000'))
    lot_number = models.CharField(max_length=100, blank=True)
    serial_number = models.CharField(max_length=120, blank=True)
    inspection_notes = models.TextField(blank=True)
    disposition = models.CharField(max_length=32, choices=DISPOSITIONS, default='PENDING_INSPECTION')
    status = models.CharField(max_length=32, choices=RMA_STATUSES, default='REQUESTED')
    received_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'wms_rmas'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.rma_number} - {self.customer_name} ({self.disposition})"


# ==========================================
# 8. WMS YARD, GATE & 3PL BILLING
# ==========================================
class WmsGateVisit(BaseModel):
    VISIT_TYPES = (
        ('INBOUND_DELIVERY', 'Inbound PO / ASN Unload'),
        ('OUTBOUND_COLLECTION', 'Outbound Order Freight Pickup'),
        ('DROP_TRAILER', 'Yard Trailer Drop & Hook'),
    )

    GATE_STATUSES = (
        ('CHECKED_IN', 'Checked In at Security Gate'),
        ('WAITING_IN_YARD', 'Waiting in Yard Parking Bay'),
        ('AT_DOCK', 'Positioned at Dock Door'),
        ('DEPARTED', 'Departed / Gate-Out Complete'),
    )

    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='gate_visits'
    )
    visit_number = models.CharField(max_length=64, unique=True, db_index=True)
    carrier_name = models.CharField(max_length=150)
    vehicle_plate = models.CharField(max_length=64)
    driver_name = models.CharField(max_length=150)
    driver_license = models.CharField(max_length=100, blank=True)
    container_number = models.CharField(max_length=100, blank=True)
    seal_number = models.CharField(max_length=100, blank=True)
    dock = models.ForeignKey(
        WmsDock,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='gate_visits'
    )
    visit_type = models.CharField(max_length=32, choices=VISIT_TYPES, default='INBOUND_DELIVERY')
    status = models.CharField(max_length=32, choices=GATE_STATUSES, default='CHECKED_IN')
    check_in_time = models.DateTimeField(default=timezone.now)
    depart_time = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_gate_visits'
        ordering = ['-check_in_time']

    def __str__(self):
        return f"{self.visit_number}: {self.vehicle_plate} ({self.status})"


class WmsBillingActivity(TenantAwareModel):
    ACTIVITY_TYPES = (
        ('PALLET_RECEIVING', 'Inbound Pallet Intake & Scan'),
        ('PALLET_PUTAWAY', 'Directed High-Bay Put-Away'),
        ('DAILY_STORAGE', 'Daily Pallet Position Storage'),
        ('CARTON_PICK', 'Order Carton Picking Line'),
        ('OUTBOUND_DISPATCH', 'Dock Staging & Vehicle Load'),
        ('KITTING_VAS', 'Value Added Kitting / Bundling'),
        ('QUALITY_INSPECTION', 'Technical Quality Sampling Fee'),
    )

    BILLING_STATUSES = (
        ('ACCRUED', 'Accrued Billable Activity'),
        ('INVOICED', 'Batch Invoiced to Customer'),
        ('DISPUTED', 'Client Rate Dispute'),
    )

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='wms_billing_activities',
        db_index=True
    )
    warehouse = models.ForeignKey(
        WmsWarehouse,
        on_delete=models.CASCADE,
        related_name='billing_activities'
    )
    client_name = models.CharField(max_length=255)
    activity_number = models.CharField(max_length=64, unique=True, db_index=True)
    activity_type = models.CharField(max_length=32, choices=ACTIVITY_TYPES)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('1.00'))
    unit_rate = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=10, default='USD')
    billing_status = models.CharField(max_length=20, choices=BILLING_STATUSES, default='ACCRUED')
    invoice_reference = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = 'wms_billing_activities'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        self.total_amount = self.quantity * self.unit_rate
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.activity_number}: {self.client_name} - {self.activity_type} (${self.total_amount})"


# ==========================================
# 9. ENTERPRISE 3PL CLIENTS, LABOUR, EQUIPMENT & BILLING RATE CARDS
# ==========================================
class WmsClientPartner(TenantAwareModel):
    PARTNER_TYPES = (
        ('3PL_CLIENT', '3PL Inventory Owner Client'),
        ('SUPPLIER', 'Inbound Vendor / Supplier'),
        ('CARRIER', 'Transport / Fleet Carrier'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_partners', db_index=True)
    partner_code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=24, choices=PARTNER_TYPES, default='3PL_CLIENT')
    country_iso = models.CharField(max_length=8, default='DE')
    timezone_name = models.CharField(max_length=64, default='Europe/Berlin')
    currency = models.CharField(max_length=10, default='EUR')
    uom_system = models.CharField(max_length=16, default='METRIC')
    sla_target_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('99.20'))
    contact_email = models.EmailField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'wms_client_partners'
        unique_together = ('company', 'partner_code')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.partner_code} - {self.partner_type})"


class WmsEquipment(TenantAwareModel):
    EQUIPMENT_TYPES = (
        ('FORKLIFT', 'Reach / Counterbalance Forklift'),
        ('RF_SCANNER', 'Handheld RF Barcode Scanner'),
        ('RFID_GATE', 'RFID Portal Gate Reader'),
        ('LABEL_PRINTER', 'Thermal SSCC/LPN Printer'),
        ('CONVEYOR', 'Automated Sortation Conveyor'),
        ('AGV_AMR', 'Autonomous Mobile Robot (AMR/AGV)'),
        ('ASRS', 'AS/RS High-Bay Shuttle'),
        ('SCALE_DIMENSIONER', 'Inline Weighbridge / Dimensioner'),
    )
    STATUS_CHOICES = (
        ('AVAILABLE', 'Available & Ready'),
        ('IN_USE', 'In Active Shift'),
        ('MAINTENANCE', 'Scheduled Maintenance'),
        ('FAULTED', 'Safety Lockout / Fault'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_equipment', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='equipment')
    asset_code = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=200)
    equipment_type = models.CharField(max_length=24, choices=EQUIPMENT_TYPES, default='FORKLIFT')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    assigned_operator = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_assigned_equipment')
    battery_or_health_pct = models.PositiveIntegerField(default=100)
    last_safety_check_at = models.DateTimeField(null=True, blank=True)
    next_maintenance_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'wms_equipment'
        unique_together = ('company', 'asset_code')
        ordering = ['asset_code']

    def __str__(self):
        return f"{self.asset_code} ({self.equipment_type} - {self.status})"


class WmsLabourShift(TenantAwareModel):
    SHIFT_STATUSES = (
        ('SCHEDULED', 'Scheduled'),
        ('ON_SHIFT', 'Clocked In / Active'),
        ('BREAK', 'On Break'),
        ('COMPLETED', 'Shift Completed'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_labour_shifts', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='labour_shifts')
    worker = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_shifts')
    worker_name = models.CharField(max_length=150)
    role_title = models.CharField(max_length=64, default='Picker')
    shift_code = models.CharField(max_length=32, default='SHIFT-A')
    shift_date = models.DateField(default=timezone.now)
    skills = models.CharField(max_length=255, blank=True, help_text='Comma-separated certifications: REACH_FORKLIFT,COLD_CHAIN,DG')
    tasks_completed = models.PositiveIntegerField(default=0)
    units_handled = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal('0.00'))
    utilization_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('85.00'))
    status = models.CharField(max_length=20, choices=SHIFT_STATUSES, default='ON_SHIFT')

    class Meta:
        db_table = 'wms_labour_shifts'
        ordering = ['-shift_date', 'shift_code']

    def __str__(self):
        return f"{self.worker_name} ({self.role_title} - {self.shift_code})"


class WmsRateCard(TenantAwareModel):
    CHARGE_BASIS = (
        ('PER_PALLET_DAY', 'Storage Per Pallet / Day'),
        ('PER_RECEIPT_LINE', 'Inbound Receiving Per Line'),
        ('PER_PICK_UNIT', 'Outbound Pick Per Unit'),
        ('PER_CARTON_PACK', 'Packing & Cartonization'),
        ('PER_DISPATCH_LOAD', 'Dock Load & Manifest'),
        ('PER_RMA_HANDLE', 'Returns Handling'),
        ('VAS_KITTING', 'Value-Added Kitting / Relabel'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_rate_cards', db_index=True)
    client_name = models.CharField(max_length=255, db_index=True)
    contract_code = models.CharField(max_length=64, db_index=True)
    charge_basis = models.CharField(max_length=32, choices=CHARGE_BASIS, default='PER_PICK_UNIT')
    unit_rate = models.DecimalField(max_digits=10, decimal_places=4, default=Decimal('1.5000'))
    currency = models.CharField(max_length=10, default='USD')
    effective_from = models.DateField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'wms_rate_cards'
        unique_together = ('company', 'contract_code', 'charge_basis')
        ordering = ['client_name', 'contract_code']

    def __str__(self):
        return f"{self.contract_code} ({self.client_name}: {self.charge_basis} @ {self.unit_rate} {self.currency})"


# ==========================================
# 10. INVENTORY TRANSFERS, ADJUSTMENTS, QUALITY INSPECTIONS
# ==========================================
class WmsTransferOrder(TenantAwareModel):
    TRANSFER_TYPES = (
        ('BIN_TO_BIN', 'Internal Bin-to-Bin Transfer'),
        ('INTER_WAREHOUSE', 'Inter-Warehouse Stock Transfer'),
        ('REPLENISHMENT', 'Forward Pick Face Replenishment'),
    )
    STATUS_CHOICES = (
        ('PLANNED', 'Planned Transfer'),
        ('COMPLETED', 'Transfer Posted'),
        ('CANCELLED', 'Cancelled'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_transfers', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='transfers')
    destination_warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.SET_NULL, null=True, blank=True, related_name='incoming_transfers')
    transfer_number = models.CharField(max_length=64, unique=True, db_index=True)
    transfer_type = models.CharField(max_length=24, choices=TRANSFER_TYPES, default='BIN_TO_BIN')
    item = models.ForeignKey(WmsItem, on_delete=models.CASCADE, related_name='transfers')
    from_bin = models.ForeignKey(WmsBin, on_delete=models.CASCADE, related_name='outgoing_transfers')
    to_bin = models.ForeignKey(WmsBin, on_delete=models.CASCADE, related_name='incoming_transfers')
    lot_number = models.CharField(max_length=100, blank=True)
    quantity = models.DecimalField(max_digits=14, decimal_places=3)
    reason = models.CharField(max_length=255, default='Operational optimization')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PLANNED')
    executed_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_transfers_executed')
    executed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_transfer_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transfer_number} ({self.item.sku}: {self.from_bin.bin_code} -> {self.to_bin.bin_code})"


class WmsStockAdjustment(TenantAwareModel):
    STATUS_CHOICES = (
        ('PENDING_APPROVAL', 'Awaiting Supervisor Approval'),
        ('APPROVED_POSTED', 'Approved & Ledger Posted'),
        ('REJECTED', 'Rejected'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_adjustments', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='adjustments')
    adjustment_number = models.CharField(max_length=64, unique=True, db_index=True)
    item = models.ForeignKey(WmsItem, on_delete=models.CASCADE, related_name='adjustments')
    bin = models.ForeignKey(WmsBin, on_delete=models.CASCADE, related_name='adjustments')
    lot_number = models.CharField(max_length=100, blank=True)
    quantity_delta = models.DecimalField(max_digits=14, decimal_places=3)
    reason_code = models.CharField(max_length=64)
    evidence_ref = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='PENDING_APPROVAL')
    requested_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_adjustments_requested')
    approved_by = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_adjustments_approved')
    posted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_stock_adjustments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.adjustment_number}: {self.item.sku} ({self.quantity_delta}) [{self.status}]"


class WmsQualityInspection(TenantAwareModel):
    RESULTS = (
        ('PENDING', 'Pending Inspection'),
        ('PASSED', 'Passed QC Release'),
        ('FAILED_QUARANTINE', 'Failed -> Quarantine Hold'),
        ('CORRECTIVE_ACTION', 'CAPA Corrective Action Open'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_inspections', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='inspections')
    inspection_number = models.CharField(max_length=64, unique=True, db_index=True)
    item = models.ForeignKey(WmsItem, on_delete=models.CASCADE, related_name='inspections')
    receipt = models.ForeignKey(WmsReceipt, on_delete=models.SET_NULL, null=True, blank=True, related_name='inspections')
    lot_number = models.CharField(max_length=100, blank=True)
    sample_size = models.PositiveIntegerField(default=5)
    defect_count = models.PositiveIntegerField(default=0)
    temperature_c = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    humidity_pct = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    result = models.CharField(max_length=24, choices=RESULTS, default='PENDING')
    capa_notes = models.TextField(blank=True)
    inspector = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_inspections')
    inspected_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_quality_inspections'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.inspection_number} - {self.item.sku} ({self.result})"


# ==========================================
# 11. DOCUMENTS, NOTIFICATIONS, INTEGRATIONS & AUDIT
# ==========================================
class WmsDocumentRecord(TenantAwareModel):
    DOC_TYPES = (
        ('ASN_PACKING_LIST', 'ASN & Packing List'),
        ('SSCC_LPN_LABEL', 'SSCC / LPN Barcode Label'),
        ('RECEIPT_CONFIRMATION', 'Goods Receipt Confirmation'),
        ('QC_CERTIFICATE', 'Quality Inspection Certificate'),
        ('PICK_MANIFEST', 'Wave Pick & Pack Manifest'),
        ('DELIVERY_NOTE', 'Outbound Dispatch Delivery Note'),
        ('BILLING_INVOICE', '3PL Billing Invoice Statement'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_documents', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.CASCADE, related_name='documents')
    document_number = models.CharField(max_length=64, unique=True, db_index=True)
    document_type = models.CharField(max_length=32, choices=DOC_TYPES)
    reference_number = models.CharField(max_length=100, db_index=True)
    client_owner_name = models.CharField(max_length=255, blank=True)
    version = models.PositiveIntegerField(default=1)
    reprint_count = models.PositiveIntegerField(default=0)
    storage_uri = models.CharField(max_length=500, default='s3://globsuite-wms-docs/generated/')
    payload_summary = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'wms_documents'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.document_number} v{self.version} ({self.document_type})"


class WmsNotification(TenantAwareModel):
    CHANNELS = (
        ('IN_APP', 'In-App Alert'),
        ('EMAIL', 'Email Digest'),
        ('WEBHOOK', 'Partner Webhook'),
    )
    SEVERITIES = (
        ('INFO', 'Info'),
        ('WARNING', 'Warning'),
        ('CRITICAL', 'Critical SLA / Cold Chain Alert'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_notifications', db_index=True)
    recipient = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_notifications')
    title = models.CharField(max_length=200)
    message = models.TextField()
    channel = models.CharField(max_length=16, choices=CHANNELS, default='IN_APP')
    severity = models.CharField(max_length=16, choices=SEVERITIES, default='INFO')
    is_read = models.BooleanField(default=False)
    correlation_id = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = 'wms_notifications'
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.severity}] {self.title}"


class WmsIntegrationEvent(TenantAwareModel):
    TARGET_SYSTEMS = (
        ('GLOBSUITE_TMS', 'GlobSuite TMS Freight & Fleet'),
        ('ERP_FINANCE', 'Enterprise ERP / Accounting'),
        ('CARRIER_EDI', '3PL Carrier EDI / API'),
        ('IOT_AUTOMATION', 'AS/RS, AMR & IoT Telemetry'),
    )
    STATUS_CHOICES = (
        ('PENDING', 'Queued Outbox'),
        ('RETRYING', 'Retrying After Timeout'),
        ('DELIVERED', 'Delivered & Acknowledged'),
        ('DEAD_LETTER', 'Dead-Letter Queue (DLQ)'),
    )

    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_integration_events', db_index=True)
    warehouse = models.ForeignKey(WmsWarehouse, on_delete=models.SET_NULL, null=True, blank=True, related_name='integration_events')
    event_id = models.CharField(max_length=64, unique=True, db_index=True)
    event_type = models.CharField(max_length=64, db_index=True)
    target_system = models.CharField(max_length=32, choices=TARGET_SYSTEMS, default='GLOBSUITE_TMS')
    correlation_id = models.CharField(max_length=100, db_index=True)
    idempotency_key = models.CharField(max_length=128, blank=True, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING', db_index=True)
    retry_count = models.PositiveIntegerField(default=0)
    max_retries = models.PositiveIntegerField(default=3)
    last_error = models.TextField(blank=True)
    is_simulated = models.BooleanField(default=True, help_text='True when external connector runs in safe local simulation mode')
    dispatched_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'wms_integration_events'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.event_id} -> {self.target_system} [{self.status}]"


class WmsAuditLog(TenantAwareModel):
    company = models.ForeignKey('companies.Company', on_delete=models.CASCADE, related_name='wms_audit_logs', db_index=True)
    actor = models.ForeignKey('accounts.PlatformUser', on_delete=models.SET_NULL, null=True, blank=True, related_name='wms_audit_actions')
    actor_role = models.CharField(max_length=64, blank=True)
    action = models.CharField(max_length=64, db_index=True)
    entity_type = models.CharField(max_length=64, db_index=True)
    entity_id = models.CharField(max_length=64)
    previous_state = models.CharField(max_length=64, blank=True)
    new_state = models.CharField(max_length=64, blank=True)
    reason = models.TextField(blank=True)
    correlation_id = models.CharField(max_length=100, blank=True)
    source = models.CharField(max_length=32, default='WEB_API')

    class Meta:
        db_table = 'wms_audit_logs'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.action} {self.entity_type}:{self.entity_id} ({self.previous_state} -> {self.new_state})"


