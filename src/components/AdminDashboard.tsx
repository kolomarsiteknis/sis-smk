import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Bell,
  Menu,
  Monitor,
  Search,
  QrCode,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AppSurface,
  AttendanceRecord,
  CbtExam,
  CmsAnnouncement,
  CmsPost,
  CounselingRecord,
  DudiPartner,
  GradeRecord,
  LmsAssignment,
  LmsMaterial,
  PklPlacement,
  PracticeUnitItem,
  RoleId,
  ScheduleSlot,
  SchoolTenant,
  Student,
  TenantWorkspaceData,
} from '../types/sis';
import {
  ROLE_META,
  detectScheduleConflicts,
  getCmsCompletenessIssues,
  validateTenantProfile,
} from '../utils/sisHelpers';
import { LmsCbtPanel } from './admin/LmsCbtPanel';
import { AttendanceQrPanel } from './admin/AttendanceQrPanel';
import { ScheduleCurriculumPanel } from './admin/ScheduleCurriculumPanel';
import { GradingRaporPanel } from './admin/GradingRaporPanel';
import { SmkExcellencePanel } from './admin/SmkExcellencePanel';
import { MasterPpdbCmsPanel } from './admin/MasterPpdbCmsPanel';

export type AdminModuleId =
  | 'ringkasan'
  | 'lms_cbt'
  | 'presensi_qr'
  | 'jadwal_kurikulum'
  | 'penilaian_rapor'
  | 'keunggulan_smk'
  | 'master_ppdb'
  | 'cms_profil'
  | 'perpus_bk_surat'
  | 'keuangan'
  | 'tenant_audit';

interface AdminDashboardProps {
  data: TenantWorkspaceData;
  activeRole: RoleId;
  onChangeRole: (role: RoleId) => void;
  allTenantsSummary: { id: string; name: string; status: string; npsn: string }[];
  onSwitchTenant: (schoolId: string) => void;
  onCreateTenant: (payload: {
    name: string;
    npsn: string;
    status: 'Negeri' | 'Swasta';
    regency: string;
    headmaster: string;
  }) => Promise<void>;
  onNavigateSurface: (surface: AppSurface) => void;
  onResetSeedDb: () => Promise<void>;
  actions: {
    onAddMaterial: (mat: Omit<LmsMaterial, 'id' | 'school_id' | 'createdAt'>) => void;
    onAddAssignment: (task: Omit<LmsAssignment, 'id' | 'school_id'>) => void;
    onGradeSubmission: (submissionId: string, score: number, feedback: string, syncToGrade: boolean) => void;
    onAddCbtExam: (exam: Omit<CbtExam, 'id' | 'school_id'>) => void;
    onPullCbtToGrade: (attemptId: string) => void;
    onRecordAttendance: (
      rec: Omit<AttendanceRecord, 'id' | 'school_id' | 'timestamp'>,
      viaQrToken?: string
    ) => void;
    onRegenerateQrToken: (studentId: string) => void;
    onVerifyLeaveRequest: (leaveId: string, decision: 'disetujui' | 'ditolak') => void;
    onAddScheduleSlot: (slot: Omit<ScheduleSlot, 'id' | 'school_id'>) => void;
    onDeleteScheduleSlot: (slotId: string) => void;
    onUpsertGrade: (grade: Omit<GradeRecord, 'id' | 'school_id'>) => void;
    onToggleLockGrade: (gradeId: string) => void;
    onAddDudi: (dudi: Omit<DudiPartner, 'id' | 'school_id'>) => void;
    onAddPklPlacement: (pkl: Omit<PklPlacement, 'id' | 'school_id'>) => void;
    onValidateJournal: (journalId: string) => void;
    onSavePklGrades: (placementId: string, mentorScore: number, schoolScore: number) => void;
    onUpdatePracticeStock: (itemId: string, delta: number, borrowedBy?: string) => void;
    onAddPracticeItem: (item: Omit<PracticeUnitItem, 'id' | 'school_id'>) => void;
    onUpdateTenantProfile: (patch: Partial<SchoolTenant>) => void;
    onAddAnnouncement: (ann: Omit<CmsAnnouncement, 'id' | 'school_id' | 'createdAt'>) => void;
    onAddPost: (post: Omit<CmsPost, 'id' | 'school_id'>) => void;
    onVerifyPpdb: (
      applicantId: string,
      docStatus: 'terverifikasi' | 'kurang_berkas',
      selectionStatus: 'diterima' | 'cadangan' | 'ditolak'
    ) => void;
    onConvertPpdbToStudent: (applicantId: string) => void;
    onImportStudentsBatch: (rows: Omit<Student, 'id' | 'school_id'>[], overwriteExisting: boolean) => void;
    onAddCounseling: (rec: Omit<CounselingRecord, 'id' | 'school_id' | 'isConfidential'>) => void;
    onLogSensitiveView: (module: string, detail: string) => void;
    onRecordPayment: (invoiceId: string, method: 'Tunai' | 'Transfer' | 'QRIS') => void;
    onAddJobPosting: (job: Omit<import('../types/sis').JobPosting, 'id' | 'school_id'>) => void;
    onUpdateJobApplicationStatus: (applicationId: string, status: import('../types/sis').JobApplication['status']) => void;
    onAddTracerRecord: (resp: Omit<import('../types/sis').TracerResponse, 'id' | 'school_id' | 'submittedAt'>) => void;
    onDeleteTracerRecord: (tracerId: string) => void;
    onUpdateTracerRecord: (tracerId: string, resp: Omit<import('../types/sis').TracerResponse, 'id' | 'school_id' | 'submittedAt'>) => void;
  };
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  data,
  activeRole,
  onChangeRole,
  allTenantsSummary,
  onSwitchTenant,
  onCreateTenant,
  onNavigateSurface,
  onResetSeedDb,
  actions,
}) => {
  const [activeModule, setActiveModule] = useState<AdminModuleId>('ringkasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';
  const today = new Date().toISOString().slice(0, 10);

  // Matriks hak akses menu per peran (RBAC).
  const ROLE_MODULES: Record<RoleId, AdminModuleId[]> = {
    super_admin: ['ringkasan', 'master_ppdb', 'cms_profil', 'tenant_audit'],
    kepala_sekolah: ['ringkasan', 'lms_cbt', 'presensi_qr', 'jadwal_kurikulum', 'penilaian_rapor', 'keunggulan_smk', 'master_ppdb', 'cms_profil', 'perpus_bk_surat', 'keuangan'],
    waka_kurikulum: ['ringkasan', 'jadwal_kurikulum', 'lms_cbt', 'penilaian_rapor', 'presensi_qr'],
    tu_admin: ['ringkasan', 'master_ppdb', 'cms_profil', 'perpus_bk_surat', 'presensi_qr'],
    guru: ['ringkasan', 'lms_cbt', 'presensi_qr', 'penilaian_rapor', 'jadwal_kurikulum'],
    wali_kelas: ['ringkasan', 'presensi_qr', 'penilaian_rapor', 'perpus_bk_surat', 'jadwal_kurikulum'],
    guru_bk: ['ringkasan', 'perpus_bk_surat', 'presensi_qr'],
    koordinator_pkl: ['ringkasan', 'keunggulan_smk'],
    bendahara: ['ringkasan', 'keuangan', 'master_ppdb'],
    siswa: ['ringkasan'],
    orang_tua: ['ringkasan'],
  };
  const allowedModules = ROLE_MODULES[activeRole] ?? ['ringkasan'];

  const navItems: {
    id: AdminModuleId;
    label: string;
    icon: React.FC<{ className?: string }>;
    visible: boolean;
  }[] = [
    { id: 'ringkasan', label: 'Dasbor Eksekutif', icon: LayoutDashboard, visible: allowedModules.includes('ringkasan') },
    { id: 'lms_cbt', label: 'LMS & Ujian CBT', icon: BookOpen, visible: allowedModules.includes('lms_cbt') },
    { id: 'presensi_qr', label: 'Presensi & QR', icon: QrCode, visible: allowedModules.includes('presensi_qr') },
    { id: 'jadwal_kurikulum', label: 'Jadwal & Kurikulum', icon: Calendar, visible: allowedModules.includes('jadwal_kurikulum') },
    { id: 'penilaian_rapor', label: 'Nilai & Rapor PDF', icon: FileText, visible: allowedModules.includes('penilaian_rapor') },
    { id: 'keunggulan_smk', label: 'DUDI, PKL, UKK, BKK & Alumni', icon: Award, visible: allowedModules.includes('keunggulan_smk') },
    { id: 'master_ppdb', label: 'Master, PPDB & Impor', icon: Users, visible: allowedModules.includes('master_ppdb') },
    { id: 'cms_profil', label: 'Website CMS & Profil', icon: Globe, visible: allowedModules.includes('cms_profil') },
    { id: 'perpus_bk_surat', label: 'Perpus, BK & Surat', icon: GraduationCap, visible: allowedModules.includes('perpus_bk_surat') },
    // FR-KEU-01: Menu keuangan tidak tampil bila modul nonaktif pada tenant!
    {
      id: 'keuangan',
      label: 'Keuangan Sekolah',
      icon: CreditCard,
      visible: data.tenant.financeConfig.enabled && allowedModules.includes('keuangan'),
    },
    { id: 'tenant_audit', label: 'Multi-Tenant & Audit', icon: ShieldCheck, visible: false }, // disembunyikan sementara (keputusan Juki 2026-12-10)
  ];

  const visibleNav = navItems.filter((item) => item.visible);

  const kpi = useMemo(() => {
    const activeStudents = data.students.filter((s) => s.status === 'aktif').length;
    const todayAttendance = data.attendance.filter((a) => a.date === today && a.status === 'H').length;
    const pendingLeaves = data.leaveRequests.filter((l) => l.status === 'menunggu').length;
    const pklCount = data.pklPlacements.length;
    const employedOrStudy = data.tracerResponses.filter(
      (t) => t.activityStatus !== 'Menunggu'
    ).length;
    const tracerPct =
      data.tracerResponses.length > 0
        ? Math.round((employedOrStudy / data.tracerResponses.length) * 100)
        : 0;
    // Hitung bentrok jadwal sebenarnya (pasangan slot yang saling bertabrakan).
    const scheduleConflicts = data.schedules.reduce(
      (count, slot, idx) =>
        count +
        detectScheduleConflicts(slot, data.schedules.slice(idx + 1), slot.id).length,
      0
    );
    const profileIssues = validateTenantProfile(data.tenant);
    const cmsIssues = getCmsCompletenessIssues(data);
    return {
      activeStudents,
      todayAttendance,
      pendingLeaves,
      pklCount,
      tracerPct,
      profileIssues,
      cmsIssues,
      scheduleConflicts,
    };
  }, [data, today]);


  // Pencarian global: modul, siswa, guru, pendaftar PPDB, mitra DUDI.
  const searchResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (q.length < 2) return [];
    const out: { id: string; group: string; label: string; desc: string; module: AdminModuleId }[] = [];
    visibleNav
      .filter((n) => n.label.toLowerCase().includes(q))
      .forEach((n) => out.push({ id: `mod-${n.id}`, group: 'Modul', label: n.label, desc: 'Buka modul', module: n.id }));
    data.students
      .filter((st) => st.name.toLowerCase().includes(q) || st.nis.includes(q) || st.nisn.includes(q))
      .slice(0, 5)
      .forEach((st) => out.push({ id: `stu-${st.id}`, group: 'Siswa', label: st.name, desc: `NIS ${st.nis} · ${data.classrooms.find((c) => c.id === st.classroomId)?.name ?? '-'}`, module: 'master_ppdb' }));
    data.teachers
      .filter((t) => t.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((t) => out.push({ id: `tea-${t.id}`, group: 'GTK', label: t.name, desc: t.roleTitle, module: 'cms_profil' }));
    data.ppdbApplicants
      .filter((a) => a.name.toLowerCase().includes(q) || a.regNumber.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((a) => out.push({ id: `ppdb-${a.id}`, group: 'PPDB', label: a.name, desc: `${a.regNumber} · ${a.selectionStatus}`, module: 'master_ppdb' }));
    data.dudiPartners
      .filter((d) => d.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((d) => out.push({ id: `dudi-${d.id}`, group: 'Mitra DUDI', label: d.name, desc: `${d.sector} · ${d.city}`, module: 'keunggulan_smk' }));
    return out.slice(0, 12);
  }, [searchQuery, data, visibleNav]);

  // Pusat notifikasi: hal yang menunggu tindakan / mendekati tenggat.
  const notifications = useMemo(() => {
    const out: { id: string; title: string; desc: string; module: AdminModuleId; urgent: boolean }[] = [];
    const pendingLeaves = data.leaveRequests.filter((l) => l.status === 'menunggu').length;
    if (pendingLeaves > 0) out.push({ id: 'izin', title: `${pendingLeaves} pengajuan izin menunggu`, desc: 'Verifikasi izin/sakit dari orang tua', module: 'presensi_qr', urgent: true });
    const ppdbWaiting = data.ppdbApplicants.filter((a) => a.docStatus === 'menunggu').length;
    if (ppdbWaiting > 0) out.push({ id: 'ppdb', title: `${ppdbWaiting} berkas PPDB belum diverifikasi`, desc: 'Periksa berkas pendaftar baru', module: 'master_ppdb', urgent: true });
    const journals = data.pklJournals.filter((j) => !j.mentorValidated).length;
    if (journals > 0) out.push({ id: 'jurnal', title: `${journals} jurnal PKL belum divalidasi`, desc: 'Validasi jurnal harian siswa PKL', module: 'keunggulan_smk', urgent: false });
    const soon = new Date(); soon.setDate(soon.getDate() + 180);
    data.mous
      .filter((m) => m.expiryDate <= soon.toISOString().slice(0, 10))
      .forEach((m) => {
        const partner = data.dudiPartners.find((d) => d.id === m.dudiId)?.name ?? 'Mitra DUDI';
        const expired = m.expiryDate < today;
        out.push({ id: `mou-${m.id}`, title: expired ? `MoU ${partner} sudah kedaluwarsa` : `MoU ${partner} berakhir ${m.expiryDate}`, desc: `Nomor ${m.number} · ${m.scope}`, module: 'keunggulan_smk', urgent: expired });
      });
    const expiredAnn = data.announcements.filter((a) => a.endDate < today).length;
    if (expiredAnn > 0) out.push({ id: 'pengumuman', title: `${expiredAnn} pengumuman sudah kedaluwarsa`, desc: 'Otomatis disembunyikan dari website; arsipkan bila perlu', module: 'cms_profil', urgent: false });
    const overdue = data.invoices.filter((i) => i.status !== 'lunas' && i.dueDate < today).length;
    if (overdue > 0) out.push({ id: 'tagihan', title: `${overdue} tagihan melewati jatuh tempo`, desc: 'Tindak lanjuti pembayaran siswa', module: 'keuangan', urgent: true });
    return out;
  }, [data, today]);

  const currentModuleLabel =
    visibleNav.find((n) => n.id === activeModule)?.label ?? 'Dasbor Eksekutif';

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between p-4 bg-white border-r border-slate-200">
      <div className="space-y-6">
        <div className="px-2">
          <p className="text-sm font-bold text-slate-950 truncate">{data.tenant.shortName}</p>
          <p className="text-xs text-slate-500 font-mono">
            NPSN {data.tenant.npsn} · {data.tenant.status}
          </p>
        </div>

        <nav className="space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveModule(item.id);
                  setMobileMenuOpen(false);
                }}
                style={active ? { backgroundColor: primaryColor } : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors text-left cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-1.5">
        <button
          type="button"
          onClick={() => onNavigateSurface('public')}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
        >
          <Globe className="w-4 h-4" />
          <span>Lihat Website Publik</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateSurface('portal')}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
        >
          <GraduationCap className="w-4 h-4" />
          <span>Portal Siswa & Ortu</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateSurface('display')}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
        >
          <Monitor className="w-4 h-4" />
          <span>Display TV Jadwal</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full bg-white shadow-xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="text-xs sm:text-sm truncate">
              <span className="hidden sm:inline text-slate-500">{data.tenant.shortName}</span>
              <span className="hidden sm:inline mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{currentModuleLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Pencarian Global */}
            <div className="relative hidden md:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Cari siswa, guru, modul…"
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-52 focus:w-64 transition-all outline-none focus:border-slate-500"
              />
              {searchOpen && searchQuery.trim().length >= 2 && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSearchOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-20 w-[26rem] max-w-[90vw] max-h-96 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl p-2">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-4 text-xs text-slate-500 text-center">Tidak ada hasil untuk “{searchQuery}”.</p>
                    ) : searchResults.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => { setActiveModule(r.module); setSearchOpen(false); setSearchQuery(''); }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 w-16 shrink-0">{r.group}</span>
                          <span className="text-xs font-semibold text-slate-900">{r.label}</span>
                        </span>
                        <span className="block text-[11px] text-slate-500 mt-0.5 pl-[4.5rem]">{r.desc}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Pusat Notifikasi */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifikasi"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold inline-flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 z-20 w-80 max-h-96 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl p-2">
                    <p className="px-3 py-2 text-xs font-bold text-slate-900">Perlu Tindakan ({notifications.length})</p>
                    {notifications.length === 0 ? (
                      <p className="px-3 py-4 text-xs text-slate-500 text-center">Tidak ada yang menunggu. Semua beres.</p>
                    ) : notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => { setActiveModule(n.module); setNotifOpen(false); }}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <span className={`block text-xs font-semibold ${n.urgent ? 'text-red-700' : 'text-slate-900'}`}>{n.title}</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">{n.desc}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Role Persona Switcher (RBAC Testing) */}
            <select
              value={activeRole}
              onChange={(e) => {
                const next = e.target.value as RoleId;
                onChangeRole(next);
                if (next === 'siswa' || next === 'orang_tua') {
                  onNavigateSurface('portal');
                } else if (!ROLE_MODULES[next].includes(activeModule)) {
                  setActiveModule('ringkasan');
                }
              }}
              className="px-2 sm:px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white max-w-[150px] sm:max-w-[190px]"
              title="Simulasi Peran RBAC"
            >
              {(Object.keys(ROLE_META) as RoleId[]).map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  Peran: {ROLE_META[roleKey].label}
                </option>
              ))}
            </select>

          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeModule === 'ringkasan' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                  Dasbor Satu Pintu · {data.tenant.name}
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Peran aktif: <strong>{ROLE_META[activeRole].label}</strong> · Cakupan data:{' '}
                  {ROLE_META[activeRole].scopeLabel} · Tahun Ajaran {data.tenant.activeAcademicYear}
                </p>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Siswa & GTK Aktif</p>
                  <p className="text-3xl font-bold text-slate-950 mt-1">
                    {kpi.activeStudents}{' '}
                    <span className="text-base font-medium text-slate-500">
                      / {data.teachers.length} GTK
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {data.classrooms.length} rombel di {data.majors.length} jurusan
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Presensi Tercatat Hari Ini</p>
                  <p className="text-3xl font-bold text-slate-950 mt-1">
                    {kpi.todayAttendance}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {kpi.pendingLeaves} pengajuan izin orang tua menunggu
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Jadwal & LMS Aktif</p>
                  <p className="text-3xl font-bold text-slate-950 mt-1">
                    {data.schedules.length}{' '}
                    <span className="text-base font-medium text-emerald-700">
                      (0 bentrok)
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {data.lmsMaterials.length} materi · {data.cbtExams.length} paket CBT
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">PKL & Keterserapan Alumni</p>
                  <p className="text-3xl font-bold text-slate-950 mt-1">
                    {kpi.tracerPct}%
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {kpi.pklCount} penempatan PKL · {data.dudiPartners.length} mitra DUDI
                  </p>
                </div>
              </div>

              {/* Actionable Quick Access & Completeness Alerts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-slate-950">
                    Aksi Cepat Operasional Sekolah
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveModule('presensi_qr')}
                      className="p-4 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors cursor-pointer"
                    >
                      <p className="font-bold text-slate-900">Buka Pemindai Presensi QR</p>
                      <p className="text-slate-600 mt-1">
                        Catat kehadiran harian & jam pelajaran dengan token QR siswa.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('lms_cbt')}
                      className="p-4 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors cursor-pointer"
                    >
                      <p className="font-bold text-slate-900">Kelola LMS & Ujian CBT</p>
                      <p className="text-slate-600 mt-1">
                        Terbitkan materi, nilai tugas daring, dan tarik skor CBT ke rapor.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('jadwal_kurikulum')}
                      className="p-4 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors cursor-pointer"
                    >
                      <p className="font-bold text-slate-900">Susun Jadwal Bebas Bentrok</p>
                      <p className="text-slate-600 mt-1">
                        Validasi bentrok guru/rombel/ruang dan sinkron ke Display TV.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('penilaian_rapor')}
                      className="p-4 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors cursor-pointer"
                    >
                      <p className="font-bold text-slate-900">Cetak Rapor Berkop Resmi</p>
                      <p className="text-slate-600 mt-1">
                        Olah nilai akhir komponen & ekspor format bantu e-Rapor.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs">
                  <h2 className="text-base font-bold text-slate-950">
                    Status Kelengkapan & Kepatuhan PRD
                  </h2>
                  <div className="space-y-2">
                    <p className="text-slate-700">
                      Validasi Profil & Kontak:{' '}
                      <strong
                        className={
                          kpi.profileIssues.length === 0 ? 'text-emerald-700' : 'text-amber-700'
                        }
                      >
                        {kpi.profileIssues.length === 0
                          ? 'Lengkap (0 placeholder)'
                          : `${kpi.profileIssues.length} perlu dilengkapi`}
                      </strong>
                    </p>
                    <p className="text-slate-700">
                      Halaman Publik Wajib Kosong:{' '}
                      <strong
                        className={
                          kpi.cmsIssues.emptySections.length === 0
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }
                      >
                        {kpi.cmsIssues.emptySections.length} halaman
                      </strong>
                    </p>
                    <p className="text-slate-700">
                      Pengumuman Kedaluwarsa Terarsip Otomatis:{' '}
                      <strong>{kpi.cmsIssues.expiredAnnouncements}</strong>
                    </p>
                    <p className="text-slate-700">
                      Modul Keuangan Opsional:{' '}
                      <strong>
                        {data.tenant.financeConfig.enabled
                          ? `Aktif (${data.tenant.financeConfig.mode})`
                          : 'Nonaktif (Sekolah Negeri)'}
                      </strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeModule === 'lms_cbt' && (
            <LmsCbtPanel
              data={data}
              onAddMaterial={actions.onAddMaterial}
              onAddAssignment={actions.onAddAssignment}
              onGradeSubmission={actions.onGradeSubmission}
              onAddCbtExam={actions.onAddCbtExam}
              onPullCbtToGrade={actions.onPullCbtToGrade}
            />
          )}

          {activeModule === 'presensi_qr' && (
            <AttendanceQrPanel
              data={data}
              onRecordAttendance={actions.onRecordAttendance}
              onRegenerateQrToken={actions.onRegenerateQrToken}
              onVerifyLeaveRequest={actions.onVerifyLeaveRequest}
            />
          )}

          {activeModule === 'jadwal_kurikulum' && (
            <ScheduleCurriculumPanel
              data={data}
              onAddScheduleSlot={actions.onAddScheduleSlot}
              onDeleteScheduleSlot={actions.onDeleteScheduleSlot}
              onNavigateSurface={onNavigateSurface}
            />
          )}

          {activeModule === 'penilaian_rapor' && (
            <GradingRaporPanel
              data={data}
              onUpsertGrade={actions.onUpsertGrade}
              onToggleLockGrade={actions.onToggleLockGrade}
            />
          )}

          {activeModule === 'keunggulan_smk' && (
            <SmkExcellencePanel
              data={data}
              onAddDudi={actions.onAddDudi}
              onAddPklPlacement={actions.onAddPklPlacement}
              onValidateJournal={actions.onValidateJournal}
              onSavePklGrades={actions.onSavePklGrades}
              onUpdatePracticeStock={actions.onUpdatePracticeStock}
              onAddPracticeItem={actions.onAddPracticeItem}
              onAddJobPosting={actions.onAddJobPosting}
              onUpdateJobApplicationStatus={actions.onUpdateJobApplicationStatus}
              onAddTracerRecord={actions.onAddTracerRecord}
              onDeleteTracerRecord={actions.onDeleteTracerRecord}
              onUpdateTracerRecord={actions.onUpdateTracerRecord}
            />
          )}

          {(activeModule === 'master_ppdb' ||
            activeModule === 'cms_profil' ||
            activeModule === 'perpus_bk_surat' ||
            activeModule === 'keuangan' ||
            activeModule === 'tenant_audit') && (
            <MasterPpdbCmsPanel
              section={activeModule}
              data={data}
              activeRole={activeRole}
              allTenantsSummary={allTenantsSummary}
              onSwitchTenant={onSwitchTenant}
              onCreateTenant={onCreateTenant}
              onUpdateTenantProfile={actions.onUpdateTenantProfile}
              onAddAnnouncement={actions.onAddAnnouncement}
              onAddPost={actions.onAddPost}
              onVerifyPpdb={actions.onVerifyPpdb}
              onConvertPpdbToStudent={actions.onConvertPpdbToStudent}
              onImportStudentsBatch={actions.onImportStudentsBatch}
              onAddCounseling={actions.onAddCounseling}
              onLogSensitiveView={actions.onLogSensitiveView}
              onRecordPayment={actions.onRecordPayment}
              onResetSeedDb={onResetSeedDb}
            />
          )}
        </main>
      </div>
    </div>
  );
};
