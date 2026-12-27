import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarCheck2, Monitor, Plus, Trash2 } from 'lucide-react';
import type { AppSurface, ScheduleSlot, TenantWorkspaceData } from '../../types/sis';
import { detectScheduleConflicts } from '../../utils/sisHelpers';

interface ScheduleCurriculumPanelProps {
  data: TenantWorkspaceData;
  onAddScheduleSlot: (slot: Omit<ScheduleSlot, 'id' | 'school_id'>) => void;
  onDeleteScheduleSlot: (slotId: string) => void;
  onNavigateSurface: (surface: AppSurface) => void;
}

const DAYS: ScheduleSlot['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
const PERIOD_TIMES: Record<number, { start: string; end: string }> = {
  1: { start: '07:30', end: '09:00' },
  2: { start: '09:15', end: '10:45' },
  3: { start: '11:00', end: '12:30' },
  4: { start: '13:15', end: '14:45' },
};

export const ScheduleCurriculumPanel: React.FC<ScheduleCurriculumPanelProps> = ({
  data,
  onAddScheduleSlot,
  onDeleteScheduleSlot,
  onNavigateSurface,
}) => {
  const [form, setForm] = useState({
    day: 'Senin' as ScheduleSlot['day'],
    periodNumber: 1,
    classroomId: data.classrooms[0]?.id ?? '',
    subjectId: data.subjects[0]?.id ?? '',
    teacherId: data.teachers[0]?.id ?? '',
    roomId: data.rooms[0]?.id ?? '',
    effectiveFrom: '2026-07-13',
  });

  const [filterClassId, setFilterClassId] = useState<string>('all');

  const candidateSlot: Omit<ScheduleSlot, 'id' | 'school_id'> = {
    day: form.day,
    periodNumber: form.periodNumber,
    startTime: PERIOD_TIMES[form.periodNumber]?.start ?? '07:30',
    endTime: PERIOD_TIMES[form.periodNumber]?.end ?? '09:00',
    classroomId: form.classroomId,
    subjectId: form.subjectId,
    teacherId: form.teacherId,
    roomId: form.roomId,
    effectiveFrom: form.effectiveFrom,
    status: 'published',
  };

  // FR-JDW-02: real-time conflict check before allowing publication!
  const conflicts = useMemo(
    () => detectScheduleConflicts(candidateSlot, data.schedules),
    [candidateSlot, data.schedules]
  );

  // FR-KUR-04: automatic teaching load calculation per teacher
  const teachingLoad = useMemo(() => {
    const loadMap: Record<string, number> = {};
    data.schedules.forEach((slot) => {
      loadMap[slot.teacherId] = (loadMap[slot.teacherId] ?? 0) + 2;
    });
    return data.teachers.map((t) => ({
      teacher: t,
      hours: loadMap[t.id] ?? 0,
    }));
  }, [data.schedules, data.teachers]);

  const filteredSchedules = useMemo(
    () =>
      data.schedules.filter((s) =>
        filterClassId === 'all' ? true : s.classroomId === filterClassId
      ),
    [data.schedules, filterClassId]
  );

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Kurikulum, Beban Mengajar & Jadwal Bebas Bentrok (Modul E & F)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Sistem memblokir publikasi jika guru, rombel, atau ruang/lab bentrok pada jam yang sama.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateSurface('display')}
          className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Monitor className="w-4 h-4" />
          Buka Layar Display TV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Schedule Builder with Live Conflict Detection */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Susun Slot Jadwal Baru
          </h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (conflicts.length > 0) return;
              onAddScheduleSlot(candidateSlot);
            }}
            className="space-y-3 text-xs"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Hari</label>
                <select
                  value={form.day}
                  onChange={(e) =>
                    setForm({ ...form, day: e.target.value as ScheduleSlot['day'] })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Jam Ke-</label>
                <select
                  value={form.periodNumber}
                  onChange={(e) =>
                    setForm({ ...form, periodNumber: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {Object.entries(PERIOD_TIMES).map(([num, t]) => (
                    <option key={num} value={num}>
                      Jam {num} ({t.start}–{t.end})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Rombel</label>
              <select
                value={form.classroomId}
                onChange={(e) => setForm({ ...form, classroomId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Mata Pelajaran</label>
              <select
                value={form.subjectId}
                onChange={(e) => {
                  const subj = data.subjects.find((s) => s.id === e.target.value);
                  setForm({
                    ...form,
                    subjectId: e.target.value,
                    teacherId: subj?.teacherId ?? form.teacherId,
                  });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Guru Pengampu</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Ruang / Lab / RPS</label>
              <select
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.type})
                  </option>
                ))}
              </select>
            </div>

            {conflicts.length > 0 ? (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1 text-red-900">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  Bentrok Terdeteksi — Tidak Dapat Diterbitkan:
                </p>
                {conflicts.map((c, i) => (
                  <p key={i}>• {c}</p>
                ))}
              </div>
            ) : (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 shrink-0" />
                <span>Bebas bentrok guru, rombel, dan ruang.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={conflicts.length > 0}
              style={{ backgroundColor: conflicts.length > 0 ? '#94A3B8' : primaryColor }}
              className="w-full py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:cursor-not-allowed"
            >
              Terbitkan ke Jadwal & Display TV
            </button>
          </form>
        </div>

        {/* Published Schedule Matrix & Teacher Load */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Jadwal Terbit ({filteredSchedules.length} sesi)
              </h3>
              <select
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="all">Semua Rombel</option>
                {data.classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Hari & Jam</th>
                    <th className="py-2 pr-3">Rombel</th>
                    <th className="py-2 pr-3">Mata Pelajaran</th>
                    <th className="py-2 pr-3">Guru & Ruang</th>
                    <th className="py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSchedules.map((s) => {
                    const cls = data.classrooms.find((c) => c.id === s.classroomId);
                    const subj = data.subjects.find((x) => x.id === s.subjectId);
                    const tch = data.teachers.find((t) => t.id === s.teacherId);
                    const rm = data.rooms.find((r) => r.id === s.roomId);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 whitespace-nowrap font-mono tabular-nums">
                          {s.day} · {s.startTime}–{s.endTime}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">
                          {cls?.name ?? '-'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-800">{subj?.name ?? '-'}</td>
                        <td className="py-2.5 pr-3 text-slate-600">
                          {tch?.name ?? '-'} · {rm?.name ?? '-'}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteScheduleSlot(s.id)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Hapus Slot Jadwal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Simulasi Beban Mengajar Guru (FR-KUR-04) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Simulasi Beban Mengajar Guru
            </h3>
            <p className="text-xs text-slate-600">
              Acuan sertifikasi guru: minimal <strong>24 JP/minggu</strong>. Slot yang sedang disusun
              di formulir kiri ikut disimulasikan (+2 JP untuk guru terpilih) sebelum diterbitkan.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {teachingLoad
                .filter((x) => x.hours > 0 || x.teacher.roleTitle.includes('Guru'))
                .map((item) => {
                  const simulated = item.hours + (form.teacherId === item.teacher.id ? 2 : 0);
                  const status =
                    simulated >= 24
                      ? simulated > 32
                        ? { label: 'Kelebihan beban', cls: 'bg-red-100 text-red-800', bar: 'bg-red-500' }
                        : { label: 'Memenuhi 24 JP', cls: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500' }
                      : { label: `Kurang ${24 - simulated} JP`, cls: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' };
                  return (
                    <div key={item.teacher.id} className="p-3 border border-slate-200 rounded-lg space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{item.teacher.name}</p>
                          <p className="text-slate-500 truncate">{item.teacher.subjectField}</p>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-slate-900 shrink-0">
                          {item.hours}
                          {simulated !== item.hours && <span className="text-emerald-700"> → {simulated}</span>} JP
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${status.bar}`}
                          style={{ width: `${Math.min(100, (simulated / 32) * 100)}%` }}
                        />
                      </div>
                      <span className={`inline-block px-2 py-0.5 rounded-full font-semibold ${status.cls}`}>
                        {status.label}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
