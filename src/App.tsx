import { initMotionFx } from './utils/motionFx';
import { useCallback, useEffect, useState } from 'react';
import type {
  AppSurface,
  AttendanceRecord,
  CbtAttempt,
  CbtExam,
  CmsAnnouncement,
  CmsPost,
  CounselingRecord,
  DudiPartner,
  GradeRecord,
  JobApplication,
  JobPosting,
  LeaveRequest,
  LmsAssignment,
  LmsMaterial,
  LmsSubmission,
  PklJournal,
  PklPlacement,
  PpdbApplicant,
  PracticeUnitItem,
  RoleId,
  ScheduleSlot,
  SchoolTenant,
  SisDatabase,
  Student,
  TenantWorkspaceData,
  TracerResponse,
} from './types/sis';
import { createInitialDatabase } from './data/seedData';
import { computePredicate, ROLE_META } from './utils/sisHelpers';
import { PublicWebsite } from './components/PublicWebsite';
import { AdminDashboard } from './components/AdminDashboard';
import { StudentParentPortal } from './components/StudentParentPortal';
import { DisplayTvMode } from './components/DisplayTvMode';
import { PublicPortfolio } from './components/PublicPortfolio';

interface TenantSummary {
  id: string;
  name: string;
  status: string;
  npsn: string;
}

// Mode demo statis (mis. GitHub Pages): tanpa server Express, seluruh database
// prototipe disimpan di localStorage peramban agar perubahan tidak hilang
// saat halaman dimuat ulang. Ini BUKAN penyimpanan produksi.
const STATIC_DB_KEY = 'sis-smk-demo-db-v3';

function loadStaticDatabase(): SisDatabase {
  try {
    const raw = window.localStorage.getItem(STATIC_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SisDatabase;
      if (parsed && parsed.tenants && Object.keys(parsed.tenants).length > 0) {
        return parsed;
      }
    }
  } catch {
    // localStorage tidak tersedia / rusak: pakai seed segar.
  }
  const seed = createInitialDatabase();
  saveStaticDatabase(seed);
  return seed;
}

function saveStaticDatabase(db: SisDatabase): void {
  try {
    window.localStorage.setItem(STATIC_DB_KEY, JSON.stringify(db));
  } catch {
    // Kuota penuh / mode privat: demo tetap berjalan di memori.
  }
}

function mirrorWorkspaceToStatic(next: TenantWorkspaceData): void {
  const db = loadStaticDatabase();
  db.tenants[next.tenant.id] = next;
  db.lastSavedAt = new Date().toISOString();
  saveStaticDatabase(db);
}

function summarizeTenants(db: SisDatabase): TenantSummary[] {
  return Object.values(db.tenants).map((t) => ({
    id: t.tenant.id,
    name: t.tenant.name,
    status: t.tenant.status,
    npsn: t.tenant.npsn,
  }));
}

const SURFACE_HASH: Record<AppSurface, string> = {
  public: '#/',
  admin: '#/admin',
  portal: '#/portal',
  display: '#/display',
  portofolio: '#/portofolio',
};

function surfaceFromHash(): AppSurface {
  const h = window.location.hash.replace(/\/$/, '');
  if (h === '#/admin') return 'admin';
  if (h === '#/portal') return 'portal';
  if (h === '#/display') return 'display';
  if (h.startsWith('#/portofolio')) return 'portofolio';
  return 'public';
}

export default function App() {
  const [surface, setSurface] = useState<AppSurface>(() => surfaceFromHash());
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(
    () => window.sessionStorage.getItem('sis-smk-banner-dismissed') === '1'
  );

  // Navigasi antar-permukaan memakai hash agar bisa di-deep-link,
  // dibagikan, dan tombol Back peramban berfungsi.
  const navigateSurface = useCallback((next: AppSurface) => {
    if (window.location.hash !== SURFACE_HASH[next]) {
      window.location.hash = SURFACE_HASH[next];
    }
    setSurface(next);
  }, []);

  useEffect(() => {
    const onHashChange = () => setSurface(surfaceFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [activeRole, setActiveRole] = useState<RoleId>('kepala_sekolah');
  const [activeSchoolId, setActiveSchoolId] = useState<string>('smkn2-lutim');
  const [tenantsSummary, setTenantsSummary] = useState<TenantSummary[]>([]);
  const [workspaceData, setWorkspaceData] = useState<TenantWorkspaceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const labels: Record<AppSurface, string> = {
      public: workspaceData?.tenant.shortName ?? 'sis_smk',
      admin: 'Dasbor Sekolah',
      portal: 'Portal Siswa & Orang Tua',
      display: 'Display Jadwal',
      portofolio: 'Portofolio Siswa',
    };
    document.title = `${labels[surface]} · sis_smk`;
  }, [surface, workspaceData?.tenant.shortName]);

  // Efek web (efek-web.md): Lenis + GSAP judul per kata + kartu stagger.
  // Display TV dikecualikan agar tetap fullscreen tanpa scroll.
  useEffect(() => {
    if (surface === 'display' || loading) return;
    const t = setTimeout(() => initMotionFx(), 60);
    return () => clearTimeout(t);
  }, [surface, loading, activeRole]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const fetchTenantsAndActive = useCallback(async (targetSchoolId: string) => {
    setLoading(true);
    try {
      const [tRes, dRes] = await Promise.all([
        fetch('/api/tenants'),
        fetch(`/api/tenant/${encodeURIComponent(targetSchoolId)}/data`),
      ]);
      if (tRes.ok && dRes.ok) {
        const tJson = (await tRes.json()) as { tenants: TenantSummary[] };
        const dJson = (await dRes.json()) as { data: TenantWorkspaceData };
        setTenantsSummary(tJson.tenants);
        setWorkspaceData(dJson.data);
      } else {
        throw new Error('Backend tidak merespons');
      }
    } catch {
      // Tanpa API (demo statis): pakai database localStorage persisten.
      const fallback = loadStaticDatabase();
      const firstKey = Object.keys(fallback.tenants)[0];
      const chosen = fallback.tenants[targetSchoolId] ?? fallback.tenants[firstKey];
      setTenantsSummary(summarizeTenants(fallback));
      setWorkspaceData(chosen);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTenantsAndActive(activeSchoolId);
  }, [activeSchoolId, fetchTenantsAndActive]);

  // Persist every tenant change atomically to local JSON file (data/sis_smk_db.json)
  const mutateWorkspace = useCallback(
    (
      updater: (prev: TenantWorkspaceData) => TenantWorkspaceData,
      auditEntry?: { action: string; targetModule: string; detail: string }
    ) => {
      setWorkspaceData((prev) => {
        if (!prev) return prev;
        let next = updater(prev);
        if (auditEntry) {
          next = {
            ...next,
            auditLogs: [
              {
                id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                school_id: prev.tenant.id,
                actorName: ROLE_META[activeRole].label,
                actorRole: ROLE_META[activeRole].label,
                action: auditEntry.action,
                targetModule: auditEntry.targetModule,
                detail: auditEntry.detail,
                timestamp: new Date().toISOString(),
              },
              ...next.auditLogs,
            ],
          };
        }

        // Cerminkan ke localStorage agar mode demo statis tetap persisten,
        // lalu simpan ke server bila API tersedia.
        mirrorWorkspaceToStatic(next);
        fetch(`/api/tenant/${encodeURIComponent(next.tenant.id)}/data`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        }).catch(() => {
          // Mode statis: salinan localStorage di atas sudah cukup.
        });

        return next;
      });
    },
    [activeRole]
  );

  const handleCreateTenant = async (payload: {
    name: string;
    npsn: string;
    status: 'Negeri' | 'Swasta';
    regency: string;
    headmaster: string;
  }) => {
    try {
      const res = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('API tidak tersedia');
      const json = (await res.json()) as { id: string };
      setActiveSchoolId(json.id);
      showToast(`Tenant sekolah baru "${payload.name}" berhasil dibuat & disimpan ke file lokal.`);
    } catch {
      // Mode demo statis: buat tenant kosong di localStorage.
      const db = loadStaticDatabase();
      const slug = `smk-${payload.npsn}-${Date.now().toString().slice(-4)}`;
      const empty: TenantWorkspaceData = {
        tenant: {
          id: slug,
          name: payload.name.trim(),
          shortName: payload.name.trim(),
          npsn: payload.npsn,
          status: payload.status,
          jenjang: 'SMK',
          address: 'Alamat belum dilengkapi',
          district: '-',
          regency: payload.regency?.trim() || 'Kabupaten/Kota',
          province: 'Indonesia',
          phone: '',
          email: '',
          website: '',
          headmaster: payload.headmaster?.trim() || 'Kepala Sekolah',
          vision: 'Menghasilkan lulusan SMK yang kompeten, berkarakter, dan siap kerja.',
          mission: ['Menyelenggarakan pembelajaran praktik kejuruan terstruktur.'],
          history: 'Tenant sekolah baru pada platform sis_smk.',
          greeting: `Selamat datang di portal resmi ${payload.name.trim()}.`,
          primaryColor: payload.status === 'Swasta' ? '#1E3A8A' : '#0F4C3A',
          accentColor: '#B45309',
          heroImage: 'src/assets/images/hero_smk_campus_1796876936875.jpg',
          activeAcademicYear: '2026/2027',
          activeSemester: 'Ganjil',
          isSeedDemo: false,
          isActive: true,
          financeConfig: {
            enabled: payload.status === 'Swasta',
            mode: payload.status === 'Swasta' ? 'full' : 'off',
            enabledTypes: ['SPP', 'PKL', 'UKK'],
          },
          emptyPagesWarningThresholdDays: 30,
        },
        majors: [], rooms: [], teachers: [], classrooms: [], students: [],
        announcements: [], posts: [], downloads: [], ppdbWaves: [],
        ppdbApplicants: [], subjects: [], schedules: [], substitutes: [],
        attendance: [], qrScanLogs: [], leaveRequests: [], lmsMaterials: [],
        lmsAssignments: [], lmsSubmissions: [], cbtExams: [], cbtAttempts: [],
        grades: [], dudiPartners: [], mous: [], pklPlacements: [],
        pklJournals: [], ukkAssessments: [], practiceItems: [],
        jobPostings: [], jobApplications: [], tracerResponses: [],
        libraryBooks: [], libraryLoans: [], counselingRecords: [],
        achievements: [], letters: [], invoices: [],
        auditLogs: [{
          id: `aud-${Date.now()}`,
          school_id: slug,
          actorName: 'Super Admin',
          actorRole: 'Super Admin',
          action: 'CREATE_TENANT',
          targetModule: 'Tenant & Identitas',
          detail: `Membuat tenant sekolah baru: ${payload.name.trim()} (NPSN ${payload.npsn}).`,
          timestamp: new Date().toISOString(),
        }],
      };
      db.tenants[slug] = empty;
      saveStaticDatabase(db);
      setTenantsSummary(summarizeTenants(db));
      setActiveSchoolId(slug);
      showToast(`Tenant sekolah baru "${payload.name}" dibuat di penyimpanan demo peramban.`);
    }
  };

  const handleResetSeedDb = async () => {
    // Reset salinan demo peramban dan (bila ada) database server lokal.
    saveStaticDatabase(createInitialDatabase());
    try {
      await fetch('/api/reset-seed', { method: 'POST' });
    } catch {
      // Mode statis: reset localStorage di atas sudah cukup.
    }
    setActiveSchoolId('smkn2-lutim');
    await fetchTenantsAndActive('smkn2-lutim');
    showToast('Data prototipe dikembalikan ke seed awal.');
  };

  // Public & Portal handlers
  const handleSubmitPpdb = (
    applicant: Omit<
      PpdbApplicant,
      | 'id'
      | 'school_id'
      | 'regNumber'
      | 'docStatus'
      | 'docNote'
      | 'selectionStatus'
      | 'createdAt'
    >
  ): PpdbApplicant => {
    const schoolId = workspaceData?.tenant.id ?? activeSchoolId;
    const seqNum = String((workspaceData?.ppdbApplicants.length ?? 0) + 1).padStart(4, '0');
    const created: PpdbApplicant = {
      ...applicant,
      id: `ppdb-${Date.now()}`,
      school_id: schoolId,
      regNumber: `PPDB-2026-${seqNum}`,
      docStatus: 'menunggu',
      docNote: 'Menunggu verifikasi panitia/TU.',
      selectionStatus: 'proses',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    mutateWorkspace(
      (prev) => ({
        ...prev,
        ppdbApplicants: [created, ...prev.ppdbApplicants],
      }),
      {
        action: 'PPDB_REGISTER',
        targetModule: 'PPDB / SPMB',
        detail: `Pendaftar baru ${created.name} (${created.regNumber}).`,
      }
    );
    showToast(`Pendaftaran PPDB ${created.regNumber} tersimpan ke file lokal.`);
    return created;
  };

  const handleSubmitJobApplication = (
    app: Omit<JobApplication, 'id' | 'school_id' | 'status' | 'appliedAt'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      jobApplications: [
        {
          ...app,
          id: `app-${Date.now()}`,
          school_id: prev.tenant.id,
          status: 'terkirim',
          appliedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev.jobApplications,
      ],
    }));
    showToast('Lamaran BKK berhasil dikirim.');
  };

  const handleAddJobPosting = (job: Omit<JobPosting, 'id' | 'school_id'>) => {
    mutateWorkspace((prev) => ({
      ...prev,
      jobPostings: [
        { ...job, id: `job-${Date.now()}`, school_id: prev.tenant.id },
        ...prev.jobPostings,
      ],
    }));
    showToast('Lowongan BKK diterbitkan ke papan lowongan publik.');
  };

  const handleUpdateJobApplicationStatus = (
    applicationId: string,
    status: JobApplication['status']
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      jobApplications: prev.jobApplications.map((a) =>
        a.id === applicationId ? { ...a, status } : a
      ),
    }));
    showToast('Status lamaran alumni diperbarui.');
  };

  const handleSubmitTracer = (
    resp: Omit<TracerResponse, 'id' | 'school_id' | 'submittedAt'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      tracerResponses: [
        {
          ...resp,
          id: `trc-${Date.now()}`,
          school_id: prev.tenant.id,
          submittedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev.tracerResponses,
      ],
    }));
    showToast('Data alumni tersimpan oleh staf/admin.');
  };

  const handleUpdateTracer = (
    tracerId: string,
    resp: Omit<TracerResponse, 'id' | 'school_id' | 'submittedAt'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      tracerResponses: prev.tracerResponses.map((t) =>
        t.id === tracerId ? { ...t, ...resp } : t
      ),
    }));
    showToast('Data alumni diperbarui.');
  };

  const handleDeleteTracer = (tracerId: string) => {
    mutateWorkspace((prev) => ({
      ...prev,
      tracerResponses: prev.tracerResponses.filter((t) => t.id !== tracerId),
    }));
    showToast('Data alumni dihapus.');
  };

  const handleSubmitLeaveRequest = (
    req: Omit<LeaveRequest, 'id' | 'school_id' | 'status'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      leaveRequests: [
        {
          ...req,
          id: `lvr-${Date.now()}`,
          school_id: prev.tenant.id,
          status: 'menunggu',
        },
        ...prev.leaveRequests,
      ],
    }));
    showToast('Pengajuan izin orang tua dikirim ke Wali Kelas.');
  };

  const handleSubmitLmsTask = (
    sub: Omit<LmsSubmission, 'id' | 'school_id' | 'submittedAt' | 'syncedToGrade'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      lmsSubmissions: [
        {
          ...sub,
          id: `lms-s-${Date.now()}`,
          school_id: prev.tenant.id,
          submittedAt: new Date().toISOString().slice(0, 10),
          syncedToGrade: false,
        },
        ...prev.lmsSubmissions,
      ],
    }));
    showToast('Tugas LMS berhasil dikumpulkan.');
  };

  const handleSubmitCbtAttempt = (
    attempt: Omit<CbtAttempt, 'id' | 'school_id' | 'submittedAt' | 'pulledToGradeBook'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      cbtAttempts: [
        {
          ...attempt,
          id: `cbta-${Date.now()}`,
          school_id: prev.tenant.id,
          submittedAt: new Date().toISOString(),
          pulledToGradeBook: false,
        },
        ...prev.cbtAttempts,
      ],
    }));
    showToast(`Ujian CBT selesai dengan skor ${attempt.score}.`);
  };

  const handleSubmitPklJournal = (
    journal: Omit<PklJournal, 'id' | 'school_id' | 'mentorValidated'>
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      pklJournals: [
        {
          ...journal,
          id: `jrn-${Date.now()}`,
          school_id: prev.tenant.id,
          mentorValidated: false,
        },
        ...prev.pklJournals,
      ],
    }));
    showToast('Jurnal PKL harian tersimpan.');
  };

  if (loading || !workspaceData) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-sm text-slate-700">
          Memuat data tenant sekolah dari penyimpanan lokal...
        </div>
      </div>
    );
  }

  return (
    <>
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-700 max-w-sm no-print">
          {toastMessage}
        </div>
      )}

      {!bannerDismissed && surface !== 'display' && surface !== 'portofolio' && (
        <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 bg-amber-100/95 text-amber-900 text-[11px] font-medium pl-3 pr-1.5 py-1.5 rounded-full border border-amber-300 shadow-sm no-print max-w-[calc(100vw-1.5rem)]">
          <span className="truncate">Mode Prototipe · data contoh · tersimpan lokal</span>
          <button
            type="button"
            aria-label="Tutup pemberitahuan prototipe"
            onClick={() => {
              window.sessionStorage.setItem('sis-smk-banner-dismissed', '1');
              setBannerDismissed(true);
            }}
            className="shrink-0 w-5 h-5 inline-flex items-center justify-center rounded-full hover:bg-amber-200 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {surface === 'public' && (
        <PublicWebsite
          data={workspaceData}
          onNavigateSurface={navigateSurface}
          onSubmitPpdb={handleSubmitPpdb}
          onSubmitJobApplication={handleSubmitJobApplication}
          onSubmitTracer={handleSubmitTracer}
        />
      )}

      {surface === 'portofolio' && (
        <PublicPortfolio
          data={workspaceData}
          nis={decodeURIComponent(window.location.hash.replace('#/portofolio/', '').replace('#/portofolio', ''))}
        />
      )}

      {surface === 'display' && (
        <DisplayTvMode data={workspaceData} onNavigateSurface={navigateSurface} />
      )}

      {surface === 'portal' && (
        <StudentParentPortal
          data={workspaceData}
          onNavigateSurface={navigateSurface}
          onSubmitLeaveRequest={handleSubmitLeaveRequest}
          onSubmitLmsTask={handleSubmitLmsTask}
          onSubmitCbtAttempt={handleSubmitCbtAttempt}
          onSubmitPklJournal={handleSubmitPklJournal}
        />
      )}

      {surface === 'admin' && (
        <AdminDashboard
          data={workspaceData}
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          allTenantsSummary={tenantsSummary}
          onSwitchTenant={(id) => {
            setActiveSchoolId(id);
            showToast('Berhasil berpindah tenant sekolah terisolasi.');
          }}
          onCreateTenant={handleCreateTenant}
          onNavigateSurface={navigateSurface}
          onResetSeedDb={handleResetSeedDb}
          actions={{
            onAddMaterial: (mat) => {
              mutateWorkspace((prev) => ({
                ...prev,
                lmsMaterials: [
                  {
                    ...mat,
                    id: `lms-m-${Date.now()}`,
                    school_id: prev.tenant.id,
                    createdAt: new Date().toISOString().slice(0, 10),
                  },
                  ...prev.lmsMaterials,
                ],
              }));
              showToast('Materi LMS diterbitkan.');
            },
            onAddAssignment: (task) => {
              mutateWorkspace((prev) => ({
                ...prev,
                lmsAssignments: [
                  { ...task, id: `lms-a-${Date.now()}`, school_id: prev.tenant.id },
                  ...prev.lmsAssignments,
                ],
              }));
              showToast('Penugasan LMS dibuat.');
            },
            onGradeSubmission: (submissionId, score, feedback, syncToGrade) => {
              mutateWorkspace(
                (prev) => {
                  const sub = prev.lmsSubmissions.find((s) => s.id === submissionId);
                  const task = prev.lmsAssignments.find((a) => a.id === sub?.assignmentId);
                  let updatedGrades = prev.grades;
                  if (syncToGrade && sub && task) {
                    const idx = updatedGrades.findIndex(
                      (g) => g.studentId === sub.studentId && g.subjectId === task.subjectId
                    );
                    if (idx >= 0) {
                      const g = updatedGrades[idx];
                      const finalScore = Number(
                        (
                          g.formative * 0.15 +
                          g.summative * 0.2 +
                          score * 0.15 +
                          g.practice * 0.25 +
                          g.project * 0.1 +
                          g.exam * 0.15
                        ).toFixed(1)
                      );
                      updatedGrades = updatedGrades.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              taskLms: score,
                              finalScore,
                              predicate: computePredicate(finalScore),
                            }
                          : item
                      );
                    } else {
                      updatedGrades = [
                        ...updatedGrades,
                        {
                          id: `grd-${Date.now()}`,
                          school_id: prev.tenant.id,
                          studentId: sub.studentId,
                          subjectId: task.subjectId,
                          semester: prev.tenant.activeSemester,
                          formative: score,
                          summative: score,
                          taskLms: score,
                          practice: score,
                          project: score,
                          exam: score,
                          finalScore: score,
                          predicate: computePredicate(score),
                          description: 'Sinkronisasi nilai dari tugas LMS.',
                          locked: false,
                        },
                      ];
                    }
                  }
                  return {
                    ...prev,
                    lmsSubmissions: prev.lmsSubmissions.map((s) =>
                      s.id === submissionId
                        ? { ...s, score, feedback, syncedToGrade: syncToGrade }
                        : s
                    ),
                    grades: updatedGrades,
                  };
                },
                {
                  action: 'GRADE_LMS_SYNC',
                  targetModule: 'LMS & Penilaian',
                  detail: `Memberi nilai ${score} dan menyinkronkan ke buku nilai.`,
                }
              );
              showToast('Nilai tugas disimpan & disinkronkan ke Modul H.');
            },
            onAddCbtExam: (exam) => {
              mutateWorkspace((prev) => ({
                ...prev,
                cbtExams: [
                  { ...exam, id: `cbt-${Date.now()}`, school_id: prev.tenant.id },
                  ...prev.cbtExams,
                ],
              }));
              showToast('Paket ujian CBT diaktifkan.');
            },
            onPullCbtToGrade: (attemptId) => {
              mutateWorkspace(
                (prev) => {
                  const att = prev.cbtAttempts.find((a) => a.id === attemptId);
                  const exam = prev.cbtExams.find((e) => e.id === att?.examId);
                  let updatedGrades = prev.grades;
                  if (att && exam) {
                    const idx = updatedGrades.findIndex(
                      (g) => g.studentId === att.studentId && g.subjectId === exam.subjectId
                    );
                    if (idx >= 0) {
                      const g = updatedGrades[idx];
                      const finalScore = Number(
                        (
                          g.formative * 0.15 +
                          g.summative * 0.2 +
                          g.taskLms * 0.15 +
                          g.practice * 0.25 +
                          g.project * 0.1 +
                          att.score * 0.15
                        ).toFixed(1)
                      );
                      updatedGrades = updatedGrades.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              exam: att.score,
                              finalScore,
                              predicate: computePredicate(finalScore),
                            }
                          : item
                      );
                    } else {
                      updatedGrades = [
                        ...updatedGrades,
                        {
                          id: `grd-${Date.now()}`,
                          school_id: prev.tenant.id,
                          studentId: att.studentId,
                          subjectId: exam.subjectId,
                          semester: prev.tenant.activeSemester,
                          formative: att.score,
                          summative: att.score,
                          taskLms: att.score,
                          practice: att.score,
                          project: att.score,
                          exam: att.score,
                          finalScore: att.score,
                          predicate: computePredicate(att.score),
                          description: 'Hasil ujian CBT objektif.',
                          locked: false,
                        },
                      ];
                    }
                  }
                  return {
                    ...prev,
                    cbtAttempts: prev.cbtAttempts.map((a) =>
                      a.id === attemptId ? { ...a, pulledToGradeBook: true } : a
                    ),
                    grades: updatedGrades,
                  };
                },
                {
                  action: 'PULL_CBT_SCORE',
                  targetModule: 'LMS / CBT',
                  detail: 'Menarik skor CBT ke komponen nilai ujian Modul H.',
                }
              );
              showToast('Skor CBT berhasil ditarik ke Buku Nilai.');
            },
            onRecordAttendance: (rec, viaQrToken) => {
              mutateWorkspace((prev) => {
                const existingIdx = prev.attendance.findIndex(
                  (a) =>
                    a.studentId === rec.studentId &&
                    a.date === rec.date &&
                    a.subjectId === rec.subjectId
                );
                const newRec: AttendanceRecord = {
                  ...rec,
                  id: `att-${Date.now()}`,
                  school_id: prev.tenant.id,
                  timestamp: new Date().toISOString(),
                };
                const nextAtt =
                  existingIdx >= 0
                    ? prev.attendance.map((a, i) => (i === existingIdx ? newRec : a))
                    : [newRec, ...prev.attendance];

                const stu = prev.students.find((s) => s.id === rec.studentId);
                const subj = prev.subjects.find((s) => s.id === rec.subjectId);
                const nextQrLogs = viaQrToken
                  ? [
                      {
                        id: `qrl-${Date.now()}`,
                        school_id: prev.tenant.id,
                        studentId: rec.studentId,
                        studentName: stu?.name ?? '-',
                        qrToken: viaQrToken,
                        sessionLabel: subj?.name ?? 'Sesi Pembelajaran',
                        scannedBy: rec.scannedBy,
                        timestamp: new Date().toISOString(),
                      },
                      ...prev.qrScanLogs,
                    ]
                  : prev.qrScanLogs;

                return { ...prev, attendance: nextAtt, qrScanLogs: nextQrLogs };
              });
            },
            onRegenerateQrToken: (studentId) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  students: prev.students.map((s) =>
                    s.id === studentId
                      ? {
                          ...s,
                          qrActive: true,
                          qrToken: `${prev.tenant.npsn}-R${Date.now().toString().slice(-4)}`,
                        }
                      : s
                  ),
                }),
                {
                  action: 'RESET_QR_TOKEN',
                  targetModule: 'Presensi QR',
                  detail: `Menonaktifkan token QR lama & menerbitkan token baru untuk siswa ${studentId}.`,
                }
              );
              showToast('Token QR lama dinonaktifkan dan token baru diterbitkan.');
            },
            onVerifyLeaveRequest: (leaveId, decision) => {
              mutateWorkspace((prev) => {
                const lv = prev.leaveRequests.find((l) => l.id === leaveId);
                let nextAtt = prev.attendance;
                if (lv && decision === 'disetujui') {
                  const stu = prev.students.find((s) => s.id === lv.studentId);
                  nextAtt = [
                    {
                      id: `att-lv-${Date.now()}`,
                      school_id: prev.tenant.id,
                      date: lv.date,
                      classroomId: stu?.classroomId ?? '',
                      subjectId: prev.subjects[0]?.id ?? '',
                      studentId: lv.studentId,
                      status: lv.type === 'Sakit' ? 'S' : 'I',
                      method: 'izin_ortu',
                      scannedBy: 'Wali Kelas',
                      note: `Izin disetujui: ${lv.reason}`,
                      timestamp: new Date().toISOString(),
                    },
                    ...prev.attendance,
                  ];
                }
                return {
                  ...prev,
                  leaveRequests: prev.leaveRequests.map((l) =>
                    l.id === leaveId
                      ? { ...l, status: decision, verifiedBy: 'Wali Kelas' }
                      : l
                  ),
                  attendance: nextAtt,
                };
              });
              showToast(`Pengajuan izin ${decision}.`);
            },
            onAddScheduleSlot: (slot) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  schedules: [
                    ...prev.schedules,
                    { ...slot, id: `sch-${Date.now()}`, school_id: prev.tenant.id },
                  ],
                }),
                {
                  action: 'PUBLISH_SCHEDULE_SLOT',
                  targetModule: 'Jadwal Pelajaran',
                  detail: `Menerbitkan jadwal ${slot.day} jam ke-${slot.periodNumber}.`,
                }
              );
              showToast('Jadwal bebas bentrok berhasil diterbitkan ke Display TV & Portal.');
            },
            onDeleteScheduleSlot: (slotId) => {
              mutateWorkspace((prev) => ({
                ...prev,
                schedules: prev.schedules.filter((s) => s.id !== slotId),
              }));
              showToast('Slot jadwal dihapus.');
            },
            onUpsertGrade: (grade) => {
              mutateWorkspace(
                (prev) => {
                  const idx = prev.grades.findIndex(
                    (g) =>
                      g.studentId === grade.studentId && g.subjectId === grade.subjectId
                  );
                  const nextGrades =
                    idx >= 0
                      ? prev.grades.map((g, i) =>
                          i === idx ? { ...g, ...grade } : g
                        )
                      : [
                          ...prev.grades,
                          { ...grade, id: `grd-${Date.now()}`, school_id: prev.tenant.id },
                        ];
                  return { ...prev, grades: nextGrades };
                },
                {
                  action: 'SAVE_GRADE',
                  targetModule: 'Penilaian & Rapor',
                  detail: `Menyimpan nilai akhir ${grade.finalScore} (${grade.predicate}).`,
                }
              );
              showToast('Nilai berhasil disimpan.');
            },
            onToggleLockGrade: (gradeId) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  grades: prev.grades.map((g) =>
                    g.id === gradeId ? { ...g, locked: !g.locked } : g
                  ),
                }),
                {
                  action: 'TOGGLE_LOCK_GRADE',
                  targetModule: 'Penilaian & Rapor',
                  detail: `Mengubah status kunci nilai ${gradeId}.`,
                }
              );
            },
            onAddDudi: (dudi) => {
              mutateWorkspace((prev) => ({
                ...prev,
                dudiPartners: [
                  { ...dudi, id: `dudi-${Date.now()}`, school_id: prev.tenant.id },
                  ...prev.dudiPartners,
                ],
              }));
              showToast('Mitra DUDI ditambahkan.');
            },
            onAddPklPlacement: (pkl) => {
              mutateWorkspace((prev) => ({
                ...prev,
                pklPlacements: [
                  { ...pkl, id: `pkl-${Date.now()}`, school_id: prev.tenant.id },
                  ...prev.pklPlacements,
                ],
              }));
              showToast('Penempatan peserta PKL disimpan.');
            },
            onValidateJournal: (journalId) => {
              mutateWorkspace((prev) => ({
                ...prev,
                pklJournals: prev.pklJournals.map((j) =>
                  j.id === journalId ? { ...j, mentorValidated: true } : j
                ),
              }));
              showToast('Jurnal PKL divalidasi oleh Mentor DUDI.');
            },
            onSavePklGrades: (placementId, mentorScore, schoolScore) => {
              const finalScore = Number((mentorScore * 0.6 + schoolScore * 0.4).toFixed(1));
              const certNo = `PKL/${workspaceData.tenant.npsn}/${Date.now().toString().slice(-5)}`;
              mutateWorkspace((prev) => ({
                ...prev,
                pklPlacements: prev.pklPlacements.map((p) =>
                  p.id === placementId
                    ? { ...p, mentorScore, schoolScore, finalScore, certificateNo: certNo }
                    : p
                ),
              }));
              showToast(`Nilai PKL ${finalScore} & Sertifikat ${certNo} diterbitkan.`);
            },
            onUpdatePracticeStock: (itemId, delta, borrowedBy) => {
              mutateWorkspace((prev) => ({
                ...prev,
                practiceItems: prev.practiceItems.map((it) => {
                  if (it.id !== itemId) return it;
                  return {
                    ...it,
                    qty: Math.max(0, it.qty + delta),
                    borrowedBy: borrowedBy !== undefined ? borrowedBy || undefined : it.borrowedBy,
                  };
                }),
              }));
              showToast('Data inventaris unit praktik diperbarui.');
            },
            onAddPracticeItem: (item) => {
              mutateWorkspace((prev) => ({
                ...prev,
                practiceItems: [
                  { ...item, id: `inv-${Date.now()}`, school_id: prev.tenant.id },
                  ...prev.practiceItems,
                ],
              }));
              showToast('Alat/bahan unit praktik ditambahkan.');
            },
            onUpdateTenantProfile: (patch) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  tenant: { ...prev.tenant, ...patch },
                }),
                {
                  action: 'UPDATE_TENANT_PROFILE',
                  targetModule: 'Identitas & Pengaturan',
                  detail: 'Memperbarui profil resmi atau konfigurasi modul sekolah.',
                }
              );
              showToast('Profil sekolah tersimpan ke file lokal.');
            },
            onAddAnnouncement: (ann) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  announcements: [
                    {
                      ...ann,
                      id: `ann-${Date.now()}`,
                      school_id: prev.tenant.id,
                      createdAt: new Date().toISOString().slice(0, 10),
                    },
                    ...prev.announcements,
                  ],
                }),
                {
                  action: 'PUBLISH_ANNOUNCEMENT',
                  targetModule: 'Website CMS',
                  detail: `Menerbitkan pengumuman "${ann.title}" (berlaku s.d. ${ann.endDate}).`,
                }
              );
              showToast('Pengumuman berjangka waktu diterbitkan.');
            },
            onAddPost: (post) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  posts: [
                    { ...post, id: `post-${Date.now()}`, school_id: prev.tenant.id },
                    ...prev.posts,
                  ],
                }),
                {
                  action: 'PUBLISH_POST',
                  targetModule: 'Website CMS',
                  detail: `Menerbitkan berita "${post.title}".`,
                }
              );
              showToast('Berita diterbitkan ke website publik.');
            },
            onVerifyPpdb: (applicantId, docStatus, selectionStatus) => {
              mutateWorkspace((prev) => ({
                ...prev,
                ppdbApplicants: prev.ppdbApplicants.map((a) =>
                  a.id === applicantId ? { ...a, docStatus, selectionStatus } : a
                ),
              }));
              showToast('Status verifikasi PPDB diperbarui.');
            },
            onConvertPpdbToStudent: (applicantId) => {
              mutateWorkspace(
                (prev) => {
                  const app = prev.ppdbApplicants.find((a) => a.id === applicantId);
                  if (!app || app.selectionStatus === 'daftar_ulang') return prev;
                  const cls =
                    prev.classrooms.find(
                      (c) => c.majorId === app.majorId && c.gradeLevel === 10
                    ) ?? prev.classrooms[0];
                  const nis = `26${String(prev.students.length + 101).padStart(4, '0')}`;
                  const newStu: Student = {
                    id: `stu-${Date.now()}`,
                    school_id: prev.tenant.id,
                    nis,
                    nisn: app.nisn,
                    name: app.name,
                    gender: app.gender,
                    majorId: app.majorId,
                    classroomId: cls?.id ?? '',
                    enrollmentHistory: [
                      {
                        academicYear: prev.tenant.activeAcademicYear,
                        classroomName: cls?.name ?? 'X',
                        status: 'Aktif (Dari PPDB)',
                      },
                    ],
                    guardianName: app.guardianName,
                    guardianPhone: app.guardianPhone,
                    address: app.address,
                    status: 'aktif',
                    qrToken: `${prev.tenant.npsn}-${nis}`,
                    qrActive: true,
                    isDummySeed: false,
                  };
                  return {
                    ...prev,
                    students: [newStu, ...prev.students],
                    ppdbApplicants: prev.ppdbApplicants.map((a) =>
                      a.id === applicantId
                        ? { ...a, selectionStatus: 'daftar_ulang', convertedStudentId: newStu.id }
                        : a
                    ),
                  };
                },
                {
                  action: 'PPDB_ENROLL_STUDENT',
                  targetModule: 'PPDB & Master Siswa',
                  detail: `Mengonversi pendaftar PPDB ${applicantId} menjadi siswa aktif.`,
                }
              );
              showToast('Pendaftar PPDB resmi menjadi Siswa Aktif dengan Kartu QR.');
            },
            onImportStudentsBatch: (rows, overwriteExisting) => {
              mutateWorkspace(
                (prev) => {
                  const updated = [...prev.students];
                  rows.forEach((row) => {
                    const idx = updated.findIndex(
                      (s) => s.nis === row.nis || s.nisn === row.nisn
                    );
                    if (idx >= 0 && overwriteExisting) {
                      updated[idx] = { ...updated[idx], ...row };
                    } else if (idx < 0) {
                      updated.unshift({
                        ...row,
                        id: `stu-imp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                        school_id: prev.tenant.id,
                      });
                    }
                  });
                  return { ...prev, students: updated };
                },
                {
                  action: 'CSV_IMPORT_STUDENTS',
                  targetModule: 'Impor/Ekspor',
                  detail: `Mengimpor ${rows.length} data siswa tervalidasi.`,
                }
              );
              showToast('Impor data siswa selesai disimpan.');
            },
            onAddCounseling: (rec) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  counselingRecords: [
                    {
                      ...rec,
                      id: `bk-${Date.now()}`,
                      school_id: prev.tenant.id,
                      isConfidential: true,
                    },
                    ...prev.counselingRecords,
                  ],
                }),
                {
                  action: 'CREATE_CONFIDENTIAL_BK',
                  targetModule: 'BK Rahasia',
                  detail: `Menambahkan catatan konseling rahasia untuk siswa ${rec.studentId}.`,
                }
              );
              showToast('Catatan BK rahasia disimpan & dicatat di Audit Log.');
            },
            onLogSensitiveView: (module, detail) => {
              mutateWorkspace((prev) => prev, {
                action: 'VIEW_SENSITIVE_RECORD',
                targetModule: module,
                detail,
              });
            },
            onRecordPayment: (invoiceId, method) => {
              mutateWorkspace(
                (prev) => ({
                  ...prev,
                  invoices: prev.invoices.map((inv) =>
                    inv.id === invoiceId
                      ? {
                          ...inv,
                          paidAmount: inv.amount,
                          status: 'lunas',
                          paidAt: new Date().toISOString().slice(0, 10),
                          paymentMethod: method,
                          receiptNo: `KWT/${Date.now().toString().slice(-6)}`,
                        }
                      : inv
                  ),
                }),
                {
                  action: 'RECORD_PAYMENT',
                  targetModule: 'Keuangan Sekolah',
                  detail: `Mencatat pembayaran lunas untuk tagihan ${invoiceId} (${method}).`,
                }
              );
              showToast('Pembayaran dicatat & kuitansi diterbitkan.');
            },
            onAddJobPosting: handleAddJobPosting,
            onUpdateJobApplicationStatus: handleUpdateJobApplicationStatus,
            onAddTracerRecord: handleSubmitTracer,
            onDeleteTracerRecord: handleDeleteTracer,
            onUpdateTracerRecord: handleUpdateTracer,
          }}
        />
      )}
    </>
  );
}
