import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, QrCode, RefreshCw, ShieldAlert } from 'lucide-react';
import type { AttendanceRecord, TenantWorkspaceData } from '../../types/sis';
import { QrMatrixSvg } from '../QrMatrixSvg';

interface AttendanceQrPanelProps {
  data: TenantWorkspaceData;
  onRecordAttendance: (
    rec: Omit<AttendanceRecord, 'id' | 'school_id' | 'timestamp'>,
    viaQrToken?: string
  ) => void;
  onRegenerateQrToken: (studentId: string) => void;
  onVerifyLeaveRequest: (leaveId: string, decision: 'disetujui' | 'ditolak') => void;
}

export const AttendanceQrPanel: React.FC<AttendanceQrPanelProps> = ({
  data,
  onRecordAttendance,
  onRegenerateQrToken,
  onVerifyLeaveRequest,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    data.classrooms[0]?.id ?? ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    data.subjects[0]?.id ?? ''
  );
  const [qrInput, setQrInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const today = new Date().toISOString().slice(0, 10);
  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  const classStudents = useMemo(
    () => data.students.filter((s) => s.classroomId === selectedClassId && s.status === 'aktif'),
    [data.students, selectedClassId]
  );

  // FR-PRS-05: early warning for consecutive/multiple absences
  const absenceAlerts = useMemo(() => {
    const counts: Record<string, number> = {};
    data.attendance.forEach((a) => {
      if (a.status === 'A') counts[a.studentId] = (counts[a.studentId] ?? 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, count]) => count >= 2)
      .map(([studentId, count]) => ({
        student: data.students.find((s) => s.id === studentId),
        count,
      }))
      .filter((x) => Boolean(x.student));
  }, [data.attendance, data.students]);

  const handleScanToken = (tokenValue: string) => {
    const token = tokenValue.trim();
    const stu = data.students.find((s) => s.qrToken === token);
    if (!stu) {
      setScanFeedback({ ok: false, text: `Token QR "${token}" tidak dikenali pada tenant ini.` });
      return;
    }
    if (!stu.qrActive) {
      setScanFeedback({
        ok: false,
        text: `Token QR milik ${stu.name} telah dinonaktifkan. Terbitkan token baru terlebih dahulu.`,
      });
      return;
    }
    const subj = data.subjects.find((s) => s.id === selectedSubjectId);
    const teacher = data.teachers.find((t) => t.id === subj?.teacherId);

    onRecordAttendance(
      {
        date: today,
        classroomId: stu.classroomId,
        subjectId: selectedSubjectId,
        studentId: stu.id,
        status: 'H',
        method: 'qr',
        scannedBy: teacher?.name ?? 'Guru Piket',
        note: `Pemindaian QR token ${token}`,
      },
      token
    );
    setScanFeedback({
      ok: true,
      text: `Kehadiran tercatat: ${stu.name} (${data.classrooms.find((c) => c.id === stu.classroomId)?.name ?? ''}) via QR.`,
    });
    setQrInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Presensi Harian, Pemindai QR & Izin Orang Tua (Modul G)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Pindai token QR kartu pelajar atau tandai presensi per rombel. Token dapat dinonaktifkan & diterbitkan ulang bila kartu hilang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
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
      </div>

      {/* Early Warning & Pending Parent Leave Verification */}
      {(absenceAlerts.length > 0 ||
        data.leaveRequests.some((l) => l.status === 'menunggu')) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.leaveRequests
            .filter((l) => l.status === 'menunggu')
            .map((lv) => {
              const stu = data.students.find((s) => s.id === lv.studentId);
              return (
                <div
                  key={lv.id}
                  className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-amber-950">
                      Pengajuan {lv.type} dari Orang Tua: {stu?.name ?? '-'}
                    </p>
                    <p className="text-amber-800">
                      Tanggal {lv.date} · {lv.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onVerifyLeaveRequest(lv.id, 'disetujui')}
                      className="px-3 py-1.5 bg-emerald-700 text-white font-semibold rounded-md cursor-pointer"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyLeaveRequest(lv.id, 'ditolak')}
                      className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-md cursor-pointer"
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              );
            })}

          {absenceAlerts.map((al) => (
            <div
              key={al.student?.id}
              className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-xs text-red-900"
            >
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <p className="font-bold">
                  Peringatan Dini BK/Wali Kelas: {al.student?.name}
                </p>
                <p>Tercatat {al.count} kali Alpa. Perlu tindak lanjut pembinaan.</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* QR Scanner Simulator + Log */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-slate-700" />
              Pemindai Token QR Kehadiran (FR-PRS-02)
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (qrInput.trim()) handleScanToken(qrInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Tempel / ketik token QR (mis. SMKN2LT-XTJKT-0001)"
                className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Pindai
              </button>
            </form>

            {scanFeedback && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                  scanFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {scanFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{scanFeedback.text}</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Uji Cepat Pindai Kartu Siswa Rombel Ini:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {classStudents.slice(0, 4).map((stu) => (
                  <div
                    key={stu.id}
                    className="p-2.5 border border-slate-200 rounded-lg flex items-center gap-3"
                  >
                    <QrMatrixSvg value={stu.qrToken} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{stu.name}</p>
                      <button
                        type="button"
                        onClick={() => handleScanToken(stu.qrToken)}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Simulasikan Scan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Log Pemindaian QR Terbaru ({data.qrScanLogs.length})
            </h3>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {data.qrScanLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{log.studentName}</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {log.timestamp.slice(11, 19)}
                    </span>
                  </div>
                  <p className="text-slate-500 font-mono text-[11px]">{log.qrToken}</p>
                  <p className="text-slate-600">{log.sessionLabel}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daftar Presensi Manual & Manajemen Token Kartu */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Lembar Presensi Rombel & Kontrol Token Kartu ({today})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">NIS</th>
                  <th className="py-2.5 pr-3">Nama Siswa</th>
                  <th className="py-2.5 pr-3">Status Hari Ini</th>
                  <th className="py-2.5 pr-3">Tandai Manual</th>
                  <th className="py-2.5 text-right">Token QR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.map((stu) => {
                  const rec = data.attendance.find(
                    (a) =>
                      a.studentId === stu.id &&
                      a.date === today &&
                      a.subjectId === selectedSubjectId
                  );
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono text-slate-600">{stu.nis}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{stu.name}</td>
                      <td className="py-2.5 pr-3">
                        {rec ? (
                          <span className="font-semibold text-slate-800">
                            {rec.status} ({rec.method})
                          </span>
                        ) : (
                          <span className="text-slate-400">Belum dicatat</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1">
                          {(['H', 'S', 'I', 'A'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                onRecordAttendance({
                                  date: today,
                                  classroomId: stu.classroomId,
                                  subjectId: selectedSubjectId,
                                  studentId: stu.id,
                                  status: st,
                                  method: 'manual',
                                  scannedBy: 'Guru Pengampu',
                                  note: `Ditandai manual (${st})`,
                                })
                              }
                              className={`w-7 h-7 rounded font-bold cursor-pointer border ${
                                rec?.status === st
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onRegenerateQrToken(stu.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
                          title="Nonaktifkan token lama & terbitkan token QR baru"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Reset Token
                        </button>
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
  );
};
