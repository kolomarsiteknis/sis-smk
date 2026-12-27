import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Mail,
  Users,
  Award,
  Search,
} from 'lucide-react';
import type {
  AppSurface,
  PpdbApplicant,
  TenantWorkspaceData,
  TracerResponse,
  JobApplication,
} from '../types/sis';
import { isAnnouncementActive } from '../utils/sisHelpers';

interface PublicWebsiteProps {
  data: TenantWorkspaceData;
  onNavigateSurface: (surface: AppSurface) => void;
  onSubmitPpdb: (applicant: Omit<PpdbApplicant, 'id' | 'school_id' | 'regNumber' | 'docStatus' | 'docNote' | 'selectionStatus' | 'createdAt'>) => PpdbApplicant;
  onSubmitJobApplication: (app: Omit<JobApplication, 'id' | 'school_id' | 'status' | 'appliedAt'>) => void;
  onSubmitTracer: (resp: Omit<TracerResponse, 'id' | 'school_id' | 'submittedAt'>) => void;
}

type PublicTab = 'beranda' | 'jurusan' | 'gtk_fasilitas' | 'ppdb' | 'bkk_berita';

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  data,
  onNavigateSurface,
  onSubmitPpdb,
  onSubmitJobApplication,
  onSubmitTracer,
}) => {
  const [activeTab, setActiveTab] = useState<PublicTab>('beranda');
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [selectedMajorId, setSelectedMajorId] = useState<string>(data.majors[0]?.id ?? '');
  const [ppdbForm, setPpdbForm] = useState({
    waveId: data.ppdbWaves[0]?.id ?? '',
    name: '',
    nisn: '',
    gender: 'L' as 'L' | 'P',
    originSchool: '',
    majorId: data.majors[0]?.id ?? '',
    guardianName: '',
    guardianPhone: '',
    address: '',
  });
  const [createdApplicant, setCreatedApplicant] = useState<PpdbApplicant | null>(null);
  const [ppdbLookup, setPpdbLookup] = useState('');
  const [ppdbError, setPpdbError] = useState('');

  const [applyJobId, setApplyJobId] = useState<string | null>(null);
  const [jobAppForm, setJobAppForm] = useState({
    applicantName: '',
    graduationYear: '2025',
    majorCode: data.majors[0]?.code ?? 'TJKT',
    phone: '',
  });
  const [jobAppSuccess, setJobAppSuccess] = useState('');

  const [tracerForm, setTracerForm] = useState({
    alumniName: '',
    graduationYear: '2025',
    majorId: data.majors[0]?.id ?? '',
    activityStatus: 'Bekerja' as TracerResponse['activityStatus'],
    workplaceOrCampus: '',
    relevanceToMajor: 'Sangat Relevan' as TracerResponse['relevanceToMajor'],
  });
  const [tracerSuccess, setTracerSuccess] = useState('');
  const [alumniMajorFilter, setAlumniMajorFilter] = useState('semua');
  const [alumniShowAll, setAlumniShowAll] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const activeAnnouncements = useMemo(
    () => data.announcements.filter((a) => isAnnouncementActive(a, today)),
    [data.announcements, today]
  );

  const runningAnnouncements = useMemo(
    () => activeAnnouncements.filter((a) => a.showInRunningText),
    [activeAnnouncements]
  );

  const publishedPosts = useMemo(
    () => data.posts.filter((p) => p.status === 'published'),
    [data.posts]
  );

  const publicDownloads = useMemo(
    () => data.downloads.filter((d) => d.accessLevel === 'publik'),
    [data.downloads]
  );

  const publicTeachers = useMemo(
    () => data.teachers.filter((t) => t.showPublic),
    [data.teachers]
  );

  const publicFacilities = useMemo(
    () => data.rooms.filter((r) => r.isPublicFacility),
    [data.rooms]
  );

  const publishedAchievements = useMemo(
    () => data.achievements.filter((a) => a.publishedToWeb),
    [data.achievements]
  );

  const activeJobs = useMemo(
    () => data.jobPostings.filter((j) => j.deadline >= today),
    [data.jobPostings, today]
  );

  const activeStudentsCount = useMemo(
    () => data.students.filter((s) => s.status === 'aktif').length,
    [data.students]
  );

  const selectedMajor =
    data.majors.find((m) => m.id === selectedMajorId) ?? data.majors[0];

  const foundApplicant = useMemo(() => {
    const q = ppdbLookup.trim().toLowerCase();
    if (!q) return null;
    return (
      data.ppdbApplicants.find(
        (a) => a.regNumber.toLowerCase() === q || a.nisn.toLowerCase() === q
      ) ?? null
    );
  }, [data.ppdbApplicants, ppdbLookup]);

  const handlePpdbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPpdbError('');
    if (!ppdbForm.name.trim() || !/^\d{10}$/.test(ppdbForm.nisn.trim())) {
      setPpdbError('Nama lengkap wajib diisi dan NISN harus 10 digit angka.');
      return;
    }
    if (!ppdbForm.originSchool.trim() || !ppdbForm.guardianPhone.trim()) {
      setPpdbError('Asal sekolah dan nomor telepon orang tua/wali wajib diisi.');
      return;
    }
    const created = onSubmitPpdb({
      ...ppdbForm,
      waveId: ppdbForm.waveId || data.ppdbWaves[0]?.id || 'wave-1',
      majorId: ppdbForm.majorId || data.majors[0]?.id || '',
    });
    setCreatedApplicant(created);
    setPpdbForm((prev) => ({
      ...prev,
      name: '',
      nisn: '',
      originSchool: '',
      guardianName: '',
      guardianPhone: '',
      address: '',
    }));
  };

  const handleJobAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyJobId || !jobAppForm.applicantName.trim() || !jobAppForm.phone.trim()) return;
    onSubmitJobApplication({
      jobId: applyJobId,
      ...jobAppForm,
    });
    setJobAppSuccess('Lamaran alumni berhasil dikirim ke koordinator BKK.');
    setApplyJobId(null);
    setJobAppForm((prev) => ({ ...prev, applicantName: '', phone: '' }));
  };

  const handleTracerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tracerForm.alumniName.trim() || !tracerForm.workplaceOrCampus.trim()) return;
    onSubmitTracer(tracerForm);
    setTracerSuccess('Terima kasih! Respons tracer study Anda telah tercatat pada statistik keterserapan.');
    setTracerForm((prev) => ({ ...prev, alumniName: '', workplaceOrCampus: '' }));
  };

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: strictly 3 zones, single line controls */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('beranda')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {data.tenant.shortName}
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('beranda')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'beranda' ? 'text-slate-950 font-semibold' : 'hover:text-slate-950'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('jurusan')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'jurusan' ? 'text-slate-950 font-semibold' : 'hover:text-slate-950'
              }`}
            >
              Jurusan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gtk_fasilitas')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'gtk_fasilitas' ? 'text-slate-950 font-semibold' : 'hover:text-slate-950'
              }`}
            >
              GTK & Fasilitas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ppdb')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'ppdb' ? 'text-slate-950 font-semibold' : 'hover:text-slate-950'
              }`}
            >
              PPDB Online
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bkk_berita')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'bkk_berita' ? 'text-slate-950 font-semibold' : 'hover:text-slate-950'
              }`}
            >
              BKK & Berita
            </button>
          </nav>

          <div className="shrink-0 relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={portalMenuOpen}
              onClick={() => setPortalMenuOpen((v) => !v)}
              style={{ backgroundColor: primaryColor }}
              className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk Portal ▾
            </button>
            {portalMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setPortalMenuOpen(false)} />
                <div role="menu" className="absolute right-0 top-full mt-2 z-20 w-72 bg-white border border-slate-200 rounded-xl shadow-xl p-2 space-y-1">
                  {([
                    ['admin', 'Dasbor Sekolah', 'Kepala sekolah, guru, TU, dan staf'],
                    ['portal', 'Portal Siswa & Orang Tua', 'Jadwal, nilai, presensi, LMS, jurnal PKL'],
                    ['display', 'Display TV Jadwal', 'Layar informasi jadwal real-time'],
                  ] as [AppSurface, string, string][]).map(([surface, label, desc]) => (
                    <button
                      key={surface}
                      type="button"
                      role="menuitem"
                      onClick={() => { setPortalMenuOpen(false); onNavigateSurface(surface); }}
                      className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      <span className="block text-sm font-semibold text-slate-900">{label}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">{desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mobile Secondary Navigation */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-3 overflow-x-auto text-xs font-medium text-slate-600">
          {(
            [
              ['beranda', 'Beranda'],
              ['jurusan', 'Jurusan'],
              ['gtk_fasilitas', 'GTK & Fasilitas'],
              ['ppdb', 'PPDB'],
              ['bkk_berita', 'BKK & Berita'],
            ] as [PublicTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 ${
                activeTab === id ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Running text: FR-CMS-13 only displays announcements within active date range */}
      {runningAnnouncements.length > 0 && (
        <div className="bg-slate-900 text-slate-100 text-xs py-2 overflow-hidden border-b border-slate-800">
          <div className="animate-marquee flex items-center gap-12 px-6">
            {[...runningAnnouncements, ...runningAnnouncements].map((ann, idx) => (
              <span key={`${ann.id}-${idx}`} className="whitespace-nowrap flex items-center gap-3">
                <span className="font-semibold text-amber-300">Pengumuman Aktif</span>
                <span aria-hidden="true">·</span>
                <span>{ann.title}</span>
                <span className="text-slate-400">
                  (Berlaku s.d. {ann.endDate})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'beranda' && (
          <>
            {/* Hero Section */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-2">
                      <span>NPSN {data.tenant.npsn}</span>
                      <span aria-hidden="true">·</span>
                      <span>SMK {data.tenant.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{data.tenant.regency}</span>
                    </div>
                    <h1
                      className="font-bold tracking-tight text-slate-950 leading-[1.12]"
                      style={{
                        fontSize: 'clamp(2.25rem, 4vw, 3.35rem)',
                        textWrap: 'balance',
                      }}
                    >
                      {data.tenant.name}
                    </h1>
                    <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                      {data.tenant.vision}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('ppdb')}
                      style={{ backgroundColor: primaryColor }}
                      className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      Daftar PPDB Online
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('jurusan')}
                      className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Lihat Program Keahlian
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center gap-3">
                    <span>Kepala Sekolah: <strong className="text-slate-800 font-medium">{data.tenant.headmaster}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>Tahun Ajaran {data.tenant.activeAcademicYear} ({data.tenant.activeSemester})</span>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative h-72 sm:h-88 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                    <img
                      src={data.tenant.heroImage}
                      alt={`Lingkungan kampus ${data.tenant.name}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
                      <p className="text-xs font-medium text-slate-200">
                        {data.tenant.address} · {data.tenant.province}
                      </p>
                      <p className="text-sm font-semibold mt-1">
                        Pusat Pendidikan Vokasi, Praktik Kejuruan, dan Kemitraan DUDI
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Rekap Statistik Otomatis (FR-MST-08) */}
            <section className="max-w-7xl mx-auto px-6 -mt-6 relative z-10">
              <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">Siswa Aktif Terdaftar</p>
                  <p className="text-3xl font-bold text-slate-950 tabular-nums mt-1">
                    {activeStudentsCount}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Tersebar di {data.classrooms.length} rombongan belajar
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">Program Keahlian</p>
                  <p className="text-3xl font-bold text-slate-950 tabular-nums mt-1">
                    {data.majors.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Dilengkapi {data.rooms.filter((r) => r.type !== 'Kelas').length} unit praktik & sarana
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">Pendidik & Tenaga Kependidikan</p>
                  <p className="text-3xl font-bold text-slate-950 tabular-nums mt-1">
                    {data.teachers.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Guru produktif, normatif, BK & tendik
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-slate-500">Mitra Industri (DUDI)</p>
                  <p className="text-3xl font-bold text-slate-950 tabular-nums mt-1">
                    {data.dudiPartners.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {data.mous.length} dokumen MoU aktif tercatat
                  </p>
                </div>
              </div>
            </section>

            {/* Jelajahi Prototipe */}
            <section className="max-w-7xl mx-auto px-6 pt-10">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-950">Jelajahi Prototipe sis_smk</h2>
                  <p className="text-sm text-slate-600 mt-1">Satu data yang sama untuk website, dasbor, portal, dan layar jadwal.</p>
                </div>
                <span className="text-xs font-medium text-amber-800 bg-amber-100 border border-amber-200 rounded-full px-3 py-1">Data contoh — bebas dicoba</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {([
                  ['admin', 'Dasbor Sekolah', 'PPDB, jadwal anti-bentrok, presensi QR, rapor, PKL/DUDI, BKK.'],
                  ['portal', 'Portal Siswa & Orang Tua', 'Kartu QR, jadwal, nilai, LMS/CBT, izin, dan jurnal PKL.'],
                  ['display', 'Display TV Jadwal', 'Jadwal yang sedang dan akan berlangsung, real-time.'],
                ] as [AppSurface, string, string][]).map(([surface, label, desc]) => (
                  <button
                    key={surface}
                    type="button"
                    onClick={() => onNavigateSurface(surface)}
                    className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-400 hover:shadow-sm transition cursor-pointer"
                  >
                    <span className="flex items-center justify-between text-sm font-bold text-slate-950">
                      {label}
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </span>
                    <span className="block text-xs leading-relaxed text-slate-600 mt-2">{desc}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Program Keahlian Preview */}
            <section className="max-w-7xl mx-auto px-6 py-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                    Program Keahlian & Unit Praktik
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Data jurusan tersinkron langsung dari Master Akademik sekolah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('jurusan')}
                  className="text-sm font-semibold text-slate-800 hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  Lihat seluruh detail jurusan
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.majors.map((major) => (
                  <article
                    key={major.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                        <img
                          src={major.imageUrl}
                          alt={major.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-2">
                        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                          <span className="font-mono text-slate-800">{major.code}</span>
                          <span aria-hidden="true">·</span>
                          <span>Kuota PPDB {major.quotaPpdb}</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-950 leading-snug">
                          {major.name}
                        </h3>
                        <p className="text-sm text-slate-600 line-clamp-3">
                          {major.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 truncate">
                        Kaprog: {major.headOfMajor}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMajorId(major.id);
                          setActiveTab('jurusan');
                        }}
                        className="font-semibold text-slate-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Detail
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Sambutan Kepala Sekolah & Pengumuman Aktif */}
            <section className="bg-white border-y border-slate-200 py-14">
              <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                    Sambutan Kepala Sekolah
                  </h2>
                  <p className="text-base text-slate-700 leading-relaxed">
                    {data.tenant.greeting}
                  </p>
                  <div className="pt-2">
                    <h3 className="text-sm font-semibold text-slate-900 mb-2">
                      Misi Utama Sekolah
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-600">
                      {data.tenant.mission.map((m, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
                            0{idx + 1}.
                          </span>
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold tracking-tight text-slate-950">
                      Pengumuman Aktif
                    </h2>
                    <span className="text-xs text-slate-500">
                      Kedaluwarsa otomatis disembunyikan
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-[#F8FAFC]">
                    {activeAnnouncements.length === 0 ? (
                      <p className="p-5 text-sm text-slate-500">
                        Belum ada pengumuman aktif pada tanggal ini.
                      </p>
                    ) : (
                      activeAnnouncements.map((ann) => (
                        <div key={ann.id} className="p-4 space-y-1.5">
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span>Berlaku {ann.startDate} s.d. {ann.endDate}</span>
                          </div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {ann.title}
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {ann.body}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Berita, Prestasi & Unduhan Publik */}
            <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                    Berita, Kemitraan DUDI & Prestasi
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('bkk_berita')}
                    className="text-sm font-semibold text-slate-800 hover:underline cursor-pointer"
                  >
                    Semua berita & BKK
                  </button>
                </div>

                <div className="space-y-4">
                  {publishedPosts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                    >
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-700">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>Oleh {post.author}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-950">{post.title}</h3>
                      <p className="text-sm text-slate-600">{post.excerpt}</p>
                    </article>
                  ))}
                </div>

                {publishedAchievements.length > 0 && (
                  <div className="pt-4 space-y-3">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-600" />
                      Prestasi Siswa & Sekolah Terverifikasi
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {publishedAchievements.map((ach) => (
                        <div
                          key={ach.id}
                          className="bg-white border border-slate-200 rounded-lg p-4 space-y-1"
                        >
                          <div className="text-xs text-slate-500">
                            {ach.rank} · Tingkat {ach.level}
                          </div>
                          <p className="text-sm font-semibold text-slate-900">{ach.title}</p>
                          <p className="text-xs text-slate-600">{ach.recipientName}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                    Pusat Unduhan Publik
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Dokumen resmi berjenjang akses (dokumen internal & MoU terbatas hanya tampil di dasbor).
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {publicDownloads.map((dl) => (
                    <div key={dl.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          {dl.category} · {dl.fileType} · {dl.sizeLabel}
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{dl.title}</p>
                        <p className="text-xs text-slate-600">{dl.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob(
                            [`Dokumen Resmi ${data.tenant.name}\nJudul: ${dl.title}\nKategori: ${dl.category}\nDiperbarui: ${dl.updatedAt}\n\n${dl.description}`],
                            { type: 'text/plain;charset=utf-8' }
                          );
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${dl.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.txt`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="p-2 text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200 shrink-0 cursor-pointer"
                        title="Unduh Dokumen"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'jurusan' && (
          <section className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                Program Keahlian & Konsentrasi
              </h1>
              <p className="text-sm text-slate-600">
                Informasi kompetensi, prospek karier, kuota PPDB, serta ruang praktik siswa (RPS/Lab) yang terhubung ke master sekolah.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {data.majors.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMajorId(m.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    selectedMajor?.id === m.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {m.code} — {m.name}
                </button>
              ))}
            </div>

            {data.majors.length === 0 && (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-600">
                Program keahlian belum diisi. Admin sekolah dapat menambahkannya melalui Dasbor Sekolah → Master, PPDB & Impor.
              </div>
            )}

            {selectedMajor && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 bg-slate-100">
                  <img
                    src={selectedMajor.imageUrl}
                    alt={selectedMajor.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full min-h-[280px] object-cover"
                  />
                </div>
                <div className="lg:col-span-7 p-8 space-y-6">
                  <div>
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                      <span className="font-mono text-slate-800">{selectedMajor.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>Konsentrasi: {selectedMajor.concentration}</span>
                    </div>
                    <h2 className="text-2xl font-bold text-slate-950 mt-1">
                      {selectedMajor.name}
                    </h2>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {selectedMajor.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-2">
                        Kompetensi Inti
                      </h3>
                      <ul className="space-y-1.5 text-sm text-slate-600">
                        {selectedMajor.competencies.map((c, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-2">
                        Prospek Karier Lulusan
                      </h3>
                      <ul className="space-y-1.5 text-sm text-slate-600">
                        {selectedMajor.careerProspects.map((p, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Briefcase className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Jalur Karier Jurusan: belajar -> praktik -> sertifikat -> kerja */}
                  {(() => {
                    const rooms = data.rooms.filter((r) => r.majorId === selectedMajor.id);
                    const ukkPackages = [...new Set(data.ukkAssessments.filter((u) => u.majorId === selectedMajor.id).map((u) => u.packageTitle))];
                    const partners = data.dudiPartners.filter((d) => d.majorIds.includes(selectedMajor.id) && d.isActive);
                    const resp = data.tracerResponses.filter((t) => t.majorId === selectedMajor.id);
                    const absorbed = resp.filter((t) => t.activityStatus !== 'Menunggu').length;
                    const steps = [
                      { title: '1. Belajar', body: selectedMajor.competencies.slice(0, 2).join(' · ') || selectedMajor.concentration },
                      { title: '2. Praktik', body: rooms.length ? rooms.map((r) => r.name).join(' · ') : 'Unit praktik jurusan' },
                      { title: '3. Sertifikat', body: ukkPackages.length ? ukkPackages.join(' · ') : 'Uji Kompetensi Keahlian (UKK) dengan penguji eksternal industri' },
                      { title: '4. PKL & Kerja', body: partners.length ? `Mitra: ${partners.map((d) => d.name).join(' · ')}` : selectedMajor.careerProspects.slice(0, 2).join(' · ') },
                    ];
                    return (
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Jalur Karier {selectedMajor.code}
                          {resp.length > 0 && (
                            <span className="ml-2 text-emerald-700">
                              {Math.round((absorbed / resp.length) * 100)}% lulusan terserap
                              <span className="text-slate-500 font-normal"> (tracer study {resp.length} alumni)</span>
                            </span>
                          )}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                          {steps.map((step) => (
                            <div key={step.title} className="border border-slate-200 rounded-lg p-3">
                              <p className="text-xs font-bold text-slate-900">{step.title}</p>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.body}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                    <div>
                      Ketua Jurusan: <strong className="text-slate-900">{selectedMajor.headOfMajor}</strong>
                      <span className="mx-2">·</span>
                      Kuota PPDB: <strong className="text-slate-900 tabular-nums">{selectedMajor.quotaPpdb} siswa</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPpdbForm((prev) => ({ ...prev, majorId: selectedMajor.id }));
                        setActiveTab('ppdb');
                      }}
                      style={{ backgroundColor: primaryColor }}
                      className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                    >
                      Daftar Jurusan Ini
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'gtk_fasilitas' && (
          <section className="max-w-7xl mx-auto px-6 py-12 space-y-12">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                Guru, Tenaga Kependidikan & Fasilitas
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Halaman ini menampilkan GTK yang diizinkan tampil publik (FR-CMS-03) dan daftar sarana ruang praktik sekolah (FR-CMS-04).
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-600" />
                Direktori Guru & Tenaga Kependidikan ({publicTeachers.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {publicTeachers.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5"
                  >
                    <div className="text-xs text-slate-500">
                      {t.employmentStatus} · {t.roleTitle}
                    </div>
                    <h3 className="text-base font-bold text-slate-950">{t.name}</h3>
                    <p className="text-xs text-slate-600">Bidang: {t.subjectField}</p>
                    <p className="text-xs text-slate-500">{t.additionalDuty}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-slate-600" />
                Ruang Praktik & Fasilitas Sekolah ({publicFacilities.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {publicFacilities.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                  >
                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span className="font-mono">{r.code}</span>
                      <span>Kapasitas {r.capacity} orang</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-950">{r.name}</h3>
                    <p className="text-sm text-slate-600">{r.description}</p>
                    <p className="text-xs text-slate-500">Lokasi: {r.location}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-slate-600" />
                  Katalog Daring Perpustakaan Bina Ilmu
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {data.libraryBooks.length} judul koleksi tercatat
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">Kode</th>
                      <th className="py-2.5 pr-4">Judul Buku</th>
                      <th className="py-2.5 pr-4">Pengarang / Penerbit</th>
                      <th className="py-2.5 pr-4">Rak</th>
                      <th className="py-2.5 text-right">Tersedia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.libraryBooks.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{b.code}</td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{b.title}</td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {b.author} · {b.publisher}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">{b.shelfLocation}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          {b.availableCopies} / {b.totalCopies}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'ppdb' && (
          <section className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                  PPDB / SPMB Online
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Pendaftar yang diterima akan dikonversi menjadi siswa aktif langsung ke rombel awal tanpa input ulang.
                </p>
              </div>

              {data.ppdbWaves.map((w) => (
                <div
                  key={w.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-700">
                      Status: {w.status === 'buka' ? 'Gelombang Dibuka' : 'Ditutup'}
                    </span>
                    <span className="text-slate-500">
                      {w.startDate} s.d. {w.endDate}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-950">{w.name}</h2>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {w.requirements.map((req, idx) => (
                      <li key={idx}>• {req}</li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Cek Status Pendaftaran */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Cek Status Verifikasi & Seleksi
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ppdbLookup}
                    onChange={(e) => setPpdbLookup(e.target.value)}
                    placeholder="Masukkan No. Pendaftaran (mis. PPDB-2026-0001)"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                  <span className="inline-flex items-center px-3 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                </div>
                {foundApplicant && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-xs">
                    <p className="font-bold text-slate-900">{foundApplicant.name}</p>
                    <p className="text-slate-600">
                      No: <span className="font-mono">{foundApplicant.regNumber}</span> · Asal: {foundApplicant.originSchool}
                    </p>
                    <p className="text-slate-700">
                      Berkas: <strong>{foundApplicant.docStatus}</strong> · Seleksi:{' '}
                      <strong className="uppercase">{foundApplicant.selectionStatus}</strong>
                    </p>
                    {foundApplicant.docNote && (
                      <p className="text-slate-500">Catatan: {foundApplicant.docNote}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-bold text-slate-950">
                  Formulir Pendaftaran Calon Siswa Baru
                </h2>

                {createdApplicant && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900 space-y-1">
                    <p className="font-bold">Pendaftaran Berhasil Tercatat</p>
                    <p>
                      Nomor Pendaftaran Anda:{' '}
                      <span className="font-mono font-bold">{createdApplicant.regNumber}</span>
                    </p>
                    <p className="text-xs text-emerald-800">
                      Simpan nomor tersebut untuk memantau status verifikasi berkas oleh Panitia/TU di dasbor internal.
                    </p>
                  </div>
                )}

                {ppdbError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                    {ppdbError}
                  </div>
                )}

                <form onSubmit={handlePpdbSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Lengkap Calon Siswa
                    </label>
                    <input
                      type="text"
                      required
                      value={ppdbForm.name}
                      onChange={(e) => setPpdbForm({ ...ppdbForm, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      placeholder="Sesuai ijazah / akta kelahiran"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      NISN (10 digit angka)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={ppdbForm.nisn}
                      onChange={(e) => setPpdbForm({ ...ppdbForm, nisn: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                      placeholder="010xxxxxxx"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Jenis Kelamin
                    </label>
                    <select
                      value={ppdbForm.gender}
                      onChange={(e) =>
                        setPpdbForm({ ...ppdbForm, gender: e.target.value as 'L' | 'P' })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Asal Sekolah (SMP/MTs)
                    </label>
                    <input
                      type="text"
                      required
                      value={ppdbForm.originSchool}
                      onChange={(e) =>
                        setPpdbForm({ ...ppdbForm, originSchool: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      placeholder="SMPN 1 Tomoni"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pilihan Program Keahlian
                    </label>
                    <select
                      value={ppdbForm.majorId}
                      onChange={(e) => setPpdbForm({ ...ppdbForm, majorId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {data.majors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.code} — {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Orang Tua / Wali
                    </label>
                    <input
                      type="text"
                      required
                      value={ppdbForm.guardianName}
                      onChange={(e) =>
                        setPpdbForm({ ...ppdbForm, guardianName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nomor HP / WhatsApp Orang Tua
                    </label>
                    <input
                      type="tel"
                      required
                      value={ppdbForm.guardianPhone}
                      onChange={(e) =>
                        setPpdbForm({ ...ppdbForm, guardianPhone: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Alamat Domisili
                    </label>
                    <input
                      type="text"
                      required
                      value={ppdbForm.address}
                      onChange={(e) => setPpdbForm({ ...ppdbForm, address: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2 pt-2">
                    <button
                      type="submit"
                      style={{ backgroundColor: primaryColor }}
                      className="px-6 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
                    >
                      Kirim Pendaftaran PPDB
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'bkk_berita' && (
          <section className="max-w-7xl mx-auto px-6 py-12 space-y-12">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                Bursa Kerja Khusus (BKK), Tracer Study & Berita
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Informasi lowongan kerja mitra DUDI, pengisian penelusuran lulusan, serta berita kegiatan industri sekolah.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Lowongan BKK */}
              <div className="lg:col-span-7 space-y-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Lowongan Kerja Aktif ({activeJobs.length})
                </h2>
                {jobAppSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                    {jobAppSuccess}
                  </div>
                )}
                {activeJobs.map((job) => (
                  <div
                    key={job.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{job.companyName}</span>
                      <span>Batas lamaran: {job.deadline}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-950">{job.title}</h3>
                    <p className="text-xs text-slate-600">
                      Lokasi: {job.location} · Kisaran Kompensasi: {job.salaryRange}
                    </p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      {job.requirements.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                    {applyJobId === job.id ? (
                      <form onSubmit={handleJobAppSubmit} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Nama Lengkap Alumni"
                          value={jobAppForm.applicantName}
                          onChange={(e) =>
                            setJobAppForm({ ...jobAppForm, applicantName: e.target.value })
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="tel"
                          required
                          placeholder="Nomor HP / WhatsApp"
                          value={jobAppForm.phone}
                          onChange={(e) =>
                            setJobAppForm({ ...jobAppForm, phone: e.target.value })
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Tahun Lulus (mis. 2025)"
                          value={jobAppForm.graduationYear}
                          onChange={(e) =>
                            setJobAppForm({ ...jobAppForm, graduationYear: e.target.value })
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            style={{ backgroundColor: primaryColor }}
                            className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                          >
                            Kirim Lamaran
                          </button>
                          <button
                            type="button"
                            onClick={() => setApplyJobId(null)}
                            className="px-3 py-2 text-xs text-slate-600 border border-slate-200 rounded-lg cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setJobAppSuccess('');
                            setApplyJobId(job.id);
                          }}
                          style={{ backgroundColor: primaryColor }}
                          className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                        >
                          Lamar Lowongan Ini
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Tracer Study Alumni: data diisi staf/admin BKK */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-slate-700" />
                    <h2 className="text-lg font-bold text-slate-950">Data Alumni & Tracer Study</h2>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Data alumni dan tracer study <strong>diisi oleh staf/admin BKK sekolah</strong>,
                    bukan oleh alumni sendiri, agar data keterserapan lulusan terverifikasi.
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Alumni yang sudah bekerja, berwirausaha, atau kuliah dapat melaporkan status
                    terbarunya ke koordinator BKK melalui sekolah, dan staf akan memperbarui datanya.
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="border border-slate-200 rounded-lg p-3">
                      <p className="text-lg font-extrabold text-emerald-700">{data.tracerResponses.filter((t) => t.activityStatus === 'Bekerja').length}</p>
                      <p className="text-slate-500">Bekerja</p>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <p className="text-lg font-extrabold text-teal-700">{data.tracerResponses.filter((t) => t.activityStatus === 'Wirausaha').length}</p>
                      <p className="text-slate-500">Wirausaha</p>
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                      <p className="text-lg font-extrabold text-sky-700">{data.tracerResponses.filter((t) => t.activityStatus === 'Kuliah').length}</p>
                      <p className="text-slate-500">Kuliah</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <h3 className="text-sm font-bold text-slate-900">
                      Alumni Tercatat ({data.tracerResponses.length})
                    </h3>
                    <select
                      value={alumniMajorFilter}
                      onChange={(e) => { setAlumniMajorFilter(e.target.value); setAlumniShowAll(false); }}
                      className="text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                      aria-label="Filter jurusan alumni"
                    >
                      <option value="semua">Semua Jurusan</option>
                      {data.majors.map((m) => (
                        <option key={m.id} value={m.id}>{m.code}</option>
                      ))}
                    </select>
                  </div>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.tracerResponses
                      .filter((t) => alumniMajorFilter === 'semua' || t.majorId === alumniMajorFilter)
                      .slice(0, alumniShowAll ? undefined : 8)
                      .map((t) => {
                        const maj = data.majors.find((m) => m.id === t.majorId);
                        return (
                          <li key={t.id} className="py-2.5 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{t.alumniName}</p>
                              <p className="text-xs text-slate-500">
                                {maj?.code ?? '-'} · Lulus {t.graduationYear}
                              </p>
                            </div>
                            <div className="text-right shrink-0 max-w-[45%]">
                              <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                t.activityStatus === 'Bekerja' ? 'bg-emerald-100 text-emerald-800'
                                : t.activityStatus === 'Wirausaha' ? 'bg-teal-100 text-teal-800'
                                : t.activityStatus === 'Kuliah' ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                              }`}>
                                {t.activityStatus}
                              </span>
                              <p className="text-xs text-slate-600 mt-1 truncate">{t.workplaceOrCampus}</p>
                            </div>
                          </li>
                        );
                      })}
                  </ul>
                  {data.tracerResponses.filter((t) => alumniMajorFilter === 'semua' || t.majorId === alumniMajorFilter).length > 8 && (
                    <button
                      type="button"
                      onClick={() => setAlumniShowAll(!alumniShowAll)}
                      className="w-full py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      {alumniShowAll ? 'Tampilkan lebih sedikit' : 'Tampilkan semua alumni'}
                    </button>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Informasi ini dikelola staf/admin BKK sekolah dan tidak dapat diubah dari website.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <p className="text-base font-bold text-white">{data.tenant.name}</p>
            <p className="text-xs text-slate-400 flex items-start gap-2">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {data.tenant.address}, {data.tenant.regency}, {data.tenant.province}
              </span>
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <Phone className="w-4 h-4 shrink-0" />
              <span>{data.tenant.phone}</span>
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <Mail className="w-4 h-4 shrink-0" />
              <span>{data.tenant.email}</span>
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-white">Akses Aplikasi Sekolah</p>
            <div className="flex flex-col items-start gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigateSurface('admin')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Dasbor Internal, LMS & Presensi
              </button>
              <button
                type="button"
                onClick={() => onNavigateSurface('portal')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Portal Siswa & Orang Tua (PWA)
              </button>
              <button
                type="button"
                onClick={() => onNavigateSurface('display')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Mode Display TV Jadwal Sekolah
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-white">Agenda & Informasi</p>
            <p className="text-slate-400 flex items-center gap-2">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>
                Tahun Ajaran Aktif: {data.tenant.activeAcademicYear} · {data.tenant.activeSemester}
              </span>
            </p>
            <p className="text-slate-400 flex items-center gap-2">
              <FileText className="w-4 h-4 shrink-0" />
              <span>NPSN {data.tenant.npsn} · Status {data.tenant.status}</span>
            </p>
          </div>
        </div>
        <div className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {data.tenant.name} · Dikelola pada platform sis_smk
        </div>
      </footer>
    </div>
  );
};
