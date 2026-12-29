import React, { useState } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Ship,
  Plane,
  Truck,
  Train,
  Boxes,
  Layers,
  Calendar,
  AlertTriangle,
  FileText,
  DollarSign,
  ArrowRight,
  Calculator,
  ShieldAlert,
  Send
} from 'lucide-react';
import { CbmBooking, CbmTransportMode, CbmServiceLevel, CbmPackageType } from './cbm_types';
import { cbmApi } from './cbm_api';

interface CbmBookingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (booking: CbmBooking) => void;
}

export const CbmBookingWizardModal: React.FC<CbmBookingWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Form State across 7 steps
  const [customerName, setCustomerName] = useState('');
  const [customerRefPo, setCustomerRefPo] = useState('');
  const [shipperName, setShipperName] = useState('');
  const [consigneeName, setConsigneeName] = useState('');
  const [notifyParty, setNotifyParty] = useState('');
  const [paymentTerm, setPaymentTerm] = useState('prepaid');

  const [transportMode, setTransportMode] = useState<CbmTransportMode>('ocean_fcl');
  const [serviceLevel, setServiceLevel] = useState<CbmServiceLevel>('standard');
  const [carrierName, setCarrierName] = useState('Maersk Line');
  const [originLocation, setOriginLocation] = useState('');
  const [originPortCode, setOriginPortCode] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [destinationPortCode, setDestinationPortCode] = useState('');
  const [cargoReadyDate, setCargoReadyDate] = useState(new Date().toISOString().split('T')[0]);
  const [requestedDepartureDate, setRequestedDepartureDate] = useState(
    new Date(Date.now() + 86400000 * 4).toISOString().split('T')[0]
  );

  // Cargo Line
  const [commodityName, setCommodityName] = useState('');
  const [hsCode, setHsCode] = useState('');
  const [packageType, setPackageType] = useState<CbmPackageType>('pallet');
  const [pieces, setPieces] = useState<number>(10);
  const [lengthCm, setLengthCm] = useState<number>(120);
  const [widthCm, setWidthCm] = useState<number>(80);
  const [heightCm, setHeightCm] = useState<number>(120);
  const [grossWeightKg, setGrossWeightKg] = useState<number>(1500);

  // Special Handling
  const [isStackable, setIsStackable] = useState(true);
  const [isFragile, setIsFragile] = useState(false);
  const [isDangerousGoods, setIsDangerousGoods] = useState(false);
  const [dgUnNumber, setDgUnNumber] = useState('');
  const [dgClass, setDgClass] = useState('');

  // Mode Specific Execution
  const [vesselName, setVesselName] = useState('');
  const [voyageNumber, setVoyageNumber] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [equipmentSizeType, setEquipmentSizeType] = useState('40HC');
  const [equipmentQuantity, setEquipmentQuantity] = useState(1);

  // Commercials
  const [clientPriceUsd, setClientPriceUsd] = useState(3800);
  const [estimatedMarginUsd, setEstimatedMarginUsd] = useState(550);

  // Live Calculated Metrics
  const calculatedMetrics = cbmApi.calculateCargoMetrics({
    length_cm: lengthCm,
    width_cm: widthCm,
    height_cm: heightCm,
    quantity_pieces: pieces,
    gross_weight_kg: grossWeightKg,
    transport_mode: transportMode
  });

  if (!isOpen) return null;

  const handleSubmit = async (directSubmitCarrier = false) => {
    try {
      setSubmitting(true);
      const newBooking = await cbmApi.createBooking({
        customer_name: customerName || 'Enterprise Client',
        customer_reference_po: customerRefPo || 'PO-2026-X',
        carrier_name: carrierName,
        transport_mode: transportMode,
        service_level: serviceLevel,
        origin_location: originLocation || 'Singapore Hub',
        origin_port_code: originPortCode || 'SGSIN',
        destination_location: destinationLocation || 'Los Angeles Gateway',
        destination_port_code: destinationPortCode || 'USLAX',
        cargo_ready_date: cargoReadyDate,
        requested_departure_date: requestedDepartureDate,
        shipper_name: shipperName || customerName,
        consignee_name: consigneeName || 'Consignee Receiver',
        notify_party: notifyParty,
        payment_term: paymentTerm,
        total_pieces: pieces,
        total_gross_weight_kg: grossWeightKg,
        total_volume_cbm: calculatedMetrics.calculated_cbm,
        chargeable_weight_kg: calculatedMetrics.chargeable_weight_kg,
        vessel_name: vesselName,
        voyage_number: voyageNumber,
        flight_number: flightNumber,
        equipment_size_type: equipmentSizeType,
        equipment_quantity: equipmentQuantity,
        client_price_usd: clientPriceUsd,
        estimated_margin_usd: estimatedMarginUsd,
        cargo_lines: [
          {
            line_number: 1,
            commodity_name: commodityName || 'General Cargo',
            hs_code: hsCode,
            package_type: packageType,
            quantity_pieces: pieces,
            gross_weight_kg: grossWeightKg,
            net_weight_kg: Math.round(grossWeightKg * 0.92),
            length_cm: lengthCm,
            width_cm: widthCm,
            height_cm: heightCm,
            calculated_cbm: calculatedMetrics.calculated_cbm,
            volumetric_weight_kg: calculatedMetrics.volumetric_weight_kg,
            chargeable_weight_kg: calculatedMetrics.chargeable_weight_kg,
            is_stackable: isStackable,
            is_fragile: isFragile,
            is_dangerous_goods: isDangerousGoods,
            dg_un_number: dgUnNumber,
            dg_class: dgClass
          }
        ]
      });

      if (directSubmitCarrier) {
        await cbmApi.submitToCarrier(newBooking.id);
      }

      onSuccess(newBooking);
      onClose();
    } catch (err) {
      console.error('Failed to create booking:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: 'Parties' },
    { num: 2, title: 'Route & Mode' },
    { num: 3, title: 'Cargo & CBM' },
    { num: 4, title: 'Handling & DG' },
    { num: 5, title: 'Execution & Cut-off' },
    { num: 6, title: 'Commercials' },
    { num: 7, title: 'Review & Submit' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-[#DCE3EA] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#12304A] px-6 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#167D9A] rounded-lg">
              <Boxes className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Cargo Booking Creation Wizard
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Step Progress Indicator */}
        <div className="bg-gray-50 border-b border-[#DCE3EA] px-6 py-3 flex items-center justify-between shrink-0 overflow-x-auto">
          {steps.map((s, idx) => (
            <React.Fragment key={s.num}>
              <div
                onClick={() => setCurrentStep(s.num)}
                className={`flex items-center gap-2 cursor-pointer select-none text-xs font-semibold ${
                  currentStep === s.num
                    ? 'text-[#12304A]'
                    : currentStep > s.num
                    ? 'text-[#167D9A]'
                    : 'text-gray-400'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    currentStep === s.num
                      ? 'bg-[#12304A] text-white shadow-sm'
                      : currentStep > s.num
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {currentStep > s.num ? '✓' : s.num}
                </span>
                <span className="hidden sm:inline whitespace-nowrap">{s.title}</span>
              </div>
              {idx < steps.length - 1 && (
                <div className="h-0.5 w-4 sm:w-8 bg-gray-200 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Wizard Step Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs text-[#12304A]">
          {/* STEP 1: Parties */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 1: Stakeholder Parties & Invoicing</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Customer Organisation *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Global Tech Distribution AG"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Customer PO / External Reference
                  </label>
                  <input
                    type="text"
                    value={customerRefPo}
                    onChange={(e) => setCustomerRefPo(e.target.value)}
                    placeholder="e.g. PO-GT-88492"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Shipper / Origin Manufacturer *
                  </label>
                  <input
                    type="text"
                    required
                    value={shipperName}
                    onChange={(e) => setShipperName(e.target.value)}
                    placeholder="e.g. Apex Precision Manufacturing Pte"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Consignee / Destination Receiver *
                  </label>
                  <input
                    type="text"
                    required
                    value={consigneeName}
                    onChange={(e) => setConsigneeName(e.target.value)}
                    placeholder="e.g. Global Tech Distribution USA LLC"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold text-[#12304A]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Notify Party (Optional)
                  </label>
                  <input
                    type="text"
                    value={notifyParty}
                    onChange={(e) => setNotifyParty(e.target.value)}
                    placeholder="e.g. Same as Consignee or Clearing Agent"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Freight Payment Term
                  </label>
                  <select
                    value={paymentTerm}
                    onChange={(e) => setPaymentTerm(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  >
                    <option value="prepaid">Prepaid (Origin Payer)</option>
                    <option value="collect">Collect (Destination Payer)</option>
                    <option value="third_party">Third Party / Cross-Trade Billing</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Route & Service */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 2: Transport Mode & International Corridor</h3>
              </div>

              {/* Mode Selection Chips */}
              <div>
                <label className="block font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Select Transport Mode
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'ocean_fcl', label: 'Ocean FCL', icon: Ship },
                    { id: 'ocean_lcl', label: 'Ocean LCL', icon: Boxes },
                    { id: 'air', label: 'Air Cargo', icon: Plane },
                    { id: 'road', label: 'Road Trucking', icon: Truck },
                    { id: 'rail', label: 'Rail Freight', icon: Train },
                    { id: 'courier', label: 'Courier Parcel', icon: Send },
                    { id: 'multimodal', label: 'Multimodal', icon: Layers }
                  ].map((m) => {
                    const Icon = m.icon;
                    const isSelected = transportMode === m.id;
                    return (
                      <div
                        key={m.id}
                        onClick={() => setTransportMode(m.id as CbmTransportMode)}
                        className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-blue-50/80 border-[#167D9A] text-[#12304A] font-bold shadow-sm'
                            : 'bg-white border-gray-200 hover:border-gray-300 text-gray-700'
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg ${
                            isSelected ? 'bg-[#12304A] text-white' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Origin Terminal / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={originLocation}
                    onChange={(e) => setOriginLocation(e.target.value)}
                    placeholder="e.g. Singapore Port Terminal"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Origin Code (UN/LOCODE or IATA)
                  </label>
                  <input
                    type="text"
                    value={originPortCode}
                    onChange={(e) => setOriginPortCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SGSIN or FRA"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Destination Terminal / Gateway *
                  </label>
                  <input
                    type="text"
                    required
                    value={destinationLocation}
                    onChange={(e) => setDestinationLocation(e.target.value)}
                    placeholder="e.g. Los Angeles Pier 400"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Destination Code (UN/LOCODE or IATA)
                  </label>
                  <input
                    type="text"
                    value={destinationPortCode}
                    onChange={(e) => setDestinationPortCode(e.target.value.toUpperCase())}
                    placeholder="e.g. USLAX or ORD"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Preferred Carrier / Line
                  </label>
                  <input
                    type="text"
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    placeholder="e.g. Maersk Line, Lufthansa Cargo"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Service Level Priority
                  </label>
                  <select
                    value={serviceLevel}
                    onChange={(e) => setServiceLevel(e.target.value as CbmServiceLevel)}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  >
                    <option value="standard">Standard Commercial Service</option>
                    <option value="express">Express Time-Definite Priority</option>
                    <option value="deferred">Deferred Economy</option>
                    <option value="priority">Critical AOG Hand-Carry</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Cargo Details & Interactive Calculator */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 3: Cargo Dimensions & Chargeable Weight Engine</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Commodity Description *
                  </label>
                  <input
                    type="text"
                    required
                    value={commodityName}
                    onChange={(e) => setCommodityName(e.target.value)}
                    placeholder="e.g. Precision Robotics & Microelectronics"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Harmonized System (HS) Code
                  </label>
                  <input
                    type="text"
                    value={hsCode}
                    onChange={(e) => setHsCode(e.target.value)}
                    placeholder="e.g. 8479.89.90"
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                  />
                </div>
              </div>

              {/* Dimensions Grid */}
              <div className="p-4 bg-gray-50 rounded-xl border border-[#DCE3EA] space-y-3">
                <div className="flex items-center gap-2 font-bold text-xs text-[#12304A]">
                  <Calculator className="w-4 h-4 text-[#167D9A]" />
                  <span>Dimensional Calculation Inputs</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                      Packaging Type
                    </label>
                    <select
                      value={packageType}
                      onChange={(e) => setPackageType(e.target.value as CbmPackageType)}
                      className="w-full p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                    >
                      <option value="pallet">Pallets</option>
                      <option value="carton">Cartons</option>
                      <option value="crate">Heavy Crates</option>
                      <option value="drum">Steel Drums</option>
                      <option value="container_20ft">20ft ISO</option>
                      <option value="container_40ft">40ft ISO</option>
                      <option value="loose">Loose Cargo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                      Pieces (Count)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={pieces}
                      onChange={(e) => setPieces(Math.max(1, Number(e.target.value)))}
                      className="w-full p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                      Length (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={lengthCm}
                      onChange={(e) => setLengthCm(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                      Width (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={widthCm}
                      onChange={(e) => setWidthCm(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                    Actual Total Gross Weight (kg) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={grossWeightKg}
                    onChange={(e) => setGrossWeightKg(Number(e.target.value))}
                    className="w-full max-w-xs p-2 bg-white border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold text-[#12304A]"
                  />
                </div>

                {/* Calculation Output Cards */}
                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-200">
                  <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200">
                    <span className="text-[10px] uppercase font-bold text-gray-500 block">Total Volume</span>
                    <span className="text-base font-extrabold text-[#12304A] font-mono">
                      {calculatedMetrics.calculated_cbm.toLocaleString()} CBM
                    </span>
                  </div>
                  <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-200">
                    <span className="text-[10px] uppercase font-bold text-gray-500 block">Volumetric Weight</span>
                    <span className="text-base font-extrabold text-purple-900 font-mono">
                      {calculatedMetrics.volumetric_weight_kg.toLocaleString()} kg
                    </span>
                  </div>
                  <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-gray-500 block">Chargeable Weight</span>
                    <span className="text-base font-extrabold text-emerald-900 font-mono">
                      {calculatedMetrics.chargeable_weight_kg.toLocaleString()} kg
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Special Handling & DG */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 4: Special Handling & Dangerous Goods Control</h3>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-[#DCE3EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isStackable}
                    onChange={(e) => setIsStackable(e.target.checked)}
                    className="w-4 h-4 text-[#167D9A] rounded"
                  />
                  <div>
                    <span className="font-bold text-gray-800 block text-xs">Cargo is Stackable</span>
                    <span className="text-[11px] text-gray-500">Allow carrier to double-stack pallets in vessel or container</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-[#DCE3EA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFragile}
                    onChange={(e) => setIsFragile(e.target.checked)}
                    className="w-4 h-4 text-[#167D9A] rounded"
                  />
                  <div>
                    <span className="font-bold text-gray-800 block text-xs">Fragile / High-Value Cargo</span>
                    <span className="text-[11px] text-gray-500">Requires dedicated handling instructions and shock sensors</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-amber-50/50 rounded-xl border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDangerousGoods}
                    onChange={(e) => setIsDangerousGoods(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <div>
                    <span className="font-bold text-amber-900 block text-xs">Dangerous Goods (DG / IMO / IATA)</span>
                    <span className="text-[11px] text-amber-700">Cargo contains chemicals, lithium batteries, or regulated hazardous materials</span>
                  </div>
                </label>
              </div>

              {isDangerousGoods && (
                <div className="p-4 bg-amber-50/80 rounded-xl border border-amber-300 space-y-3 animate-in fade-in">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    <span>Dangerous Goods Statutory Declaration Fields</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-amber-900 mb-1">
                        UN Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={dgUnNumber}
                        onChange={(e) => setDgUnNumber(e.target.value)}
                        placeholder="e.g. UN3480"
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-amber-900 mb-1">
                        Hazard Class / Division *
                      </label>
                      <input
                        type="text"
                        required
                        value={dgClass}
                        onChange={(e) => setDgClass(e.target.value)}
                        placeholder="e.g. Class 9 Miscellaneous"
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-xs font-semibold"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800 italic">
                    Note: Complete IMO/IATA DGD signed declaration will be required prior to carrier gate-in cut-off.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Execution & Cut-offs */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 5: Vessel / Flight Scheduling & Cut-offs</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {transportMode.startsWith('ocean') ? (
                  <>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Vessel Name
                      </label>
                      <input
                        type="text"
                        value={vesselName}
                        onChange={(e) => setVesselName(e.target.value)}
                        placeholder="e.g. Maersk Mc-Kinney Moller"
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Voyage Number
                      </label>
                      <input
                        type="text"
                        value={voyageNumber}
                        onChange={(e) => setVoyageNumber(e.target.value)}
                        placeholder="e.g. 2604W"
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Equipment Size & Type
                      </label>
                      <select
                        value={equipmentSizeType}
                        onChange={(e) => setEquipmentSizeType(e.target.value)}
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                      >
                        <option value="20GP">20ft General Purpose Dry</option>
                        <option value="40GP">40ft General Purpose Dry</option>
                        <option value="40HC">40ft High Cube ISO</option>
                        <option value="40RF">40ft Reefer Temperature Controlled</option>
                        <option value="LCL">LCL Groupage Consolidation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Container Count
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={equipmentQuantity}
                        onChange={(e) => setEquipmentQuantity(Number(e.target.value))}
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Flight Number
                      </label>
                      <input
                        type="text"
                        value={flightNumber}
                        onChange={(e) => setFlightNumber(e.target.value)}
                        placeholder="e.g. LH8220 or EK319"
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Service Class
                      </label>
                      <select
                        value={serviceLevel}
                        onChange={(e) => setServiceLevel(e.target.value as CbmServiceLevel)}
                        className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-semibold"
                      >
                        <option value="standard">Standard General Cargo</option>
                        <option value="priority">Express / Urgent Maindeck</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Cargo Ready Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={cargoReadyDate}
                    onChange={(e) => setCargoReadyDate(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Requested Departure Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={requestedDepartureDate}
                    onChange={(e) => setRequestedDepartureDate(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-xs font-mono font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Commercials */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 6: Commercial Pricing & Margins</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Agreed Client Sell Price ($ USD) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={clientPriceUsd}
                    onChange={(e) => setClientPriceUsd(Number(e.target.value))}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-sm font-mono font-bold text-[#12304A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Projected Net Margin ($ USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={estimatedMarginUsd}
                    onChange={(e) => setEstimatedMarginUsd(Number(e.target.value))}
                    className="w-full p-2.5 bg-gray-50 border border-[#DCE3EA] rounded-lg text-sm font-mono font-bold text-emerald-800"
                  />
                </div>
              </div>

              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-emerald-950 block text-xs">Profitability Indicator</span>
                  <span className="text-[11px] text-emerald-700">
                    Gross Margin Ratio:{' '}
                    <strong className="font-mono">
                      {clientPriceUsd > 0 ? ((estimatedMarginUsd / clientPriceUsd) * 100).toFixed(1) : 0}%
                    </strong>
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-bold font-mono text-xs">
                  PASS APPROVED
                </span>
              </div>
            </div>
          )}

          {/* STEP 7: Review & Final Submit */}
          {currentStep === 7 && (
            <div className="space-y-4">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="font-bold text-sm text-[#12304A]">Step 7: Final Review & Confirmation</h3>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border border-[#DCE3EA] space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Customer</span>
                    <span className="font-bold text-gray-800 text-xs">{customerName || 'Global Tech Distribution'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Transport Mode</span>
                    <span className="font-bold text-[#167D9A] text-xs uppercase">{transportMode.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Corridor</span>
                    <span className="font-bold text-gray-800 text-xs">
                      {originPortCode || 'SGSIN'} &rarr; {destinationPortCode || 'USLAX'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Carrier</span>
                    <span className="font-bold text-gray-800 text-xs">{carrierName}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-200">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Total Pieces</span>
                    <span className="font-mono font-bold text-gray-800 text-xs">{pieces} units</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Volume</span>
                    <span className="font-mono font-bold text-gray-800 text-xs">
                      {calculatedMetrics.calculated_cbm.toLocaleString()} CBM
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Chargeable Weight</span>
                    <span className="font-mono font-bold text-emerald-800 text-xs">
                      {calculatedMetrics.chargeable_weight_kg.toLocaleString()} kg
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200 text-xs text-[#12304A]">
                <strong>Authoritative Booking Rule:</strong> Submitting to carrier will trigger an EDI/API space allocation request.
                The booking will remain in <em>Submitted / Pending Response</em> until confirmed by the carrier.
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Controls */}
        <div className="bg-gray-50 px-6 py-4 border-t border-[#DCE3EA] flex items-center justify-between shrink-0">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 flex items-center gap-1.5 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Step
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-100 transition"
            >
              Cancel
            </button>

            {currentStep < 7 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => Math.min(7, prev + 1))}
                className="px-5 py-2 bg-[#12304A] hover:bg-[#1b4366] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
              >
                Continue Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(false)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg text-xs font-semibold transition"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(true)}
                  className="px-5 py-2 bg-[#167D9A] hover:bg-[#136881] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Confirm & Submit to Carrier'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default CbmBookingWizardModal;
