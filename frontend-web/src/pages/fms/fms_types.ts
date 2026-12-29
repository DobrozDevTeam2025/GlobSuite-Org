export interface FmsDepot {
  id: number;
  code: string;
  name: string;
  depot_type: string;
  address: string;
  city: string;
  country: string;
  postal_code: string;
  latitude: string;
  longitude: string;
  capacity_vehicles: number;
  has_workshop: boolean;
  is_active: boolean;
}

export interface FmsVehicleCategory {
  id: number;
  code: string;
  name: string;
  category_type: string;
  description: string;
  axle_count: number;
  default_gvw_tonnes: string;
  is_active: boolean;
}

export interface FmsVehicle {
  id: number;
  company?: number;
  depot?: number;
  depot_name?: string;
  depot_city?: string;
  category: number;
  category_name?: string;
  fleet_number: string;
  vin: string;
  plate_number: string;
  registration_country: string;
  make: string;
  model: string;
  year: number;
  ownership_type: string;
  fuel_type: string;
  emission_class: string;
  payload_capacity_kg: string;
  gvw_kg: string;
  current_odometer_km: string;
  current_engine_hours: string;
  assigned_driver?: number;
  assigned_driver_name?: string;
  status: string;
  is_grounded: boolean;
  grounded_reason?: string;
  last_inspection_date?: string;
  next_service_odometer_km: string;
  current_lat: string;
  current_lng: string;
  last_telematics_update: string;
}

export interface FmsTrailer {
  id: number;
  depot?: number;
  depot_name?: string;
  trailer_number: string;
  vin: string;
  plate_number: string;
  trailer_type: string;
  length_meters: string;
  payload_capacity_kg: string;
  tare_weight_kg: string;
  is_coupled: boolean;
  coupled_to_vehicle?: number;
  coupled_vehicle_plate?: string;
  status: string;
}

export interface FmsDriverQualification {
  id: number;
  qualification_type: string;
  certificate_number: string;
  issuing_authority: string;
  issue_date: string;
  expiry_date: string;
  is_valid: boolean;
}

export interface FmsDriver {
  id: number;
  home_depot?: number;
  home_depot_name?: string;
  driver_code: string;
  full_name: string;
  phone_number: string;
  email?: string;
  licence_number: string;
  licence_class: string;
  licence_country: string;
  licence_expiry_date: string;
  duty_status: string;
  total_driving_hours_today: string;
  safety_score: string;
  is_active: boolean;
  is_blocked: boolean;
  block_reason?: string;
  qualifications?: FmsDriverQualification[];
}

export interface FmsVehicleAssignment {
  id: number;
  vehicle: number;
  vehicle_plate?: string;
  fleet_number?: string;
  driver: number;
  driver_name?: string;
  depot?: number;
  shift_start: string;
  shift_end?: string;
  initial_odometer_km: string;
  return_odometer_km?: string;
  status: string;
  handover_notes: string;
}

export interface FmsTrip {
  id: number;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  driver: number;
  driver_name?: string;
  trailer?: number;
  trailer_number?: string;
  trip_number: string;
  tms_reference?: string;
  route_name: string;
  origin_city: string;
  destination_city: string;
  planned_departure: string;
  actual_departure?: string;
  planned_arrival: string;
  actual_arrival?: string;
  total_distance_km: string;
  cargo_description: string;
  cargo_weight_kg: string;
  status: string;
}

export interface FmsTelematicsDevice {
  id: number;
  device_serial: string;
  imei: string;
  sim_number: string;
  vehicle?: number;
  fleet_number?: string;
  vehicle_plate?: string;
  firmware_version: string;
  protocol_type: string;
  is_online: boolean;
  last_ping_at: string;
}

export interface FmsGpsPosition {
  id: number;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  latitude: string;
  longitude: string;
  speed_kmh: string;
  heading_degrees: number;
  altitude_meters: string;
  ignition_on: boolean;
  fuel_percent: string;
  battery_soc_percent?: string;
  odometer_km: string;
  recorded_at: string;
}

export interface FmsGeofence {
  id: number;
  name: string;
  geofence_type: string;
  center_lat: string;
  center_lng: string;
  radius_meters: number;
  is_active: boolean;
}

export interface FmsMaintenancePlan {
  id: number;
  name: string;
  plan_code: string;
  vehicle_category: number;
  category_name?: string;
  interval_km: number;
  interval_months: number;
  checklist_description: string;
  is_active: boolean;
}

export interface FmsWorkOrder {
  id: number;
  order_number: string;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  depot?: number;
  depot_name?: string;
  maintenance_plan?: number;
  work_type: string;
  priority: string;
  status: string;
  technician_name: string;
  description: string;
  estimated_downtime_hours: string;
  actual_downtime_hours: string;
  estimated_cost: string;
  actual_cost: string;
  release_approved_by?: string;
  released_at?: string;
  created_at?: string;
}

export interface FmsDefect {
  id: number;
  inspection: number;
  vehicle: number;
  fleet_number?: string;
  defect_title: string;
  component_area: string;
  severity: string;
  is_grounded_defect: boolean;
  is_resolved: boolean;
  reported_at: string;
}

export interface FmsInspection {
  id: number;
  inspection_code: string;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  driver: number;
  driver_name?: string;
  inspection_type: string;
  odometer_km: string;
  overall_result: string;
  inspector_signature: string;
  notes: string;
  inspected_at: string;
  defects?: FmsDefect[];
}

export interface FmsFuelTransaction {
  id: number;
  transaction_code: string;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  driver?: number;
  driver_name?: string;
  fuel_card_number: string;
  fuel_station: string;
  fuel_type: string;
  volume_liters: string;
  unit_price: string;
  total_cost: string;
  currency: string;
  odometer_km: string;
  calculated_consumption_l_per_100km: string;
  is_anomaly: boolean;
  anomaly_reason?: string;
  transaction_date: string;
}

export interface FmsChargingSession {
  id: number;
  session_code: string;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  charging_station: string;
  charger_type: string;
  start_soc_percent: string;
  end_soc_percent: string;
  energy_kwh: string;
  duration_minutes: number;
  cost: string;
  currency: string;
  session_date: string;
}

export interface FmsComplianceDoc {
  id: number;
  document_code: string;
  vehicle?: number;
  fleet_number?: string;
  driver?: number;
  driver_name?: string;
  document_type: string;
  document_number: string;
  issuing_country: string;
  issue_date: string;
  expiry_date: string;
  status: string;
  document_file_url?: string;
}

export interface FmsIncident {
  id: number;
  incident_number: string;
  vehicle: number;
  fleet_number?: string;
  vehicle_plate?: string;
  driver?: number;
  driver_name?: string;
  trip?: number;
  trip_number?: string;
  incident_type: string;
  severity: string;
  location: string;
  incident_date: string;
  description: string;
  root_cause?: string;
  preventive_actions?: string;
  estimated_damage_cost: string;
  insurance_claim_number?: string;
  status: string;
}

export interface FmsFleetCost {
  id: number;
  cost_code: string;
  vehicle: number;
  fleet_number?: string;
  trip?: number;
  trip_number?: string;
  cost_category: string;
  amount: string;
  currency: string;
  cost_date: string;
  allocated_depot?: number;
}

export interface FmsExecutiveMetrics {
  total_vehicles: number;
  available_vehicles: number;
  on_road_vehicles: number;
  in_workshop_vehicles: number;
  grounded_vehicles: number;
  fleet_utilization_pct: number;
  total_drivers: number;
  open_work_orders: number;
  total_fuel_spend_eur: number;
  total_ev_energy_kwh: number;
  compliance_alerts_count: number;
  average_safety_score: number;
}
