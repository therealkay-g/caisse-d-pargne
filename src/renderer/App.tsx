import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  PiggyBank, 
  HandCoins, 
  Receipt, 
  FileSpreadsheet, 
  Settings, 
  Search, 
  Sun, 
  Moon, 
  LogOut, 
  Plus, 
  X, 
  Printer, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare,
  RefreshCw,
  UserCheck,
  UserX,
  Cloud,
  CloudOff,
  Edit3
} from 'lucide-react';

import wideLogo from './assets/logo.png';

// Déclaration de l'API Electron IPC
declare global {
  interface Window {
    electronAPI: {
      getCollection: (name: string) => Promise<any[]>;
      getMembers: () => Promise<any[]>;
      getLoans: () => Promise<any[]>;
      getDeposits: () => Promise<any[]>;
      getRepayments: () => Promise<any[]>;
      getNotifications: () => Promise<any[]>;
      getAuditLogs: () => Promise<any[]>;
      getConnectionLogs: () => Promise<any[]>;
      insert: (collection: string, data: any) => Promise<any>;
      createLoan: (data: any) => Promise<{ success: boolean; data?: any; message?: string }>;
      update: (collection: string, id: string, data: any) => Promise<any>;
      archive: (collection: string, id: string) => Promise<any>;
      restoreItem: (collection: string, id: string) => Promise<any>;
      login: (credentials: any) => Promise<{ success: boolean; user?: any; message?: string }>;
      logout: () => Promise<{ success: boolean }>;
      checkFirstRun: () => Promise<boolean>;
      setupAdmin: (data: any) => Promise<{ success: boolean; message?: string }>;
      getSecurityQuestion: (username: string) => Promise<{ success: boolean; securityQuestion?: string; message?: string }>;
      changePassword: (data: any) => Promise<{ success: boolean; message: string }>;
      resetPassword: (data: any) => Promise<{ success: boolean; message: string }>;
      logConnection: (log: any) => Promise<any>;
      exportCSV: (data: { headers: string[]; rows: any[][]; filename: string }) => Promise<{ success: boolean; message: string }>;
      backup: () => Promise<{ success: boolean; message: string }>;
      restore: () => Promise<{ success: boolean; message: string }>;
      printToPDF: (htmlContent: string, filename: string) => Promise<{ success: boolean; message: string }>;
      openWhatsAppLink: (phone: string, text: string) => Promise<any>;
      sendWhatsAppAPIMessage: (data: { phone: string; message: string; token: string; phoneId: string }) => Promise<any>;
      encryptData: (plain: string, password: string) => Promise<string>;
      decryptData: (cipher: string, password: string) => Promise<string>;
      getSupabaseConfig: () => Promise<{ url: string; anonKey: string; connected: boolean }>;
      testSupabaseConnection: (data: { url: string; anonKey: string }) => Promise<{ success: boolean; message: string }>;
      saveSupabaseConfig: (data: { url: string; anonKey: string }) => Promise<{ success: boolean; message: string }>;
      syncSupabaseNow: () => Promise<{ success: boolean; message: string }>;
      pushLocalToSupabase: () => Promise<{ success: boolean; message: string }>;
      onRealtimeUpdate: (callback: (payload: { collection: string; eventType: string }) => void) => () => void;
    };
  }
}

// ==========================================
// COMPOSANTS GRAPHIQUES SVG PREMIUM EN DURE
// ==========================================

// 1. Graphique d'évolution Épargne vs Prêts
function SvgLineChart({ deposits, loans }: { deposits: any[], loans: any[] }) {
  // Agréger les données par mois sur les 6 derniers mois
  const last6Months = useMemo(() => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
    const result: { monthName: string; year: number; monthNum: number; usdDeposits: number; usdLoans: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      result.push({
        monthName: months[d.getMonth()],
        year: d.getFullYear(),
        monthNum: d.getMonth(),
        usdDeposits: 0,
        usdLoans: 0
      });
    }
    
    // Calculer les montants
    deposits.forEach(dep => {
      if (dep.status === 'ACTIF' && dep.currency === 'USD') {
        const depDate = new Date(dep.date);
        const match = result.find(r => r.monthNum === depDate.getMonth() && r.year === depDate.getFullYear());
        if (match) match.usdDeposits += dep.amount / 100;
      }
    });

    loans.forEach(loan => {
      if (loan.currency === 'USD') {
        const loanDate = new Date(loan.dateGranted);
        const match = result.find(r => r.monthNum === loanDate.getMonth() && r.year === loanDate.getFullYear());
        if (match) match.usdLoans += loan.principal / 100;
      }
    });

    return result;
  }, [deposits, loans]);

  const maxVal = useMemo(() => {
    const max = Math.max(...last6Months.map(d => Math.max(d.usdDeposits, d.usdLoans)));
    return max === 0 ? 1000 : Math.ceil(max / 500) * 500;
  }, [last6Months]);

  // Dimensions
  const width = 500;
  const height = 180;
  const padding = 30;

  const pointsDep = last6Months.map((d, i) => {
    const x = padding + (i * (width - padding * 2)) / 5;
    const y = height - padding - (d.usdDeposits / maxVal) * (height - padding * 2);
    return { x, y };
  });

  const pointsLoan = last6Months.map((d, i) => {
    const x = padding + (i * (width - padding * 2)) / 5;
    const y = height - padding - (d.usdLoans / maxVal) * (height - padding * 2);
    return { x, y };
  });

  const makePath = (points: { x: number, y: number }[]) => {
    if (points.length === 0) return '';
    return `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
  };

  return (
    <div className="svg-chart-container">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
        {/* Lignes de fond */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padding + ratio * (height - padding * 2);
          const val = Math.round(maxVal * (1 - ratio));
          return (
            <g key={idx}>
              <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--border)" strokeDasharray="4 4" />
              <text x={padding - 5} y={y + 4} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{val}$</text>
            </g>
          );
        })}

        {/* Légendes des mois */}
        {last6Months.map((d, i) => {
          const x = padding + (i * (width - padding * 2)) / 5;
          return (
            <text key={i} x={x} y={height - 10} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">
              {d.monthName}
            </text>
          );
        })}

        {/* Ligne des dépôts (Bleue) */}
        <path d={makePath(pointsDep)} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
        {pointsDep.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r="4" fill="var(--primary)" stroke="var(--bg-card)" strokeWidth="1.5" />
        ))}

        {/* Ligne des prêts (Verte) */}
        <path d={makePath(pointsLoan)} fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round" />
        {pointsLoan.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r="4" fill="var(--success)" stroke="var(--bg-card)" strokeWidth="1.5" />
        ))}
      </svg>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--primary)', borderRadius: '3px' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>Dépôts USD</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--success)', borderRadius: '3px' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>Prêts USD</span>
        </div>
      </div>
    </div>
  );
}

// 2. Graphique circulaire Donut pour l'état des prêts
function SvgDonutChart({ loans }: { loans: any[] }) {
  const stats = useMemo(() => {
    let enCours = 0;
    let rembourse = 0;
    let retard = 0;
    loans.forEach(l => {
      if (l.status === 'EN_COURS') enCours++;
      else if (l.status === 'REMBOURSE') rembourse++;
      else if (l.status === 'EN_RETARD') retard++;
    });
    const total = enCours + rembourse + retard;
    return { enCours, rembourse, retard, total };
  }, [loans]);

  const radius = 50;
  const circ = 2 * Math.PI * radius;

  const pctRembourse = stats.total > 0 ? (stats.rembourse / stats.total) * circ : 0;
  const pctEnCours = stats.total > 0 ? (stats.enCours / stats.total) * circ : 0;
  const pctRetard = stats.total > 0 ? (stats.retard / stats.total) * circ : 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px', justifyContent: 'center', marginTop: '10px' }}>
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--border)" strokeWidth="12" />
        
        {stats.total > 0 ? (
          <>
            {/* Remboursés (Vert) */}
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--success)" strokeWidth="12"
              strokeDasharray={`${pctRembourse} ${circ - pctRembourse}`}
              strokeDashoffset="0"
              transform="rotate(-90 60 60)"
            />
            {/* En cours (Jaune/Orange) */}
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--warning)" strokeWidth="12"
              strokeDasharray={`${pctEnCours} ${circ - pctEnCours}`}
              strokeDashoffset={-pctRembourse}
              transform="rotate(-90 60 60)"
            />
            {/* En retard (Rouge) */}
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--danger)" strokeWidth="12"
              strokeDasharray={`${pctRetard} ${circ - pctRetard}`}
              strokeDashoffset={-(pctRembourse + pctEnCours)}
              transform="rotate(-90 60 60)"
            />
          </>
        ) : (
          <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--text-secondary)" strokeWidth="12" opacity="0.1" />
        )}
        <text x="60" y="65" textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--text-primary)">
          {stats.total} Prêts
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--success)', borderRadius: '50%' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>Remboursés: <strong>{stats.rembourse}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--warning)', borderRadius: '50%' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>En cours: <strong>{stats.enCours}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--danger)', borderRadius: '50%' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>En retard: <strong>{stats.retard}</strong></span>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// APPLICATION PRINCIPALE
// ==========================================

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminUser, setAdminUser] = useState<any>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // Configuration Initiale
  const [adminSetupForm, setAdminSetupForm] = useState({
    username: '',
    password: '',
    securityQuestion: '',
    securityAnswer: ''
  });

  // Authentification locale
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Récupération de mot de passe
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryUsername, setRecoveryUsername] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryStep, setRecoveryStep] = useState(1); // 1 = username, 2 = question & answer

  // Données de base
  const [members, setMembers] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [repayments, setRepayments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [connectionLogs, setConnectionLogs] = useState<any[]>([]);

  // Navigation UI
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'members' | 'deposits' | 'loans' | 'repayments' | 'whatsapp' | 'reports' | 'settings'>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');

  // Modals et États d'action
  const [activeModal, setActiveModal] = useState<string | null>(null); // 'addMember' | 'addDeposit' | 'addLoan' | 'addRepayment' | 'changePassword'
  const [selectedMember, setSelectedMember] = useState<any>(null); // Pour le profil détaillé
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'danger' } | null>(null);

  // Modulaires Edit & Annulation
  const [editingMember, setEditingMember] = useState<any>(null);
  const [editingLoan, setEditingLoan] = useState<any>(null);
  const [cancelRepaymentTarget, setCancelRepaymentTarget] = useState<{ id: string; code: string } | null>(null);
  const [cancelRepaymentReason, setCancelRepaymentReason] = useState('');

  // Supabase Cloud & Temps Réel
  const [supabaseConfig, setSupabaseConfig] = useState({ url: '', anonKey: '', connected: false });
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [supabaseSaving, setSupabaseSaving] = useState(false);

  // Formulaires
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    gender: 'M',
    birthDate: '',
    address: '',
    whatsapp: '',
    photo: '' as string | null
  });

  const [depositForm, setDepositForm] = useState({
    memberId: '',
    amount: '',
    currency: 'USD' as 'USD' | 'CDF'
  });

  const [loanForm, setLoanForm] = useState({
    memberId: '',
    principal: '',
    interestRate: '10',
    currency: 'USD' as 'USD' | 'CDF',
    dueDate: '',
    durationDays: '30',
    comments: ''
  });

  const [repaymentForm, setRepaymentForm] = useState({
    loanId: '',
    amount: '',
    notes: ''
  });

  const [passwordChangeForm, setPasswordChangeForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showArchivedMembers, setShowArchivedMembers] = useState(false);
  const [cancelDepositTarget, setCancelDepositTarget] = useState<{ id: string; code: string } | null>(null);
  const [cancelDepositReason, setCancelDepositReason] = useState('');

  // Filtres de Rapports
  const [reportFilter, setReportFilter] = useState({
    type: 'mensuel', // quotidien, hebdomadaire, mensuel, trimestriel, annuel
    dateStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    dateEnd: new Date().toISOString().split('T')[0],
  });

  // Charger le thème
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Charger les données de la DB locale au démarrage et après chaque opération
  const loadData = async () => {
    try {
      const m = await window.electronAPI.getMembers();
      const d = await window.electronAPI.getDeposits();
      const l = await window.electronAPI.getLoans();
      const r = await window.electronAPI.getRepayments();
      const n = await window.electronAPI.getNotifications();
      const a = await window.electronAPI.getAuditLogs();
      const c = await window.electronAPI.getConnectionLogs();

      setMembers(m || []);
      setDeposits(d || []);
      setLoans(l || []);
      setRepayments(r || []);
      setNotifications(n || []);
      setAuditLogs(a || []);
      setConnectionLogs(c || []);
    } catch (err) {
      console.error("Erreur de chargement des données", err);
      showToast("Impossible de synchroniser avec la base de données locale.", "danger");
    }
  };

  useEffect(() => {
    if (!isLoggedIn || !window.electronAPI) return undefined;
    loadData();
    const interval = setInterval(loadData, 30000);
    const unsubscribeRealtime = window.electronAPI.onRealtimeUpdate(() => {
      loadData();
    });
    return () => {
      clearInterval(interval);
      unsubscribeRealtime();
    };
  }, [isLoggedIn]);

  useEffect(() => {
    const checkRun = async () => {
      if (!window.electronAPI) return;
      const cfg = await window.electronAPI.getSupabaseConfig();
      if (cfg) setSupabaseConfig(cfg);
    };
    checkRun();
  }, []);

  // Toast
  const showToast = (message: string, type: 'success' | 'danger' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Authentification
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!window.electronAPI) {
      setAuthError("Veuillez lancer l'application via Electron (npm run dev), pas dans un navigateur web.");
      return;
    }
    if (!usernameInput || !passwordInput) {
      setAuthError('Veuillez remplir tous les champs.');
      return;
    }
    const res = await window.electronAPI.login({ username: usernameInput, password: passwordInput });
    if (res.success) {
      setIsLoggedIn(true);
      setAdminUser(res.user);
      setUsernameInput('');
      setPasswordInput('');
      showToast(`Bienvenue, ${res.user.username} !`, 'success');
    } else {
      setAuthError(res.message || 'Identifiants invalides.');
    }
  };

  const handleLogout = async () => {
    await window.electronAPI.logout();
    setIsLoggedIn(false);
    setAdminUser(null);
    showToast('Déconnexion réussie.', 'success');
  };

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!window.electronAPI) {
      const msg = "Veuillez lancer l'application via Electron (npm run dev), pas dans un navigateur web.";
      setAuthError(msg);
      showToast(msg, "danger");
      return;
    }
    if (!adminSetupForm.username || !adminSetupForm.password || !adminSetupForm.securityQuestion || !adminSetupForm.securityAnswer) {
      const msg = "Veuillez remplir tous les champs pour créer votre compte.";
      setAuthError(msg);
      showToast(msg, "danger");
      return;
    }
    const res = await window.electronAPI.setupAdmin(adminSetupForm);
    if (res.success) {
      showToast(res.message || "Compte créé avec succès !", "success");
      setUsernameInput(adminSetupForm.username);
      setPasswordInput('');
      setAdminSetupForm({ username: '', password: '', securityQuestion: '', securityAnswer: '' });
      setIsRegistering(false);
    } else {
      const msg = res.message || "Erreur lors de la création du compte.";
      setAuthError(msg);
      showToast(msg, "danger");
    }
  };

  // Récupération de mot de passe
  const handleStartRecovery = async () => {
    if (!recoveryUsername) {
      showToast("Entrez le nom d'utilisateur.", "danger");
      return;
    }
    const res = await window.electronAPI.getSecurityQuestion(recoveryUsername);
    if (res.success && res.securityQuestion) {
      setSecurityQuestion(res.securityQuestion);
      setRecoveryStep(2);
    } else {
      showToast(res.message || "Administrateur inconnu.", "danger");
    }
  };

  const handleVerifyRecovery = async () => {
    if (!securityAnswer || !newPassword) {
      showToast("Remplissez tous les champs.", "danger");
      return;
    }
    const res = await window.electronAPI.resetPassword({
      username: recoveryUsername,
      answer: securityAnswer,
      newPassword: newPassword
    });

    if (res.success) {
      showToast("Mot de passe réinitialisé ! Connectez-vous.", "success");
      setIsRecovering(false);
      setRecoveryUsername('');
      setSecurityAnswer('');
      setNewPassword('');
      setRecoveryStep(1);
    } else {
      showToast(res.message || "Réponse de sécurité incorrecte.", "danger");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordChangeForm.newPassword !== passwordChangeForm.confirmPassword) {
      showToast("Les nouveaux mots de passe ne correspondent pas.", "danger");
      return;
    }
    const res = await window.electronAPI.changePassword({
      username: adminUser.username,
      oldPassword: passwordChangeForm.oldPassword,
      newPassword: passwordChangeForm.newPassword
    });

    if (res.success) {
      showToast("Mot de passe changé avec succès.", "success");
      setActiveModal(null);
      setPasswordChangeForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } else {
      showToast(res.message, "danger");
    }
  };

  // ==========================================
  // CALCULS FINANCIERS ET STATISTIQUES GLOBAL
  // ==========================================

  const calculateCurrentLoanTotal = (loan: any) => {
    if (!loan) return 0;
    const principal = loan.principal; // en centimes
    const durationDays = loan.durationDays;
    const dateGranted = new Date(loan.dateGranted);
    const now = new Date();

    // Différence en millisecondes
    const diffTime = now.getTime() - dateGranted.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    // 1. Période de grâce : 24 premières heures sans intérêt
    if (diffDays < 1) {
      return principal;
    }

    // 2. Calcul du taux journalier pour atteindre le taux d'intérêt du prêt à l'échéance
    // Taux journalier = (Taux cible) / (Durée - 1 jour de grâce)
    const ratePercent = typeof loan.interestRate === 'number' ? loan.interestRate : 10;
    const targetInterestRate = ratePercent / 100;
    const dailyRate = targetInterestRate / (durationDays - 1 || 1);

    // 3. Intérêts accumulés : Principal * TauxJournalier * Jours depuis la fin de la grâce
    const daysWithInterest = diffDays - 1;
    const accumulatedInterest = Math.round(principal * dailyRate * daysWithInterest);

    return principal + accumulatedInterest;
  };

  // Filtre de recherche global
  const filteredMembers = useMemo(() => {
    const query = globalSearch.toLowerCase().trim();
    const pool = showArchivedMembers
      ? members.filter(m => m.archiveAt !== null)
      : members.filter(m => m.archiveAt === null);
    if (!query) return pool;
    return pool.filter(m =>
      m.fullName.toLowerCase().includes(query) ||
      m.memberNumber.toLowerCase().includes(query) ||
      m.whatsapp.includes(query)
    );
  }, [members, globalSearch, showArchivedMembers]);

  const archivedMembersCount = useMemo(() => members.filter(m => m.archiveAt !== null).length, [members]);

  // Statistiques en USD
  const statsUSD = useMemo(() => {
    const activeDeposits = deposits.filter(d => d.status === 'ACTIF' && d.currency === 'USD');
    const totalDeposits = activeDeposits.reduce((acc, curr) => acc + curr.amount, 0) / 100;

    const activeRepayments = repayments.filter(r => r.currency === 'USD' && r.status !== 'ANNULE');
    const totalRepayments = activeRepayments.reduce((acc, curr) => acc + curr.amount, 0) / 100;

    const totalLoansGranted = loans.filter(l => l.currency === 'USD').reduce((acc, curr) => acc + curr.principal, 0) / 100;
    const totalLoansDue = loans.filter(l => l.currency === 'USD').reduce((acc, curr) => {
      const rate = typeof curr.interestRate === 'number' ? curr.interestRate : 10;
      const due = typeof curr.totalDue === 'number' ? curr.totalDue : Math.round(curr.principal * (1 + rate / 100));
      return acc + due;
    }, 0) / 100;

    const caisseDisponible = totalDeposits - totalLoansGranted + totalRepayments;

    // Prêts en cours (Solde dû restant)
    let encoursDue = 0;
    loans.filter(l => l.currency === 'USD' && l.status !== 'REMBOURSE').forEach(l => {
      const parts = repayments.filter(r => r.loanId === l.id && r.status !== 'ANNULE');
      const paid = parts.reduce((a, b) => a + b.amount, 0);
      encoursDue += (calculateCurrentLoanTotal(l) - paid) / 100;
    });

    // Retard
    let retardDue = 0;
    loans.filter(l => l.currency === 'USD' && l.status === 'EN_RETARD').forEach(l => {
      const parts = repayments.filter(r => r.loanId === l.id && r.status !== 'ANNULE');
      const paid = parts.reduce((a, b) => a + b.amount, 0);
      retardDue += (calculateCurrentLoanTotal(l) - paid) / 100;
    });

    return {
      deposits: totalDeposits,
      loansGranted: totalLoansGranted,
      loansDue: totalLoansDue,
      repayments: totalRepayments,
      caisse: caisseDisponible,
      enCours: encoursDue,
      retard: retardDue
    };
  }, [deposits, loans, repayments]);

  // Statistiques en CDF
  const statsCDF = useMemo(() => {
    const activeDeposits = deposits.filter(d => d.status === 'ACTIF' && d.currency === 'CDF');
    const totalDeposits = activeDeposits.reduce((acc, curr) => acc + curr.amount, 0) / 100;

    const activeRepayments = repayments.filter(r => r.currency === 'CDF' && r.status !== 'ANNULE');
    const totalRepayments = activeRepayments.reduce((acc, curr) => acc + curr.amount, 0) / 100;

    const totalLoansGranted = loans.filter(l => l.currency === 'CDF').reduce((acc, curr) => acc + curr.principal, 0) / 100;
    const totalLoansDue = loans.filter(l => l.currency === 'CDF').reduce((acc, curr) => {
      const rate = typeof curr.interestRate === 'number' ? curr.interestRate : 10;
      const due = typeof curr.totalDue === 'number' ? curr.totalDue : Math.round(curr.principal * (1 + rate / 100));
      return acc + due;
    }, 0) / 100;

    const caisseDisponible = totalDeposits - totalLoansGranted + totalRepayments;

    let encoursDue = 0;
    loans.filter(l => l.currency === 'CDF' && l.status !== 'REMBOURSE').forEach(l => {
      const parts = repayments.filter(r => r.loanId === l.id && r.status !== 'ANNULE');
      const paid = parts.reduce((a, b) => a + b.amount, 0);
      encoursDue += (calculateCurrentLoanTotal(l) - paid) / 100;
    });

    let retardDue = 0;
    loans.filter(l => l.currency === 'CDF' && l.status === 'EN_RETARD').forEach(l => {
      const parts = repayments.filter(r => r.loanId === l.id && r.status !== 'ANNULE');
      const paid = parts.reduce((a, b) => a + b.amount, 0);
      retardDue += (calculateCurrentLoanTotal(l) - paid) / 100;
    });

    return {
      deposits: totalDeposits,
      loansGranted: totalLoansGranted,
      loansDue: totalLoansDue,
      repayments: totalRepayments,
      caisse: caisseDisponible,
      enCours: encoursDue,
      retard: retardDue
    };
  }, [deposits, loans, repayments]);

  // Recalculer le statut d'un membre (son épargne et ses prêts)
  const getMemberBalances = (memberId: string) => {
    const depUSD = deposits.filter(d => d.memberId === memberId && d.status === 'ACTIF' && d.currency === 'USD').reduce((a, b) => a + b.amount, 0);
    const depCDF = deposits.filter(d => d.memberId === memberId && d.status === 'ACTIF' && d.currency === 'CDF').reduce((a, b) => a + b.amount, 0);

    // Prêts et remboursements
    let pretUSDGranted = 0;
    let pretUSDRepaid = 0;
    let pretCDFGranted = 0;
    let pretCDFRepaid = 0;

    loans.filter(l => l.memberId === memberId && l.status !== 'REMBOURSE').forEach(l => {
      const parts = repayments.filter(r => r.loanId === l.id && r.status !== 'ANNULE');
      const paid = parts.reduce((a, b) => a + b.amount, 0);
      const currentTotal = calculateCurrentLoanTotal(l);
      if (l.currency === 'USD') {
        pretUSDGranted += currentTotal;
        pretUSDRepaid += paid;
      } else {
        pretCDFGranted += currentTotal;
        pretCDFRepaid += paid;
      }
    });

    return {
      epargneUSD: depUSD / 100,
      epargneCDF: depCDF / 100,
      prêtUSD: (pretUSDGranted - pretUSDRepaid) / 100,
      prêtCDF: (pretCDFGranted - pretCDFRepaid) / 100
    };
  };

  // Échéances des 5 prochains jours
  const upcomingDeadlines = useMemo(() => {
    const now = new Date();
    const limit = new Date();
    limit.setDate(now.getDate() + 5);

    return loans.filter(l => {
      if (l.status !== 'EN_COURS' && l.status !== 'EN_RETARD') return false;
      const due = new Date(l.dueDate);
      return due >= now && due <= limit;
    }).map(l => {
      const m = members.find(mem => mem.id === l.memberId);
      const paid = repayments.filter(r => r.loanId === l.id).reduce((a, b) => a + b.amount, 0);
      return {
        ...l,
        memberName: m ? m.fullName : 'Inconnu',
        remaining: calculateCurrentLoanTotal(l) - paid
      };
    });
  }, [loans, members, repayments]);

  // Opérations d'aujourd'hui
  const operationsToday = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const deps = deposits.filter(d => d.date.split('T')[0] === todayStr && d.status === 'ACTIF');
    const reps = repayments.filter(r => r.date.split('T')[0] === todayStr);
    return {
      depositsCount: deps.length,
      depositsUSD: deps.filter(d => d.currency === 'USD').reduce((a, b) => a + b.amount, 0) / 100,
      depositsCDF: deps.filter(d => d.currency === 'CDF').reduce((a, b) => a + b.amount, 0) / 100,
      repaymentsCount: reps.length,
      repaymentsUSD: reps.filter(r => r.currency === 'USD').reduce((a, b) => a + b.amount, 0) / 100,
      repaymentsCDF: reps.filter(r => r.currency === 'CDF').reduce((a, b) => a + b.amount, 0) / 100,
    };
  }, [deposits, repayments]);

  // ==========================================
  // GESTION DES ACTIONS CRUD
  // ==========================================

  // 1. Membres
  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.fullName || !memberForm.whatsapp || !memberForm.birthDate) {
      showToast("Veuillez remplir les informations obligatoires.", "danger");
      return;
    }

    const nums = members
      .map(m => parseInt(String(m.memberNumber || '').split('-')[1], 10))
      .filter(n => !isNaN(n));
    const lastNum = nums.length > 0 ? Math.max(...nums) : 0;
    const newNum = `M-${String(lastNum + 1).padStart(4, '0')}`;

    const newMember = {
      id: `m-${Date.now()}`,
      memberNumber: newNum,
      fullName: memberForm.fullName,
      gender: memberForm.gender,
      birthDate: memberForm.birthDate,
      address: memberForm.address,
      whatsapp: memberForm.whatsapp,
      photo: memberForm.photo,
      joinDate: new Date().toISOString(),
      status: 'ACTIF',
      archiveAt: null
    };

    await window.electronAPI.insert('members', newMember);
    showToast(`Membre ${newMember.fullName} enregistré sous le numéro ${newMember.memberNumber}.`, 'success');
    
    // Log Audit Log automatique dans insert()
    setActiveModal(null);
    setMemberForm({ fullName: '', gender: 'M', birthDate: '', address: '', whatsapp: '', photo: null });
    loadData();
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    await window.electronAPI.update('members', editingMember.id, {
      fullName: memberForm.fullName,
      gender: memberForm.gender,
      birthDate: memberForm.birthDate,
      address: memberForm.address,
      whatsapp: memberForm.whatsapp,
      photo: memberForm.photo
    });

    showToast(`Fiche membre de ${memberForm.fullName} mise à jour.`, 'success');
    setEditingMember(null);
    setActiveModal(null);
    setMemberForm({ fullName: '', gender: 'M', birthDate: '', address: '', whatsapp: '', photo: null });
    loadData();
  };

  const handleArchiveMember = async (id: string, name: string) => {
    if (confirm(`Êtes-vous sûr de vouloir désactiver (archiver) le membre ${name} ?`)) {
      await window.electronAPI.archive('members', id);
      showToast(`Le membre ${name} a été désactivé logiquement.`, 'success');
      loadData();
      if (selectedMember && selectedMember.id === id) setSelectedMember(null);
    }
  };

  const handleRestoreMember = async (id: string, name: string) => {
    await window.electronAPI.restoreItem('members', id);
    showToast(`Le membre ${name} a été réactivé avec succès.`, 'success');
    loadData();
  };

  // 2. Dépôts
  const handleCreateDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(depositForm.amount);
    if (!depositForm.memberId || isNaN(amountNum) || amountNum <= 0) {
      showToast("Veuillez entrer un montant valide.", "danger");
      return;
    }

    const member = members.find(m => m.id === depositForm.memberId);
    if (!member) return;

    const count = deposits.length + 1;
    const code = `REC-DEP-${String(count).padStart(5, '0')}`;

    const amountCents = Math.round(amountNum * 100);

    const newDeposit = {
      id: `d-${Date.now()}`,
      code,
      memberId: depositForm.memberId,
      amount: amountCents,
      currency: depositForm.currency,
      date: new Date().toISOString(),
      status: 'ACTIF'
    };

    await window.electronAPI.insert('deposits', newDeposit);

    // Message de notification WhatsApp Simulation
    const balance = getMemberBalances(member.id);
    const targetBalance = depositForm.currency === 'USD'
      ? `${(balance.epargneUSD + amountCents / 100).toFixed(2)} USD`
      : `${(balance.epargneCDF + amountCents / 100).toFixed(2)} CDF`;

    const whatsappMessage = `Bonjour ${member.fullName}\n\nVotre dépôt de ${amountNum} ${depositForm.currency} a été enregistré avec succès.\n\nVotre solde actuel est de ${targetBalance}.\n\nMerci pour votre confiance.`;
    
    // Insérer dans notifications log
    await window.electronAPI.insert('notifications', {
      id: `n-${Date.now()}`,
      memberId: member.id,
      type: 'DEPOT',
      message: whatsappMessage,
      sentAt: new Date().toISOString(),
      status: 'SUCCES',
      channel: 'WHATSAPP'
    });

    showToast(`Dépôt de ${amountNum} ${depositForm.currency} enregistré pour ${member.fullName}.`, 'success');
    setActiveModal(null);
    setDepositForm({ memberId: '', amount: '', currency: 'USD' });
    loadData();
  };

  const handleCancelDeposit = async (id: string, reason: string) => {
    if (!reason) {
      showToast("Un motif d'annulation est obligatoire.", "danger");
      return;
    }
    await window.electronAPI.update('deposits', id, {
      status: 'ANNULE',
      cancelledAt: new Date().toISOString(),
      cancelReason: reason
    });
    showToast("Le dépôt a été annulé avec succès.", "success");
    loadData();
  };

  // 3. Prêts (Taux d'intérêt personnalisé)
  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const principalNum = parseFloat(loanForm.principal);
    const interestRateNum = parseFloat(loanForm.interestRate);
    const durationNum = parseInt(loanForm.durationDays);

    if (!loanForm.memberId || isNaN(principalNum) || principalNum <= 0 || isNaN(interestRateNum) || interestRateNum < 0 || !loanForm.dueDate) {
      showToast("Veuillez renseigner toutes les informations requises (montant > 0 et taux >= 0).", "danger");
      return;
    }

    const member = members.find(m => m.id === loanForm.memberId);
    if (!member) return;

    const principalCents = Math.round(principalNum * 100);
    const interestAmountCents = Math.round(principalCents * (interestRateNum / 100));
    const totalDueCents = principalCents + interestAmountCents;

    const count = loans.length + 1;
    const code = `LOAN-${String(count).padStart(4, '0')}`;

    const newLoan = {
      id: `l-${Date.now()}`,
      code,
      memberId: loanForm.memberId,
      principal: principalCents,
      interestRate: interestRateNum,
      interestAmount: interestAmountCents,
      totalDue: totalDueCents,
      currency: loanForm.currency,
      dateGranted: new Date().toISOString(),
      dueDate: new Date(loanForm.dueDate).toISOString(),
      durationDays: durationNum,
      status: 'EN_COURS',
      comments: loanForm.comments,
      closedAt: null
    };

    const res = await window.electronAPI.createLoan(newLoan);

    if (res.success) {
      // Notification WhatsApp
      const formattedDate = loanForm.dueDate;
      const estimatedTotal = (principalNum * (1 + interestRateNum / 100)).toFixed(2);
      const whatsappMessage = `Bonjour ${member.fullName}\n\nVotre prêt de ${principalNum} ${loanForm.currency} (taux d'intérêt : ${interestRateNum}%) a été enregistré.\n\nMontant estimé à l'échéance : ${estimatedTotal} ${loanForm.currency}.\n\nDate d'échéance : ${formattedDate}\n\nMerci de rembourser avant l'échéance.`;

      await window.electronAPI.insert('notifications', {
        id: `n-${Date.now()}`,
        memberId: member.id,
        type: 'PRET',
        message: whatsappMessage,
        sentAt: new Date().toISOString(),
        status: 'SUCCES',
        channel: 'WHATSAPP'
      });

      showToast(`Prêt de ${principalNum} ${loanForm.currency} (${interestRateNum}% d'intérêt) accordé à ${member.fullName}.`, 'success');
      setActiveModal(null);
      setLoanForm({ memberId: '', principal: '', interestRate: '10', currency: 'USD', dueDate: '', durationDays: '30', comments: '' });
      loadData();
    } else {
      showToast(res.message || "Erreur lors de la création du prêt.", "danger");
    }
  };

  // Modifier un prêt (taux / échéance / commentaires)
  const handleUpdateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLoan) return;
    const interestRateNum = parseFloat(loanForm.interestRate);
    const durationNum = parseInt(loanForm.durationDays, 10);
    if (isNaN(interestRateNum) || interestRateNum < 0 || !loanForm.dueDate) {
      showToast("Veuillez saisir un taux valide et une date d'échéance.", "danger");
      return;
    }

    const interestAmountCents = Math.round(editingLoan.principal * (interestRateNum / 100));
    const totalDueCents = editingLoan.principal + interestAmountCents;

    await window.electronAPI.update('loans', editingLoan.id, {
      interestRate: interestRateNum,
      interestAmount: interestAmountCents,
      totalDue: totalDueCents,
      dueDate: new Date(loanForm.dueDate).toISOString(),
      durationDays: isNaN(durationNum) ? editingLoan.durationDays : durationNum,
      comments: loanForm.comments,
    });

    showToast(`Prêt ${editingLoan.code} mis à jour avec succès.`, "success");
    setEditingLoan(null);
    setActiveModal(null);
    loadData();
  };

  // Clôturer un prêt manuellement si remboursé
  const handleCloseLoan = async (loanId: string) => {
    const loan = loans.find(l => l.id === loanId);
    if (!loan) return;

    const paid = repayments.filter(r => r.loanId === loanId && r.status !== 'ANNULE').reduce((a, b) => a + b.amount, 0);
    const currentTotal = calculateCurrentLoanTotal(loan);
    if (paid < currentTotal) {
      if (!confirm(`Attention: Le montant total remboursé (${(paid / 100).toLocaleString()} ${loan.currency}) est inférieur au montant total dû aujourd'hui (${(currentTotal / 100).toLocaleString()} ${loan.currency}). Clôturer quand même ?`)) {
        return;
      }
    }

    await window.electronAPI.update('loans', loanId, {
      status: 'REMBOURSE',
      closedAt: new Date().toISOString()
    });

    showToast(`Prêt ${loan.code} clôturé avec succès.`, "success");
    loadData();
  };

  // 4. Remboursements
  const handleCreateRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(repaymentForm.amount);
    if (!repaymentForm.loanId || isNaN(amountNum) || amountNum <= 0) {
      showToast("Veuillez entrer un montant valide.", "danger");
      return;
    }

    const loan = loans.find(l => l.id === repaymentForm.loanId);
    if (!loan) return;

    const member = members.find(m => m.id === loan.memberId);
    if (!member) return;

    const count = repayments.length + 1;
    const code = `REC-REM-${String(count).padStart(5, '0')}`;

    const amountCents = Math.round(amountNum * 100);
    const newRepayment = {
      id: `r-${Date.now()}`,
      code,
      loanId: repaymentForm.loanId,
      amount: amountCents,
      currency: loan.currency,
      date: new Date().toISOString(),
      notes: repaymentForm.notes,
      status: 'ACTIF'
    };

    await window.electronAPI.insert('repayments', newRepayment);

    // Vérifier si le prêt est maintenant entièrement remboursé
    const allRepaymentsForLoan = [...repayments.filter(r => r.loanId === loan.id && r.status !== 'ANNULE'), newRepayment];
    const totalPaid = allRepaymentsForLoan.reduce((a, b) => a + b.amount, 0);
    const currentTotalDue = calculateCurrentLoanTotal(loan);

    if (totalPaid >= currentTotalDue) {
      const closedAt = new Date().toISOString();
      await window.electronAPI.update('loans', loan.id, {
        status: 'REMBOURSE',
        closedAt
      });
    }

    // Notification WhatsApp
    const remaining = Math.max(0, currentTotalDue - totalPaid);
    const whatsappMessage = `Bonjour ${member.fullName}\n\nVotre remboursement de ${amountNum} ${loan.currency} a été enregistré.\n\nMontant restant dû : ${(remaining / 100).toFixed(2)} ${loan.currency}.\n\nMerci pour votre versement.`;

    await window.electronAPI.insert('notifications', {
      id: `n-${Date.now()}`,
      memberId: member.id,
      type: 'DEPOT', // Type dépôt/remboursement
      message: whatsappMessage,
      sentAt: new Date().toISOString(),
      status: 'SUCCES',
      channel: 'WHATSAPP'
    });

    showToast(`Remboursement de ${amountNum} ${loan.currency} enregistré pour ${member.fullName}.`, 'success');
    setActiveModal(null);
    setRepaymentForm({ loanId: '', amount: '', notes: '' });
    loadData();
  };

  const handleCancelRepayment = async (id: string, reason: string) => {
    if (!reason) {
      showToast("Un motif d'annulation est obligatoire.", "danger");
      return;
    }
    await window.electronAPI.update('repayments', id, {
      status: 'ANNULE',
      cancelledAt: new Date().toISOString(),
      cancelReason: reason
    });
    showToast("Remboursement annulé avec succès.", "success");
    loadData();
  };

  // ==========================================
  // SYSTÈME DE RAPPORTS ET EXPORTS CSV
  // ==========================================

  const filteredDepositsReport = useMemo(() => {
    return deposits.filter(d => {
      const date = d.date.split('T')[0];
      return date >= reportFilter.dateStart && date <= reportFilter.dateEnd;
    });
  }, [deposits, reportFilter]);

  const filteredLoansReport = useMemo(() => {
    return loans.filter(l => {
      const date = l.dateGranted.split('T')[0];
      return date >= reportFilter.dateStart && date <= reportFilter.dateEnd;
    });
  }, [loans, reportFilter]);

  const filteredRepaymentsReport = useMemo(() => {
    return repayments.filter(r => {
      const date = r.date.split('T')[0];
      return date >= reportFilter.dateStart && date <= reportFilter.dateEnd;
    });
  }, [repayments, reportFilter]);

  const handleExportCSV = async (type: 'depots' | 'prets' | 'remboursements' | 'membres') => {
    let headers: string[] = [];
    let rows: any[][] = [];
    let filename = '';

    if (type === 'depots') {
      headers = ['Date', 'Code Reçu', 'Numéro Membre', 'Nom Complet', 'Montant', 'Devise', 'Statut'];
      rows = filteredDepositsReport.map(d => {
        const m = members.find(mem => mem.id === d.memberId);
        return [
          d.date.split('T')[0],
          d.code,
          m ? m.memberNumber : '',
          m ? m.fullName : '',
          d.amount / 100,
          d.currency,
          d.status
        ];
      });
      filename = `rapport-depots-${reportFilter.dateStart}-au-${reportFilter.dateEnd}.csv`;
    } else if (type === 'prets') {
      headers = ['Date Octroi', 'Code Prêt', 'Membre', 'Capital Principal', 'Taux (%)', 'Intérêt', 'Total Dû', 'Devise', 'Échéance', 'Statut'];
      rows = filteredLoansReport.map(l => {
        const m = members.find(mem => mem.id === l.memberId);
        return [
          l.dateGranted.split('T')[0],
          l.code,
          m ? m.fullName : '',
          l.principal / 100,
          typeof l.interestRate === 'number' ? l.interestRate : 10,
          (calculateCurrentLoanTotal(l) - l.principal) / 100,
          calculateCurrentLoanTotal(l) / 100,
          l.currency,
          l.dueDate.split('T')[0],
          l.status
        ];
      });
      filename = `rapport-prets-${reportFilter.dateStart}-au-${reportFilter.dateEnd}.csv`;
    } else if (type === 'remboursements') {
      headers = ['Date', 'Code Reçu', 'Code Prêt', 'Membre', 'Montant Payé', 'Devise', 'Notes'];
      rows = filteredRepaymentsReport.map(r => {
        const l = loans.find(loan => loan.id === r.loanId);
        const m = l ? members.find(mem => mem.id === l.memberId) : null;
        return [
          r.date.split('T')[0],
          r.code,
          l ? l.code : '',
          m ? m.fullName : '',
          r.amount / 100,
          r.currency,
          r.notes
        ];
      });
      filename = `rapport-remboursements-${reportFilter.dateStart}-au-${reportFilter.dateEnd}.csv`;
    } else if (type === 'membres') {
      headers = ['Numéro Membre', 'Nom Complet', 'Sexe', 'Téléphone WhatsApp', 'Date Adhésion', 'Statut', 'Solde Épargne USD', 'Solde Épargne CDF'];
      rows = members.map(m => {
        const bal = getMemberBalances(m.id);
        return [
          m.memberNumber,
          m.fullName,
          m.gender,
          m.whatsapp,
          m.joinDate.split('T')[0],
          m.status,
          bal.epargneUSD,
          bal.epargneCDF
        ];
      });
      filename = `liste-membres-${new Date().toISOString().split('T')[0]}.csv`;
    }

    const res = await window.electronAPI.exportCSV({ headers, rows, filename });
    if (res.success) {
      showToast(`Données exportées : ${res.message}`, 'success');
    } else {
      showToast(res.message, 'danger');
    }
  };

  // ==========================================
  // IMPRESSION DE REÇUS PDF (A5 FORMAT)
  // ==========================================

  const handlePrintReceipt = async (type: 'depot' | 'remboursement', op: any) => {
    let member = null;
    let detailHTML = '';
    let title = '';

    if (type === 'depot') {
      member = members.find(m => m.id === op.memberId);
      title = 'REÇU DE DÉPÔT D\'ÉPARGNE';
      detailHTML = `
        <tr>
          <td><b>Référence Reçu :</b></td>
          <td>${op.code}</td>
        </tr>
        <tr>
          <td><b>Montant Déposé :</b></td>
          <td style="font-size: 1.2rem; color: #2563eb;"><b>${(op.amount / 100).toLocaleString()} ${op.currency}</b></td>
        </tr>
        <tr>
          <td><b>Statut de l'Opération :</b></td>
          <td><span style="color: green; font-weight: bold;">ENREGISTRÉ</span></td>
        </tr>
      `;
    } else {
      const loan = loans.find(l => l.id === op.loanId);
      member = loan ? members.find(m => m.id === loan.memberId) : null;
      title = 'REÇU DE REMBOURSEMENT DE PRÊT';
      detailHTML = `
        <tr>
          <td><b>Référence Reçu :</b></td>
          <td>${op.code}</td>
        </tr>
        <tr>
          <td><b>Prêt Associé :</b></td>
          <td>${loan ? loan.code : 'N/A'}</td>
        </tr>
        <tr>
          <td><b>Montant Remboursé :</b></td>
          <td style="font-size: 1.2rem; color: #10b981;"><b>${(op.amount / 100).toLocaleString()} ${op.currency}</b></td>
        </tr>
        <tr>
          <td><b>Notes :</b></td>
          <td>${op.notes || 'N/A'}</td>
        </tr>
      `;
    }

    if (!member) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: 'Outfit', sans-serif;
            margin: 0;
            padding: 30px;
            color: #1e293b;
            background-color: #ffffff;
          }
          .receipt-box {
            border: 2px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            max-width: 100%;
          }
          .header {
            text-align: center;
            border-bottom: 2px double #e2e8f0;
            padding-bottom: 16px;
            margin-bottom: 20px;
          }
          .title {
            font-size: 1.4rem;
            font-weight: bold;
            color: #0f172a;
            margin: 6px 0;
          }
          .subtitle {
            font-size: 0.8rem;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 24px;
          }
          .meta-table td {
            padding: 8px 0;
            border-bottom: 1px solid #f1f5f9;
            font-size: 0.95rem;
          }
          .footer {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
          }
          .signature {
            border-top: 1px dashed #94a3b8;
            width: 160px;
            text-align: center;
            padding-top: 8px;
            font-size: 0.8rem;
            color: #64748b;
          }
        </style>
      </head>
      <body>
        <div class="receipt-box">
          <div class="header">
            <div class="subtitle">Wide épargne et prêt</div>
            <div class="title">${title}</div>
            <div style="font-size: 0.85rem; color: #64748b;">Généré le ${new Date(op.date).toLocaleDateString('fr-FR')} à ${new Date(op.date).toLocaleTimeString('fr-FR')}</div>
          </div>
          
          <table class="meta-table">
            <tr>
              <td><b>Numéro Membre :</b></td>
              <td>${member.memberNumber}</td>
            </tr>
            <tr>
              <td><b>Nom Complet :</b></td>
              <td>${member.fullName}</td>
            </tr>
            <tr>
              <td><b>Téléphone WhatsApp :</b></td>
              <td>${member.whatsapp}</td>
            </tr>
            ${detailHTML}
          </table>

          <div class="footer">
            <div class="signature">
              Signature du Membre
            </div>
            <div class="signature">
              Signature & Cachet Caisse
              <div style="font-size: 0.65rem; color: #10b981; margin-top: 10px; font-weight: bold;">✓ SIGNATURE ÉLECTRONIQUE VALIDE</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const res = await window.electronAPI.printToPDF(htmlContent, `recu-${op.code}.pdf`);
    if (res.success) {
      showToast(`PDF généré : ${res.message}`, 'success');
    } else {
      showToast(res.message, 'danger');
    }
  };

  // ==========================================
  // SAUVEGARDE ET RESTAURATION
  // ==========================================

  const handleBackup = async () => {
    const res = await window.electronAPI.backup();
    if (res.success) {
      showToast(res.message, 'success');
      loadData();
    } else {
      showToast(res.message, 'danger');
    }
  };

  const handleRestore = async () => {
    if (confirm("Attention: Restaurer une sauvegarde écrasera l'ensemble de vos données actuelles. Souhaitez-vous continuer ?")) {
      const res = await window.electronAPI.restore();
      if (res.success) {
        showToast(res.message, 'success');
        loadData();
      } else {
        showToast(res.message, 'danger');
      }
    }
  };

  // Envoi manuel de messages de rappel via WhatsApp Web
    const triggerWhatsAppWeb = (whatsappNumber: string, message: string) => {
      // Utilise l'IPC exposé via preload pour ouvrir le lien de façon sécurisée
      window.electronAPI.openWhatsAppLink(whatsappNumber, message);
    };

  // ==========================================
  // RENDU DES VUES (RENDER VIEWS)
  // ==========================================

  const renderSupabaseModal = () => (
    showSupabaseModal && (
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title">Configuration Supabase (Cloud & Temps Réel)</h2>
            <button onClick={() => setShowSupabaseModal(false)}><X size={20} /></button>
          </div>
          <form onSubmit={async (e) => {
            e.preventDefault();
            setSupabaseSaving(true);
            const res = await window.electronAPI.saveSupabaseConfig({ url: supabaseConfig.url, anonKey: supabaseConfig.anonKey });
            const cfg = await window.electronAPI.getSupabaseConfig();
            if (cfg) setSupabaseConfig(cfg);
            setSupabaseSaving(false);
            showToast(res.message, res.success ? 'success' : 'danger');
            if (res.success) {
              setShowSupabaseModal(false);
              if (isLoggedIn) loadData();
            }
          }}>
            <div className="modal-body">
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Connectez l'application à votre projet Supabase pour activer la synchronisation en temps réel entre appareils et la connexion depuis n'importe où avec votre nom d'utilisateur et mot de passe.
              </p>
              <div className="form-group">
                <label className="form-label">Supabase Project URL</label>
                <input className="form-input" type="url" value={supabaseConfig.url} onChange={(e) => setSupabaseConfig({ ...supabaseConfig, url: e.target.value })} placeholder="https://xxxxxxxxxxxx.supabase.co" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Supabase Anon Key</label>
                <input className="form-input" type="password" value={supabaseConfig.anonKey} onChange={(e) => setSupabaseConfig({ ...supabaseConfig, anonKey: e.target.value })} placeholder="eyJhbGciOiJIUzI1NiIs..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" type="button" onClick={() => setShowSupabaseModal(false)}>Fermer</button>
              <button className="btn btn-primary" type="submit" disabled={supabaseSaving}>
                {supabaseSaving ? 'Vérification...' : 'Tester & Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );

  const renderToast = () => (
    toast && (
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        backgroundColor: toast.type === 'success' ? 'var(--success)' : 'var(--danger)',
        color: '#fff',
        padding: '14px 24px',
        borderRadius: 'var(--radius-sm)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 999,
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontWeight: 600,
        animation: 'scaleIn 0.2s ease-out'
      }}>
        {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
        {toast.message}
      </div>
    )
  );

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        {renderToast()}
        {renderSupabaseModal()}
        {isRecovering ? (
          <div className="login-box">
            <div className="login-header">
              <img src={wideLogo} alt="Wide épargne et prêt" className="login-logo-img" />
              <h2 className="login-title">Récupération de Session</h2>
              <p className="login-subtitle">Wide épargne et prêt</p>
            </div>

            {recoveryStep === 1 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ color: '#e2e8f0' }}>Nom d'utilisateur</label>
                  <input className="form-input login-input"
                    type="text" value={recoveryUsername} onChange={(e) => setRecoveryUsername(e.target.value)} placeholder="Ex: admin" />
                </div>
                <button className="btn btn-primary" onClick={handleStartRecovery}>Suivant</button>
                <button className="btn btn-secondary" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.14)' }} onClick={() => setIsRecovering(false)}>Retour</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '0.9rem', backgroundColor: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px', borderLeft: '3px solid #ffffff' }}>
                  <strong>Question de sécurité :</strong><br/>
                  {securityQuestion}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ color: '#e2e8f0' }}>Votre Réponse</label>
                  <input className="form-input login-input"
                    type="text" value={securityAnswer} onChange={(e) => setSecurityAnswer(e.target.value)} placeholder="Entrez votre réponse" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ color: '#e2e8f0' }}>Nouveau mot de passe</label>
                  <input className="form-input login-input"
                    type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Nouveau mot de passe" />
                </div>
                <button className="btn btn-success" onClick={handleVerifyRecovery}>Réinitialiser et Se Connecter</button>
                <button className="btn btn-secondary" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.14)' }} onClick={() => setRecoveryStep(1)}>Précédent</button>
              </div>
            )}
          </div>
        ) : isRegistering ? (
          <form className="login-box" onSubmit={handleSetupAdmin}>
            <div className="login-header">
              <img src={wideLogo} alt="Wide épargne et prêt" className="login-logo-img" />
              <h2 className="login-title">Wide épargne et prêt</h2>
              <p className="login-subtitle">Créer un nouveau compte</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '4px', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '10px' }}>
              <button type="button" className="btn btn-sm" style={{ color: '#94a3b8' }} onClick={() => { setIsRegistering(false); setAuthError(''); }}>
                Se connecter
              </button>
              <button type="button" className="btn btn-sm" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                Créer un compte
              </button>
            </div>

            {authError && (
              <div style={{ padding: '10px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '6px', fontSize: '0.85rem', textAlign: 'center', border: '1px solid rgba(239,68,68,0.2)' }}>
                {authError}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Nom d'utilisateur</label>
              <input className="form-input login-input"
                type="text" value={adminSetupForm.username} onChange={(e) => setAdminSetupForm({ ...adminSetupForm, username: e.target.value })} placeholder="Ex: paulin" required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Mot de passe</label>
              <input className="form-input login-input"
                type="password" value={adminSetupForm.password} onChange={(e) => setAdminSetupForm({ ...adminSetupForm, password: e.target.value })} placeholder="••••••••" required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Question de sécurité</label>
              <input className="form-input login-input"
                type="text" value={adminSetupForm.securityQuestion} onChange={(e) => setAdminSetupForm({ ...adminSetupForm, securityQuestion: e.target.value })} placeholder="Ex: Quel est le nom de votre premier animal ?" required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Réponse secrète</label>
              <input className="form-input login-input"
                type="text" value={adminSetupForm.securityAnswer} onChange={(e) => setAdminSetupForm({ ...adminSetupForm, securityAnswer: e.target.value })} placeholder="Votre réponse" required />
            </div>
            <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Créer mon compte</button>
          </form>
        ) : (
          <form className="login-box" onSubmit={handleLogin}>
            <div className="login-header">
              <img src={wideLogo} alt="Wide épargne et prêt" className="login-logo-img" />
              <h2 className="login-title">Wide épargne et prêt</h2>
              <p className="login-subtitle">Connexion à votre espace</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '4px', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '10px' }}>
              <button type="button" className="btn btn-sm" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#fff' }}>
                Se connecter
              </button>
              <button type="button" className="btn btn-sm" style={{ color: '#94a3b8' }} onClick={() => { setIsRegistering(true); setAuthError(''); }}>
                Créer un compte
              </button>
            </div>

            {authError && (
              <div style={{ padding: '10px', backgroundColor: 'var(--danger-light)', color: 'var(--danger)', borderRadius: '6px', fontSize: '0.85rem', textAlign: 'center', border: '1px solid rgba(239,68,68,0.2)' }}>
                {authError}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Nom d'utilisateur</label>
              <input className="form-input login-input"
                type="text" value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} placeholder="Ex: paulin" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ color: '#e2e8f0' }}>Mot de passe</label>
              <input className="form-input login-input"
                type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="••••••••" />
            </div>

            <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Se Connecter</button>
            
            <button className="btn-sm" type="button" style={{ color: '#94a3b8', textAlign: 'center', textDecoration: 'underline', padding: 0 }}
              onClick={() => setIsRecovering(true)}>Mot de passe oublié ?</button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="app-container">
      {renderToast()}

      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <img src={wideLogo} alt="Wide épargne et prêt" className="logo-img" />
          <div className="logo-text">
            <span className="logo-title">Wide</span>
            <span className="logo-sub">Épargne & Prêt</span>
          </div>
        </div>

        <ul className="sidebar-menu">
          <li>
            <button className={`menu-item ${currentTab === 'dashboard' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('dashboard'); setSelectedMember(null); }}>
              <Users size={18} /> Tableau de Bord
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'members' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('members'); setSelectedMember(null); }}>
              <Users size={18} /> Membres
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'deposits' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('deposits'); setSelectedMember(null); }}>
              <PiggyBank size={18} /> Épargnes & Dépôts
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'loans' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('loans'); setSelectedMember(null); }}>
              <HandCoins size={18} /> Gestion des Prêts
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'repayments' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('repayments'); setSelectedMember(null); }}>
              <Receipt size={18} /> Remboursements
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'whatsapp' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('whatsapp'); setSelectedMember(null); }}>
              <MessageSquare size={18} /> Logs WhatsApp
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'reports' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('reports'); setSelectedMember(null); }}>
              <FileSpreadsheet size={18} /> Rapports & Exports
            </button>
          </li>
          <li>
            <button className={`menu-item ${currentTab === 'settings' ? 'active' : ''}`} style={{ width: '100%' }} onClick={() => { setCurrentTab('settings'); setSelectedMember(null); }}>
              <Settings size={18} /> Securité & Systèmes
            </button>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="user-profile-small">
            <div className="user-avatar-text">{adminUser?.username ? adminUser.username.slice(0, 2).toUpperCase() : 'AD'}</div>
            <div className="user-info-text">
              <span className="user-name">{adminUser?.username}</span>
              <span className="user-role">Administrateur</span>
            </div>
          </div>
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <LogOut size={14} /> Déconnexion
          </button>
        </div>
      </aside>

      {/* WRAPPER PRINCIPAL CONTENU */}
      <div className="main-wrapper">
        <header className="header">
          <div className="header-search">
            <Search size={18} />
            <input type="text" placeholder="Recherche rapide de membres, téléphones..."
              value={globalSearch} onChange={(e) => setGlobalSearch(e.target.value)} />
          </div>

          <div className="header-actions">
            <button
              className="btn btn-secondary btn-sm"
              style={{
                gap: '6px',
                borderColor: supabaseConfig.connected ? 'var(--success)' : 'var(--border)',
                color: supabaseConfig.connected ? 'var(--success)' : 'var(--text-secondary)',
              }}
              onClick={async () => {
                if (supabaseConfig.connected) {
                  const res = await window.electronAPI.syncSupabaseNow();
                  showToast(res.message, res.success ? 'success' : 'danger');
                  loadData();
                } else {
                  setShowSupabaseModal(true);
                }
              }}
              title={supabaseConfig.connected ? 'Synchroniser maintenant avec Supabase' : 'Configurer Supabase'}
            >
              {supabaseConfig.connected ? <Cloud size={15} /> : <CloudOff size={15} />}
              {supabaseConfig.connected ? 'Temps Réel' : 'Mode Local'}
              {supabaseConfig.connected && <RefreshCw size={13} />}
            </button>
            <button className="theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="alert-bell" onClick={() => { setCurrentTab('whatsapp'); setSelectedMember(null); }}>
              <MessageSquare size={18} />
              {upcomingDeadlines.length > 0 && <span className="badge-dot"></span>}
            </button>
          </div>
        </header>

        {/* AFFICHAGE DES PAGES D'ONGLET */}
        <main className="content-view">

          {/* 1. VIEW: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Tableau de Bord</h1>
                  <p className="page-subtitle">Statistiques générales en temps réel (Multidevise USD/CDF)</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn btn-primary" onClick={() => {
                    setDepositForm({ memberId: '', amount: '', currency: 'USD' });
                    setActiveModal('addDeposit');
                  }}>
                    <Plus size={16} /> Nouveau Dépôt
                  </button>
                  <button className="btn btn-success" onClick={() => {
                    const defaultDue = new Date();
                    defaultDue.setDate(defaultDue.getDate() + 30);
                    setLoanForm({ memberId: '', principal: '', interestRate: '10', currency: 'USD', dueDate: defaultDue.toISOString().split('T')[0], durationDays: '30', comments: '' });
                    setActiveModal('addLoan');
                  }}>
                    <Plus size={16} /> Accorder Prêt
                  </button>
                </div>
              </div>

              {/* GRILLE STATS MULTIDEVISE */}
              <div className="stats-grid">
                {/* Épargne Totale */}
                <div className="glass-card stat-card dual-currency-card">
                  <div className="stat-title">Total Épargne Dépôts</div>
                  <div className="dual-grid">
                    <div className="dual-column">
                      <div className="currency-label">USD ($)</div>
                      <div className="currency-amount">{statsUSD.deposits.toLocaleString()} $</div>
                    </div>
                    <div className="dual-column">
                      <div className="currency-label cdf">CDF (FC)</div>
                      <div className="currency-amount">{statsCDF.deposits.toLocaleString()} FC</div>
                    </div>
                  </div>
                </div>

                {/* Prêts Accordés */}
                <div className="glass-card stat-card dual-currency-card">
                  <div className="stat-title">Total Prêts Accordés</div>
                  <div className="dual-grid">
                    <div className="dual-column">
                      <div className="currency-label">USD ($)</div>
                      <div className="currency-amount">{statsUSD.loansGranted.toLocaleString()} $</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Dû (avec intérêts): {statsUSD.loansDue.toLocaleString()} $</span>
                    </div>
                    <div className="dual-column">
                      <div className="currency-label cdf">CDF (FC)</div>
                      <div className="currency-amount">{statsCDF.loansGranted.toLocaleString()} FC</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Dû (avec intérêts): {statsCDF.loansDue.toLocaleString()} FC</span>
                    </div>
                  </div>
                </div>

                {/* Solde en Caisse */}
                <div className="glass-card stat-card dual-currency-card">
                  <div className="stat-title">Montant Disponible en Caisse</div>
                  <div className="dual-grid">
                    <div className="dual-column">
                      <div className="currency-label">USD ($)</div>
                      <div className="currency-amount" style={{ color: 'var(--primary)' }}>{statsUSD.caisse.toLocaleString()} $</div>
                    </div>
                    <div className="dual-column">
                      <div className="currency-label cdf">CDF (FC)</div>
                      <div className="currency-amount" style={{ color: 'var(--success)' }}>{statsCDF.caisse.toLocaleString()} FC</div>
                    </div>
                  </div>
                </div>

                {/* Prêts Actifs */}
                <div className="glass-card stat-card dual-currency-card">
                  <div className="stat-title">Prêts Actifs en Cours</div>
                  <div className="dual-grid">
                    <div className="dual-column">
                      <div className="currency-label">USD ($)</div>
                      <div className="currency-amount" style={{ color: 'var(--warning)' }}>{statsUSD.enCours.toLocaleString()} $</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Dont retard: {statsUSD.retard.toLocaleString()} $</span>
                    </div>
                    <div className="dual-column">
                      <div className="currency-label cdf">CDF (FC)</div>
                      <div className="currency-amount" style={{ color: 'var(--warning)' }}>{statsCDF.enCours.toLocaleString()} FC</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Dont retard: {statsCDF.retard.toLocaleString()} FC</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* GRAPHIQUES ET ALERTES */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '28px', marginTop: '20px' }}>
                <div className="glass-card">
                  <h3>Évolution financière (Dépôts vs Prêts USD)</h3>
                  <SvgLineChart deposits={deposits} loans={loans} />
                </div>
                <div className="glass-card">
                  <h3>Distribution des Prêts</h3>
                  <SvgDonutChart loans={loans} />
                </div>
              </div>

              {/* ÉCHÉANCES ET RAPPELS */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '28px', marginTop: '28px' }}>
                <div className="glass-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3>Échéances Imminentes (5 prochains jours)</h3>
                    <span className="badge badge-danger">{upcomingDeadlines.length} Urgences</span>
                  </div>
                  {upcomingDeadlines.length === 0 ? (
                    <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      Aucun prêt n'arrive à échéance dans les 5 prochains jours.
                    </div>
                  ) : (
                    <div className="table-container">
                      <table className="premium-table">
                        <thead>
                          <tr>
                            <th>Prêt</th>
                            <th>Membre</th>
                            <th>Montant Restant</th>
                            <th>Date Échéance</th>
                            <th>Rappel WhatsApp</th>
                          </tr>
                        </thead>
                        <tbody>
                          {upcomingDeadlines.map((l, idx) => (
                            <tr key={idx}>
                              <td><strong>{l.code}</strong></td>
                              <td>{l.memberName}</td>
                              <td><strong style={{ color: 'var(--danger)' }}>{(l.remaining / 100).toLocaleString()} {l.currency}</strong></td>
                              <td>{new Date(l.dueDate).toLocaleDateString('fr-FR')}</td>
                              <td>
                                <button className="btn btn-secondary btn-sm" onClick={() => {
                                  const text = `Bonjour ${l.memberName}\n\nNous vous rappelons que votre prêt de ${(l.principal / 100).toLocaleString()} ${l.currency} arrive à échéance prochainement. Merci de régulariser.\n\nWide épargne et prêt.`;
                                  const memberObj = members.find(m => m.id === l.memberId);
                                  if (memberObj) triggerWhatsAppWeb(memberObj.whatsapp, text);
                                }}>
                                  Relancer
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="glass-card">
                  <h3>Aperçu d'Aujourd'hui</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-app)', borderRadius: '8px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Dépôts du Jour : {operationsToday.depositsCount}</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {operationsToday.depositsUSD.toLocaleString()} $ / {operationsToday.depositsCDF.toLocaleString()} FC
                      </div>
                    </div>
                    <div style={{ padding: '12px', backgroundColor: 'var(--bg-app)', borderRadius: '8px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Remboursements du Jour : {operationsToday.repaymentsCount}</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                        {operationsToday.repaymentsUSD.toLocaleString()} $ / {operationsToday.repaymentsCDF.toLocaleString()} FC
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. VIEW: MEMBERS */}
          {currentTab === 'members' && !selectedMember && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Gestion des Membres</h1>
                  <p className="page-subtitle">
                    {showArchivedMembers
                      ? `${filteredMembers.length} membre(s) archivé(s)`
                      : `${filteredMembers.length} membre(s) enregistré(s) et actif(s)`}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {archivedMembersCount > 0 && (
                    <button className="btn btn-secondary" onClick={() => setShowArchivedMembers(!showArchivedMembers)}>
                      {showArchivedMembers ? <UserCheck size={16} /> : <UserX size={16} />}
                      {showArchivedMembers ? 'Voir les actifs' : `Archivés (${archivedMembersCount})`}
                    </button>
                  )}
                  <button className="btn btn-primary" onClick={() => {
                    setEditingMember(null);
                    setMemberForm({ fullName: '', gender: 'M', birthDate: '', address: '', whatsapp: '', photo: null });
                    setActiveModal('addMember');
                  }}>
                    <Plus size={16} /> Ajouter un Membre
                  </button>
                </div>
              </div>

              {/* LISTE DES MEMBRES */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
                {filteredMembers.map(m => {
                  const bal = getMemberBalances(m.id);
                  return (
                    <div className="glass-card" key={m.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '220px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <span style={{ fontSize: '0.8rem', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                            {m.memberNumber}
                          </span>
                          <span className="badge badge-active">{m.status}</span>
                        </div>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, cursor: 'pointer' }} onClick={() => setSelectedMember(m)}>
                          {m.fullName}
                        </h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>WhatsApp: {m.whatsapp}</p>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', margin: '14px 0', padding: '10px 0' }}>
                          <div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Épargne USD :</span>
                            <div style={{ fontWeight: 700 }}>{bal.epargneUSD.toLocaleString()} $</div>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Épargne CDF :</span>
                            <div style={{ fontWeight: 700 }}>{bal.epargneCDF.toLocaleString()} FC</div>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Encours Prêt USD :</span>
                            <div style={{ fontWeight: 700, color: bal.prêtUSD > 0 ? 'var(--warning)' : 'inherit' }}>{bal.prêtUSD.toLocaleString()} $</div>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Encours Prêt CDF :</span>
                            <div style={{ fontWeight: 700, color: bal.prêtCDF > 0 ? 'var(--warning)' : 'inherit' }}>{bal.prêtCDF.toLocaleString()} FC</div>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                        <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setSelectedMember(m)}>
                          Voir Profil
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => {
                          setEditingMember(m);
                          setMemberForm({
                            fullName: m.fullName,
                            gender: m.gender,
                            birthDate: m.birthDate,
                            address: m.address,
                            whatsapp: m.whatsapp,
                            photo: m.photo
                          });
                          setActiveModal('addMember');
                        }}>
                          Modifier
                        </button>
                        {m.archiveAt === null ? (
                          <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleArchiveMember(m.id, m.fullName)}>
                            Désactiver
                          </button>
                        ) : (
                          <button className="btn btn-success btn-sm" onClick={() => handleRestoreMember(m.id, m.fullName)}>
                            Réactiver
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DETAILED MEMBER PROFILE TABS VIEW */}
          {selectedMember && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedMember(null)}>← Retour à la liste</button>
              </div>

              <div className="glass-card" style={{ marginBottom: '28px' }}>
                <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                  {selectedMember.photo ? (
                    <img src={selectedMember.photo} alt={selectedMember.fullName} style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'cover', border: '1px solid var(--border)' }} />
                  ) : (
                    <div className="user-avatar-text" style={{ width: '80px', height: '80px', fontSize: '2rem', borderRadius: '12px', background: 'var(--primary-gradient)' }}>
                      {selectedMember.fullName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{selectedMember.fullName} ({selectedMember.memberNumber})</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>
                      Sexe: {selectedMember.gender} | Né le: {selectedMember.birthDate} | Adresse: {selectedMember.address}
                    </p>
                    <p style={{ fontWeight: 600, color: 'var(--primary)', marginTop: '4px' }}>WhatsApp: {selectedMember.whatsapp}</p>
                  </div>
                </div>
              </div>

              {/* TABS DE PROFIL */}
              <div className="glass-card">
                <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <h3>Historique des Opérations de {selectedMember.fullName}</h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px' }}>
                  {/* Onglet Épargne */}
                  <div>
                    <h4>Historique d'Épargne (Dépôts)</h4>
                    <div className="table-container">
                      <table className="premium-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Code</th>
                            <th>Montant</th>
                            <th>Devise</th>
                            <th>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {deposits.filter(d => d.memberId === selectedMember.id).map((d, idx) => (
                            <tr key={idx} style={{ opacity: d.status === 'ANNULE' ? 0.5 : 1 }}>
                              <td>{new Date(d.date).toLocaleDateString('fr-FR')}</td>
                              <td>{d.code}</td>
                              <td><strong>{(d.amount / 100).toLocaleString()}</strong></td>
                              <td>{d.currency}</td>
                              <td>
                                <span className={`badge ${d.status === 'ACTIF' ? 'badge-success' : 'badge-danger'}`}>
                                  {d.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Onglet Prêts */}
                  <div>
                    <h4>Historique des Prêts & Remboursements</h4>
                    <div className="table-container">
                      <table className="premium-table">
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Total Dû (Intérêts)</th>
                            <th>Date Échéance</th>
                            <th>Statut</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loans.filter(l => l.memberId === selectedMember.id).map((l, idx) => {
                            const totalPaid = repayments.filter(r => r.loanId === l.id).reduce((a, b) => a + b.amount, 0);
                            const currentTotal = calculateCurrentLoanTotal(l);
                            const rate = typeof l.interestRate === 'number' ? l.interestRate : 10;
                            return (
                              <tr key={idx}>
                                <td><strong>{l.code}</strong></td>
                                <td>{(currentTotal / 100).toLocaleString()} {l.currency} <small style={{ color: 'var(--text-secondary)' }}>({rate}%)</small><br/>
                                  <small style={{ color: 'var(--text-secondary)' }}>Payé: {(totalPaid / 100).toLocaleString()} {l.currency}</small>
                                </td>
                                <td>{new Date(l.dueDate).toLocaleDateString('fr-FR')}</td>
                                <td>
                                  <span className={`badge badge-${l.status.toLowerCase().replace('_', '-')}`}>
                                    {l.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. VIEW: DEPOSITS */}
          {currentTab === 'deposits' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Épargnes & Dépôts</h1>
                  <p className="page-subtitle">Liste historique des dépôts effectués</p>
                </div>
                <button className="btn btn-primary" onClick={() => {
                  setDepositForm({ memberId: '', amount: '', currency: 'USD' });
                  setActiveModal('addDeposit');
                }}>
                  <Plus size={16} /> Nouveau Dépôt
                </button>
              </div>

              {/* TABLE DES DÉPÔTS */}
              <div className="glass-card">
                <div className="table-container">
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Référence</th>
                        <th>Membre</th>
                        <th>Montant</th>
                        <th>Devise</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...deposits].reverse().filter(d => {
                        const q = globalSearch.trim().toLowerCase();
                        if (!q) return true;
                        const m = members.find(mem => mem.id === d.memberId);
                        return d.code.toLowerCase().includes(q) || (m && (m.fullName.toLowerCase().includes(q) || m.memberNumber.toLowerCase().includes(q)));
                      }).map(d => {
                        const m = members.find(mem => mem.id === d.memberId);
                        return (
                          <tr key={d.id} style={{ opacity: d.status === 'ANNULE' ? 0.6 : 1 }}>
                            <td>{new Date(d.date).toLocaleString('fr-FR')}</td>
                            <td><strong>{d.code}</strong></td>
                            <td>{m ? m.fullName : 'Inconnu'}</td>
                            <td><strong>{(d.amount / 100).toLocaleString()}</strong></td>
                            <td>{d.currency}</td>
                            <td>
                              <span className={`badge ${d.status === 'ACTIF' ? 'badge-success' : 'badge-danger'}`}>
                                {d.status}
                              </span>
                              {d.status === 'ANNULE' && d.cancelReason && (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Motif: {d.cancelReason}
                                </div>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-secondary btn-sm" onClick={() => handlePrintReceipt('depot', d)}>
                                  <Printer size={14} /> PDF
                                </button>
                                {d.status === 'ACTIF' && (
                                  <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)' }} onClick={() => {
                                    setCancelDepositTarget({ id: d.id, code: d.code });
                                    setCancelDepositReason('');
                                  }}>
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. VIEW: LOANS */}
          {currentTab === 'loans' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Gestion des Prêts</h1>
                  <p className="page-subtitle">Suivi des octrois de prêts avec intérêt personnalisé</p>
                </div>
                <button className="btn btn-primary" onClick={() => {
                  const defaultDue = new Date();
                  defaultDue.setDate(defaultDue.getDate() + 30);
                  setEditingLoan(null);
                  setLoanForm({ memberId: '', principal: '', interestRate: '10', currency: 'USD', dueDate: defaultDue.toISOString().split('T')[0], durationDays: '30', comments: '' });
                  setActiveModal('addLoan');
                }}>
                  <Plus size={16} /> Accorder un Prêt
                </button>
              </div>

              {/* TABLE DES PRÊTS */}
              <div className="glass-card">
                <div className="table-container">
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Date Octroi</th>
                        <th>Référence</th>
                        <th>Membre</th>
                        <th>Capital</th>
                        <th>Taux</th>
                        <th>Total Dû</th>
                        <th>Total Payé</th>
                        <th>Échéance</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...loans].reverse().filter(l => {
                        const q = globalSearch.trim().toLowerCase();
                        if (!q) return true;
                        const m = members.find(mem => mem.id === l.memberId);
                        return l.code.toLowerCase().includes(q) || (m && (m.fullName.toLowerCase().includes(q) || m.memberNumber.toLowerCase().includes(q)));
                      }).map(l => {
                        const m = members.find(mem => mem.id === l.memberId);
                        const paid = repayments.filter(r => r.loanId === l.id).reduce((a, b) => a + b.amount, 0);
                        const currentTotal = calculateCurrentLoanTotal(l);
                        const remaining = currentTotal - paid;
                        const rate = typeof l.interestRate === 'number' ? l.interestRate : 10;

                        return (
                          <tr key={l.id}>
                            <td>{new Date(l.dateGranted).toLocaleDateString('fr-FR')}</td>
                            <td><strong>{l.code}</strong></td>
                            <td>{m ? m.fullName : 'Inconnu'}</td>
                            <td>{(l.principal / 100).toLocaleString()} {l.currency}</td>
                            <td><span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>{rate}%</span></td>
                            <td><strong>{(currentTotal / 100).toLocaleString()} {l.currency}</strong></td>
                            <td><span style={{ color: 'var(--success)' }}>{(paid / 100).toLocaleString()} {l.currency}</span></td>
                            <td>{new Date(l.dueDate).toLocaleDateString('fr-FR')}</td>
                            <td>
                              <span className={`badge badge-${l.status.toLowerCase().replace('_', '-')}`}>
                                {l.status}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                {(l.status === 'EN_COURS' || l.status === 'EN_RETARD') && (
                                  <>
                                    <button className="btn btn-success btn-sm" onClick={() => {
                                      setRepaymentForm({ loanId: l.id, amount: (Math.max(0, remaining) / 100).toFixed(2), notes: 'Solde total' });
                                      setActiveModal('addRepayment');
                                    }}>
                                      Rembourser
                                    </button>
                                    <button className="btn btn-secondary btn-sm" onClick={() => {
                                      setEditingLoan(l);
                                      setLoanForm({
                                        memberId: l.memberId,
                                        principal: (l.principal / 100).toString(),
                                        interestRate: String(typeof l.interestRate === 'number' ? l.interestRate : 10),
                                        currency: l.currency,
                                        dueDate: l.dueDate ? l.dueDate.split('T')[0] : '',
                                        durationDays: String(l.durationDays || 30),
                                        comments: l.comments || ''
                                      });
                                      setActiveModal('addLoan');
                                    }} title="Modifier taux / échéance">
                                      <Edit3 size={13} />
                                    </button>
                                    <button className="btn btn-secondary btn-sm" onClick={() => handleCloseLoan(l.id)}>
                                      Clôturer
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. VIEW: REPAYMENTS */}
          {currentTab === 'repayments' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Remboursements reçus</h1>
                  <p className="page-subtitle">Suivi des paiements de prêts par les membres</p>
                </div>
                <button className="btn btn-success" onClick={() => {
                  setRepaymentForm({ loanId: '', amount: '', notes: '' });
                  setActiveModal('addRepayment');
                }}>
                  <Plus size={16} /> Enregistrer Remboursement
                </button>
              </div>

              {/* TABLE DES REMBOURSEMENTS */}
              <div className="glass-card">
                <div className="table-container">
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Référence</th>
                        <th>Prêt</th>
                        <th>Membre</th>
                        <th>Montant Remboursé</th>
                        <th>Devise</th>
                        <th>Notes</th>
                        <th>Statut</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...repayments].reverse().filter(r => {
                        const q = globalSearch.trim().toLowerCase();
                        if (!q) return true;
                        const l = loans.find(loan => loan.id === r.loanId);
                        const m = l ? members.find(mem => mem.id === l.memberId) : null;
                        return r.code.toLowerCase().includes(q) || (l && l.code.toLowerCase().includes(q)) || (m && m.fullName.toLowerCase().includes(q));
                      }).map(r => {
                        const l = loans.find(loan => loan.id === r.loanId);
                        const m = l ? members.find(mem => mem.id === l.memberId) : null;
                        const repStatus = r.status || 'ACTIF';
                        return (
                          <tr key={r.id} style={{ opacity: repStatus === 'ANNULE' ? 0.6 : 1 }}>
                            <td>{new Date(r.date).toLocaleString('fr-FR')}</td>
                            <td><strong>{r.code}</strong></td>
                            <td>{l ? l.code : 'N/A'}</td>
                            <td>{m ? m.fullName : 'Inconnu'}</td>
                            <td><strong>{(r.amount / 100).toLocaleString()}</strong></td>
                            <td>{r.currency}</td>
                            <td>{r.notes || 'N/A'}</td>
                            <td>
                              <span className={`badge ${repStatus === 'ACTIF' ? 'badge-success' : 'badge-danger'}`}>
                                {repStatus}
                              </span>
                              {repStatus === 'ANNULE' && r.cancelReason && (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Motif: {r.cancelReason}
                                </div>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-secondary btn-sm" onClick={() => handlePrintReceipt('remboursement', r)}>
                                  <Printer size={14} /> PDF
                                </button>
                                {repStatus === 'ACTIF' && (
                                  <button className="btn btn-secondary btn-sm" style={{ color: 'var(--danger)' }} onClick={() => {
                                    setCancelRepaymentTarget({ id: r.id, code: r.code });
                                    setCancelRepaymentReason('');
                                  }}>
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. VIEW: WHATSAPP LOG CONSOLE */}
          {currentTab === 'whatsapp' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Logs Notifications WhatsApp</h1>
                  <p className="page-subtitle">Simulation d'envois de messages via l'API WhatsApp Business</p>
                </div>
              </div>

              <div className="glass-card">
                <div className="whatsapp-console">
                  <div className="console-header">
                    <span className="console-title">
                      <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: '#10b981', borderRadius: '50%', marginRight: '8px' }}></span>
                      WhatsApp API Simulator Service Console v1.0.0
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>STATUS: ONLINE</span>
                  </div>

                  <div className="console-logs">
                    {[...notifications].reverse().map((n, idx) => {
                      const m = members.find(mem => mem.id === n.memberId);
                      return (
                        <div className="console-line" key={idx}>
                          <div className="console-meta">
                            [{new Date(n.sentAt).toLocaleString('fr-FR')}] Destinataire: {m ? m.fullName : 'Inconnu'} ({m ? m.whatsapp : 'N/A'}) - CANAL: {n.channel} - STATUT: <span style={{ color: '#10b981' }}>{n.status}</span>
                          </div>
                          <div className="console-msg-body">{n.message}</div>
                          {m && (
                            <button className="btn btn-secondary btn-sm" style={{ padding: '2px 8px', fontSize: '0.7rem', color: '#38bdf8', borderColor: '#0369a1', backgroundColor: 'rgba(56,189,248,0.02)' }}
                              onClick={() => triggerWhatsAppWeb(m.whatsapp, n.message)}>
                              Envoyer manuellement via WhatsApp Web ↗
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. VIEW: REPORTS */}
          {currentTab === 'reports' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Rapports & Exports de Données</h1>
                  <p className="page-subtitle">Exports au format CSV compatible Excel</p>
                </div>
              </div>

              {/* FILTRES DE RAPPORT */}
              <div className="glass-card" style={{ marginBottom: '28px' }}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type de Rapport</label>
                    <select className="form-select" value={reportFilter.type} onChange={(e) => {
                      const type = e.target.value;
                      const now = new Date();
                      const endStr = now.toISOString().split('T')[0];
                      let start = new Date(now.getFullYear(), now.getMonth(), 1);
                      if (type === 'quotidien') {
                        start = now;
                      } else if (type === 'hebdomadaire') {
                        start = new Date(now);
                        start.setDate(now.getDate() - 7);
                      } else if (type === 'mensuel') {
                        start = new Date(now.getFullYear(), now.getMonth(), 1);
                      } else if (type === 'trimestriel') {
                        start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
                      } else if (type === 'annuel') {
                        start = new Date(now.getFullYear(), 0, 1);
                      }
                      setReportFilter({ type, dateStart: start.toISOString().split('T')[0], dateEnd: endStr });
                    }}>
                      <option value="quotidien">Quotidien</option>
                      <option value="hebdomadaire">Hebdomadaire</option>
                      <option value="mensuel">Mensuel (Par défaut)</option>
                      <option value="trimestriel">Trimestriel</option>
                      <option value="annuel">Annuel</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date Début</label>
                    <input className="form-input" type="date" value={reportFilter.dateStart} onChange={(e) => setReportFilter({ ...reportFilter, dateStart: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date Fin</label>
                    <input className="form-input" type="date" value={reportFilter.dateEnd} onChange={(e) => setReportFilter({ ...reportFilter, dateEnd: e.target.value })} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                {/* Exportations directes */}
                <div className="glass-card">
                  <h3>Génération de rapports Excel</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '8px 0 20px 0' }}>
                    Téléchargez les extraits d'opérations financières sous forme de tableur CSV exploitables instantanément.
                  </p>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                      <div>
                        <strong>Registre des Dépôts d'Épargne</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{filteredDepositsReport.length} ligne(s) sur la période</div>
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={() => handleExportCSV('depots')}>
                        <Download size={14} /> CSV
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                      <div>
                        <strong>Registre des Prêts Accordés</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{filteredLoansReport.length} ligne(s) sur la période</div>
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={() => handleExportCSV('prets')}>
                        <Download size={14} /> CSV
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                      <div>
                        <strong>Registre des Remboursements</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{filteredRepaymentsReport.length} ligne(s) sur la période</div>
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={() => handleExportCSV('remboursements')}>
                        <Download size={14} /> CSV
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                      <div>
                        <strong>Fichier complet des Membres Actifs</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{members.length} membre(s) enregistré(s)</div>
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={() => handleExportCSV('membres')}>
                        <Download size={14} /> CSV
                      </button>
                    </div>
                  </div>
                </div>

                {/* Synthèse financière de la période */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3>Synthèse financière sur la période</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 16px 0' }}>Du {new Date(reportFilter.dateStart).toLocaleDateString()} au {new Date(reportFilter.dateEnd).toLocaleDateString()}</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span>Dépôts Épargne (USD / CDF) :</span>
                        <strong>
                          {(filteredDepositsReport.filter(d=>d.currency==='USD'&&d.status==='ACTIF').reduce((a,b)=>a+b.amount,0) / 100).toLocaleString()} $ / {(filteredDepositsReport.filter(d=>d.currency==='CDF'&&d.status==='ACTIF').reduce((a,b)=>a+b.amount,0) / 100).toLocaleString()} FC
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span>Capital Prêté (USD / CDF) :</span>
                        <strong>
                          {(filteredLoansReport.filter(l=>l.currency==='USD').reduce((a,b)=>a+b.principal,0) / 100).toLocaleString()} $ / {(filteredLoansReport.filter(l=>l.currency==='CDF').reduce((a,b)=>a+b.principal,0) / 100).toLocaleString()} FC
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span>Remboursements Reçus (USD / CDF) :</span>
                        <strong>
                          {(filteredRepaymentsReport.filter(r=>r.currency==='USD').reduce((a,b)=>a+b.amount,0) / 100).toLocaleString()} $ / {(filteredRepaymentsReport.filter(r=>r.currency==='CDF').reduce((a,b)=>a+b.amount,0) / 100).toLocaleString()} FC
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                        <span>Intérêts Perçus (USD / CDF) :</span>
                        <strong>
                          {(filteredLoansReport.filter(l=>l.currency==='USD'&&l.status==='REMBOURSE').reduce((a,b)=>a+(typeof b.interestAmount==='number'?b.interestAmount:Math.round(b.principal*((typeof b.interestRate==='number'?b.interestRate:10)/100))),0) / 100).toLocaleString()} $ / {(filteredLoansReport.filter(l=>l.currency==='CDF'&&l.status==='REMBOURSE').reduce((a,b)=>a+(typeof b.interestAmount==='number'?b.interestAmount:Math.round(b.principal*((typeof b.interestRate==='number'?b.interestRate:10)/100))),0) / 100).toLocaleString()} FC
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. VIEW: SETTINGS & SYSTEM */}
          {currentTab === 'settings' && (
            <div>
              <div className="page-title-section">
                <div>
                  <h1 className="page-title">Sécurité & Systèmes</h1>
                  <p className="page-subtitle">Sauvegardes de sécurité, mot de passe et journal d'activité d'audit</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                  {/* Synchronisation Cloud Supabase */}
                  <div className="glass-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h3>Backend & Temps Réel (Supabase)</h3>
                      <span className={`badge ${supabaseConfig.connected ? 'badge-success' : 'badge-warning'}`}>
                        {supabaseConfig.connected ? 'Connecté' : 'Local uniquement'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
                      Synchronisez vos données en temps réel et connectez-vous depuis n'importe quel appareil avec votre nom d'utilisateur et mot de passe.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button className="btn btn-primary btn-sm" onClick={() => setShowSupabaseModal(true)}>
                        <Cloud size={14} /> Configurer Supabase
                      </button>
                      {supabaseConfig.connected && (
                        <>
                          <button className="btn btn-secondary btn-sm" onClick={async () => {
                            const res = await window.electronAPI.syncSupabaseNow();
                            showToast(res.message, res.success ? 'success' : 'danger');
                            loadData();
                          }}>
                            <RefreshCw size={14} /> Synchroniser
                          </button>
                          <button className="btn btn-success btn-sm" onClick={async () => {
                            const res = await window.electronAPI.pushLocalToSupabase();
                            showToast(res.message, res.success ? 'success' : 'danger');
                          }}>
                            Envoyer base locale vers Cloud
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sauvegarde & Restauration */}
                  <div className="glass-card">
                    <h3>Base de Données & Sauvegardes</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '8px 0 20px 0' }}>
                      Exportez ou restaurez la base de données locale dans un fichier JSON pour éviter les pertes de données.
                    </p>
                    
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button className="btn btn-primary" onClick={handleBackup} style={{ flex: 1 }}>
                        Créer une sauvegarde
                      </button>
                      <button className="btn btn-secondary" onClick={handleRestore} style={{ flex: 1 }}>
                        Restaurer une sauvegarde
                      </button>
                    </div>
                  </div>

                  {/* Changement de Mot de Passe */}
                  <div className="glass-card">
                    <h3>Changer le mot de passe Administrateur</h3>
                    <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Ancien mot de passe</label>
                        <input className="form-input" type="password" value={passwordChangeForm.oldPassword} onChange={(e) => setPasswordChangeForm({ ...passwordChangeForm, oldPassword: e.target.value })} required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Nouveau mot de passe</label>
                        <input className="form-input" type="password" value={passwordChangeForm.newPassword} onChange={(e) => setPasswordChangeForm({ ...passwordChangeForm, newPassword: e.target.value })} required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Confirmer le mot de passe</label>
                        <input className="form-input" type="password" value={passwordChangeForm.confirmPassword} onChange={(e) => setPasswordChangeForm({ ...passwordChangeForm, confirmPassword: e.target.value })} required />
                      </div>
                      <button className="btn btn-success" type="submit" style={{ marginTop: '8px' }}>Changer le mot de passe</button>
                    </form>
                  </div>
                </div>

                {/* Journaux d'Audit & Modifications */}
                <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <h3>Registre d'Audit Système (Modifications)</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 16px 0' }}>Visualisation de toutes les modifications effectuées sur les collections (ancienne/nouvelle valeur)</p>
                  
                  <div style={{ flex: 1, overflowY: 'auto', maxHeight: '420px', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {[...auditLogs].reverse().slice(0, 50).map((log, idx) => (
                      <div key={idx} style={{ padding: '8px', backgroundColor: 'var(--bg-app)', borderRadius: '6px', fontSize: '0.8rem', borderLeft: '3px solid var(--primary)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                          <span>Auteur: {log.username} ({log.operation})</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{new Date(log.timestamp).toLocaleString('fr-FR')}</span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
                          Table impactée: <strong>{log.table}</strong>
                        </div>
                        {log.operation === 'UPDATE' && log.oldVal && log.newVal && (
                          <div style={{ marginTop: '6px', fontSize: '0.75rem', fontFamily: 'monospace', backgroundColor: 'rgba(0,0,0,0.05)', padding: '6px', borderRadius: '4px' }}>
                            <div>Modifié : {log.newVal.fullName || log.newVal.code}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Journaux de Connexion */}
              <div className="glass-card" style={{ marginTop: '28px' }}>
                <h3>Journaux de Connexion</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '4px 0 12px 0' }}>
                  Historique des tentatives de connexion administrateur
                </p>
                <div className="table-container">
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Date & Heure</th>
                        <th>Utilisateur</th>
                        <th>Adresse IP</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...connectionLogs].reverse().slice(0, 25).map((cl, idx) => (
                        <tr key={idx}>
                          <td>{new Date(cl.timestamp).toLocaleString('fr-FR')}</td>
                          <td><strong>{cl.username}</strong></td>
                          <td>{cl.ip}</td>
                          <td>
                            <span className={`badge ${cl.status === 'SUCCES' ? 'badge-success' : 'badge-danger'}`}>
                              {cl.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ==========================================
      MODALS D'OPÉRATIONS ET FORMULAIRES
      ========================================== */}

      {/* MODAL 1: ADD MEMBER */}
      {activeModal === 'addMember' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingMember ? 'Modifier le Membre' : 'Créer une Fiche Membre'}</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <form onSubmit={editingMember ? handleUpdateMember : handleCreateMember}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Nom complet</label>
                  <input className="form-input" type="text" value={memberForm.fullName} onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })} placeholder="Ex: Jean Mukendi" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Sexe</label>
                    <select className="form-select" value={memberForm.gender} onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value as 'M' | 'F' })}>
                      <option value="M">Masculin</option>
                      <option value="F">Féminin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date de naissance</label>
                    <input className="form-input" type="date" value={memberForm.birthDate} onChange={(e) => setMemberForm({ ...memberForm, birthDate: e.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Téléphone WhatsApp (Avec indicatif pays)</label>
                  <input className="form-input" type="text" value={memberForm.whatsapp} onChange={(e) => setMemberForm({ ...memberForm, whatsapp: e.target.value })} placeholder="Ex: +243812345678" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Adresse de résidence</label>
                  <input className="form-input" type="text" value={memberForm.address} onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })} placeholder="Ex: Gombe, Kinshasa" />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Photo du membre (Optionnel)</label>
                  <input
                    className="form-input"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setMemberForm({ ...memberForm, photo: typeof reader.result === 'string' ? reader.result : null });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setActiveModal(null)}>Annuler</button>
                <button className="btn btn-primary" type="submit">Valider</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD DEPOSIT */}
      {activeModal === 'addDeposit' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Enregistrer un Dépôt d'Épargne</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateDeposit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Sélectionner le Membre</label>
                  <select className="form-select" value={depositForm.memberId} onChange={(e) => setDepositForm({ ...depositForm, memberId: e.target.value })} required>
                    <option value="">-- Choisir un membre --</option>
                    {members.filter(m=>m.archiveAt===null).map(m => (
                      <option key={m.id} value={m.id}>{m.fullName} ({m.memberNumber})</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Montant du Dépôt</label>
                    <input className="form-input" type="number" min="1" step="any" value={depositForm.amount} onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })} placeholder="Ex: 500" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Devise</label>
                    <select className="form-select" value={depositForm.currency} onChange={(e) => setDepositForm({ ...depositForm, currency: e.target.value as 'USD' | 'CDF' })}>
                      <option value="USD">USD ($)</option>
                      <option value="CDF">CDF (FC)</option>
                    </select>
                  </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', padding: '10px', backgroundColor: 'var(--primary-light)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', marginTop: '10px' }}>
                  <strong>Note:</strong> L'enregistrement du dépôt mettra à jour automatiquement le solde du membre et préparera un message de reçu WhatsApp.
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setActiveModal(null)}>Annuler</button>
                <button className="btn btn-primary" type="submit">Valider</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ACCORDER / MODIFIER UN PRÊT */}
      {activeModal === 'addLoan' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingLoan ? `Modifier le Prêt ${editingLoan.code}` : 'Accorder un Nouveau Prêt'}</h2>
              <button onClick={() => { setEditingLoan(null); setActiveModal(null); }}><X size={20} /></button>
            </div>
            <form onSubmit={editingLoan ? handleUpdateLoan : handleCreateLoan}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Sélectionner le Membre Bénéficiaire</label>
                  <select className="form-select" value={loanForm.memberId} onChange={(e) => setLoanForm({ ...loanForm, memberId: e.target.value })} disabled={Boolean(editingLoan)} required>
                    <option value="">-- Choisir un membre --</option>
                    {members.filter(m=>m.archiveAt===null).map(m => (
                      <option key={m.id} value={m.id}>{m.fullName} ({m.memberNumber})</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Montant du Principal</label>
                    <input className="form-input" type="number" min="1" step="any" value={loanForm.principal} onChange={(e) => setLoanForm({ ...loanForm, principal: e.target.value })} placeholder="Ex: 1000" disabled={Boolean(editingLoan)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Devise du Prêt</label>
                    <select className="form-select" value={loanForm.currency} onChange={(e) => setLoanForm({ ...loanForm, currency: e.target.value as 'USD' | 'CDF' })} disabled={Boolean(editingLoan)}>
                      <option value="USD">USD ($)</option>
                      <option value="CDF">CDF (FC)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Taux d'intérêt (%)</label>
                    <input className="form-input" type="number" min="0" step="any" value={loanForm.interestRate} onChange={(e) => setLoanForm({ ...loanForm, interestRate: e.target.value })} placeholder="Ex: 10" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Durée en jours</label>
                    <input className="form-input" type="number" min="1" value={loanForm.durationDays} onChange={(e) => {
                      const val = e.target.value;
                      const days = parseInt(val, 10);
                      if (!isNaN(days) && days > 0) {
                        const d = new Date();
                        d.setDate(d.getDate() + days);
                        setLoanForm({ ...loanForm, durationDays: val, dueDate: d.toISOString().split('T')[0] });
                      } else {
                        setLoanForm({ ...loanForm, durationDays: val });
                      }
                    }} placeholder="Ex: 30" required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Date Échéance</label>
                  <input className="form-input" type="date" value={loanForm.dueDate} onChange={(e) => {
                    const dueVal = e.target.value;
                    if (dueVal) {
                      const diffMs = new Date(dueVal).getTime() - new Date().setHours(0, 0, 0, 0);
                      const diffDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
                      setLoanForm({ ...loanForm, dueDate: dueVal, durationDays: String(diffDays) });
                    } else {
                      setLoanForm({ ...loanForm, dueDate: dueVal });
                    }
                  }} required />
                </div>

                <div className="form-group">
                  <label className="form-label">Commentaires / Motif du prêt</label>
                  <input className="form-input" type="text" value={loanForm.comments} onChange={(e) => setLoanForm({ ...loanForm, comments: e.target.value })} placeholder="Achat matériel, urgence familiale..." />
                </div>

                {loanForm.principal && loanForm.interestRate !== '' && !isNaN(parseFloat(loanForm.principal)) && !isNaN(parseFloat(loanForm.interestRate)) && (
                  <div style={{ marginTop: '16px', padding: '12px', backgroundColor: 'var(--success-light)', borderLeft: '3px solid var(--success)', borderRadius: '6px', fontSize: '0.85rem' }}>
                    <strong>Calcul automatique :</strong><br/>
                    Intérêts perçus ({parseFloat(loanForm.interestRate)}%) : <strong>{(parseFloat(loanForm.principal) * (parseFloat(loanForm.interestRate) / 100)).toFixed(2)} {loanForm.currency}</strong><br/>
                    Montant total à rembourser : <strong>{(parseFloat(loanForm.principal) * (1 + parseFloat(loanForm.interestRate) / 100)).toLocaleString()} {loanForm.currency}</strong>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setActiveModal(null)}>Annuler</button>
                <button className="btn btn-primary" type="submit">Valider</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: REGISTRER REMBOURSEMENT */}
      {activeModal === 'addRepayment' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Enregistrer un Remboursement</h2>
              <button onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateRepayment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Sélectionner le Prêt Actif</label>
                  <select className="form-select" value={repaymentForm.loanId} onChange={(e) => setRepaymentForm({ ...repaymentForm, loanId: e.target.value })} required>
                    <option value="">-- Choisir un prêt --</option>
                    {loans.filter(l=>l.status!=='REMBOURSE').map(l => {
                      const m = members.find(mem=>mem.id === l.memberId);
                      const paid = repayments.filter(r => r.loanId === l.id).reduce((a, b) => a + b.amount, 0);
                      const remaining = calculateCurrentLoanTotal(l) - paid;
                      return (
                        <option key={l.id} value={l.id}>
                          {l.code} - {m ? m.fullName : 'Inconnu'} (Reste: {(remaining / 100).toLocaleString()} {l.currency})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Montant Remboursé</label>
                  <input className="form-input" type="number" min="0.01" step="any" value={repaymentForm.amount} onChange={(e) => setRepaymentForm({ ...repaymentForm, amount: e.target.value })} placeholder="Ex: 500" required />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes Additionnelles</label>
                  <input className="form-input" type="text" value={repaymentForm.notes} onChange={(e) => setRepaymentForm({ ...repaymentForm, notes: e.target.value })} placeholder="Versement partiel, solde..." />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setActiveModal(null)}>Annuler</button>
                <button className="btn btn-primary" type="submit">Valider</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: ANNULER UN DÉPÔT */}
      {cancelDepositTarget && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Annuler le Dépôt {cancelDepositTarget.code}</h2>
              <button onClick={() => setCancelDepositTarget(null)}><X size={20} /></button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!cancelDepositReason.trim()) {
                showToast("Un motif d'annulation est obligatoire.", "danger");
                return;
              }
              await handleCancelDeposit(cancelDepositTarget.id, cancelDepositReason.trim());
              setCancelDepositTarget(null);
              setCancelDepositReason('');
            }}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Motif d'annulation</label>
                  <textarea className="form-textarea" value={cancelDepositReason} onChange={(e) => setCancelDepositReason(e.target.value)} placeholder="Indiquez la raison de l'annulation de ce dépôt..." required />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setCancelDepositTarget(null)}>Fermer</button>
                <button className="btn btn-danger" type="submit">Confirmer l'annulation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: ANNULER UN REMBOURSEMENT */}
      {cancelRepaymentTarget && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Annuler le Remboursement {cancelRepaymentTarget.code}</h2>
              <button onClick={() => setCancelRepaymentTarget(null)}><X size={20} /></button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!cancelRepaymentReason.trim()) {
                showToast("Un motif d'annulation est obligatoire.", "danger");
                return;
              }
              await handleCancelRepayment(cancelRepaymentTarget.id, cancelRepaymentReason.trim());
              setCancelRepaymentTarget(null);
              setCancelRepaymentReason('');
            }}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Motif d'annulation</label>
                  <textarea className="form-textarea" value={cancelRepaymentReason} onChange={(e) => setCancelRepaymentReason(e.target.value)} placeholder="Indiquez la raison de l'annulation de ce remboursement..." required />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" type="button" onClick={() => setCancelRepaymentTarget(null)}>Fermer</button>
                <button className="btn btn-danger" type="submit">Confirmer l'annulation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {renderSupabaseModal()}

    </div>
  );
}
