import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import WebSocket from 'ws';

if (typeof globalThis.WebSocket === 'undefined') {
  (globalThis as any).WebSocket = WebSocket;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

let configFilePath = '';
let currentConfig: SupabaseConfig = { url: '', anonKey: '' };
let supabase: SupabaseClient | null = null;
let realtimeChannel: RealtimeChannel | null = null;

// Mapping entre noms de collections JS et tables PostgreSQL
const TABLE_MAP: Record<string, string> = {
  users: 'users',
  members: 'members',
  deposits: 'deposits',
  loans: 'loans',
  repayments: 'repayments',
  notifications: 'notifications',
  auditLogs: 'audit_logs',
  connectionLogs: 'connection_logs',
};

const REVERSE_TABLE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(TABLE_MAP).map(([k, v]) => [v, k])
);

// Mapping des champs camelCase <-> snake_case par collection
const FIELD_MAP: Record<string, Record<string, string>> = {
  users: {
    passwordHash: 'password_hash',
    createdAt: 'created_at',
    securityQuestion: 'security_question',
    securityAnswerHash: 'security_answer_hash',
  },
  members: {
    memberNumber: 'member_number',
    fullName: 'full_name',
    birthDate: 'birth_date',
    joinDate: 'join_date',
    archiveAt: 'archive_at',
  },
  deposits: {
    memberId: 'member_id',
    cancelledAt: 'cancelled_at',
    cancelReason: 'cancel_reason',
  },
  loans: {
    memberId: 'member_id',
    interestRate: 'interest_rate',
    interestAmount: 'interest_amount',
    totalDue: 'total_due',
    dateGranted: 'date_granted',
    dueDate: 'due_date',
    durationDays: 'duration_days',
    closedAt: 'closed_at',
  },
  repayments: {
    loanId: 'loan_id',
    cancelledAt: 'cancelled_at',
    cancelReason: 'cancel_reason',
  },
  notifications: {
    memberId: 'member_id',
    sentAt: 'sent_at',
  },
  auditLogs: {
    table: 'table_name',
    oldVal: 'old_val',
    newVal: 'new_val',
  },
  connectionLogs: {},
};

export function toDbRow(collection: string, obj: Record<string, any>): Record<string, any> {
  const map = FIELD_MAP[collection] || {};
  const row: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    const dbKey = map[key] || key;
    row[dbKey] = val === undefined ? null : val;
  }
  return row;
}

export function fromDbRow(collection: string, row: Record<string, any>): Record<string, any> {
  const map = FIELD_MAP[collection] || {};
  const reverseMap: Record<string, string> = Object.fromEntries(
    Object.entries(map).map(([k, v]) => [v, k])
  );
  const obj: Record<string, any> = {};
  for (const [key, val] of Object.entries(row)) {
    const jsKey = reverseMap[key] || key;
    obj[jsKey] = val;
  }
  return obj;
}

const DEFAULT_SUPABASE_URL = 'https://itradmnzcbmcbrlyrsct.supabase.co';
// La clé n'est jamais stockée dans le code : elle doit venir de l'environnement ou du fichier de config.
export function initSupabase(cfgPath: string) {
  configFilePath = cfgPath;
  const envUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const envKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

  if (fs.existsSync(configFilePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(configFilePath, 'utf-8'));
      currentConfig = {
        url: (parsed.url || envUrl).trim(),
        anonKey: (parsed.anonKey || envKey).trim(),
      };
    } catch {
      currentConfig = { url: envUrl.trim(), anonKey: envKey.trim() };
    }
  } else {
    currentConfig = { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  rebuildClient();
}

function rebuildClient() {
  if (currentConfig.url && currentConfig.anonKey) {
    supabase = createClient(currentConfig.url, currentConfig.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { transport: WebSocket as any, params: { eventsPerSecond: 10 } },
    });
  } else {
    supabase = null;
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabase && currentConfig.url && currentConfig.anonKey);
}

export function getSupabaseConfig(): { url: string; anonKey: string; connected: boolean } {
  return {
    url: currentConfig.url,
    anonKey: currentConfig.anonKey,
    connected: isSupabaseConfigured(),
  };
}

export async function saveSupabaseConfig(url: string, anonKey: string): Promise<{ success: boolean; message: string }> {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();

  if (!cleanUrl || !cleanKey) {
    currentConfig = { url: '', anonKey: '' };
    if (configFilePath) {
      const dir = path.dirname(configFilePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(configFilePath, JSON.stringify(currentConfig, null, 2), 'utf-8');
    }
    await unsubscribeRealtime();
    rebuildClient();
    return { success: true, message: 'Configuration Supabase réinitialisée (mode local uniquement).' };
  }

  const test = await testSupabaseConnection(cleanUrl, cleanKey);
  if (!test.success) {
    return test;
  }

  currentConfig = { url: cleanUrl, anonKey: cleanKey };
  if (configFilePath) {
    const dir = path.dirname(configFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(configFilePath, JSON.stringify(currentConfig, null, 2), 'utf-8');
  }
  rebuildClient();
  return { success: true, message: 'Connexion Supabase configurée et validée avec succès !' };
}

export async function testSupabaseConnection(url: string, anonKey: string): Promise<{ success: boolean; message: string }> {
  try {
    const testClient = createClient(url.trim().replace(/\/+$/, ''), anonKey.trim(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await testClient.from('users').select('id').limit(1);
    if (error) {
      return { success: false, message: `Erreur Supabase : ${error.message}` };
    }
    return { success: true, message: 'Connexion Supabase opérationnelle.' };
  } catch (e: any) {
    return { success: false, message: `Impossible de joindre Supabase : ${e.message}` };
  }
}

export async function fetchUserByUsernameCloud(username: string): Promise<any | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .ilike('username', username.trim())
    .limit(1);
  if (error || !data || data.length === 0) return null;
  return fromDbRow('users', data[0]);
}

export async function countUsersCloud(): Promise<number | null> {
  if (!supabase) return null;
  const { count, error } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true });
  if (error) return null;
  return count ?? 0;
}

export async function pushItemToSupabase(collection: string, item: any): Promise<boolean> {
  if (!supabase) return false;
  const table = TABLE_MAP[collection];
  if (!table) return false;
  const row = toDbRow(collection, item);
  const { error } = await supabase.from(table).upsert(row, { onConflict: 'id' });
  if (error) {
    console.error(`Erreur upsert Supabase (${table}):`, error.message);
    return false;
  }
  return true;
}

export async function updateItemInSupabase(collection: string, id: string, fields: Record<string, any>): Promise<boolean> {
  if (!supabase) return false;
  const table = TABLE_MAP[collection];
  if (!table) return false;
  const row = toDbRow(collection, fields);
  const { error } = await supabase.from(table).update(row).eq('id', id);
  if (error) {
    console.error(`Erreur update Supabase (${table}):`, error.message);
    return false;
  }
  return true;
}

export async function pullAllFromSupabase(): Promise<Record<string, any[]> | null> {
  if (!supabase) return null;
  try {
    const result: Record<string, any[]> = {};
    for (const [collection, table] of Object.entries(TABLE_MAP)) {
      const { data, error } = await supabase.from(table).select('*');
      if (error) {
        console.error(`Erreur pull Supabase (${table}):`, error.message);
        return null;
      }
      result[collection] = (data || []).map((r) => fromDbRow(collection, r));
    }
    return result;
  } catch (e) {
    console.error('Erreur globale pullAllFromSupabase:', e);
    return null;
  }
}

export async function pushFullDbToSupabase(dbData: Record<string, any>): Promise<{ success: boolean; message: string }> {
  if (!supabase) return { success: false, message: 'Supabase non configuré.' };
  try {
    for (const [collection, table] of Object.entries(TABLE_MAP)) {
      const items = Array.isArray(dbData[collection]) ? dbData[collection] : [];
      if (items.length === 0) continue;
      const rows = items.map((item: any) => toDbRow(collection, item));
      const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
      if (error) {
        return { success: false, message: `Erreur sync ${table} : ${error.message}` };
      }
    }
    return { success: true, message: 'Toutes les données locales ont été synchronisées vers Supabase.' };
  } catch (e: any) {
    return { success: false, message: `Erreur de synchronisation : ${e.message}` };
  }
}

export async function unsubscribeRealtime() {
  if (supabase && realtimeChannel) {
    try {
      await supabase.removeChannel(realtimeChannel);
    } catch {
      // Ignorer
    }
    realtimeChannel = null;
  }
}

export async function subscribeRealtime(
  onEvent: (payload: { collection: string; eventType: string; record: any }) => void
) {
  await unsubscribeRealtime();
  if (!supabase) return;

  realtimeChannel = supabase
    .channel('wide-realtime-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public' },
      (payload: any) => {
        const pgTable = payload.table;
        const collection = REVERSE_TABLE_MAP[pgTable];
        if (!collection) return;
        const raw = payload.eventType === 'DELETE' ? payload.old : payload.new;
        if (!raw) return;
        const record = fromDbRow(collection, raw);
        onEvent({
          collection,
          eventType: payload.eventType,
          record,
        });
      }
    )
    .subscribe((status) => {
      console.log('Statut Supabase Realtime:', status);
    });
}
