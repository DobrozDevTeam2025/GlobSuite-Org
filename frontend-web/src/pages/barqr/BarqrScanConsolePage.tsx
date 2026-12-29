import React, { useState, useEffect, useRef } from 'react';
import {
  ScanLine,
  Camera,
  Keyboard,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Wifi,
  WifiOff,
  RefreshCw,
  Layers,
  MapPin,
  Volume2,
  VolumeX,
  Send,
  Trash2,
  Barcode,
  QrCode
} from 'lucide-react';
import { ScanEventType, ScanInputMethod, BarqrScanEvent, BarqrIdentifier } from './barqr_types';
import { barqrApi } from './barqr_api';

interface BarqrScanConsoleProps {
  onNavigate?: (tab: string) => void;
}

export const BarqrScanConsolePage: React.FC<BarqrScanConsoleProps> = () => {
  // Console Configuration
  const [selectedFacility, setSelectedFacility] = useState('Rotterdam Deepwater Hub');
  const [selectedTask, setSelectedTask] = useState<ScanEventType>('inbound_receiving');
  const [selectedBin, setSelectedBin] = useState('Dock Bay 04');
  const [inputMode, setInputMode] = useState<ScanInputMethod>('laser_handheld');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Input & Scanning State
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<{
    status: 'success' | 'warning' | 'error' | 'idle';
    message: string;
    value: string;
    identifier?: BarqrIdentifier;
  }>({
    status: 'idle',
    message: 'Scanner Ready. Aim barcode beam or enter identifier.',
    value: '',
  });

  // Offline Queue
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<{ value: string; time: string; task: string }[]>([]);
  const [sessionScans, setSessionScans] = useState<BarqrScanEvent[]>([]);

  // Camera Emulation
  const [isCameraActive, setIsCameraActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus the input for laser handheld scanner wedge
    inputRef.current?.focus();

    // Listen to network status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial recent scans
    barqrApi.getScanEvents().then((scans) => {
      setSessionScans(scans.slice(0, 10));
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Audio Cue synthesized via Web Audio API (cross-browser, zero external files)
  const playAudioCue = (type: 'success' | 'error' | 'warning') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(880, ctx.currentTime); // High pitch beep
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'warning') {
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        osc.frequency.setValueAtTime(440, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.25);
      } else {
        osc.frequency.setValueAtTime(220, ctx.currentTime); // Low buzz
        gain.gain.setValueAtTime(0.4, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch {
      // Audio fallback silent
    }
  };

  const handleScanExecution = async (rawCode: string) => {
    if (!rawCode.trim()) return;
    const cleanCode = rawCode.trim();
    setInputValue('');
    setIsProcessing(true);

    // Handle Offline mode
    if (!isOnline) {
      const item = { value: cleanCode, time: new Date().toLocaleTimeString(), task: selectedTask };
      setOfflineQueue((prev) => [item, ...prev]);
      setLastScanResult({
        status: 'warning',
        message: 'Saved to Local Offline Queue (Network Disconnected)',
        value: cleanCode,
      });
      playAudioCue('warning');
      setIsProcessing(false);
      return;
    }

    try {
      const res = await barqrApi.processScan({
        scanned_raw_value: cleanCode,
        event_type: selectedTask,
        facility_name: selectedFacility,
        location_bin: selectedBin,
        scan_input_method: inputMode,
      });

      setSessionScans((prev) => [res.event, ...prev]);

      if (res.status === 'success') {
        setLastScanResult({
          status: 'success',
          message: res.message,
          value: cleanCode,
          identifier: res.identifier,
        });
        playAudioCue('success');
      } else if (res.status === 'warning') {
        setLastScanResult({
          status: 'warning',
          message: res.message,
          value: cleanCode,
          identifier: res.identifier,
        });
        playAudioCue('warning');
      } else {
        setLastScanResult({
          status: 'error',
          message: res.message,
          value: cleanCode,
          identifier: res.identifier,
        });
        playAudioCue('error');
      }
    } catch (err) {
      setLastScanResult({
        status: 'error',
        message: 'Scan processing communication failure',
        value: cleanCode,
      });
      playAudioCue('error');
    } finally {
      setIsProcessing(false);
      inputRef.current?.focus();
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleScanExecution(inputValue);
  };

  const syncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    setIsProcessing(true);
    try {
      const payloads = offlineQueue.map((item) => ({
        scanned_raw_value: item.value,
        event_type: item.task as ScanEventType,
        facility_name: selectedFacility,
        location_bin: selectedBin,
      }));
      await barqrApi.syncOfflineScans(payloads);
      setOfflineQueue([]);
      alert(`Successfully synchronized ${payloads.length} buffered offline scan records!`);
      const updated = await barqrApi.getScanEvents();
      setSessionScans(updated.slice(0, 10));
    } catch (err) {
      alert('Offline synchronization failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6 text-gray-900">
      {/* Top Header & Task Environment Selector */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <ScanLine className="w-4 h-4 text-blue-600" />
            <span>Interactive Web & Mobile Scan Console</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Logistics Scanner Station</h1>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border text-sm font-medium transition ${
              soundEnabled
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-gray-100 border-gray-300 text-gray-600'
            }`}
            title={soundEnabled ? 'Mute Beep Cues' : 'Enable Audio Feedback'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold">
            {isOnline ? (
              <span className="flex items-center text-emerald-700">
                <Wifi className="w-4 h-4 mr-1 text-emerald-600" /> Online Mode
              </span>
            ) : (
              <span className="flex items-center text-rose-700">
                <WifiOff className="w-4 h-4 mr-1 text-rose-600" /> Offline Buffer Active
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Task & Facility Config Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Target Facility
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <select
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-blue-500"
            >
              <option value="Rotterdam Deepwater Hub">Rotterdam Deepwater Hub</option>
              <option value="Singapore Changi Airfreight Centre">Singapore Changi Airfreight Centre</option>
              <option value="Dubai South Cross-Dock Station D2">Dubai South Cross-Dock Station D2</option>
              <option value="Frankfurt CargoCity South Pharma Hub">Frankfurt CargoCity South Hub</option>
              <option value="Los Angeles Gateway Pier 400">Los Angeles Gateway Pier 400</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Workflow Task Mode
          </label>
          <select
            value={selectedTask}
            onChange={(e) => setSelectedTask(e.target.value as ScanEventType)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-blue-500"
          >
            <option value="inbound_receiving">Inbound Dock Receiving & Verification</option>
            <option value="putaway">Warehouse Putaway to Bin</option>
            <option value="wave_picking">Order Wave Picking Verification</option>
            <option value="packing_consolidation">Packing & Carton Consolidation</option>
            <option value="pallet_aggregation">Pallet Aggregation (SSCC-18)</option>
            <option value="container_stuffing">Container Stuffing Check</option>
            <option value="dock_outbound_loading">Dock Outbound Gate Dispatch</option>
            <option value="delivery_epod">Final Mile Electronic POD</option>
            <option value="damage_flag">Quarantine & Damage Flagging</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Location / Dock Bay
          </label>
          <input
            type="text"
            value={selectedBin}
            onChange={(e) => setSelectedBin(e.target.value)}
            placeholder="e.g. Bay 4 or Aisle 04-Rack-2"
            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-xs font-semibold text-gray-900 focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Main Interactive Scanner Input Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Capture & Scanner Wedge */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
            {/* Input Mode Selector */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Active Scan Input Method
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('laser_handheld');
                    setIsCameraActive(false);
                    inputRef.current?.focus();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center transition ${
                    inputMode === 'laser_handheld'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Barcode className="w-3.5 h-3.5 mr-1" /> Laser / USB Wedge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('camera_mobile');
                    setIsCameraActive(true);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center transition ${
                    inputMode === 'camera_mobile'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 mr-1" /> Mobile Camera
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('manual_entry');
                    setIsCameraActive(false);
                    inputRef.current?.focus();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center transition ${
                    inputMode === 'manual_entry'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5 mr-1" /> Manual
                </button>
              </div>
            </div>

            {/* Camera Viewfinder Emulation */}
            {isCameraActive && (
              <div className="relative w-full h-56 bg-slate-900 rounded-xl overflow-hidden flex flex-col items-center justify-center border-2 border-dashed border-blue-400">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-64 h-32 border-2 border-emerald-400 rounded-lg relative flex items-center justify-center animate-pulse">
                    <div className="w-full h-0.5 bg-rose-500 shadow-lg" />
                    <span className="absolute top-1 text-[10px] text-emerald-300 font-mono">
                      Align Barcode / QR Inside Crosshairs
                    </span>
                  </div>
                </div>
                <div className="absolute bottom-3 flex space-x-2">
                  <button
                    onClick={() => handleScanExecution('0008941020000100458')}
                    className="px-3 py-1 bg-white/90 hover:bg-white text-gray-900 text-xs font-bold rounded shadow"
                  >
                    Simulate Pallet SSCC Scan
                  </button>
                  <button
                    onClick={() => handleScanExecution('0100894102084920211009841')}
                    className="px-3 py-1 bg-white/90 hover:bg-white text-gray-900 text-xs font-bold rounded shadow"
                  >
                    Simulate Carton GS1-128
                  </button>
                </div>
              </div>
            )}

            {/* Real-time Keystroke Wedge Input Box */}
            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Active Scanner Wedge Input Stream (Auto-Captures USB / Bluetooth Gun)
                </label>
                <div className="relative">
                  <ScanLine className="w-5 h-5 text-blue-600 absolute left-3 top-3" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Scan barcode with handheld gun or press Enter..."
                    className="w-full pl-10 pr-24 py-3 bg-gray-50 border-2 border-blue-400 focus:border-blue-600 rounded-xl font-mono text-base font-bold text-gray-900 focus:outline-none focus:bg-white shadow-inner"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={isProcessing || !inputValue.trim()}
                    className="absolute right-2 top-2 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {isProcessing ? 'Verifying...' : 'Submit'}
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Test Barcode Bar */}
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-500 font-medium">Quick Test Scans:</span>
              <button
                onClick={() => handleScanExecution('0008941020000100458')}
                className="px-2 py-1 bg-gray-100 hover:bg-blue-100 hover:text-blue-800 rounded font-mono text-[11px] font-semibold text-gray-800 border border-gray-200"
              >
                SSCC Pallet #458
              </button>
              <button
                onClick={() => handleScanExecution('0100894102084920211009841')}
                className="px-2 py-1 bg-gray-100 hover:bg-blue-100 hover:text-blue-800 rounded font-mono text-[11px] font-semibold text-gray-800 border border-gray-200"
              >
                GS1 Carton #841
              </button>
              <button
                onClick={() => handleScanExecution('0008941020000100472')}
                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded font-mono text-[11px] font-semibold border border-rose-200"
              >
                Quarantined Cold-Chain #472
              </button>
              <button
                onClick={() => handleScanExecution('UNKNOWN-RANDOM-999')}
                className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-800 rounded font-mono text-[11px] font-semibold border border-red-200"
              >
                Invalid Barcode
              </button>
            </div>
          </div>

          {/* Last Scan Result Card */}
          <div
            className={`border rounded-xl p-5 shadow-sm transition-all duration-300 ${
              lastScanResult.status === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : lastScanResult.status === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : lastScanResult.status === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : 'bg-white border-gray-200 text-gray-800'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2">
                {lastScanResult.status === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                {lastScanResult.status === 'warning' && <Clock className="w-5 h-5 text-amber-600" />}
                {lastScanResult.status === 'error' && <AlertTriangle className="w-5 h-5 text-red-600" />}
                {lastScanResult.status === 'idle' && <ScanLine className="w-5 h-5 text-blue-600" />}
                <h3 className="font-bold text-sm">
                  {lastScanResult.status === 'idle' ? 'Console Status' : `Scan Event Result: ${lastScanResult.status.toUpperCase()}`}
                </h3>
              </div>
              <span className="text-xs font-semibold opacity-75">
                {new Date().toLocaleTimeString()}
              </span>
            </div>

            <p className="mt-2 text-sm font-semibold">{lastScanResult.message}</p>

            {lastScanResult.value && (
              <div className="mt-3 p-3 bg-white/80 rounded-lg border border-black/10 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">Scanned Identifier:</span>
                  <span className="font-mono font-bold text-gray-900">{lastScanResult.value}</span>
                </div>
                {lastScanResult.identifier && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Associated Entity:</span>
                      <span className="font-bold text-gray-900">{lastScanResult.identifier.reference_title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Object Type:</span>
                      <span className="font-bold capitalize text-gray-900">
                        {lastScanResult.identifier.object_type.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Session Scan History & Offline Queue */}
        <div className="lg:col-span-5 space-y-4">
          {/* Offline Buffer Notice */}
          {offlineQueue.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1 text-amber-700" />
                  {offlineQueue.length} Scans Buffered in Local Memory
                </span>
                <button
                  onClick={syncOfflineQueue}
                  disabled={isProcessing}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold shadow-sm"
                >
                  Sync Now
                </button>
              </div>
              <p className="text-[11px] text-amber-800">
                Network connection is restored or local buffer is ready for upstream validation.
              </p>
            </div>
          )}

          {/* Session Scan Log */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-200">
              <h3 className="text-sm font-bold text-gray-900">Live Session Scan Ledger</h3>
              <span className="text-xs text-gray-500 font-semibold">{sessionScans.length} events</span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {sessionScans.map((scan) => (
                <div
                  key={scan.id}
                  className="p-2.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-white transition text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-blue-700">
                      {scan.event_number}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        scan.scan_result === 'valid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : scan.scan_result === 'quarantined'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {scan.scan_result}
                    </span>
                  </div>

                  <div className="font-mono text-gray-900 truncate font-semibold" title={scan.scanned_raw_value}>
                    {scan.scanned_raw_value}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-gray-600 pt-0.5">
                    <span className="capitalize">{scan.event_type.replace(/_/g, ' ')}</span>
                    <span>{new Date(scan.server_timestamp || scan.client_timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarqrScanConsolePage;
