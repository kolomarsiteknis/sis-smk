import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  Printer,
  QrCode,
  Send,
  Timer,
} from 'lucide-react';
import type {
  AppSurface,
  CbtAttempt,
  LeaveRequest,
  LmsSubmission,
  PklJournal,
  TenantWorkspaceData,
} from '../types/sis';
import { QrMatrixSvg } from './QrMatrixSvg';
import { formatRupiah, isAnnouncementActive } from '../utils/sisHelpers';

interface StudentParentPortalProps {
  data: TenantWorkspaceData;
  onNavigateSurface: (surface: AppSurface) => void;
  onSubmitLeaveRequest: (req: Omit<LeaveRequest, 'id' | 'school_id' | 'status'>) => void;
  onSubmitLmsTask: (sub: Omit<LmsSubmission, 'id' | 'school_id' | 'submittedAt' | 'syncedToGrade'>) => void;
  onSubmitCbtAttempt: (attempt: Omit<CbtAttempt, 'id' | 'school_id' | 'submittedAt' | 'pulledToGradeBook'>) => void;
  onSubmitPklJournal: (journal: Omit<PklJournal, 'id' | 'school_id' | 'mentorValidated'>) => void;
}

type PortalTab = 'ringkasan' | 'lms_cbt' | 'presensi_izin' | 'nilai_portofolio' | 'pkl_keuangan';

export const StudentParentPortal: React.FC<StudentParentPortalProps> = ({
  data,
  onNavigateSurface,
  onSubmitLeaveRequest,
  onSubmitLmsTask,
  onSubmitCbtAttempt,
  onSubmitPklJournal,
}) => {
  const [viewerMode, setViewerMode] = useState<'siswa' | 'orang_tua'>('siswa');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    data.students[0]?.id ?? ''
  );
  const [activeTab, setActiveTab] = useState<PortalTab>('ringkasan');

  const [leaveForm, setLeaveForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'Sakit' as 'Sakit' | 'Izin',
    reason: '',
    attachmentName: 'surat_keterangan_ortu.pdf',
  });
  const [leaveFeedback, setLeaveFeedback] = useState('');

  const [taskAnswer, setTaskAnswer] = useState<Record<string, string>>({});
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});

  const [journalForm, setJournalForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    activity: '',
    hours: 7,
  });

  const activeStudent =
    data.students.find((s) => s.id === selectedStudentId) ?? data.students[0];

  const classroom = data.classrooms.find((c) => c.id === activeStudent?.classroomId);
  const major = data.majors.find((m) => m.id === activeStudent?.majorId);

  const studentSchedules = useMemo(
    () =>
      data.schedules.filter(
        (s) => s.classroomId === activeStudent?.classroomId && s.status === 'published'
      ),
    [data.schedules, activeStudent]
  );

  const studentAttendance = useMemo(
    () => data.attendance.filter((a) => a.studentId === activeStudent?.id),
    [data.attendance, activeStudent]
  );

  const studentLeaves = useMemo(
    () => data.leaveRequests.filter((l) => l.studentId === activeStudent?.id),
    [data.leaveRequests, activeStudent]
  );

  const studentMaterials = useMemo(
    () => data.lmsMaterials.filter((m) => m.classroomId === activeStudent?.classroomId),
    [data.lmsMaterials, activeStudent]
  );

  const studentAssignments = useMemo(
    () => data.lmsAssignments.filter((a) => a.classroomId === activeStudent?.classroomId),
    [data.lmsAssignments, activeStudent]
  );

  const studentExams = useMemo(
    () =>
      data.cbtExams.filter(
        (e) => e.classroomId === activeStudent?.classroomId && e.status === 'aktif'
      ),
    [data.cbtExams, activeStudent]
  );

  const studentGrades = useMemo(
    () => data.grades.filter((g) => g.studentId === activeStudent?.id),
    [data.grades, activeStudent]
  );

  const studentPkl = useMemo(
    () => data.pklPlacements.find((p) => p.studentId === activeStudent?.id),
    [data.pklPlacements, activeStudent]
  );

  const studentJournals = useMemo(
    () => data.pklJournals.filter((j) => j.studentId === activeStudent?.id),
    [data.pklJournals, activeStudent]
  );

  const studentInvoices = useMemo(
    () => data.invoices.filter((inv) => inv.studentId === activeStudent?.id),
    [data.invoices, activeStudent]
  );

  const today = new Date().toISOString().slice(0, 10);
  const activeAnnouncements = useMemo(
    () => data.announcements.filter((a) => isAnnouncementActive(a, today)),
    [data.announcements, today]
  );

  if (!activeStudent) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 max-w-md">
          <p className="text-base font-bold text-slate-900">Belum Ada Siswa Terdaftar</p>
          <p className="text-sm text-slate-600">
            Tambahkan data siswa di Master Data atau selesaikan pendaftaran PPDB terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => onNavigateSurface('admin')}
            className="px-4 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg cursor-pointer"
          >
            Kembali ke Dasbor
          </button>
        </div>
      </div>
    );
  }

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.reason.trim()) return;
    onSubmitLeaveRequest({
      studentId: activeStudent.id,
      parentName: activeStudent.guardianName,
      ...leaveForm,
    });
    setLeaveFeedback('Pengajuan izin berhasil dikirim ke Wali Kelas untuk diverifikasi.');
    setLeaveForm((prev) => ({ ...prev, reason: '' }));
  };

  const handleFinishExam = (examId: string) => {
    const exam = data.cbtExams.find((e) => e.id === examId);
    if (!exam) return;
    let correct = 0;
    exam.questions.forEach((q) => {
      if (examAnswers[q.id] === q.correctIndex) correct++;
    });
    const score = Math.round((correct / Math.max(1, exam.questions.length)) * 100);
    onSubmitCbtAttempt({
      examId,
      studentId: activeStudent.id,
      score,
      correctCount: correct,
      totalQuestions: exam.questions.length,
    });
    setActiveExamId(null);
    setExamAnswers({});
  };

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  if (!activeStudent) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-8 max-w-md text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-950">Belum ada data siswa</h1>
          <p className="text-sm text-slate-600">
            Portal siswa & orang tua akan aktif setelah admin sekolah mengisi data siswa dan rombel.
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <button type="button" onClick={() => onNavigateSurface('admin')} className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer" style={{ backgroundColor: primaryColor }}>
              Ke Dasbor Sekolah
            </button>
            <button type="button" onClick={() => onNavigateSurface('public')} className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg cursor-pointer">
              Ke Website Sekolah
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] pb-20 md:pb-10">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigateSurface('public')}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
              title="Ke Website Sekolah"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-base text-slate-900 truncate">
              Portal {viewerMode === 'siswa' ? 'Siswa' : 'Orang Tua'} · {data.tenant.shortName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewerMode('siswa')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  viewerMode === 'siswa'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Akun Siswa
              </button>
              <button
                type="button"
                onClick={() => { setViewerMode('orang_tua'); if (activeTab === 'lms_cbt') setActiveTab('ringkasan'); }}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  viewerMode === 'orang_tua'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Akun Orang Tua
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSurface('admin')}
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Dasbor Sekolah
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Student Selector (supports multi-child parent FR-POR-03 & easy demo switching) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {viewerMode === 'orang_tua'
                ? `Wali: ${activeStudent.guardianName} (Pilih Anak Terhubung)`
                : 'Profil Siswa Aktif'}
            </p>
            <h1 className="text-xl font-bold text-slate-950 mt-0.5">
              {activeStudent.name}
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              NIS <span className="font-mono">{activeStudent.nis}</span> · Rombel{' '}
              <strong>{classroom?.name ?? '-'}</strong> · {major?.code ?? '-'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={activeStudent.id}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white max-w-xs"
            >
              {data.students.slice(0, 12).map((s) => {
                const cls = data.classrooms.find((c) => c.id === s.classroomId)?.name ?? '';
                return (
                  <option key={s.id} value={s.id}>
                    {s.name} ({cls})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:flex items-center gap-2 border-b border-slate-200 pb-2">
          {(
            viewerMode === 'siswa'
              ? ([
                  ['ringkasan', 'Kartu QR & Jadwal'],
                  ['lms_cbt', 'LMS & Ujian CBT'],
                  ['presensi_izin', 'Presensi Saya'],
                  ['nilai_portofolio', 'Nilai, Rapor & Portofolio'],
                  ['pkl_keuangan', 'Jurnal PKL'],
                ] as [PortalTab, string][])
              : ([
                  ['ringkasan', 'Pantauan Anak'],
                  ['presensi_izin', 'Presensi & Pengajuan Izin'],
                  ['nilai_portofolio', 'Nilai & Rapor Anak'],
                  [
                    'pkl_keuangan',
                    data.tenant.financeConfig.enabled ? 'PKL & Tagihan' : 'PKL Anak',
                  ],
                ] as [PortalTab, string][])
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab 1: Ringkasan + Kartu Pelajar Digital QR */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            {viewerMode === 'orang_tua' ? (
              <section aria-label="Ringkasan pantauan anak" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Kehadiran Terakhir</p>
                  <p className="text-lg font-bold text-slate-950 mt-1">
                    {studentAttendance[0]
                      ? studentAttendance[0].status === 'H' ? 'Hadir' : studentAttendance[0].status === 'S' ? 'Sakit' : studentAttendance[0].status === 'I' ? 'Izin' : 'Alpa'
                      : 'Belum ada catatan'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{studentAttendance[0]?.date ?? '—'}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Rekap Kehadiran</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">
                    {studentAttendance.filter((a) => a.status === 'H').length} hadir
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">dari {studentAttendance.length} catatan presensi</p>
                </div>
                <button type="button" onClick={() => setActiveTab('presensi_izin')} className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 cursor-pointer">
                  <p className="text-xs text-slate-500">Pengajuan Izin</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">
                    {studentLeaves.filter((l) => l.status === 'menunggu').length} menunggu
                  </p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>Ajukan izin / sakit →</p>
                </button>
                <button type="button" onClick={() => setActiveTab('pkl_keuangan')} className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 cursor-pointer">
                  <p className="text-xs text-slate-500">Tagihan Belum Lunas</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">
                    {data.tenant.financeConfig.enabled
                      ? formatRupiah(studentInvoices.filter((i) => i.status !== 'lunas').reduce((sum, i) => sum + (i.amount - i.paidAmount), 0))
                      : 'Tidak ada'}
                  </p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>Lihat rincian tagihan →</p>
                </button>
              </section>
            ) : (
              <section aria-label="Ringkasan belajar siswa" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <button type="button" onClick={() => setActiveTab('lms_cbt')} className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 cursor-pointer">
                  <p className="text-xs text-slate-500">Tugas LMS</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">{studentAssignments.length} tugas</p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>Buka LMS →</p>
                </button>
                <button type="button" onClick={() => setActiveTab('lms_cbt')} className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 cursor-pointer">
                  <p className="text-xs text-slate-500">Ujian CBT Aktif</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">{studentExams.length} paket</p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>Lihat ujian →</p>
                </button>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Jadwal Rombel</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">{studentSchedules.length} sesi</p>
                  <p className="text-xs text-slate-500 mt-0.5">per minggu · {classroom?.name ?? '-'}</p>
                </div>
                <button type="button" onClick={() => setActiveTab('pkl_keuangan')} className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 cursor-pointer">
                  <p className="text-xs text-slate-500">Jurnal PKL</p>
                  <p className="text-lg font-bold text-slate-950 mt-1 tabular-nums">{studentJournals.length} entri</p>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>Isi jurnal →</p>
                </button>
              </section>
            )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Digital Student ID & QR Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-slate-700" />
                  Kartu Pelajar Digital (QR Presensi)
                </h2>
                <span
                  className={`text-xs font-semibold ${
                    activeStudent.qrActive ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {activeStudent.qrActive ? 'Token Aktif' : 'Dinonaktifkan'}
                </span>
              </div>

              {/* Kartu fisik siap cetak (CR80) */}
              <div className="student-card-print border border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm max-w-[430px] mx-auto w-full">
                <div className="px-4 py-2.5 text-white flex items-center justify-between gap-3" style={{ backgroundColor: primaryColor }}>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-widest opacity-80">Kartu Pelajar</p>
                    <p className="text-sm font-bold truncate">{data.tenant.name}</p>
                  </div>
                  <GraduationCap className="w-7 h-7 shrink-0 opacity-90" />
                </div>
                <div className="p-4 flex items-center gap-4">
                  <div className="shrink-0 text-center">
                    <div
                      className="w-16 h-20 rounded-md flex items-center justify-center text-white text-xl font-bold mx-auto"
                      style={{ backgroundColor: primaryColor }}
                      aria-label="Foto siswa"
                    >
                      {activeStudent.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </div>
                    <p className="text-[9px] text-slate-400 mt-1">Foto 3×4</p>
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-base font-bold text-slate-950 leading-tight">{activeStudent.name}</p>
                    <p className="text-xs text-slate-600">NIS {activeStudent.nis} · NISN {activeStudent.nisn}</p>
                    <p className="text-xs text-slate-600">{major?.name ?? '-'}</p>
                    <p className="text-xs text-slate-600">
                      Rombel {classroom?.name ?? '-'} · TA {data.tenant.activeAcademicYear}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400 pt-1">{activeStudent.qrToken}</p>
                  </div>
                  <div className="shrink-0 text-center">
                    {activeStudent.qrActive ? (
                      <QrMatrixSvg value={activeStudent.qrToken} size={92} darkColor="#0F172A" />
                    ) : (
                      <div className="w-[92px] h-[92px] rounded border border-red-200 bg-red-50 flex items-center justify-center text-center p-2 text-[10px] text-red-700">
                        QR Dinonaktifkan (Hilang)
                      </div>
                    )}
                    <p className="text-[9px] text-slate-400 mt-1">Pindai untuk presensi</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => {
                    document.body.classList.add('print-student-card');
                    const cleanup = () => {
                      document.body.classList.remove('print-student-card');
                      window.removeEventListener('afterprint', cleanup);
                    };
                    window.addEventListener('afterprint', cleanup);
                    window.print();
                    setTimeout(cleanup, 1000);
                  }}
                  style={{ backgroundColor: primaryColor }}
                  className="px-4 py-2 text-xs font-semibold text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak Kartu (85,6 × 54 mm)
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Kode QR hanya berisi token kehadiran (bukan data pribadi). Guru memindai kartu ini saat sesi pembelajaran berlangsung.
              </p>
            </div>

            {/* Jadwal & Pengumuman */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-700" />
                  Jadwal Pelajaran Rombel {classroom?.name}
                </h2>
                {studentSchedules.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Jadwal rombel ini belum diterbitkan pada semester berjalan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {studentSchedules.map((slot) => {
                      const subj = data.subjects.find((s) => s.id === slot.subjectId);
                      const teacher = data.teachers.find((t) => t.id === slot.teacherId);
                      const room = data.rooms.find((r) => r.id === slot.roomId);
                      return (
                        <div key={slot.id} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              {slot.day} · Jam ke-{slot.periodNumber} ({slot.startTime}–{slot.endTime})
                            </p>
                            <p className="text-sm font-bold text-slate-900">
                              {subj?.name ?? '-'}
                            </p>
                            <p className="text-xs text-slate-600">
                              {teacher?.name ?? '-'} · {room?.name ?? '-'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-950">Pengumuman Sekolah Aktif</h3>
                {activeAnnouncements.map((a) => (
                  <div key={a.id} className="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
                    <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          </div>
        )}

        {/* Tab 2: LMS & CBT (khusus siswa) */}
        {activeTab === 'lms_cbt' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-slate-700" />
                  Materi Pembelajaran Kelas ({studentMaterials.length})
                </h2>
                {studentMaterials.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada materi untuk rombel ini.</p>
                ) : (
                  <div className="space-y-3">
                    {studentMaterials.map((mat) => (
                      <div key={mat.id} className="p-4 border border-slate-200 rounded-lg space-y-1.5">
                        <div className="text-xs text-slate-500">
                          {mat.type} · Oleh {mat.createdBy}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{mat.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{mat.content}</p>
                        {mat.externalUrl && (
                          <p className="text-xs font-mono text-emerald-700 truncate">
                            Tautan Eksternal: {mat.externalUrl}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-slate-700" />
                  Tugas & Pengumpulan ({studentAssignments.length})
                </h2>
                {studentAssignments.map((task) => {
                  const existingSub = data.lmsSubmissions.find(
                    (s) => s.assignmentId === task.id && s.studentId === activeStudent.id
                  );
                  return (
                    <div key={task.id} className="p-4 border border-slate-200 rounded-lg space-y-3">
                      <div>
                        <div className="text-xs text-slate-500">Batas: {task.dueDate}</div>
                        <h3 className="text-sm font-bold text-slate-900">{task.title}</h3>
                        <p className="text-xs text-slate-600 mt-1">{task.description}</p>
                      </div>
                      {existingSub ? (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1">
                          <p className="font-semibold">
                            Sudah Dikumpulkan ({existingSub.submittedAt})
                          </p>
                          <p>{existingSub.answerText}</p>
                          {existingSub.score !== undefined && (
                            <p className="font-bold">
                              Nilai: {existingSub.score} / {task.maxScore} · {existingSub.feedback}
                            </p>
                          )}
                        </div>
                      ) : viewerMode === 'siswa' ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            placeholder="Tulis jawaban / ringkasan tugas atau tautan berkas..."
                            value={taskAnswer[task.id] ?? ''}
                            onChange={(e) =>
                              setTaskAnswer({ ...taskAnswer, [task.id]: e.target.value })
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const text = (taskAnswer[task.id] ?? '').trim();
                              if (!text) return;
                              onSubmitLmsTask({
                                assignmentId: task.id,
                                studentId: activeStudent.id,
                                answerText: text,
                                attachmentLabel: `tugas_${activeStudent.nis}.pdf`,
                              });
                            }}
                            style={{ backgroundColor: primaryColor }}
                            className="px-4 py-2 text-xs font-semibold text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Kumpulkan Tugas
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-amber-700">Belum dikumpulkan oleh siswa.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CBT Ujian Objektif */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <Timer className="w-4 h-4 text-slate-700" />
                  Ujian Daring / CBT Objektif ({studentExams.length})
                </h2>

                {studentExams.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Belum ada paket ujian CBT aktif untuk rombel {classroom?.name}.
                  </p>
                ) : (
                  studentExams.map((exam) => {
                    const attempt = data.cbtAttempts.find(
                      (a) => a.examId === exam.id && a.studentId === activeStudent.id
                    );
                    return (
                      <div key={exam.id} className="border border-slate-200 rounded-xl p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-slate-500">
                              Durasi {exam.durationMinutes} menit · {exam.questions.length} soal objektif
                            </p>
                            <h3 className="text-base font-bold text-slate-900">{exam.title}</h3>
                          </div>
                          {!attempt && activeExamId !== exam.id && viewerMode === 'siswa' && (
                            <button
                              type="button"
                              onClick={() => {
                                setExamAnswers({});
                                setActiveExamId(exam.id);
                              }}
                              style={{ backgroundColor: primaryColor }}
                              className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer shrink-0"
                            >
                              Mulai Ujian
                            </button>
                          )}
                        </div>

                        {attempt && (
                          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1">
                            <p className="font-bold text-sm">
                              Nilai CBT: {attempt.score} (Benar {attempt.correctCount} dari {attempt.totalQuestions})
                            </p>
                            <p>
                              Status Sinkron ke Buku Nilai (Modul H):{' '}
                              <strong>
                                {attempt.pulledToGradeBook
                                  ? 'Sudah ditarik guru ke komponen Ujian'
                                  : 'Menunggu persetujuan guru pengampu'}
                              </strong>
                            </p>
                          </div>
                        )}

                        {activeExamId === exam.id && !attempt && (
                          <div className="space-y-5 pt-2 border-t border-slate-100">
                            {exam.questions.map((q, qIdx) => (
                              <div key={q.id} className="space-y-2">
                                <p className="text-sm font-medium text-slate-900">
                                  {qIdx + 1}. {q.prompt}
                                </p>
                                <div className="space-y-1.5">
                                  {q.options.map((opt, optIdx) => (
                                    <label
                                      key={optIdx}
                                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer ${
                                        examAnswers[q.id] === optIdx
                                          ? 'border-slate-900 bg-slate-50 font-semibold'
                                          : 'border-slate-200 hover:bg-slate-50'
                                      }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`q-${q.id}`}
                                        checked={examAnswers[q.id] === optIdx}
                                        onChange={() =>
                                          setExamAnswers({ ...examAnswers, [q.id]: optIdx })
                                        }
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleFinishExam(exam.id)}
                              style={{ backgroundColor: primaryColor }}
                              className="w-full py-2.5 text-sm font-semibold text-white rounded-lg cursor-pointer"
                            >
                              Selesaikan & Hitung Skor Otomatis
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Presensi & Pengajuan Izin Orang Tua */}
        {activeTab === 'presensi_izin' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-950">
                Riwayat Presensi Kehadiran ({studentAttendance.length} catatan)
              </h2>
              {studentAttendance.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada catatan presensi terbaru.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {studentAttendance.map((att) => {
                    const subj = data.subjects.find((s) => s.id === att.subjectId);
                    return (
                      <div key={att.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500">
                            {att.date} · Metode: {att.method.toUpperCase()}
                          </p>
                          <p className="text-sm font-semibold text-slate-900">
                            {subj?.name ?? 'Presensi Harian'}
                          </p>
                          <p className="text-xs text-slate-600">{att.note}</p>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                            att.status === 'H'
                              ? 'bg-emerald-50 text-emerald-700'
                              : att.status === 'A'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {att.status === 'H'
                            ? 'Hadir'
                            : att.status === 'S'
                            ? 'Sakit'
                            : att.status === 'I'
                            ? 'Izin'
                            : 'Alpa'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-950">
                {viewerMode === 'orang_tua' ? 'Pengajuan Izin / Sakit Anak' : 'Status Izin / Sakit Saya'}
              </h2>
              {viewerMode === 'siswa' && (
                <p className="text-xs text-slate-500">
                  Pengajuan izin dilakukan melalui akun orang tua/wali. Di sini kamu dapat memantau statusnya.
                </p>
              )}
              {leaveFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  {leaveFeedback}
                </div>
              )}
              {viewerMode === 'orang_tua' && (
              <form onSubmit={handleLeaveSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={leaveForm.date}
                      onChange={(e) => setLeaveForm({ ...leaveForm, date: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Keterangan
                    </label>
                    <select
                      value={leaveForm.type}
                      onChange={(e) =>
                        setLeaveForm({ ...leaveForm, type: e.target.value as 'Sakit' | 'Izin' })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Sakit">Sakit</option>
                      <option value="Izin">Izin</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Alasan Ketidakhadiran
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={leaveForm.reason}
                    onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    placeholder="Tuliskan keterangan singkat..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="w-full py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                >
                  Kirim Pengajuan ke Wali Kelas
                </button>
              </form>
              )}

              {studentLeaves.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-800">Status Pengajuan Terakhir</p>
                  {studentLeaves.map((l) => (
                    <div key={l.id} className="text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <p className="font-semibold">
                        {l.date} · {l.type} ({l.status})
                      </p>
                      <p className="text-slate-600">{l.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Nilai & Portofolio */}
        {activeTab === 'nilai_portofolio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-700" />
                Capaian Nilai Semester {data.tenant.activeSemester}
              </h2>
              {studentGrades.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nilai semester untuk siswa ini belum diinput oleh guru pengampu.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">Mata Pelajaran</th>
                        <th className="py-2 pr-3 text-right">Tugas LMS</th>
                        <th className="py-2 pr-3 text-right">Praktik</th>
                        <th className="py-2 pr-3 text-right">Ujian</th>
                        <th className="py-2 pr-3 text-right">Nilai Akhir</th>
                        <th className="py-2 text-right">Predikat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {studentGrades.map((g) => {
                        const subj = data.subjects.find((s) => s.id === g.subjectId);
                        return (
                          <tr key={g.id}>
                            <td className="py-2.5 pr-3 font-medium text-slate-900">
                              {subj?.name ?? '-'}
                            </td>
                            <td className="py-2.5 pr-3 text-right">{g.taskLms}</td>
                            <td className="py-2.5 pr-3 text-right">{g.practice}</td>
                            <td className="py-2.5 pr-3 text-right">{g.exam}</td>
                            <td className="py-2.5 pr-3 text-right font-bold text-slate-950">
                              {g.finalScore}
                            </td>
                            <td className="py-2.5 text-right font-bold text-emerald-700">
                              {g.predicate}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-slate-700" />
                Portofolio Siswa (Siap Lamar Kerja)
              </h2>
              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="font-semibold text-slate-900">Sertifikat PKL / Magang</p>
                  <p className="text-slate-600 mt-0.5">
                    {studentPkl?.certificateNo
                      ? `No. Seri: ${studentPkl.certificateNo} (Nilai Akhir ${studentPkl.finalScore})`
                      : 'Belum ada sertifikat PKL terbit.'}
                  </p>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="font-semibold text-slate-900">Hasil Uji Kompetensi Keahlian (UKK)</p>
                  {data.ukkAssessments.filter((u) => u.studentId === activeStudent.id).length > 0 ? (
                    data.ukkAssessments
                      .filter((u) => u.studentId === activeStudent.id)
                      .map((u) => (
                        <p key={u.id} className="text-slate-600 mt-0.5">
                          {u.status} ({u.score}) · {u.certificateNo}
                        </p>
                      ))
                  ) : (
                    <p className="text-slate-600 mt-0.5">Menunggu jadwal UKK tingkat XII.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Jurnal PKL & Keuangan Opsional */}
        {activeTab === 'pkl_keuangan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-950">
                Jurnal Harian PKL Siswa
              </h2>
              {!studentPkl ? (
                <p className="text-sm text-slate-500">
                  Siswa ini belum ditempatkan pada periode PKL aktif.
                </p>
              ) : (
                <>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                    <p className="font-bold text-slate-900">
                      Mitra: {data.dudiPartners.find((d) => d.id === studentPkl.dudiId)?.name ?? '-'}
                    </p>
                    <p className="text-slate-600">
                      Mentor DUDI: {studentPkl.mentorName} · Jalur: {studentPkl.track}
                    </p>
                  </div>
                  {viewerMode === 'siswa' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!journalForm.activity.trim()) return;
                        onSubmitPklJournal({
                          placementId: studentPkl.id,
                          studentId: activeStudent.id,
                          date: journalForm.date,
                          activity: journalForm.activity,
                          hours: journalForm.hours,
                        });
                        setJournalForm((prev) => ({ ...prev, activity: '' }));
                      }}
                      className="space-y-3 pt-2"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="date"
                          value={journalForm.date}
                          onChange={(e) =>
                            setJournalForm({ ...journalForm, date: e.target.value })
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={journalForm.hours}
                          onChange={(e) =>
                            setJournalForm({ ...journalForm, hours: Number(e.target.value) })
                          }
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          placeholder="Jam kerja"
                        />
                      </div>
                      <textarea
                        rows={2}
                        required
                        placeholder="Catatan kegiatan harian di tempat PKL..."
                        value={journalForm.activity}
                        onChange={(e) =>
                          setJournalForm({ ...journalForm, activity: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        style={{ backgroundColor: primaryColor }}
                        className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                      >
                        Simpan Jurnal Harian
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-slate-100 pt-2">
                    {studentJournals.map((j) => (
                      <div key={j.id} className="py-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">
                            {j.date} · {j.hours} jam
                          </span>
                          <span
                            className={
                              j.mentorValidated ? 'text-emerald-700 font-semibold' : 'text-amber-700'
                            }
                          >
                            {j.mentorValidated ? 'Tervalidasi Mentor' : 'Menunggu Validasi'}
                          </span>
                        </div>
                        <p className="text-slate-600">{j.activity}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {viewerMode === 'orang_tua' && data.tenant.financeConfig.enabled && (
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-slate-700" />
                  Tagihan Administrasi Siswa
                </h2>
                {studentInvoices.length === 0 ? (
                  <p className="text-sm text-slate-500">Tidak ada tagihan aktif.</p>
                ) : (
                  <div className="space-y-3">
                    {studentInvoices.map((inv) => (
                      <div key={inv.id} className="p-4 border border-slate-200 rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-slate-500">{inv.invoiceNumber}</span>
                          <span
                            className={
                              inv.status === 'lunas'
                                ? 'text-emerald-700 font-bold'
                                : 'text-amber-700 font-bold'
                            }
                          >
                            {inv.status === 'lunas' ? 'Lunas' : 'Belum Lunas'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{inv.periodLabel}</p>
                        <p className="text-slate-600 tabular-nums">
                          Nominal: {formatRupiah(inv.amount)} · Terbayar: {formatRupiah(inv.paidAmount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% viewport cap) */}
      <nav className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid ${viewerMode === 'siswa' ? 'grid-cols-4' : 'grid-cols-3'} h-14 text-[10px] font-medium`}>
        <button
          type="button"
          onClick={() => setActiveTab('ringkasan')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'ringkasan' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>{viewerMode === 'siswa' ? 'Kartu QR' : 'Pantauan'}</span>
        </button>
        {viewerMode === 'siswa' && (
        <button
          type="button"
          onClick={() => setActiveTab('lms_cbt')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'lms_cbt' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>LMS & CBT</span>
        </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('presensi_izin')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'presensi_izin' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{viewerMode === 'siswa' ? 'Presensi' : 'Presensi & Izin'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('nilai_portofolio')}
          className={`flex flex-col items-center justify-center gap-0.5 ${
            activeTab === 'nilai_portofolio' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Nilai</span>
        </button>
      </nav>
    </div>
  );
};
