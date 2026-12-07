import * as fs from 'fs';
import * as path from 'path';
import crypto from 'crypto';
import {
  isSupabaseConfigured,
  pushItemToSupabase,
  updateItemInSupabase,
} from './supabase';

// Types pour la base de données
export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: 'ADMIN';
  createdAt: string;
  securityQuestion: string;
  securityAnswerHash: string;
}

export interface Member {
  id: string;
  memberNumber: string;
  fullName: string;
  photo: string | null; // Base64
  gender: 'M' | 'F';
  birthDate: string;
  address: string;
  whatsapp: string;
  joinDate: string;
  status: 'ACTIF' | 'INACTIF';
  archiveAt: string | null;
}

export interface Deposit {
  id: string;
  code: string;
  memberId: string;
  amount: number; // Stored in cents
  currency: 'USD' | 'CDF';
  date: string;
  status: 'ACTIF' | 'ANNULE';
  cancelledAt?: string;
  cancelReason?: string;
}

export interface Loan {
  id: string;
  code: string;
  memberId: string;
  principal: number; // Stored in cents
  interestRate: number; // Taux d'intérêt en % (ex: 10 pour 10%)
  interestAmount: number; // Stored in cents
  totalDue: number; // Stored in cents
  currency: 'USD' | 'CDF';
  dateGranted: string;
  dueDate: string;
  durationDays: number;
  status: 'EN_COURS' | 'REMBOURSE' | 'EN_RETARD';
  comments: string;
  closedAt: string | null;
}

export interface Repayment {
  id: string;
  code: string;
  loanId: string;
  amount: number; // Stored in cents
  currency: 'USD' | 'CDF';
  date: string;
  notes: string;
  status?: 'ACTIF' | 'ANNULE';
  cancelledAt?: string;
  cancelReason?: string;
}

export interface NotificationLog {
  id: string;
  memberId: string;
  type: 'DEPOT' | 'PRET' | 'RAPPEL_5J' | 'ECHEANCE_JOUR' | 'RETARD';
  message: string;
  sentAt: string;
  status: 'SUCCES' | 'ECHEC';
  channel: 'WHATSAPP';
}

export interface AuditLog {
  id: string;
  username: string;
  table: string;
  operation: 'CREATE' | 'UPDATE' | 'ARCHIVE' | 'RESTORE';
  timestamp: string;
  oldVal: any | null;
  newVal: any | null;
}

export interface ConnectionLog {
  id: string;
  username: string;
  timestamp: string;
  ip: string;
  status: 'SUCCES' | 'ECHEC';
}

export interface DatabaseSchema {
  users: User[];
  members: Member[];
  deposits: Deposit[];
  loans: Loan[];
  repayments: Repayment[];
  notifications: NotificationLog[];
  auditLogs: AuditLog[];
  connectionLogs: ConnectionLog[];
  version: number;
}

let dbFilePath = '';
let dbData: DatabaseSchema = {
  users: [],
  members: [],
  deposits: [],
  loans: [],
  repayments: [],
  notifications: [],
  auditLogs: [],
  connectionLogs: [],
  version: 1,
};

// Initialisation de la base de données
export function initDatabase(filePath: string) {
  dbFilePath = filePath;
  console.log(`Initialisation de la base de données à : ${dbFilePath}`);

  // Créer le dossier parent s'il n'existe pas
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Charger ou créer le fichier de base de données
  if (fs.existsSync(dbFilePath)) {
    try {
      const raw = fs.readFileSync(dbFilePath, 'utf-8');
      dbData = JSON.parse(raw);
      console.log('Base de données chargée avec succès.');
    } catch (e) {
      console.error('Erreur lors du chargement de la base de données. Sauvegarde du fichier corrompu et création d\'une nouvelle base...', e);
      try {
        fs.renameSync(dbFilePath, `${dbFilePath}.corrupt`);
      } catch (renameError) {
        console.error('Impossible de renommer le fichier corrompu', renameError);
      }
      createDefaultDb();
    }
  } else {
    createDefaultDb();
  }
}

// Enregistrer les modifications sur le disque
function saveDb() {
  try {
    const tmpPath = `${dbFilePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(dbData, null, 2), 'utf-8');
    fs.renameSync(tmpPath, dbFilePath);
  } catch (e) {
    console.error('Erreur d\'écriture dans le fichier de base de données', e);
  }
}

// Créer une base de données par défaut vierge
function createDefaultDb() {
  console.log('Création d\'une base de données vierge...');

  dbData = {
    users: [],
    members: [],
    deposits: [],
    loans: [],
    repayments: [],
    notifications: [],
    auditLogs: [],
    connectionLogs: [],
    version: 1,
  };

  saveDb();
}

// Fonction de récupération d'une collection
export function getCollection<K extends keyof DatabaseSchema>(name: K): DatabaseSchema[K] {
  return dbData[name];
}

// Insertion d'un nouvel élément
export function insert<K extends keyof DatabaseSchema>(
  collectionName: K,
  item: any,
  username: string
): any {
  const collection = dbData[collectionName] as any[];

  // Générer un ID si non fourni
  if (!item.id) {
    item.id = crypto.randomUUID();
  }

  collection.push(item);

  // Log d'audit
  if (collectionName !== 'auditLogs' && collectionName !== 'connectionLogs') {
    const audit: AuditLog = {
      id: `a-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      username,
      table: collectionName,
      operation: 'CREATE',
      timestamp: new Date().toISOString(),
      oldVal: null,
      newVal: item,
    };
    dbData.auditLogs.push(audit);
    if (isSupabaseConfigured()) {
      void pushItemToSupabase('auditLogs', audit);
    }
  }

  saveDb();
  if (isSupabaseConfigured()) {
    void pushItemToSupabase(collectionName, item);
  }
  return item;
}

// Mise à jour d'un élément
export function update<K extends keyof DatabaseSchema>(
  collectionName: K,
  id: string,
  updatedFields: any,
  username: string
): any {
  const collection = dbData[collectionName] as any[];
  const index = collection.findIndex((i) => i.id === id);
  if (index === -1) {
    throw new Error(`Élément avec l'ID ${id} introuvable dans la collection ${collectionName}`);
  }

  const oldVal = JSON.parse(JSON.stringify(collection[index]));
  const newVal = { ...oldVal, ...updatedFields };
  collection[index] = newVal;

  // Log d'audit
  if (collectionName !== 'auditLogs' && collectionName !== 'connectionLogs') {
    const audit: AuditLog = {
      id: `a-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      username,
      table: collectionName,
      operation: 'UPDATE',
      timestamp: new Date().toISOString(),
      oldVal,
      newVal,
    };
    dbData.auditLogs.push(audit);
    if (isSupabaseConfigured()) {
      void pushItemToSupabase('auditLogs', audit);
    }
  }

  saveDb();
  if (isSupabaseConfigured()) {
    void updateItemInSupabase(collectionName, id, updatedFields);
  }
  return newVal;
}

// Suppression logique (Archivage)
export function archive<K extends keyof DatabaseSchema>(
  collectionName: K,
  id: string,
  username: string
): any {
  const collection = dbData[collectionName] as any[];
  const index = collection.findIndex((i) => i.id === id);
  if (index === -1) {
    throw new Error(`Élément avec l'ID ${id} introuvable dans la collection ${collectionName}`);
  }

  const oldVal = JSON.parse(JSON.stringify(collection[index]));
  const archiveAt = new Date().toISOString();

  // Mettre à jour l'élément avec la date d'archivage
  const newVal = { ...oldVal, archiveAt, status: 'INACTIF' };
  collection[index] = newVal;

  // Log d'audit
  const audit: AuditLog = {
    id: `a-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    username,
    table: collectionName,
    operation: 'ARCHIVE',
    timestamp: archiveAt,
    oldVal,
    newVal,
  };
  dbData.auditLogs.push(audit);

  saveDb();
  if (isSupabaseConfigured()) {
    void updateItemInSupabase(collectionName, id, { archiveAt, status: 'INACTIF' });
    void pushItemToSupabase('auditLogs', audit);
  }
  return newVal;
}

// Restauration d'un élément archivé
export function restoreItem<K extends keyof DatabaseSchema>(
  collectionName: K,
  id: string,
  username: string
): any {
  const collection = dbData[collectionName] as any[];
  const index = collection.findIndex((i) => i.id === id);
  if (index === -1) {
    throw new Error(`Élément avec l'ID ${id} introuvable dans la collection ${collectionName}`);
  }

  const oldVal = JSON.parse(JSON.stringify(collection[index]));

  // Annuler la suppression logique
  const newVal = { ...oldVal, archiveAt: null, status: 'ACTIF' };
  collection[index] = newVal;

  // Log d'audit
  const audit: AuditLog = {
    id: `a-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    username,
    table: collectionName,
    operation: 'RESTORE',
    timestamp: new Date().toISOString(),
    oldVal,
    newVal,
  };
  dbData.auditLogs.push(audit);

  saveDb();
  if (isSupabaseConfigured()) {
    void updateItemInSupabase(collectionName, id, { archiveAt: null, status: 'ACTIF' });
    void pushItemToSupabase('auditLogs', audit);
  }
  return newVal;
}

// Exportation de la base de données brute
export function exportDbRaw(): string {
  return JSON.stringify(dbData, null, 2);
}

// Importation / Restauration de la base de données
export function importDbRaw(jsonString: string, username: string) {
  try {
    const data = JSON.parse(jsonString);
    // Validation minimale de structure
    if (!data.users || !data.members || !data.deposits || !data.loans || !data.repayments || !data.notifications || !data.auditLogs) {
      throw new Error("Structure de base de données non valide.");
    }

    // Créer un backup de sécurité de l'ancienne version
    const backupPath = `${dbFilePath}.backup-${Date.now()}`;
    fs.writeFileSync(backupPath, JSON.stringify(dbData, null, 2), 'utf-8');

    dbData = data;

    // Log d'audit
    const audit: AuditLog = {
      id: `a-${Date.now()}`,
      username,
      table: 'database',
      operation: 'RESTORE',
      timestamp: new Date().toISOString(),
      oldVal: { info: "Sauvegarde avant restauration", backupFile: backupPath },
      newVal: { info: "Restauration complète effectuée" }
    };
    dbData.auditLogs.push(audit);

    saveDb();
    console.log("Base de données restaurée avec succès !");
  } catch (e: any) {
    throw new Error(`Échec de l'importation de la sauvegarde : ${e.message}`);
  }
}

export function getFullDb(): DatabaseSchema {
  return dbData;
}

export function replaceAllCollections(remoteData: Record<string, any[]>) {
  const keys: (keyof DatabaseSchema)[] = [
    'users',
    'members',
    'deposits',
    'loans',
    'repayments',
    'notifications',
    'auditLogs',
    'connectionLogs',
  ];
  for (const k of keys) {
    if (Array.isArray(remoteData[k])) {
      (dbData[k] as any[]) = remoteData[k];
    }
  }
  saveDb();
}

export function applyRealtimeChange(collectionName: string, eventType: string, record: any) {
  if (!record || !record.id) return;
  const collection = dbData[collectionName as keyof DatabaseSchema] as any[];
  if (!Array.isArray(collection)) return;

  const idx = collection.findIndex((i) => i.id === record.id);
  if (eventType === 'DELETE') {
    if (idx !== -1) {
      collection.splice(idx, 1);
      saveDb();
    }
    return;
  }

  if (idx !== -1) {
    collection[idx] = { ...collection[idx], ...record };
  } else {
    collection.push(record);
  }
  saveDb();
}
