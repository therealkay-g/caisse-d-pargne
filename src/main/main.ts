import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as bcrypt from 'bcryptjs';
import {
  initDatabase,
  getCollection,
  insert,
  update,
  archive,
  restoreItem,
  exportDbRaw,
  importDbRaw,
  getFullDb,
  replaceAllCollections,
  applyRealtimeChange,
  User,
} from './database';
import {
  initSupabase,
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  isSupabaseConfigured,
  fetchUserByUsernameCloud,
  countUsersCloud,
  pullAllFromSupabase,
  pushFullDbToSupabase,
  subscribeRealtime,
  unsubscribeRealtime,
} from './supabase';

let mainWindow: BrowserWindow | null = null;
let currentUser: string = 'admin'; // Utilisateur connecté par défaut pour l'audit local
let isAuthenticated = false; // État d'authentification global

function createWindow() {
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: "Wide épargne et prêt",
    icon: path.join(__dirname, '../../assets/icon.png'),
  });

  // Supprimer le menu par défaut pour faire plus professionnel et moderne
  mainWindow.setMenuBarVisibility(false);

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function startRealtimeSync() {
  if (!isSupabaseConfigured()) return;
  const remoteData = await pullAllFromSupabase();
  if (remoteData) {
    replaceAllCollections(remoteData);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('db:realtime-update', { collection: 'all', eventType: 'SYNC' });
    }
  }
  await subscribeRealtime((payload) => {
    applyRealtimeChange(payload.collection, payload.eventType, payload.record);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('db:realtime-update', {
        collection: payload.collection,
        eventType: payload.eventType,
      });
    }
  });
}

// Initialisation de l'application
app.whenReady().then(() => {
  // Définir le chemin de stockage de la base de données locale dans les données utilisateur d'Electron
  const dbPath = path.join(app.getPath('userData'), 'caisse-db.json');
  initDatabase(dbPath);
  try {
    initSupabase(path.join(app.getPath('userData'), 'supabase-config.json'));
  } catch (err) {
    console.error('Erreur initialisation Supabase:', err);
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ==========================================
// CONFIGURATION DES GESTIONNAIRES IPC
// ==========================================

// 1. Authentification
ipcMain.handle('auth:login', async (event, { username, password }) => {
  try {
    let user: User | undefined;
    if (isSupabaseConfigured()) {
      const cloudUser = await fetchUserByUsernameCloud(username);
      if (cloudUser) {
        user = cloudUser as User;
      }
    }
    if (!user) {
      const users = getCollection('users') as User[];
      user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    }

    const clientIp = '127.0.0.1'; // Mode local desktop

    if (!user) {
      insert('connectionLogs', {
        id: `cl-${Date.now()}`,
        username,
        timestamp: new Date().toISOString(),
        ip: clientIp,
        status: 'ECHEC'
      }, 'Système');
      return { success: false, message: 'Nom d\'utilisateur ou mot de passe incorrect.' };
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      insert('connectionLogs', {
        id: `cl-${Date.now()}`,
        username,
        timestamp: new Date().toISOString(),
        ip: clientIp,
        status: 'ECHEC'
      }, 'Système');
      return { success: false, message: 'Nom d\'utilisateur ou mot de passe incorrect.' };
    }

    currentUser = user.username;
    isAuthenticated = true;

    if (isSupabaseConfigured()) {
      await startRealtimeSync();
    }

    // Log de connexion réussie
    insert('connectionLogs', {
      id: `cl-${Date.now()}`,
      username: user.username,
      timestamp: new Date().toISOString(),
      ip: clientIp,
      status: 'SUCCES'
    }, user.username);

    return {
      success: true,
      user: { id: user.id, username: user.username, role: user.role, securityQuestion: user.securityQuestion }
    };
  } catch (error: any) {
    console.error(error);
    return { success: false, message: `Erreur serveur: ${error.message}` };
  }
});

ipcMain.handle('auth:changePassword', async (event, { username, oldPassword, newPassword }) => {
  try {
    const users = getCollection('users') as User[];
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return { success: false, message: 'Utilisateur introuvable.' };

    const isMatch = bcrypt.compareSync(oldPassword, user.passwordHash);
    if (!isMatch) return { success: false, message: 'Ancien mot de passe incorrect.' };

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(newPassword, salt);
    
    update('users', user.id, { passwordHash }, currentUser);
    return { success: true, message: 'Mot de passe modifié avec succès.' };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('auth:getSecurityQuestion', async (event, username: string) => {
  try {
    let user: User | undefined;
    if (isSupabaseConfigured()) {
      const cloudUser = await fetchUserByUsernameCloud(username);
      if (cloudUser) user = cloudUser as User;
    }
    if (!user) {
      const users = getCollection('users') as User[];
      user = users.find(u => u.username.toLowerCase() === String(username || '').toLowerCase());
    }
    if (!user) return { success: false, message: 'Administrateur inconnu.' };
    return { success: true, securityQuestion: user.securityQuestion };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('auth:resetPassword', async (event, { username, answer, newPassword }) => {
  try {
    let user: User | undefined;
    if (isSupabaseConfigured()) {
      const cloudUser = await fetchUserByUsernameCloud(username);
      if (cloudUser) {
        user = cloudUser as User;
        // S'assurer que l'utilisateur existe en local pour update()
        const localUsers = getCollection('users') as User[];
        if (!localUsers.some(u => u.id === user!.id)) {
          insert('users', user, 'Récupération');
        }
      }
    }
    if (!user) {
      const users = getCollection('users') as User[];
      user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    }
    if (!user) return { success: false, message: 'Utilisateur introuvable.' };

    // Comparer la réponse à la question secrète
    const isAnswerMatch = bcrypt.compareSync(answer, user.securityAnswerHash);
    if (!isAnswerMatch) return { success: false, message: 'Réponse à la question de sécurité incorrecte.' };

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(newPassword, salt);

    update('users', user.id, { passwordHash }, 'Récupération');
    return { success: true, message: 'Mot de passe réinitialisé avec succès.' };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('auth:logConnection', async (event, log) => {
  return insert('connectionLogs', log, currentUser);
});

ipcMain.handle('auth:logout', async () => {
  currentUser = 'admin';
  isAuthenticated = false;
  await unsubscribeRealtime();
  return { success: true };
});

ipcMain.handle('auth:checkFirstRun', async () => {
  try {
    if (isSupabaseConfigured()) {
      const cloudCount = await countUsersCloud();
      if (cloudCount !== null) {
        return cloudCount === 0;
      }
    }
    const users = getCollection('users') as User[];
    return users.length === 0;
  } catch (error) {
    console.error('Error checking first run:', error);
    return false;
  }
});

ipcMain.handle('auth:setupAdmin', async (event, { username, password, securityQuestion, securityAnswer }) => {
  try {
    const cleanUsername = String(username || '').trim();
    if (!cleanUsername || !password || !securityQuestion || !securityAnswer) {
      return { success: false, message: 'Veuillez remplir tous les champs.' };
    }

    if (isSupabaseConfigured()) {
      const existingCloud = await fetchUserByUsernameCloud(cleanUsername);
      if (existingCloud) {
        return { success: false, message: "Ce nom d'utilisateur est déjà utilisé." };
      }
    }

    const users = getCollection('users') as User[];
    if (users.some(u => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return { success: false, message: "Ce nom d'utilisateur est déjà utilisé." };
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);
    const securityAnswerHash = bcrypt.hashSync(securityAnswer, salt);

    const newAdmin: User = {
      id: `u-${Date.now()}`,
      username: cleanUsername,
      passwordHash,
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
      securityQuestion,
      securityAnswerHash,
    };

    insert('users', newAdmin, 'Système');
    return { success: true, message: 'Compte créé avec succès. Vous pouvez maintenant vous connecter.' };
  } catch (error: any) {
    return { success: false, message: `Erreur lors de la création du compte : ${error.message}` };
  }
});

// 2. Base de données
ipcMain.handle('db:getMembers', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('members') as any[];
});

ipcMain.handle('db:getCollection', async (event, name: string) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  if (name === 'users') return [];
  return getCollection(name as any) as any[];
});

ipcMain.handle('db:getLoans', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  const loans = getCollection('loans') as any[];
  const now = new Date();
  for (const loan of loans) {
    if (loan.status === 'EN_COURS' && loan.dueDate && new Date(loan.dueDate) < now) {
      update('loans', loan.id, { status: 'EN_RETARD' }, 'Système');
    }
  }
  return getCollection('loans') as any[];
});

ipcMain.handle('db:getDeposits', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('deposits') as any[];
});

ipcMain.handle('db:getRepayments', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('repayments') as any[];
});

ipcMain.handle('db:getNotifications', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('notifications') as any[];
});

ipcMain.handle('db:getAuditLogs', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('auditLogs') as any[];
});

ipcMain.handle('db:getConnectionLogs', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return getCollection('connectionLogs') as any[];
});

ipcMain.handle('db:insert', async (event, collection, data) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return insert(collection as any, data, currentUser);
});

ipcMain.handle('db:update', async (event, collection, id, data) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return update(collection as any, id, data, currentUser);
});

ipcMain.handle('db:archive', async (event, collection, id) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return archive(collection as any, id, currentUser);
});

ipcMain.handle('db:restoreItem', async (event, collection, id) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  return restoreItem(collection as any, id, currentUser);
});

ipcMain.handle('loans:create', async (event, loanData) => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };

  const loans = getCollection('loans') as any[];
  const hasActiveLoan = loans.some(l =>
    l.memberId === loanData.memberId &&
    l.currency === loanData.currency &&
    (l.status === 'EN_COURS' || l.status === 'EN_RETARD')
  );

  if (hasActiveLoan) {
    return { success: false, message: 'Le membre possède déjà un prêt actif dans cette devise.' };
  }

  try {
    const result = insert('loans', loanData, currentUser);
    return { success: true, data: result };
  } catch (e: any) {
    return { success: false, message: e.message };
  }
});

// 3. Sauvegarde & Restauration Système
ipcMain.handle('system:backup', async () => {
  if (!mainWindow) return { success: false, message: 'Fenêtre principale indisponible.' };

  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Exporter la sauvegarde de la base de données',
    defaultPath: `caisse-backup-${new Date().toISOString().split('T')[0]}.json`,
    filters: [{ name: 'JSON Files', extensions: ['json'] }]
  });

  if (!filePath) return { success: false, message: 'Exportation annulée.' };

  try {
    const rawData = exportDbRaw();
    fs.writeFileSync(filePath, rawData, 'utf-8');
    return { success: true, message: `Sauvegarde réussie dans le fichier : ${path.basename(filePath)}` };
  } catch (error: any) {
    return { success: false, message: `Erreur lors de la sauvegarde : ${error.message}` };
  }
});

ipcMain.handle('system:restore', async () => {
  if (!mainWindow) return { success: false, message: 'Fenêtre principale indisponible.' };

  const { filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Importer et restaurer une sauvegarde',
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
    properties: ['openFile']
  });

  if (filePaths.length === 0) return { success: false, message: 'Restauration annulée.' };

  try {
    const rawData = fs.readFileSync(filePaths[0], 'utf-8');
    importDbRaw(rawData, currentUser);
    return { success: true, message: 'Base de données restaurée avec succès.' };
  } catch (error: any) {
    return { success: false, message: `Erreur de restauration : ${error.message}` };
  }
});

// 4. Exports de données au format CSV
ipcMain.handle('system:exportCSV', async (event, { headers, rows, filename }) => {
  if (!mainWindow) return { success: false, message: 'Fenêtre principale indisponible.' };

  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Exporter les données',
    defaultPath: filename,
    filters: [{ name: 'CSV Files', extensions: ['csv'] }]
  });

  if (!filePath) return { success: false, message: 'Exportation annulée.' };

  try {
    // Échapper et formater en CSV (séparateur point-virgule pour la compatibilité Excel en français)
    const cleanCell = (val: any) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return str.includes(';') || str.includes('\n') || str.includes('"') ? `"${str}"` : str;
    };

    const csvContent = [
      headers.map(cleanCell).join(';'),
      ...rows.map((row: any[]) => row.map(cleanCell).join(';'))
    ].join('\n');

    // Ajouter le BOM UTF-8 pour le support des accents sous Excel
    const bom = Buffer.from('\uFEFF', 'utf-8');
    const contentBuffer = Buffer.from(csvContent, 'utf-8');
    const fileContent = Buffer.concat([bom, contentBuffer]);

    fs.writeFileSync(filePath, fileContent);
    return { success: true, message: `Fichier exporté avec succès : ${path.basename(filePath)}` };
  } catch (error: any) {
    return { success: false, message: `Erreur lors de l'exportation : ${error.message}` };
  }
});

// 5. Impression / Enregistrement PDF de reçu
ipcMain.handle('system:printToPDF', async (event, htmlContent, filename) => {
  if (!mainWindow) return { success: false, message: 'Fenêtre principale indisponible.' };

  // Pour générer le PDF, nous pouvons utiliser un BrowserWindow masqué qui charge le contenu HTML 
  // et utilise webContents.printToPDF pour générer un fichier PDF haute définition parfait !
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Enregistrer le reçu PDF',
    defaultPath: filename,
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
  });

  if (!filePath) return { success: false, message: 'Génération PDF annulée.' };

  try {
    const pdfWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        nodeIntegration: false
      }
    });

    await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
    
    // Attendre un peu que le rendu soit parfait
    await new Promise(resolve => setTimeout(resolve, 300));

    const pdfBuffer = await pdfWindow.webContents.printToPDF({
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      pageSize: 'A5', // Format reçu A5 parfait
      printBackground: true
    });

    fs.writeFileSync(filePath, pdfBuffer);
    pdfWindow.destroy();

    return { success: true, message: `Reçu enregistré sous : ${path.basename(filePath)}` };
  } catch (error: any) {
    return { success: false, message: `Erreur de génération PDF : ${error.message}` };
  }
});

// 6. WhatsApp (Ouverture de lien externe et envoi via l'API officielle)
ipcMain.handle('system:openWhatsAppLink', async (event, { phone, text }) => {
  const { shell } = require('electron');
  try {
    const formattedPhone = phone.replace('+', '').trim();
    const encodedText = encodeURIComponent(text);
    const url = `https://wa.me/${formattedPhone}?text=${encodedText}`;
    await shell.openExternal(url);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('system:sendWhatsAppAPIMessage', async (event, { phone, message, token, phoneId }) => {
  if (!token || !phoneId) {
    return { success: false, message: 'Identifiants API WhatsApp Business non renseignés.' };
  }
  try {
    const formattedPhone = phone.replace('+', '').trim();
    const url = `https://graph.facebook.com/v19.0/${phoneId}/messages`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'text',
        text: { body: message }
      })
    });

    const resData: any = await response.json();
    if (response.ok) {
      return { success: true, data: resData };
    } else {
      return { success: false, message: resData.error?.message || 'Erreur retournée par Meta' };
    }
  } catch (error: any) {
    return { success: false, message: `Erreur lors de l'appel HTTP : ${error.message}` };
  }
});

// 7. Supabase Cloud & Synchronisation Temps Réel
ipcMain.handle('supabase:getConfig', async () => {
  return getSupabaseConfig();
});

ipcMain.handle('supabase:testConnection', async (event, { url, anonKey }) => {
  return testSupabaseConnection(url, anonKey);
});

ipcMain.handle('supabase:saveConfig', async (event, { url, anonKey }) => {
  const res = await saveSupabaseConfig(url, anonKey);
  if (res.success && isSupabaseConfigured() && isAuthenticated) {
    await startRealtimeSync();
  }
  return res;
});

ipcMain.handle('supabase:syncNow', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  if (!isSupabaseConfigured()) return { success: false, message: 'Supabase non configuré.' };
  await startRealtimeSync();
  return { success: true, message: 'Synchronisation temps réel effectuée.' };
});

ipcMain.handle('supabase:pushLocalToCloud', async () => {
  if (!isAuthenticated) return { success: false, message: 'Unauthorized' };
  const res = await pushFullDbToSupabase(getFullDb());
  if (res.success) {
    await startRealtimeSync();
  }
  return res;
});

