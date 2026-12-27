import React, { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Clock, Wrench } from 'lucide-react';
import type { TenantWorkspaceData } from '../../types/sis';

// Fitur pembeda SMK: kesiapan PKL/UKK, radar MoU, serapan lulusan, antrean bengkel/lab.
// Semua dihitung dari data yang sudah ada (PKL, UKK, MoU, tracer, jadwal, inventaris).

const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));

/* ---------- 1. Kesiapan PKL & UKK per siswa ---------- */
export const KesiapanSection: React.FC<{ data: TenantWorkspaceData }> = ({ data }) => {
  const [filter, setFilter] = useState<'semua' | 'siap' | 'perhatian' | 'belum'>('semua');
  const rows = useMemo(() => {
    return data.students
      .filter((st) => st.status === 'aktif')
      .map((st) => {
        const classroom = data.classrooms.find((c) => c.id === st.classroomId);
        const placement = data.pklPlacements.find((p) => p.studentId === st.id);
        const journals = data.pklJournals.filter((j) => j.studentId === st.id);
        const validated = journals.filter((j) => j.mentorValidated).length;
        const ukk = data.ukkAssessments.filter((u) => u.studentId === st.id);
        const kompeten = ukk.some((u) => u.status === 'Kompeten');
        const grades = data.grades.filter((g) => g.studentId === st.id);
        const avg = grades.length
          ? grades.reduce((s, g) => s + g.finalScore, 0) / grades.length
          : null;
        const att = data.attendance.filter((a) => a.studentId === st.id);
        const attRate = att.length ? pct(att.filter((a) => a.status === 'H').length, att.length) : null;

        const checks = [
          { label: 'Penempatan PKL', ok: !!placement, note: placement ? data.dudiPartners.find((d) => d.id === placement.dudiId)?.name ?? 'Terdaftar' : 'Belum ada penempatan' },
          { label: 'Jurnal PKL tervalidasi', ok: journals.length > 0 && validated === journals.length, note: journals.length ? `${validated}/${journals.length} jurnal` : 'Belum ada jurnal' },
          { label: 'UKK Kompeten', ok: kompeten, note: ukk.length ? ukk.map((u) => `${u.score} (${u.status})`).join(', ') : 'Belum diuji' },
          { label: 'Rata-rata nilai ≥ 75', ok: avg !== null && avg >= 75, note: avg !== null ? avg.toFixed(1) : 'Belum ada nilai' },
          { label: 'Kehadiran ≥ 90%', ok: attRate !== null && attRate >= 90, note: attRate !== null ? `${attRate}%` : 'Belum ada data' },
        ];
        const score = checks.filter((c) => c.ok).length;
        const status = score === checks.length ? 'siap' : score >= 3 ? 'perhatian' : 'belum';
        return { st, classroom, checks, score, status };
      })
      .sort((a, b) => a.score - b.score);
  }, [data]);

  const counts = {
    siap: rows.filter((r) => r.status === 'siap').length,
    perhatian: rows.filter((r) => r.status === 'perhatian').length,
    belum: rows.filter((r) => r.status === 'belum').length,
  };
  const shown = rows.filter((r) => filter === 'semua' || r.status === filter);
  const badge = (status: string) =>
    status === 'siap'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'perhatian'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-red-100 text-red-800';
  const dot = (status: string) =>
    status === 'siap' ? 'bg-emerald-500' : status === 'perhatian' ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Kesiapan PKL & UKK per Siswa</h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Indikator lampu dari 5 syarat: penempatan PKL, jurnal tervalidasi, UKK kompeten,
          rata-rata nilai, dan kehadiran. Yang merah di atas — itu yang dikejar duluan.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        {(
          [
            ['semua', `Semua (${rows.length})`],
            ['siap', `Siap (${counts.siap})`],
            ['perhatian', `Perlu Perhatian (${counts.perhatian})`],
            ['belum', `Belum Siap (${counts.belum})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`px-3 py-1.5 rounded-full font-medium cursor-pointer ${filter === id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {shown.slice(0, 30).map(({ st, classroom, checks, score, status }) => (
          <div key={st.id} className="p-4 flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex items-center gap-3 min-w-52">
              <span className={`w-3 h-3 rounded-full shrink-0 ${dot(status)}`} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                <p className="text-[11px] text-slate-500">{classroom?.name ?? '-'} · NIS {st.nis}</p>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge(status)}`}>
                {score}/5 syarat
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {checks.map((c) => (
                <span
                  key={c.label}
                  title={c.note}
                  className={`px-2 py-1 rounded-md border ${c.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}
                >
                  {c.ok ? '✓' : '✗'} {c.label}: {c.note}
                </span>
              ))}
            </div>
          </div>
        ))}
        {shown.length === 0 && <p className="p-4 text-xs text-slate-500">Tidak ada siswa pada kelompok ini.</p>}
      </div>
      {shown.length > 30 && (
        <p className="text-[11px] text-slate-500">Menampilkan 30 siswa dengan syarat terpenuhi paling sedikit dari {shown.length}.</p>
      )}
    </div>
  );
};

/* ---------- 2. Radar MoU DUDI ---------- */
export const RadarMouSection: React.FC<{ data: TenantWorkspaceData }> = ({ data }) => {
  const today = new Date().toISOString().slice(0, 10);
  const rows = useMemo(() => {
    return data.dudiPartners
      .map((dudi) => {
        const mou = data.mous
          .filter((m) => m.dudiId === dudi.id)
          .sort((a, b) => b.expiryDate.localeCompare(a.expiryDate))[0];
        const placements = data.pklPlacements.filter((p) => p.dudiId === dudi.id).length;
        const alumniWorking = data.tracerResponses.filter(
          (t) => t.activityStatus === 'Bekerja' && t.workplaceOrCampus.toLowerCase().includes(dudi.name.split(' ')[0].toLowerCase())
        ).length;
        const daysLeft = mou
          ? Math.round((Date.parse(mou.expiryDate) - Date.parse(today)) / 86400000)
          : null;
        const status =
          daysLeft === null ? 'tanpa-mou' : daysLeft < 0 ? 'kedaluwarsa' : daysLeft <= 180 ? 'segera' : 'aman';
        return { dudi, mou, placements, alumniWorking, daysLeft, status };
      })
      .sort((a, b) => (a.daysLeft ?? -9999) - (b.daysLeft ?? -9999));
  }, [data, today]);

  const badge = (status: string) =>
    status === 'aman'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'segera'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-red-100 text-red-800';
  const label = (r: (typeof rows)[number]) =>
    r.status === 'tanpa-mou'
      ? 'Belum ada MoU'
      : r.status === 'kedaluwarsa'
        ? `Kedaluwarsa ${Math.abs(r.daysLeft ?? 0)} hari lalu`
        : r.status === 'segera'
          ? `Berakhir ${r.daysLeft} hari lagi`
          : `Aman (${r.daysLeft} hari)`;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Radar MoU & Kemitraan DUDI</h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Mitra diurutkan dari yang paling mendesak. Mitra tanpa penempatan PKL dan tanpa lulusan
          terserap adalah mitra tidur — perlu dihidupkan lagi atau diganti.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {rows.map((r) => (
          <div key={r.dudi.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-500" /> {r.dudi.name}
              </p>
              <span className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${badge(r.status)}`}>
                {label(r)}
              </span>
            </div>
            <p className="text-slate-600">
              {r.dudi.sector} · {r.dudi.city} · kuota PKL {r.dudi.pklQuota}
              {r.mou && <> · MoU {r.mou.number} s.d. {r.mou.expiryDate}</>}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-700">{r.placements} penempatan PKL</span>
              <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-700">{r.alumniWorking} lulusan bekerja di sini</span>
              {r.placements === 0 && r.alumniWorking === 0 && (
                <span className="px-2 py-1 rounded-md bg-red-50 text-red-700 font-semibold">Mitra tidur</span>
              )}
              {!r.dudi.isActive && (
                <span className="px-2 py-1 rounded-md bg-slate-200 text-slate-600">Nonaktif</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------- 4. Peta serapan lulusan ---------- */
export const SerapanSection: React.FC<{ data: TenantWorkspaceData }> = ({ data }) => {
  const total = data.tracerResponses.length;
  const byStatus = (status: string) => data.tracerResponses.filter((t) => t.activityStatus === status).length;
  const workplaces = useMemo(() => {
    const map = new Map<string, number>();
    data.tracerResponses
      .filter((t) => t.activityStatus === 'Bekerja' || t.activityStatus === 'Wirausaha')
      .forEach((t) => map.set(t.workplaceOrCampus, (map.get(t.workplaceOrCampus) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [data.tracerResponses]);

  const bar = (label: string, n: number, color: string) => (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="text-slate-600">{n} alumni · {pct(n, total)}%</span>
      </div>
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct(n, total)}%` }} />
      </div>
    </div>
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Peta Serapan Lulusan (Tracer Study)</h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Dari {total} responden alumni. Bahan akreditasi dan promosi PPDB — angka nyata, bukan klaim.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          {bar('Bekerja', byStatus('Bekerja'), 'bg-emerald-500')}
          {bar('Wirausaha', byStatus('Wirausaha'), 'bg-teal-500')}
          {bar('Kuliah', byStatus('Kuliah'), 'bg-sky-500')}
          {bar('Menunggu / belum bekerja', byStatus('Menunggu'), 'bg-amber-500')}
          <p className="text-[11px] text-slate-500 pt-1">
            Kesesuaian bidang: {pct(data.tracerResponses.filter((t) => t.relevanceToMajor !== 'Kurang Relevan').length, total)}%
            lulusan bekerja/kuliah relevan dengan jurusannya.
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-900">Tempat kerja / usaha terbanyak menyerap lulusan</p>
          {workplaces.length === 0 && <p className="text-xs text-slate-500">Belum ada data.</p>}
          {workplaces.map(([name, n]) => (
            <div key={name} className="flex items-center justify-between text-xs border border-slate-100 rounded-lg px-3 py-2">
              <span className="font-medium text-slate-800">{name}</span>
              <span className="font-bold text-emerald-700">{n} alumni</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {data.majors.map((m) => {
          const resp = data.tracerResponses.filter((t) => t.majorId === m.id);
          const absorbed = resp.filter((t) => t.activityStatus !== 'Menunggu').length;
          return (
            <div key={m.id} className="border border-slate-200 rounded-lg p-3 text-center">
              <p className="text-xs font-bold text-slate-900">{m.code}</p>
              <p className="text-lg font-extrabold text-emerald-700">{resp.length ? `${pct(absorbed, resp.length)}%` : '-'}</p>
              <p className="text-[11px] text-slate-500">terserap dari {resp.length} responden</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 5. Antrean bengkel/lab & peminjaman alat ---------- */
export const BengkelSection: React.FC<{ data: TenantWorkspaceData }> = ({ data }) => {
  const practiceRooms = data.rooms.filter((r) => ['Lab', 'Bengkel', 'RPS', 'Lahan', 'Kandang'].includes(r.type));
  const borrowed = data.practiceItems.filter((i) => i.borrowedBy);
  const damaged = data.practiceItems.filter((i) => i.condition !== 'Baik');
  const lowStock = data.practiceItems.filter((i) => i.isConsumable && i.qty <= i.minStock);
  const todayName = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date().getDay()];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Antrean Bengkel/Lab & Peminjaman Alat</h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Pemakaian unit praktik hari ini ({todayName}) dari jadwal terbit, alat yang sedang dipinjam,
          dan alat yang butuh perhatian.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {practiceRooms.map((room) => {
          const queue = data.schedules
            .filter((s) => s.roomId === room.id && s.day === todayName && s.status === 'published')
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={room.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-slate-500" /> {room.name}
                <span className="font-normal text-slate-500">· {room.type} · kapasitas {room.capacity}</span>
              </p>
              {queue.length === 0 ? (
                <p className="text-slate-500">Tidak ada antrean praktik hari ini — unit bebas dipakai.</p>
              ) : (
                queue.map((s) => (
                  <div key={s.id} className="flex items-center justify-between border border-slate-100 rounded-lg px-3 py-2">
                    <span className="font-medium text-slate-800">
                      {data.classrooms.find((c) => c.id === s.classroomId)?.name ?? '-'} ·{' '}
                      {data.subjects.find((x) => x.id === s.subjectId)?.name ?? '-'}
                    </span>
                    <span className="font-mono text-slate-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {s.startTime}–{s.endTime}
                    </span>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <p className="font-bold text-slate-900">Alat Sedang Dipinjam ({borrowed.length})</p>
          {borrowed.length === 0 && <p className="text-slate-500">Tidak ada peminjaman aktif.</p>}
          {borrowed.map((i) => (
            <p key={i.id} className="text-slate-700">
              {i.name} — dipinjam <strong>{i.borrowedBy}</strong>
              {i.returnDue && <> · kembali {i.returnDue}</>}
            </p>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <p className="font-bold text-slate-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Alat Rusak / Servis ({damaged.length})
          </p>
          {damaged.length === 0 && <p className="text-slate-500">Semua alat dalam kondisi baik.</p>}
          {damaged.map((i) => (
            <p key={i.id} className="text-slate-700">
              {i.name} — <span className={i.condition === 'Rusak Berat' ? 'text-red-600 font-semibold' : 'text-amber-700 font-semibold'}>{i.condition}</span>
            </p>
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <p className="font-bold text-slate-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Bahan Habis Pakai Menipis ({lowStock.length})
          </p>
          {lowStock.length === 0 && <p className="text-slate-500">Stok bahan aman di atas batas minimum.</p>}
          {lowStock.map((i) => (
            <p key={i.id} className="text-slate-700">
              {i.name} — sisa {i.qty} {i.unit} (minimum {i.minStock})
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};
