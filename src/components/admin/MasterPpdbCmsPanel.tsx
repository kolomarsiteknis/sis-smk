import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Lock,
  Mail,
  Plus,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  CmsAnnouncement,
  CmsPost,
  CounselingRecord,
  RoleId,
  SchoolTenant,
  Student,
  TenantWorkspaceData,
} from '../../types/sis';
import {
  downloadCsv,
  formatRupiah,
  getCmsCompletenessIssues,
  isAnnouncementActive,
  validateTenantProfile,
} from '../../utils/sisHelpers';
import {
  clearDisplayBgFile,
  getDisplayBgMode,
  getSlideSelection,
  loadDisplayBgFile,
  loadSlideFiles,
  saveDisplayBgFile,
  saveSlideFiles,
  setDisplayBgMode,
  setSlideSelection,
  type DisplayBgMode,
} from '../../utils/displayBg';


// Pengaturan latar Display TV — dikelola TU/Admin Website bersama CMS website publik.
const DisplayBgSettings: React.FC<{ data: TenantWorkspaceData }> = ({ data }) => {
  const [mode, setMode] = useState<DisplayBgMode>(() => getDisplayBgMode());
  const [fileName, setFileName] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const slideFileRef = useRef<HTMLInputElement>(null);
  const builtInSlides = [
    { id: 'kampus', label: 'Foto Kampus', url: data.tenant.heroImage },
    ...data.majors.map((m) => ({ id: m.id, label: `Jurusan ${m.code}`, url: m.imageUrl })),
  ].filter((x) => x.url);
  const [slideSelection, setSlideSelectionState] = useState<string[]>(
    () => getSlideSelection() ?? builtInSlides.map((x) => x.id)
  );
  const [customSlideNames, setCustomSlideNames] = useState<string[]>([]);

  useEffect(() => {
    loadSlideFiles().then((files) => setCustomSlideNames(files.map((f) => f.name)));
  }, []);

  const toggleSlide = (id: string) => {
    const next = slideSelection.includes(id)
      ? slideSelection.filter((x) => x !== id)
      : [...slideSelection, id];
    setSlideSelectionState(next);
    setSlideSelection(next);
    setSavedNote('Pilihan gambar slide tersimpan.');
  };

  const MAX_SLIDE_IMAGES = 12;
  const handleSlideFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const existing = await loadSlideFiles();
    const room = MAX_SLIDE_IMAGES - existing.length;
    if (room <= 0) {
      setSavedNote(`Slide sudah penuh (maksimal ${MAX_SLIDE_IMAGES} gambar sendiri). Hapus gambar sendiri dulu.`);
      return;
    }
    const accepted = Array.from(list).slice(0, room);
    const merged = [...existing, ...accepted];
    // Gambar baru menimpa gambar bawaan: centang bawaan dilepas otomatis.
    setSlideSelectionState([]);
    setSlideSelection([]);
    await saveSlideFiles(merged);
    setCustomSlideNames(merged.map((f) => f.name));
    setSavedNote(`${accepted.length} gambar baru masuk dan menggantikan gambar bawaan${accepted.length < list.length ? ` (${list.length - accepted.length} ditolak, batas ${MAX_SLIDE_IMAGES} gambar)` : ''}. Gambar bawaan bisa dicentang lagi manual bila mau dicampur.`);
  };

  const clearSlideFiles = async () => {
    await saveSlideFiles([]);
    setCustomSlideNames([]);
    setSavedNote('Gambar slide sendiri dihapus.');
  };

  useEffect(() => {
    loadDisplayBgFile().then((f) => setFileName(f ? f.name : null));
  }, []);

  const chooseMode = (next: DisplayBgMode) => {
    setMode(next);
    setDisplayBgMode(next);
    setSavedNote('Tersimpan. Display TV memakai latar ini saat dimuat/difokuskan ulang.');
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    await saveDisplayBgFile(file);
    setFileName(file.name);
    chooseMode(file.type.startsWith('video/') ? 'video' : 'gambar');
  };

  const removeFile = async () => {
    await clearDisplayBgFile();
    setFileName(null);
    setSavedNote('Berkas latar sendiri dihapus; gambar statik kembali ke foto kampus.');
  };

  const options: { id: DisplayBgMode; label: string; desc: string }[] = [
    { id: 'gelap', label: 'Gelap Polos', desc: 'Tanpa gambar, paling hemat dan terbaca.' },
    { id: 'gambar', label: 'Gambar Statik', desc: 'Foto kampus, atau gambar sendiri yang diunggah di sini.' },
    { id: 'slide', label: 'Slide Gambar Jurusan', desc: 'Foto kampus + foto tiap jurusan bergantian 8 detik.' },
    { id: 'video', label: 'Video', desc: 'Video MP4/WebM unggahan, diputar senyap dan berulang.' },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-bold text-slate-900">Latar Display TV Jadwal</h3>
      <p className="text-xs text-slate-600">
        Diatur di sini oleh TU/Admin Website, sama seperti website publik. Layar TV hanya
        menampilkan — tidak ada tombol pengaturan di display.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((opt) => (
          <label
            key={opt.id}
            className={`border rounded-lg p-3 text-xs cursor-pointer ${mode === opt.id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}
          >
            <span className="flex items-center gap-2 font-semibold text-slate-900">
              <input
                type="radio"
                name="display-bg-mode"
                checked={mode === opt.id}
                onChange={() => chooseMode(opt.id)}
              />
              {opt.label}
            </span>
            <span className="block text-slate-600 mt-1">{opt.desc}</span>
          </label>
        ))}
      </div>
      {(mode === 'gambar' || mode === 'video') && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
          >
            {mode === 'video' ? 'Unggah File Video…' : 'Unggah Gambar Sendiri…'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={mode === 'video' ? 'video/*' : 'image/*'}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {fileName ? (
            <>
              <span className="text-slate-600">Berkas tersimpan: <strong>{fileName}</strong></span>
              <button type="button" onClick={removeFile} className="text-red-600 hover:underline cursor-pointer">
                Hapus berkas
              </button>
            </>
          ) : (
            <span className="text-slate-500">
              {mode === 'video' ? 'Belum ada video diunggah.' : 'Belum ada gambar sendiri — memakai foto kampus.'}
            </span>
          )}
        </div>
      )}
      {mode === 'slide' && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-900">
            Pilih gambar yang ikut slide (centang = tampil di TV) — terpakai {slideSelection.length + customSlideNames.length} dari maksimal 12 gambar:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {builtInSlides.map((img) => (
              <label
                key={img.id}
                className={`border rounded-lg overflow-hidden cursor-pointer text-xs ${slideSelection.includes(img.id) ? 'border-emerald-600' : 'border-slate-200 opacity-60'}`}
              >
                <img src={img.url} alt={img.label} className="w-full h-20 object-cover" />
                <span className="flex items-center gap-1.5 px-2 py-1.5 font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={slideSelection.includes(img.id)}
                    onChange={() => toggleSlide(img.id)}
                  />
                  {img.label}
                </span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => slideFileRef.current?.click()}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium cursor-pointer"
            >
              Unggah Gambar Baru (Menggantikan Bawaan)…
            </button>
            <input
              ref={slideFileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleSlideFiles(e.target.files)}
            />
            {customSlideNames.length > 0 && (
              <>
                <span className="text-slate-600">
                  Gambar sendiri ({customSlideNames.length}): {customSlideNames.join(', ')}
                </span>
                <button type="button" onClick={clearSlideFiles} className="text-red-600 hover:underline cursor-pointer">
                  Hapus semua
                </button>
              </>
            )}
          </div>
          {slideSelection.length === 0 && customSlideNames.length === 0 && (
            <p className="text-xs text-amber-700">
              Belum ada gambar dipilih — slide akan kosong. Centang minimal satu gambar.
            </p>
          )}
        </div>
      )}
      {savedNote && <p className="text-xs text-emerald-700">{savedNote}</p>}
    </div>
  );
};

interface MasterPpdbCmsPanelProps {
  section: 'master_ppdb' | 'cms_profil' | 'perpus_bk_surat' | 'keuangan' | 'tenant_audit';
  data: TenantWorkspaceData;
  activeRole: RoleId;
  allTenantsSummary: { id: string; name: string; status: string; npsn: string }[];
  onSwitchTenant: (schoolId: string) => void;
  onCreateTenant: (payload: {
    name: string;
    npsn: string;
    status: 'Negeri' | 'Swasta';
    regency: string;
    headmaster: string;
  }) => Promise<void>;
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
  onResetSeedDb: () => Promise<void>;
}

const PAGE_SIZE = 10;

const Pagination: React.FC<{
  page: number;
  total: number;
  onPage: (page: number) => void;
}> = ({ page, total, onPage }) => {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (total <= PAGE_SIZE) return null;
  return (
    <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
      <span>
        Menampilkan {Math.min(total, (page - 1) * PAGE_SIZE + 1)}–{Math.min(total, page * PAGE_SIZE)} dari {total}
      </span>
      <span className="flex items-center gap-1.5">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="px-2.5 py-1 border border-slate-300 rounded disabled:opacity-40 cursor-pointer">‹ Sebelumnya</button>
        <span className="font-medium">{page}/{pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="px-2.5 py-1 border border-slate-300 rounded disabled:opacity-40 cursor-pointer">Berikutnya ›</button>
      </span>
    </div>
  );
};

export const MasterPpdbCmsPanel: React.FC<MasterPpdbCmsPanelProps> = ({
  section,
  data,
  activeRole,
  allTenantsSummary,
  onSwitchTenant,
  onCreateTenant,
  onUpdateTenantProfile,
  onAddAnnouncement,
  onAddPost,
  onVerifyPpdb,
  onConvertPpdbToStudent,
  onImportStudentsBatch,
  onAddCounseling,
  onLogSensitiveView,
  onRecordPayment,
  onResetSeedDb,
}) => {
  const primaryColor = data.tenant.primaryColor || '#0F4C3A';
  const today = new Date().toISOString().slice(0, 10);

  // Master & Import CSV State
  const [searchStudent, setSearchStudent] = useState('');
  const [studentMajorFilter, setStudentMajorFilter] = useState('semua');
  const [studentPage, setStudentPage] = useState(1);
  const [ppdbSearch, setPpdbSearch] = useState('');
  const [ppdbStatusFilter, setPpdbStatusFilter] = useState('semua');
  const [ppdbPage, setPpdbPage] = useState(1);
  const [csvRaw, setCsvRaw] = useState(
    'NIS,NISN,Nama,JK,KodeJurusan,NamaWali,HPWali\n260901,0099110001,Rania Azzahra,P,TJKT,Ibu Kartini,085241990001\n260902,0099110002,Budi Santoso,L,AKL,Bpk. Herman,085241990002'
  );
  const [overwriteKeys, setOverwriteKeys] = useState(false);
  const [importReport, setImportReport] = useState<string>('');

  // CMS State
  const [profileDraft, setProfileDraft] = useState<SchoolTenant>(data.tenant);
  const [annForm, setAnnForm] = useState({
    title: '',
    body: '',
    startDate: today,
    endDate: '2027-06-30',
    showInRunningText: true,
  });
  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Berita' as CmsPost['category'],
    excerpt: '',
    body: '',
  });

  // BK Confidential State
  const [bkUnlocked, setBkUnlocked] = useState(false);
  const [bkForm, setBkForm] = useState({
    studentId: data.students[0]?.id ?? '',
    topic: '',
    summary: '',
    followUp: '',
  });

  // New Tenant State
  const [newTenantForm, setNewTenantForm] = useState({
    name: '',
    npsn: '',
    status: 'Negeri' as 'Negeri' | 'Swasta',
    regency: '',
    headmaster: '',
  });

  const profileIssues = useMemo(() => validateTenantProfile(profileDraft), [profileDraft]);
  const cmsIssues = useMemo(() => getCmsCompletenessIssues(data), [data]);

  const filteredStudents = useMemo(() => {
    const q = searchStudent.toLowerCase().trim();
    return data.students.filter(
      (s) =>
        (studentMajorFilter === 'semua' || s.majorId === studentMajorFilter) &&
        (!q ||
          s.name.toLowerCase().includes(q) ||
          s.nis.includes(q) ||
          s.nisn.includes(q))
    );
  }, [data.students, searchStudent, studentMajorFilter]);

  const filteredPpdb = useMemo(() => {
    const q = ppdbSearch.toLowerCase().trim();
    return data.ppdbApplicants.filter(
      (a) =>
        (ppdbStatusFilter === 'semua' || a.selectionStatus === ppdbStatusFilter) &&
        (!q ||
          a.name.toLowerCase().includes(q) ||
          a.regNumber.toLowerCase().includes(q) ||
          a.nisn.includes(q) ||
          a.originSchool.toLowerCase().includes(q))
    );
  }, [data.ppdbApplicants, ppdbSearch, ppdbStatusFilter]);

  // CSV Preview & Validation (FR-IMP-01 & FR-IMP-02)
  const parsedCsvPreview = useMemo(() => {
    const lines = csvRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    return lines.slice(1).map((line, idx) => {
      const [nis = '', nisn = '', name = '', gender = 'L', majorCode = 'TJKT', guardianName = '', guardianPhone = ''] =
        line.split(',').map((c) => c.trim());
      const major = data.majors.find((m) => m.code.toUpperCase() === majorCode.toUpperCase());
      const duplicate = data.students.some((s) => s.nis === nis || s.nisn === nisn);
      const errors: string[] = [];
      if (!nis || !/^\d{10}$/.test(nisn)) errors.push('NIS wajib & NISN harus 10 digit');
      if (!name) errors.push('Nama kosong');
      if (!major) errors.push(`Jurusan ${majorCode} tidak ada`);
      return {
        rowNum: idx + 2,
        nis,
        nisn,
        name,
        gender: gender === 'P' ? ('P' as const) : ('L' as const),
        majorId: major?.id ?? data.majors[0]?.id ?? '',
        majorCode,
        guardianName: guardianName || 'Orang Tua',
        guardianPhone: guardianPhone || '-',
        duplicate,
        errors,
      };
    });
  }, [csvRaw, data.majors, data.students]);

  const handleRunImport = () => {
    const validRows = parsedCsvPreview.filter((r) => r.errors.length === 0);
    const toImport: Omit<Student, 'id' | 'school_id'>[] = [];
    let skippedDup = 0;

    validRows.forEach((r) => {
      if (r.duplicate && !overwriteKeys) {
        skippedDup++;
        return;
      }
      const cls =
        data.classrooms.find((c) => c.majorId === r.majorId && c.gradeLevel === 10) ??
        data.classrooms[0];
      toImport.push({
        nis: r.nis,
        nisn: r.nisn,
        name: r.name,
        gender: r.gender,
        majorId: r.majorId,
        classroomId: cls?.id ?? '',
        enrollmentHistory: [
          {
            academicYear: data.tenant.activeAcademicYear,
            classroomName: cls?.name ?? 'X',
            status: 'Aktif',
          },
        ],
        guardianName: r.guardianName,
        guardianPhone: r.guardianPhone,
        address: data.tenant.regency,
        status: 'aktif',
        qrToken: `${data.tenant.npsn}-${r.nis}`,
        qrActive: true,
        isDummySeed: false,
      });
    });

    onImportStudentsBatch(toImport, overwriteKeys);
    const invalidCount = parsedCsvPreview.filter((r) => r.errors.length > 0).length;
    setImportReport(
      `Impor selesai: ${toImport.length} baris diproses, ${skippedDup} konflik kunci dilewati (FR-IMP-02), ${invalidCount} baris gagal validasi.`
    );
  };

  const handleExportDapodikStudents = () => {
    downloadCsv(
      `format_bantu_dapodik_${data.tenant.id}.csv`,
      ['NIS', 'NISN', 'Nama Lengkap', 'L/P', 'Rombel', 'Jurusan', 'Nama Wali', 'Status'],
      data.students.map((s) => [
        s.nis,
        s.nisn,
        s.name,
        s.gender,
        data.classrooms.find((c) => c.id === s.classroomId)?.name ?? '',
        data.majors.find((m) => m.id === s.majorId)?.code ?? '',
        s.guardianName,
        s.status,
      ])
    );
  };

  if (section === 'master_ppdb') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-950">
              Master Data, PPDB & Impor/Ekspor Excel-CSV (Modul C, D, V)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Satu sumber data terpusat. Pendaftar PPDB yang daftar ulang otomatis menjadi siswa aktif tanpa input ulang.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportDapodikStudents}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Format Bantu Dapodik (CSV)
          </button>
        </div>

        {/* PPDB Verification & Conversion */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Verifikasi PPDB & Konversi Menjadi Siswa Aktif ({filteredPpdb.length} dari {data.ppdbApplicants.length})
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={ppdbSearch}
                onChange={(e) => { setPpdbSearch(e.target.value); setPpdbPage(1); }}
                placeholder="Cari nama / no. daftar / asal sekolah…"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-56"
              />
              <select
                value={ppdbStatusFilter}
                onChange={(e) => { setPpdbStatusFilter(e.target.value); setPpdbPage(1); }}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="semua">Semua status</option>
                <option value="proses">Proses</option>
                <option value="diterima">Diterima</option>
                <option value="cadangan">Cadangan</option>
                <option value="ditolak">Ditolak</option>
                <option value="daftar_ulang">Daftar ulang</option>
              </select>
            </div>
          </div>
          {data.ppdbApplicants.length === 0 ? (
            <p className="text-xs text-slate-500">
              Belum ada pendaftar PPDB. Uji pengisian melalui halaman publik PPDB Online.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">No. Daftar</th>
                    <th className="py-2 pr-3">Calon Siswa & Asal</th>
                    <th className="py-2 pr-3">Pilihan Jurusan</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Tindakan Panitia / TU</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPpdb.slice((ppdbPage - 1) * PAGE_SIZE, ppdbPage * PAGE_SIZE).map((app) => {
                    const maj = data.majors.find((m) => m.id === app.majorId);
                    return (
                      <tr key={app.id}>
                        <td className="py-2.5 pr-3 font-mono text-slate-700">{app.regNumber}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">{app.name}</p>
                          <p className="text-slate-500">
                            NISN {app.nisn} · {app.originSchool}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3 font-medium">{maj?.code ?? '-'}</td>
                        <td className="py-2.5 pr-3">
                          Berkas: <strong>{app.docStatus}</strong> · Seleksi:{' '}
                          <strong className="uppercase">{app.selectionStatus}</strong>
                        </td>
                        <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                          {app.selectionStatus !== 'daftar_ulang' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onVerifyPpdb(app.id, 'terverifikasi', 'diterima')}
                                className="px-2.5 py-1 bg-emerald-700 text-white rounded cursor-pointer"
                              >
                                Terima
                              </button>
                              <button
                                type="button"
                                onClick={() => onVerifyPpdb(app.id, 'kurang_berkas', 'cadangan')}
                                className="px-2.5 py-1 border border-slate-300 rounded cursor-pointer"
                              >
                                Cadangan
                              </button>
                              {app.selectionStatus === 'diterima' && (
                                <button
                                  type="button"
                                  onClick={() => onConvertPpdbToStudent(app.id)}
                                  style={{ backgroundColor: primaryColor }}
                                  className="px-2.5 py-1 text-white font-semibold rounded cursor-pointer"
                                >
                                  Daftar Ulang → Siswa Aktif
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-emerald-700 font-bold">
                              Sudah Menjadi Siswa Aktif
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {data.ppdbApplicants.length > 0 && filteredPpdb.length === 0 && (
            <p className="text-xs text-slate-500">Tidak ada pendaftar yang cocok dengan pencarian/filter.</p>
          )}
          <Pagination page={ppdbPage} total={filteredPpdb.length} onPage={setPpdbPage} />
        </div>

        {/* Impor CSV dengan Pratinjau & Resolusi Konflik (FR-IMP-01 & 02) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              Impor Data Siswa (CSV / Excel) dengan Validasi Baris
            </h3>
            <textarea
              rows={5}
              value={csvRaw}
              onChange={(e) => setCsvRaw(e.target.value)}
              className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={overwriteKeys}
                  onChange={(e) => setOverwriteKeys(e.target.checked)}
                />
                <span>Timpa data jika NIS/NISN sudah ada (tidak menimpa diam-diam)</span>
              </label>
              <button
                type="button"
                onClick={handleRunImport}
                style={{ backgroundColor: primaryColor }}
                className="px-4 py-2 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Jalankan Impor Tervalidasi
              </button>
            </div>
            {importReport && (
              <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                {importReport}
              </p>
            )}
            <div className="space-y-1 text-[11px]">
              {parsedCsvPreview.map((r) => (
                <div
                  key={r.rowNum}
                  className={`p-2 rounded border ${
                    r.errors.length > 0
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : r.duplicate
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  Baris {r.rowNum}: {r.name || '-'} ({r.nis} / {r.nisn}) ·{' '}
                  {r.errors.length > 0
                    ? `Gagal: ${r.errors.join(', ')}`
                    : r.duplicate
                    ? 'Konflik NIS/NISN terdeteksi'
                    : 'Valid siap masuk'}
                </div>
              ))}
            </div>
          </div>

          {/* Master Siswa Pencarian */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Master Siswa Aktif ({data.students.length} rekaman)
              </h3>
              <div className="flex items-center gap-2">
                <select
                  value={studentMajorFilter}
                  onChange={(e) => { setStudentMajorFilter(e.target.value); setStudentPage(1); }}
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="semua">Semua jurusan</option>
                  {data.majors.map((m) => (
                    <option key={m.id} value={m.id}>{m.code}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={searchStudent}
                  onChange={(e) => { setSearchStudent(e.target.value); setStudentPage(1); }}
                  placeholder="Cari nama / NIS / NISN..."
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-2">NIS</th>
                    <th className="py-2 pr-2">Nama Siswa</th>
                    <th className="py-2 pr-2">Rombel</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.slice((studentPage - 1) * PAGE_SIZE, studentPage * PAGE_SIZE).map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-2 font-mono text-slate-600">{s.nis}</td>
                      <td className="py-2 pr-2 font-medium text-slate-900">{s.name}</td>
                      <td className="py-2 pr-2 text-slate-600">
                        {data.classrooms.find((c) => c.id === s.classroomId)?.name ?? '-'}
                      </td>
                      <td className="py-2 text-emerald-700 font-medium">{s.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredStudents.length === 0 && (
                <p className="text-xs text-slate-500 py-4 text-center">Tidak ada siswa yang cocok dengan pencarian/filter.</p>
              )}
            </div>
            <Pagination page={studentPage} total={filteredStudents.length} onPage={setStudentPage} />
          </div>
        </div>
      </div>
    );
  }

  if (section === 'cms_profil') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            CMS Website Publik, Masa Tayang & Identitas Tenant (Modul A & B)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Profil sekolah menjadi sumber tunggal untuk website, kop surat rapor, dan sertifikat. Pengumuman kedaluwarsa otomatis disembunyikan dari publik.
          </p>
        </div>

        {/* Dasbor Kelengkapan CMS & Validasi Profil (FR-CMS-10 & FR-TEN-04) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <p className="font-bold text-slate-900">Audit Kelengkapan Profil Sekolah (FR-TEN-04)</p>
            {profileIssues.length === 0 ? (
              <p className="text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Profil resmi sekolah lengkap dan tervalidasi (0 placeholder).
              </p>
            ) : (
              profileIssues.map((iss, i) => (
                <p key={i} className="text-amber-700 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {iss}
                </p>
              ))
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <p className="font-bold text-slate-900">Monitor Konten CMS (FR-CMS-10)</p>
            <p className="text-slate-600">
              Halaman wajib kosong: <strong>{cmsIssues.emptySections.length}</strong>{' '}
              {cmsIssues.emptySections.length > 0 && `(${cmsIssues.emptySections.join(', ')})`}
            </p>
            <p className="text-slate-600">
              Pengumuman terarsip otomatis (kedaluwarsa):{' '}
              <strong>{cmsIssues.expiredAnnouncements}</strong> · Draf berita:{' '}
              <strong>{cmsIssues.draftPosts}</strong>
            </p>
          </div>
        </div>

        <DisplayBgSettings data={data} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Edit Profil Sekolah */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Identitas Resmi Sekolah (Sumber Tunggal)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Sekolah</label>
                <input
                  type="text"
                  value={profileDraft.name}
                  onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">NPSN (8 digit)</label>
                <input
                  type="text"
                  value={profileDraft.npsn}
                  onChange={(e) => setProfileDraft({ ...profileDraft, npsn: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Telepon Resmi</label>
                <input
                  type="text"
                  value={profileDraft.phone}
                  onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={profileDraft.email}
                  onChange={(e) => setProfileDraft({ ...profileDraft, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Kepala Sekolah</label>
                <input
                  type="text"
                  value={profileDraft.headmaster}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, headmaster: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Visi Sekolah</label>
                <textarea
                  rows={2}
                  value={profileDraft.vision}
                  onChange={(e) => setProfileDraft({ ...profileDraft, vision: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={profileDraft.financeConfig.enabled}
                    onChange={(e) =>
                      setProfileDraft({
                        ...profileDraft,
                        financeConfig: {
                          ...profileDraft.financeConfig,
                          enabled: e.target.checked,
                          mode: e.target.checked ? 'full' : 'off',
                        },
                      })
                    }
                  />
                  <span>Aktifkan Modul Keuangan Sekolah (FR-KEU-01)</span>
                </label>
                <button
                  type="button"
                  onClick={() => onUpdateTenantProfile(profileDraft)}
                  style={{ backgroundColor: primaryColor }}
                  className="px-4 py-2 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Simpan Profil Tenant
                </button>
              </div>
            </div>
          </div>

          {/* Pengumuman Berjangka Waktu & Berita */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Buat Pengumuman Berjangka Waktu (FR-CMS-05)
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!annForm.title.trim()) return;
                  onAddAnnouncement({ ...annForm, createdBy: 'Admin Website' });
                  setAnnForm((prev) => ({ ...prev, title: '', body: '' }));
                }}
                className="space-y-2.5 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Judul Pengumuman"
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Isi ringkas pengumuman..."
                  value={annForm.body}
                  onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={annForm.startDate}
                    onChange={(e) => setAnnForm({ ...annForm, startDate: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    type="date"
                    value={annForm.endDate}
                    onChange={(e) => setAnnForm({ ...annForm, endDate: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                >
                  Terbitkan Pengumuman
                </button>
              </form>

              <div className="pt-2 divide-y divide-slate-100 text-xs">
                {data.announcements.map((a) => {
                  const active = isAnnouncementActive(a, today);
                  return (
                    <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">{a.title}</span>
                      <span className={active ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                        {active ? `Aktif s.d. ${a.endDate}` : `Kedaluwarsa (${a.endDate})`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Terbitkan Berita / Artikel</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!postForm.title.trim()) return;
                  onAddPost({
                    ...postForm,
                    author: 'Admin Website / Humas',
                    status: 'published',
                    publishedAt: today,
                  });
                  setPostForm({ title: '', category: 'Berita', excerpt: '', body: '' });
                }}
                className="space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Judul Berita"
                    value={postForm.title}
                    onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                    className="col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <select
                    value={postForm.category}
                    onChange={(e) =>
                      setPostForm({ ...postForm, category: e.target.value as CmsPost['category'] })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Berita">Berita</option>
                    <option value="Praktisi Industri">Praktisi Industri</option>
                    <option value="Agenda">Agenda</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ringkasan singkat untuk beranda"
                  value={postForm.excerpt}
                  onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                >
                  Terbitkan Berita ke Web Publik
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'perpus_bk_surat') {
    const canViewBk = ['guru_bk', 'kepala_sekolah', 'wali_kelas'].includes(activeRole);
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Perpustakaan, BK Rahasia & Persuratan (Modul P, Q, S)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Catatan konseling BK hanya dapat diakses oleh peran berwenang dan setiap pembukaan data tercatat otomatis di Audit Log.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* BK Rahasia */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600" />
              Catatan Konseling BK Rahasia (FR-BKP-01)
            </h3>
            {!canViewBk ? (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
                Akses Ditolak (RBAC): Peran aktif Anda tidak berwenang membuka catatan konseling BK. Ubah peran ke Guru BK, Kepala Sekolah, atau Wali Kelas untuk mengakses.
              </div>
            ) : !bkUnlocked ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs">
                <p className="text-slate-700">
                  Setiap akses ke catatan konseling rahasia dicatat di Audit Log sistem.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onLogSensitiveView(
                      'BK Rahasia',
                      `Membuka arsip catatan konseling siswa sebagai ${activeRole}.`
                    );
                    setBkUnlocked(true);
                  }}
                  style={{ backgroundColor: primaryColor }}
                  className="px-4 py-2 text-white font-semibold rounded-lg cursor-pointer"
                >
                  Catat Audit & Buka Catatan BK
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bkForm.topic.trim() || !bkForm.summary.trim()) return;
                    onAddCounseling({
                      studentId: bkForm.studentId,
                      counselorName: 'Rina Marlina, S.Pd.',
                      date: today,
                      topic: bkForm.topic,
                      summary: bkForm.summary,
                      followUp: bkForm.followUp || 'Pemantauan lanjutan',
                    });
                    setBkForm((prev) => ({ ...prev, topic: '', summary: '', followUp: '' }));
                  }}
                  className="space-y-2.5 text-xs border-b border-slate-100 pb-4"
                >
                  <select
                    value={bkForm.studentId}
                    onChange={(e) => setBkForm({ ...bkForm, studentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {data.students.slice(0, 15).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Topik Konseling"
                    value={bkForm.topic}
                    onChange={(e) => setBkForm({ ...bkForm, topic: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Ringkasan konseling (rahasia)..."
                    value={bkForm.summary}
                    onChange={(e) => setBkForm({ ...bkForm, summary: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="px-4 py-2 text-white font-semibold rounded-lg cursor-pointer"
                  >
                    Simpan Catatan BK
                  </button>
                </form>

                <div className="divide-y divide-slate-100 text-xs">
                  {data.counselingRecords.map((rec) => {
                    const stu = data.students.find((s) => s.id === rec.studentId);
                    return (
                      <div key={rec.id} className="py-2.5 space-y-1">
                        <p className="font-bold text-slate-900">
                          {stu?.name} · {rec.topic} ({rec.date})
                        </p>
                        <p className="text-slate-600">{rec.summary}</p>
                        <p className="text-slate-500">Tindak lanjut: {rec.followUp}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Surat Menyurat & Perpustakaan */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Agenda Surat Masuk & Keluar ({data.letters.length})
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {data.letters.map((l) => (
                  <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-slate-500">
                        {l.direction} · {l.letterNumber}
                      </p>
                      <p className="font-semibold text-slate-900">{l.subject}</p>
                      <p className="text-slate-600">{l.counterparty}</p>
                    </div>
                    <span className="font-medium text-emerald-700 shrink-0">{l.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Sirkulasi Perpustakaan Bina Ilmu
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {data.libraryLoans.map((ln) => {
                  const bk = data.libraryBooks.find((b) => b.id === ln.bookId);
                  return (
                    <div key={ln.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{bk?.title ?? '-'}</p>
                        <p className="text-slate-600">
                          Peminjam: {ln.borrowerName} ({ln.borrowerClass})
                        </p>
                      </div>
                      <span className="text-slate-500 tabular-nums">Jatuh tempo {ln.dueDate}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'keuangan') {
    const totalTagihan = data.invoices.reduce((acc, i) => acc + i.amount, 0);
    const totalMasuk = data.invoices.reduce((acc, i) => acc + i.paidAmount, 0);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-950">
              Keuangan Sekolah Opsional (Modul J)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Status Modul Keuangan Tenant {data.tenant.shortName}:{' '}
              <strong>{data.tenant.financeConfig.enabled ? 'Aktif' : 'Nonaktif'}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateTenantProfile({
                financeConfig: {
                  ...data.tenant.financeConfig,
                  enabled: !data.tenant.financeConfig.enabled,
                  mode: !data.tenant.financeConfig.enabled ? 'full' : 'off',
                },
              })
            }
            className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg cursor-pointer"
          >
            {data.tenant.financeConfig.enabled
              ? 'Nonaktifkan Modul Keuangan'
              : 'Aktifkan Modul Keuangan'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Tagihan Terbit</p>
            <p className="text-2xl font-bold text-slate-950 mt-1">{formatRupiah(totalTagihan)}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Penerimaan Tercatat</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{formatRupiah(totalMasuk)}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Tunggakan Berjalan</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {formatRupiah(Math.max(0, totalTagihan - totalMasuk))}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Daftar Tagihan & Pencatatan Pembayaran Manual (Bendahara)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3">No. Tagihan</th>
                  <th className="py-2 pr-3">Siswa</th>
                  <th className="py-2 pr-3">Jenis & Periode</th>
                  <th className="py-2 pr-3 text-right">Nominal</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {data.invoices.map((inv) => {
                  const stu = data.students.find((s) => s.id === inv.studentId);
                  return (
                    <tr key={inv.id}>
                      <td className="py-2.5 pr-3 font-mono">{inv.invoiceNumber}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {stu?.name ?? '-'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {inv.feeType} · {inv.periodLabel}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold">
                        {formatRupiah(inv.amount)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={
                            inv.status === 'lunas'
                              ? 'text-emerald-700 font-bold'
                              : 'text-amber-700 font-bold'
                          }
                        >
                          {inv.status === 'lunas'
                            ? `Lunas (${inv.receiptNo ?? ''})`
                            : 'Belum Lunas'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {inv.status !== 'lunas' && (
                          <button
                            type="button"
                            onClick={() => onRecordPayment(inv.id, 'Tunai')}
                            style={{ backgroundColor: primaryColor }}
                            className="px-3 py-1 text-white font-semibold rounded cursor-pointer"
                          >
                            Catat Lunas (Tunai)
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Default: tenant_audit (Multi-Tenant Isolation Switcher + Create Tenant + Audit Log + Local File Export)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Multi-Tenant Sekolah, Isolasi Data & Audit Log (Modul A & W)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Setiap sekolah adalah tenant terisolasi berdasarkan <code className="font-mono">school_id</code> dan tersimpan lokal pada berkas <code className="font-mono">data/sis_smk_db.json</code>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              // Unduh dari data di memori agar bekerja juga pada demo statis.
              const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: 'application/json',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `sis_smk_${data.tenant.id}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Berkas JSON Tenant
          </button>
          <button
            type="button"
            onClick={onResetSeedDb}
            className="px-3.5 py-2 text-xs font-semibold border border-red-200 text-red-700 bg-red-50 rounded-lg cursor-pointer"
          >
            Reset ke Seed Awal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Daftar Tenant Sekolah Terdaftar ({allTenantsSummary.length})
            </h3>
            <div className="space-y-2">
              {allTenantsSummary.map((t) => (
                <div
                  key={t.id}
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                    t.id === data.tenant.id
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-950 truncate">{t.name}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      NPSN {t.npsn} · {t.status} · ID: {t.id}
                    </p>
                  </div>
                  {t.id === data.tenant.id ? (
                    <span className="text-xs font-semibold text-emerald-700 shrink-0">
                      Aktif
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSwitchTenant(t.id)}
                      className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-md cursor-pointer shrink-0"
                    >
                      Pindah Tenant
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Buat Tenant Sekolah Baru (FR-TEN-01)
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newTenantForm.name.trim() || !/^\d{8}$/.test(newTenantForm.npsn.trim()))
                  return;
                await onCreateTenant(newTenantForm);
                setNewTenantForm({
                  name: '',
                  npsn: '',
                  status: 'Negeri',
                  regency: '',
                  headmaster: '',
                });
              }}
              className="space-y-2.5 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Nama SMK Baru"
                value={newTenantForm.name}
                onChange={(e) => setNewTenantForm({ ...newTenantForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="NPSN (8 digit)"
                  value={newTenantForm.npsn}
                  onChange={(e) => setNewTenantForm({ ...newTenantForm, npsn: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <select
                  value={newTenantForm.status}
                  onChange={(e) =>
                    setNewTenantForm({
                      ...newTenantForm,
                      status: e.target.value as 'Negeri' | 'Swasta',
                    })
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Negeri">Negeri</option>
                  <option value="Swasta">Swasta</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Kabupaten / Kota"
                value={newTenantForm.regency}
                onChange={(e) =>
                  setNewTenantForm({ ...newTenantForm, regency: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Nama Kepala Sekolah"
                value={newTenantForm.headmaster}
                onChange={(e) =>
                  setNewTenantForm({ ...newTenantForm, headmaster: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Buat & Aktifkan Tenant Terisolasi
              </button>
            </form>
          </div>
        </div>

        {/* Audit Log Imutabel (FR-SET-02) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            Audit Log Aktivitas Penting ({data.auditLogs.length})
          </h3>
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {data.auditLogs.map((log) => (
              <div key={log.id} className="py-3 text-xs space-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {log.targetModule} · {log.action}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {log.timestamp.slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                <p className="text-slate-700">{log.detail}</p>
                <p className="text-slate-500">
                  Pelaku: {log.actorName} ({log.actorRole})
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
