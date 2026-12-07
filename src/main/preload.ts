import { contextBridge, ipcRenderer } from 'electron';

// Exposition sécurisée des API système
contextBridge.exposeInMainWorld('electronAPI', {
  // Base de données
  getCollection: (name: string) => ipcRenderer.invoke('db:getCollection', name),
  getMembers: () => ipcRenderer.invoke('db:getMembers'),
  getLoans: () => ipcRenderer.invoke('db:getLoans'),
  getDeposits: () => ipcRenderer.invoke('db:getDeposits'),
  getRepayments: () => ipcRenderer.invoke('db:getRepayments'),
  getNotifications: () => ipcRenderer.invoke('db:getNotifications'),
  getAuditLogs: () => ipcRenderer.invoke('db:getAuditLogs'),
  getConnectionLogs: () => ipcRenderer.invoke('db:getConnectionLogs'),
  insert: (collection: string, data: any) => ipcRenderer.invoke('db:insert', collection, data),
  update: (collection: string, id: string, data: any) => ipcRenderer.invoke('db:update', collection, id, data),
  archive: (collection: string, id: string) => ipcRenderer.invoke('db:archive', collection, id),
  restoreItem: (collection: string, id: string) => ipcRenderer.invoke('db:restoreItem', collection, id),

  // Auth
  login: (credentials: any) => ipcRenderer.invoke('auth:login', credentials),
  logout: () => ipcRenderer.invoke('auth:logout'),
  changePassword: (data: any) => ipcRenderer.invoke('auth:changePassword', data),
  getSecurityQuestion: (username: string) => ipcRenderer.invoke('auth:getSecurityQuestion', username),
  resetPassword: (data: any) => ipcRenderer.invoke('auth:resetPassword', data),
  logConnection: (log: any) => ipcRenderer.invoke('auth:logConnection', log),
  checkFirstRun: () => ipcRenderer.invoke('auth:checkFirstRun'),
  setupAdmin: (data: any) => ipcRenderer.invoke('auth:setupAdmin', data),

  // Système
  createLoan: (data: any) => ipcRenderer.invoke('loans:create', data),
  exportCSV: (data: { headers: string[]; rows: any[][]; filename: string }) => ipcRenderer.invoke('system:exportCSV', data),
  backup: () => ipcRenderer.invoke('system:backup'),
  restore: () => ipcRenderer.invoke('system:restore'),

  // Impression / PDF
  printToPDF: (htmlContent: string, filename: string) => ipcRenderer.invoke('system:printToPDF', htmlContent, filename),

  // WhatsApp Link & API
  openWhatsAppLink: (phone: string, text: string) => ipcRenderer.invoke('system:openWhatsAppLink', { phone, text }),
  sendWhatsAppAPIMessage: (data: { phone: string; message: string; token: string; phoneId: string }) => ipcRenderer.invoke('system:sendWhatsAppAPIMessage', data),

  // Encryption utilities (AES-256-CBC)
  encryptData: (plain: string, password: string) => ipcRenderer.invoke('system:encryptData', plain, password),
  decryptData: (cipher: string, password: string) => ipcRenderer.invoke('system:decryptData', cipher, password),

  // Supabase Cloud & Temps Réel
  getSupabaseConfig: () => ipcRenderer.invoke('supabase:getConfig'),
  testSupabaseConnection: (data: { url: string; anonKey: string }) => ipcRenderer.invoke('supabase:testConnection', data),
  saveSupabaseConfig: (data: { url: string; anonKey: string }) => ipcRenderer.invoke('supabase:saveConfig', data),
  syncSupabaseNow: () => ipcRenderer.invoke('supabase:syncNow'),
  pushLocalToSupabase: () => ipcRenderer.invoke('supabase:pushLocalToCloud'),
  onRealtimeUpdate: (callback: (payload: { collection: string; eventType: string }) => void) => {
    const listener = (_event: any, payload: { collection: string; eventType: string }) => callback(payload);
    ipcRenderer.on('db:realtime-update', listener);
    return () => ipcRenderer.removeListener('db:realtime-update', listener);
  }
});
