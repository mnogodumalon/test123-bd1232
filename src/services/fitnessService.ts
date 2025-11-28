// API Service für Fitness & Ernährungs-Tracker
// Kommuniziert mit Living Apps REST API

import type {
  Uebung,
  Workout,
  Ernaehrung,
  WorkoutLog,
  Ziel,
  Koerperdaten
} from '@/types/fitness';

// Living Apps API Configuration
const API_BASE_URL = '/api/rest';
const API_KEY = import.meta.env.VITE_LIVING_APPS_API_KEY || '';

// App IDs aus Metadaten
const APP_IDS = {
  UEBUNGEN: '6914a7e259d98c952771c809',
  WORKOUTS: '6914a7e7b773d677cf3838c1',
  ERNAEHRUNG: '6914a7e8078cdd936a7fe8bf',
  WORKOUT_LOGS: '6914a7e8154ee0268140a731',
  ZIELE: '6914a7ead630b6a1488ff831',
  KOERPERDATEN: '6914a7e9764e7bbbd63bbd93',
};

// Helper: Generic API Call
async function callLivingAppsAPI(method: string, endpoint: string, data?: any) {
  const url = `${API_BASE_URL}${endpoint}`;

  const options: RequestInit = {
    method,
    headers: {
      'X-API-KEY': API_KEY,
      'Content-Type': 'application/json',
    },
  };

  if (data && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Living Apps API Error (${response.status}): ${errorText}`);
  }

  return response.json();
}

// Helper: Extract record_id from applookup URL
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null; // Null-safe handling
  const parts = url.split('/');
  return parts[parts.length - 1];
}

// Helper: Create applookup URL (MUST use full URL!)
export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

// ============================================================
// ÜBUNGEN
// ============================================================

export class UebungenService {
  static async getAll(): Promise<Uebung[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.UEBUNGEN}/records`);

    // WICHTIG: Object.entries() verwenden, um record_id aus Key zu extrahieren!
    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<Uebung> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.UEBUNGEN}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: Uebung['fields']): Promise<Uebung> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.UEBUNGEN}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// ============================================================
// WORKOUTS
// ============================================================

export class WorkoutsService {
  static async getAll(): Promise<Workout[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.WORKOUTS}/records`);

    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<Workout> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.WORKOUTS}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: Workout['fields']): Promise<Workout> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.WORKOUTS}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// ============================================================
// ERNÄHRUNG
// ============================================================

export class ErnaehrungService {
  static async getAll(): Promise<Ernaehrung[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.ERNAEHRUNG}/records`);

    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<Ernaehrung> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.ERNAEHRUNG}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: Ernaehrung['fields']): Promise<Ernaehrung> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.ERNAEHRUNG}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// ============================================================
// WORKOUT-LOGS
// ============================================================

export class WorkoutLogsService {
  static async getAll(): Promise<WorkoutLog[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.WORKOUT_LOGS}/records`);

    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<WorkoutLog> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.WORKOUT_LOGS}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: WorkoutLog['fields']): Promise<WorkoutLog> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.WORKOUT_LOGS}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// ============================================================
// ZIELE
// ============================================================

export class ZieleService {
  static async getAll(): Promise<Ziel[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.ZIELE}/records`);

    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<Ziel> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.ZIELE}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: Ziel['fields']): Promise<Ziel> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.ZIELE}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async update(recordId: string, fields: Partial<Ziel['fields']>): Promise<Ziel> {
    const data = await callLivingAppsAPI('PATCH', `/apps/${APP_IDS.ZIELE}/records/${recordId}`, {
      fields,
    });
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// ============================================================
// KÖRPERDATEN
// ============================================================

export class KoerperdatenService {
  static async getAll(): Promise<Koerperdaten[]> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.KOERPERDATEN}/records`);

    return Object.entries(data).map(([record_id, record]: [string, any]) => ({
      record_id,
      createdat: record.createdat,
      updatedat: record.updatedat,
      fields: record.fields,
    }));
  }

  static async getById(recordId: string): Promise<Koerperdaten> {
    const data = await callLivingAppsAPI('GET', `/apps/${APP_IDS.KOERPERDATEN}/records/${recordId}`);
    return {
      record_id: recordId,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }

  static async create(fields: Koerperdaten['fields']): Promise<Koerperdaten> {
    const data = await callLivingAppsAPI('POST', `/apps/${APP_IDS.KOERPERDATEN}/records`, {
      fields,
    });
    return {
      record_id: data.record_id,
      createdat: data.createdat,
      updatedat: data.updatedat,
      fields: data.fields,
    };
  }
}

// Export APP_IDS für externe Nutzung
export { APP_IDS };
