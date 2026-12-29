import { apiClient as client } from '../../api/client';

const DB_NAME = 'globsuite_fms_offline_db';
const STORE_NAME = 'offline_inspections';

export interface QueuedOfflineInspection {
  client_event_uuid: string;
  vehicle_id: number;
  driver_id: number;
  inspection_type: string;
  overall_result: string;
  odometer_km: number;
  notes: string;
  occurred_at_utc: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'client_event_uuid' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function queueOfflineInspection(item: QueuedOfflineInspection): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getQueuedOfflineInspections(): Promise<QueuedOfflineInspection[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function flushOfflineInspections(): Promise<{ synced_count: number; deduplicated_count: number }> {
  const queued = await getQueuedOfflineInspections();
  if (queued.length === 0) return { synced_count: 0, deduplicated_count: 0 };

  const res = await client.post('/fms/offline-inspections/sync/', { events: queued });
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return res.data;
}
