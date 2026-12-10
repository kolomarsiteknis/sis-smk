import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createInitialDatabase } from './src/data/seedData.ts';
import type { SisDatabase, TenantWorkspaceData } from './src/types/sis.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sis_smk_db.json');

function ensureDatabaseFile(): SisDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDatabase();
    writeDatabaseAtomic(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as SisDatabase;
    if (!parsed || !parsed.tenants || Object.keys(parsed.tenants).length === 0) {
      const initial = createInitialDatabase();
      writeDatabaseAtomic(initial);
      return initial;
    }
    return parsed;
  } catch {
    const initial = createInitialDatabase();
    writeDatabaseAtomic(initial);
    return initial;
  }
}

function writeDatabaseAtomic(db: SisDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  db.lastSavedAt = new Date().toISOString();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function enforceTenantIsolation(schoolId: string, payload: TenantWorkspaceData): TenantWorkspaceData {
  // Enforce server-side multi-tenant isolation: every record is stamped/filtered to schoolId
  const filterBySchool = <T extends { school_id: string }>(arr: T[] | undefined): T[] =>
    (arr ?? []).filter((item) => item.school_id === schoolId);

  return {
    ...payload,
    tenant: { ...payload.tenant, id: schoolId },
    majors: filterBySchool(payload.majors),
    rooms: filterBySchool(payload.rooms),
    teachers: filterBySchool(payload.teachers),
    classrooms: filterBySchool(payload.classrooms),
    students: filterBySchool(payload.students),
    announcements: filterBySchool(payload.announcements),
    posts: filterBySchool(payload.posts),
    downloads: filterBySchool(payload.downloads),
    ppdbWaves: filterBySchool(payload.ppdbWaves),
    ppdbApplicants: filterBySchool(payload.ppdbApplicants),
    subjects: filterBySchool(payload.subjects),
    schedules: filterBySchool(payload.schedules),
    substitutes: filterBySchool(payload.substitutes),
    attendance: filterBySchool(payload.attendance),
    qrScanLogs: filterBySchool(payload.qrScanLogs),
    leaveRequests: filterBySchool(payload.leaveRequests),
    lmsMaterials: filterBySchool(payload.lmsMaterials),
    lmsAssignments: filterBySchool(payload.lmsAssignments),
    lmsSubmissions: filterBySchool(payload.lmsSubmissions),
    cbtExams: filterBySchool(payload.cbtExams),
    cbtAttempts: filterBySchool(payload.cbtAttempts),
    grades: filterBySchool(payload.grades),
    dudiPartners: filterBySchool(payload.dudiPartners),
    mous: filterBySchool(payload.mous),
    pklPlacements: filterBySchool(payload.pklPlacements),
    pklJournals: filterBySchool(payload.pklJournals),
    ukkAssessments: filterBySchool(payload.ukkAssessments),
    practiceItems: filterBySchool(payload.practiceItems),
    jobPostings: filterBySchool(payload.jobPostings),
    jobApplications: filterBySchool(payload.jobApplications),
    tracerResponses: filterBySchool(payload.tracerResponses),
    libraryBooks: filterBySchool(payload.libraryBooks),
    libraryLoans: filterBySchool(payload.libraryLoans),
    counselingRecords: filterBySchool(payload.counselingRecords),
    achievements: filterBySchool(payload.achievements),
    letters: filterBySchool(payload.letters),
    invoices: filterBySchool(payload.invoices),
    auditLogs: filterBySchool(payload.auditLogs),
  };
}

async function startServer() {
  ensureDatabaseFile();

  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health & file storage info
  app.get('/api/health', (_req, res) => {
    const db = ensureDatabaseFile();
    res.json({
      ok: true,
      storageFile: 'data/sis_smk_db.json',
      lastSavedAt: db.lastSavedAt,
      tenantCount: Object.keys(db.tenants).length,
    });
  });

  // List tenants summary (safe metadata only)
  app.get('/api/tenants', (_req, res) => {
    const db = ensureDatabaseFile();
    const list = Object.values(db.tenants).map((t) => ({
      id: t.tenant.id,
      name: t.tenant.name,
      shortName: t.tenant.shortName,
      npsn: t.tenant.npsn,
      status: t.tenant.status,
      regency: t.tenant.regency,
      isActive: t.tenant.isActive,
      primaryColor: t.tenant.primaryColor,
      financeEnabled: t.tenant.financeConfig.enabled,
    }));
    res.json({ tenants: list, lastSavedAt: db.lastSavedAt });
  });

  // Get isolated tenant data
  app.get('/api/tenant/:schoolId/data', (req, res) => {
    const { schoolId } = req.params;
    const db = ensureDatabaseFile();
    const tenantData = db.tenants[schoolId];
    if (!tenantData) {
      res.status(404).json({ error: 'Tenant sekolah tidak ditemukan.' });
      return;
    }
    res.json({
      data: enforceTenantIsolation(schoolId, tenantData),
      lastSavedAt: db.lastSavedAt,
    });
  });

  // Save isolated tenant data to local JSON file
  app.put('/api/tenant/:schoolId/data', (req, res) => {
    const { schoolId } = req.params;
    const db = ensureDatabaseFile();
    if (!db.tenants[schoolId]) {
      res.status(404).json({ error: 'Tenant sekolah tidak ditemukan.' });
      return;
    }
    const payload = req.body as TenantWorkspaceData;
    if (!payload || !payload.tenant) {
      res.status(400).json({ error: 'Payload data tenant tidak valid.' });
      return;
    }
    db.tenants[schoolId] = enforceTenantIsolation(schoolId, payload);
    writeDatabaseAtomic(db);
    res.json({
      ok: true,
      lastSavedAt: db.lastSavedAt,
    });
  });

  // Create new tenant school (FR-TEN-01)
  app.post('/api/tenants', (req, res) => {
    const { name, npsn, status, regency, headmaster } = req.body as {
      name?: string;
      npsn?: string;
      status?: 'Negeri' | 'Swasta';
      regency?: string;
      headmaster?: string;
    };
    if (!name || !npsn || !/^\d{8}$/.test(npsn)) {
      res.status(400).json({ error: 'Nama sekolah wajib diisi dan NPSN harus 8 digit angka.' });
      return;
    }
    const db = ensureDatabaseFile();
    const slug = `smk-${npsn}-${Date.now().toString().slice(-4)}`;
    const newTenant: TenantWorkspaceData = {
      tenant: {
        id: slug,
        name: name.trim(),
        shortName: name.trim(),
        npsn,
        status: status === 'Swasta' ? 'Swasta' : 'Negeri',
        jenjang: 'SMK',
        address: 'Alamat belum dilengkapi',
        district: '-',
        regency: regency?.trim() || 'Kabupaten/Kota',
        province: 'Indonesia',
        phone: '',
        email: '',
        website: '',
        headmaster: headmaster?.trim() || 'Kepala Sekolah',
        vision: 'Menghasilkan lulusan SMK yang kompeten, berkarakter, dan siap kerja.',
        mission: ['Menyelenggarakan pembelajaran praktik kejuruan terstruktur.'],
        history: 'Tenant sekolah baru pada platform sis_smk.',
        greeting: `Selamat datang di portal resmi ${name.trim()}.`,
        primaryColor: status === 'Swasta' ? '#1E3A8A' : '#0F4C3A',
        accentColor: '#B45309',
        heroImage: 'src/assets/images/hero_smk_campus_1796876936875.jpg',
        activeAcademicYear: '2026/2027',
        activeSemester: 'Ganjil',
        isSeedDemo: false,
        isActive: true,
        financeConfig: {
          enabled: status === 'Swasta',
          mode: status === 'Swasta' ? 'full' : 'off',
          enabledTypes: ['SPP', 'PKL', 'UKK'],
        },
        emptyPagesWarningThresholdDays: 30,
      },
      majors: [],
      rooms: [],
      teachers: [],
      classrooms: [],
      students: [],
      announcements: [],
      posts: [],
      downloads: [],
      ppdbWaves: [],
      ppdbApplicants: [],
      subjects: [],
      schedules: [],
      substitutes: [],
      attendance: [],
      qrScanLogs: [],
      leaveRequests: [],
      lmsMaterials: [],
      lmsAssignments: [],
      lmsSubmissions: [],
      cbtExams: [],
      cbtAttempts: [],
      grades: [],
      dudiPartners: [],
      mous: [],
      pklPlacements: [],
      pklJournals: [],
      ukkAssessments: [],
      practiceItems: [],
      jobPostings: [],
      jobApplications: [],
      tracerResponses: [],
      libraryBooks: [],
      libraryLoans: [],
      counselingRecords: [],
      achievements: [],
      letters: [],
      invoices: [],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          school_id: slug,
          actorName: 'Super Admin',
          actorRole: 'Super Admin',
          action: 'CREATE_TENANT',
          targetModule: 'Tenant & Identitas',
          detail: `Membuat tenant sekolah baru: ${name.trim()} (NPSN ${npsn}).`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    db.tenants[slug] = newTenant;
    writeDatabaseAtomic(db);
    res.status(201).json({ id: slug, data: newTenant, lastSavedAt: db.lastSavedAt });
  });

  // Download raw JSON file for backup/inspection
  app.get('/api/tenant/:schoolId/export-json', (req, res) => {
    const { schoolId } = req.params;
    const db = ensureDatabaseFile();
    const tenantData = db.tenants[schoolId];
    if (!tenantData) {
      res.status(404).json({ error: 'Tenant tidak ditemukan.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="sis_smk_${schoolId}.json"`);
    res.send(JSON.stringify(tenantData, null, 2));
  });

  // Reset database to clean seed state
  app.post('/api/reset-seed', (_req, res) => {
    const initial = createInitialDatabase();
    writeDatabaseAtomic(initial);
    res.json({ ok: true, lastSavedAt: initial.lastSavedAt });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`sis_smk server listening on http://localhost:${PORT} (DB: ${DB_FILE})`);
  });
}

startServer();
