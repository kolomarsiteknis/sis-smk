import React, { useMemo, useState } from 'react';
import { Download, Lock, Printer, Unlock } from 'lucide-react';
import type { GradeRecord, TenantWorkspaceData } from '../../types/sis';
import { computePredicate, downloadCsv } from '../../utils/sisHelpers';

interface GradingRaporPanelProps {
  data: TenantWorkspaceData;
  onUpsertGrade: (grade: Omit<GradeRecord, 'id' | 'school_id'>) => void;
  onToggleLockGrade: (gradeId: string) => void;
}

export const GradingRaporPanel: React.FC<GradingRaporPanelProps> = ({
  data,
  onUpsertGrade,
  onToggleLockGrade,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    data.classrooms[0]?.id ?? ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    data.subjects[0]?.id ?? ''
  );
  const [raporStudentId, setRaporStudentId] = useState<string>(
    data.students[0]?.id ?? ''
  );
  const [showRaporPreview, setShowRaporPreview] = useState(false);

  const [draftScores, setDraftScores] = useState<
    Record<string, { formative: number; summative: number; taskLms: number; practice: number; project: number; exam: number }>
  >({});

  const classStudents = useMemo(
    () => data.students.filter((s) => s.classroomId === selectedClassId && s.status === 'aktif'),
    [data.students, selectedClassId]
  );

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  const raporStudent = data.students.find((s) => s.id === raporStudentId) ?? data.students[0];
  const raporClassroom = data.classrooms.find((c) => c.id === raporStudent?.classroomId);
  const raporGrades = data.grades.filter((g) => g.studentId === raporStudent?.id);

  const handleExportERapor = () => {
    const headers = [
      'NIS',
      'NISN',
      'Nama Siswa',
      'Rombel',
      'Kode Mapel',
      'Mata Pelajaran',
      'Nilai Akhir',
      'Predikat',
    ];
    const rows = data.grades.map((g) => {
      const stu = data.students.find((s) => s.id === g.studentId);
      const cls = data.classrooms.find((c) => c.id === stu?.classroomId);
      const subj = data.subjects.find((s) => s.id === g.subjectId);
      return [
        stu?.nis ?? '',
        stu?.nisn ?? '',
        stu?.name ?? '',
        cls?.name ?? '',
        subj?.code ?? '',
        subj?.name ?? '',
        g.finalScore,
        g.predicate,
      ];
    });
    downloadCsv(`ekspor_erapor_${data.tenant.id}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Penilaian, Pengolahan Nilai & Rapor PDF (Modul H)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Bobot komponen terpadu (Formatif, Sumatif, Tugas LMS, Praktik, Proyek, Ujian), kunci nilai, ekspor format bantu e-Rapor, dan cetak rapor berkop resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportERapor}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Format Bantu e-Rapor (CSV)
          </button>
          <button
            type="button"
            onClick={() => setShowRaporPreview((v) => !v)}
            style={{ backgroundColor: primaryColor }}
            className="px-3.5 py-2 text-xs font-semibold text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {showRaporPreview ? 'Kembali ke Input Nilai' : 'Pratinjau & Cetak Rapor PDF'}
          </button>
        </div>
      </div>

      {!showRaporPreview ? (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {data.classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  Rombel: {c.name}
                </option>
              ))}
            </select>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Mapel: {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Siswa</th>
                  <th className="py-2.5 px-2 text-right">Formatif</th>
                  <th className="py-2.5 px-2 text-right">Sumatif</th>
                  <th className="py-2.5 px-2 text-right">Tugas LMS</th>
                  <th className="py-2.5 px-2 text-right">Praktik</th>
                  <th className="py-2.5 px-2 text-right">Ujian</th>
                  <th className="py-2.5 px-2 text-right">Akhir</th>
                  <th className="py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {classStudents.map((stu) => {
                  const existing = data.grades.find(
                    (g) => g.studentId === stu.id && g.subjectId === selectedSubjectId
                  );
                  const scores = draftScores[stu.id] ?? {
                    formative: existing?.formative ?? 82,
                    summative: existing?.summative ?? 84,
                    taskLms: existing?.taskLms ?? 85,
                    practice: existing?.practice ?? 88,
                    project: existing?.project ?? 85,
                    exam: existing?.exam ?? 83,
                  };
                  const avg = Number(
                    (
                      scores.formative * 0.15 +
                      scores.summative * 0.2 +
                      scores.taskLms * 0.15 +
                      scores.practice * 0.25 +
                      scores.project * 0.1 +
                      scores.exam * 0.15
                    ).toFixed(1)
                  );
                  const pred = computePredicate(avg);

                  const updateField = (field: keyof typeof scores, val: number) => {
                    setDraftScores({
                      ...draftScores,
                      [stu.id]: { ...scores, [field]: val },
                    });
                  };

                  return (
                    <tr key={stu.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {stu.name}
                        <div className="text-[11px] font-mono text-slate-500">{stu.nis}</div>
                      </td>
                      {(['formative', 'summative', 'taskLms', 'practice', 'exam'] as const).map(
                        (f) => (
                          <td key={f} className="py-2 px-1.5 text-right">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              disabled={existing?.locked}
                              value={scores[f]}
                              onChange={(e) => updateField(f, Number(e.target.value))}
                              className="w-14 px-1.5 py-1 text-right border border-slate-300 rounded disabled:bg-slate-100"
                            />
                          </td>
                        )
                      )}
                      <td className="py-2 px-2 text-right font-bold text-slate-950">
                        {avg} ({pred})
                      </td>
                      <td className="py-2 text-right whitespace-nowrap space-x-1.5">
                        {!existing?.locked && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpsertGrade({
                                studentId: stu.id,
                                subjectId: selectedSubjectId,
                                semester: data.tenant.activeSemester,
                                ...scores,
                                finalScore: avg,
                                predicate: pred,
                                description: `Mencapai kompetensi dengan predikat ${pred} (${avg}).`,
                                locked: false,
                              })
                            }
                            style={{ backgroundColor: primaryColor }}
                            className="px-2.5 py-1 text-white font-semibold rounded cursor-pointer"
                          >
                            Simpan
                          </button>
                        )}
                        {existing && (
                          <button
                            type="button"
                            onClick={() => onToggleLockGrade(existing.id)}
                            className="p-1.5 border border-slate-200 rounded text-slate-600 hover:text-slate-900 cursor-pointer"
                            title={existing.locked ? 'Buka Kunci Nilai' : 'Kunci Nilai'}
                          >
                            {existing.locked ? (
                              <Lock className="w-3.5 h-3.5 text-amber-600" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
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
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-semibold text-slate-700">Pilih Siswa untuk Rapor:</span>
              <select
                value={raporStudent?.id ?? ''}
                onChange={(e) => setRaporStudentId(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.nis})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              style={{ backgroundColor: primaryColor }}
              className="px-4 py-2 text-xs font-semibold text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan sebagai PDF
            </button>
          </div>

          {/* Printable Rapor with Dynamic Tenant Kop Surat (FR-TEN-03 & FR-NIL-05) */}
          {raporStudent && (
            <div className="bg-white border border-slate-300 rounded-xl p-8 max-w-4xl mx-auto space-y-6">
              {/* Kop Surat Otomatis dari Profil Tenant */}
              <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                <p className="text-xs uppercase tracking-wider text-slate-600">
                  Pemerintah Provinsi {data.tenant.province} · Dinas Pendidikan
                </p>
                <h3 className="text-xl font-bold text-slate-950 uppercase">
                  {data.tenant.name}
                </h3>
                <p className="text-xs text-slate-700">
                  {data.tenant.address}, {data.tenant.regency} · Telp. {data.tenant.phone} · Email: {data.tenant.email}
                </p>
                <p className="text-xs font-mono text-slate-600">
                  NPSN: {data.tenant.npsn} · Status: {data.tenant.status}
                </p>
              </div>

              <div className="text-center">
                <h4 className="text-base font-bold uppercase text-slate-950">
                  Laporan Capaian Hasil Belajar (Rapor Semester {data.tenant.activeSemester})
                </h4>
                <p className="text-xs text-slate-600">
                  Tahun Pelajaran {data.tenant.activeAcademicYear}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs border border-slate-200 rounded-lg p-4">
                <div className="space-y-1">
                  <p>Nama Peserta Didik: <strong>{raporStudent.name}</strong></p>
                  <p>NIS / NISN: <span className="font-mono">{raporStudent.nis} / {raporStudent.nisn}</span></p>
                </div>
                <div className="space-y-1">
                  <p>Rombongan Belajar: <strong>{raporClassroom?.name ?? '-'}</strong></p>
                  <p>Program Keahlian: <strong>{data.majors.find((m) => m.id === raporStudent.majorId)?.name ?? '-'}</strong></p>
                </div>
              </div>

              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-2 text-left">Mata Pelajaran</th>
                    <th className="border border-slate-300 p-2 text-right">Nilai Akhir</th>
                    <th className="border border-slate-300 p-2 text-center">Predikat</th>
                    <th className="border border-slate-300 p-2 text-left">Deskripsi Capaian Kompetensi</th>
                  </tr>
                </thead>
                <tbody>
                  {raporGrades.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-300 p-4 text-center text-slate-500">
                        Belum ada nilai terbit untuk siswa ini pada semester {data.tenant.activeSemester}.
                      </td>
                    </tr>
                  ) : (
                    raporGrades.map((g) => {
                      const subj = data.subjects.find((s) => s.id === g.subjectId);
                      return (
                        <tr key={g.id}>
                          <td className="border border-slate-300 p-2 font-medium">{subj?.name ?? '-'}</td>
                          <td className="border border-slate-300 p-2 text-right tabular-nums font-bold">
                            {g.finalScore}
                          </td>
                          <td className="border border-slate-300 p-2 text-center font-bold">{g.predicate}</td>
                          <td className="border border-slate-300 p-2 text-slate-700">{g.description}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              <div className="pt-6 grid grid-cols-2 gap-8 text-xs">
                <div>
                  <p>Mengetahui,</p>
                  <p>Orang Tua / Wali</p>
                  <div className="h-14" />
                  <p className="font-semibold underline">{raporStudent.guardianName}</p>
                </div>
                <div className="text-right">
                  <p>{data.tenant.regency}, {new Date().toISOString().slice(0, 10)}</p>
                  <p>Kepala Sekolah,</p>
                  <div className="h-14" />
                  <p className="font-semibold underline">{data.tenant.headmaster}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
