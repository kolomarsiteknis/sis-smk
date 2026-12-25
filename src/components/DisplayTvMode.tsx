import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Clock, Monitor, RefreshCw, UserCheck } from 'lucide-react';
import type { AppSurface, ScheduleSlot, TenantWorkspaceData } from '../types/sis';
import { isAnnouncementActive } from '../utils/sisHelpers';

interface DisplayTvModeProps {
  data: TenantWorkspaceData;
  onNavigateSurface: (surface: AppSurface) => void;
}

const DAYS: ScheduleSlot['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export const DisplayTvMode: React.FC<DisplayTvModeProps> = ({ data, onNavigateSurface }) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [simMode, setSimMode] = useState<'senin-0800' | 'senin-0930' | 'selasa-0800' | 'live'>('senin-0800');
  type BgMode = 'gelap' | 'gambar' | 'slide' | 'video';
  const [bgMode, setBgMode] = useState<BgMode>(() => {
    try {
      const saved = localStorage.getItem('sis-smk-display-bg');
      return saved === 'gambar' || saved === 'slide' || saved === 'video' ? saved : 'gelap';
    } catch { return 'gelap'; }
  });
  const [slideIdx, setSlideIdx] = useState(0);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const slideImages = useMemo(
    () => [data.tenant.heroImage, ...data.majors.map((m) => m.imageUrl)].filter(Boolean) as string[],
    [data.tenant.heroImage, data.majors]
  );

  useEffect(() => {
    try { localStorage.setItem('sis-smk-display-bg', bgMode); } catch { /* abaikan */ }
  }, [bgMode]);

  useEffect(() => {
    if (bgMode !== 'slide' || slideImages.length < 2) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slideImages.length), 8000);
    return () => clearInterval(t);
  }, [bgMode, slideImages.length]);

  const handleBgFile = (file: File | undefined) => {
    if (!file) return;
    if (customBgUrl) URL.revokeObjectURL(customBgUrl);
    setCustomBgUrl(URL.createObjectURL(file));
    setBgMode(file.type.startsWith('video/') ? 'video' : 'gambar');
  };
  const bgActive = bgMode !== 'gelap';


  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentContext = useMemo(() => {
    if (simMode === 'senin-0800') return { day: 'Senin' as const, time: '08:00' };
    if (simMode === 'senin-0930') return { day: 'Senin' as const, time: '09:30' };
    if (simMode === 'selasa-0800') return { day: 'Selasa' as const, time: '08:00' };
    const dayIdx = now.getDay();
    const mappedDay = DAYS[Math.max(0, Math.min(4, dayIdx === 0 || dayIdx === 6 ? 0 : dayIdx - 1))];
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return { day: mappedDay, time: `${hh}:${mm}` };
  }, [simMode, now]);

  const publishedSlots = useMemo(() => {
    return data.schedules.filter((s) => {
      if (s.status !== 'published') return false;
      if (locationFilter === 'all') return true;
      const cls = data.classrooms.find((c) => c.id === s.classroomId);
      return cls?.majorId === locationFilter;
    });
  }, [data.schedules, data.classrooms, locationFilter]);

  const ongoingSlots = useMemo(
    () =>
      publishedSlots.filter(
        (s) =>
          s.day === currentContext.day &&
          s.startTime <= currentContext.time &&
          currentContext.time <= s.endTime
      ),
    [publishedSlots, currentContext]
  );

  const upcomingSlots = useMemo(
    () =>
      publishedSlots
        .filter((s) => s.day === currentContext.day && s.startTime > currentContext.time)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [publishedSlots, currentContext]
  );

  const today = new Date().toISOString().slice(0, 10);
  const activeAnnouncements = useMemo(
    () => data.announcements.filter((a) => isAnnouncementActive(a, today) && a.showInRunningText),
    [data.announcements, today]
  );

  const lookup = {
    className: (id: string) => data.classrooms.find((c) => c.id === id)?.name ?? '-',
    subjectName: (id: string) => data.subjects.find((s) => s.id === id)?.name ?? '-',
    teacherName: (id: string) => data.teachers.find((t) => t.id === id)?.name ?? '-',
    roomName: (id: string) => data.rooms.find((r) => r.id === id)?.name ?? '-',
  };

  return (
    <div className="relative min-h-screen bg-[#0B1215] text-slate-100 flex flex-col justify-between overflow-hidden">
      {/* Lapisan latar: gambar statik / slide / video */}
      {bgMode === 'gambar' && (
        <img src={customBgUrl ?? data.tenant.heroImage} alt="" className="absolute inset-0 w-full h-full object-cover" />
      )}
      {bgMode === 'slide' && slideImages.map((src, i) => (
        <img key={src} src={src} alt="" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${i === slideIdx % slideImages.length ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      {bgMode === 'video' && customBgUrl && (
        <video src={customBgUrl} autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" />
      )}
      {bgActive && <div className="absolute inset-0 bg-[#0B1215]/60" aria-hidden="true" />}
      <div className="relative z-10 flex flex-col justify-between min-h-screen">
      {/* Top TV Header */}
      <header className="px-8 py-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Monitor className="w-6 h-6 text-emerald-400 shrink-0" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              {data.tenant.name} — Display Jadwal Pembelajaran
            </h1>
            <p className="text-xs text-slate-400">
              Tahun Ajaran {data.tenant.activeAcademicYear} · Semester {data.tenant.activeSemester}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-2"
          >
            <option value="all">Lokasi: Lobi Utama (Semua Jurusan)</option>
            {data.majors.map((m) => (
              <option key={m.id} value={m.id}>
                Area Jurusan {m.code}
              </option>
            ))}
          </select>

          <select
            value={simMode}
            onChange={(e) => setSimMode(e.target.value as typeof simMode)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-2"
            title="Mode Simulasi Jam Sekolah"
          >
            <option value="senin-0800">Simulasi: Senin 08:00</option>
            <option value="senin-0930">Simulasi: Senin 09:30</option>
            <option value="selasa-0800">Simulasi: Selasa 08:00</option>
            <option value="live">Waktu Nyata Browser</option>
          </select>

          <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg flex items-center gap-2.5 font-mono text-sm tabular-nums text-emerald-300">
            <Clock className="w-4 h-4" />
            <span>
              {currentContext.day}, {currentContext.time} WITA
            </span>
          </div>

          <select
            value={bgMode}
            onChange={(e) => setBgMode(e.target.value as BgMode)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-2"
            title="Latar Display TV"
          >
            <option value="gelap">Latar: Gelap Polos</option>
            <option value="gambar">Latar: Gambar Statik</option>
            <option value="slide">Latar: Slide Gambar Jurusan</option>
            <option value="video">Latar: Video</option>
          </select>

          {(bgMode === 'gambar' || bgMode === 'video') && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg cursor-pointer"
              >
                {bgMode === 'video' ? 'Pilih File Video…' : 'Pilih Gambar Sendiri…'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={bgMode === 'video' ? 'video/*' : 'image/*'}
                className="hidden"
                onChange={(e) => handleBgFile(e.target.files?.[0])}
              />
            </>
          )}

          <button
            type="button"
            onClick={() => onNavigateSurface('admin')}
            className="px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Keluar Display
          </button>
        </div>
      </header>

      {/* Main TV Grid */}
      {bgMode === 'video' && !customBgUrl && (
        <p className="px-8 pt-4 text-xs text-amber-300">
          Mode video aktif — klik "Pilih File Video…" di kanan atas untuk memutar video latar (MP4/WebM) dari perangkat TV ini. Video diputar senyap dan berulang.
        </p>
      )}
      <main className="flex-1 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sedang Berlangsung */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              Sedang Berlangsung ({currentContext.day}, {currentContext.time})
            </h2>
            <span className="text-xs text-emerald-400 inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkron Otomatis dari Modul Jadwal
            </span>
          </div>

          {ongoingSlots.length === 0 ? (
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
              Tidak ada jadwal sesi aktif pada jam simulasi ini. Coba ganti pilihan jam di kanan atas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ongoingSlots.map((slot) => {
                const sub = data.substitutes.find((x) => x.slotId === slot.id);
                return (
                  <div
                    key={slot.id}
                    className={`${bgActive ? "bg-slate-900/75 backdrop-blur" : "bg-slate-900"} border border-slate-800 rounded-xl p-5 space-y-2.5`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-emerald-400">
                        {lookup.className(slot.classroomId)}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug">
                      {lookup.subjectName(slot.subjectId)}
                    </h3>
                    <p className="text-xs text-slate-300">
                      Guru: {sub ? lookup.teacherName(sub.substituteTeacherId) : lookup.teacherName(slot.teacherId)}
                    </p>
                    {sub && (
                      <p className="text-xs text-amber-300">
                        Guru Pengganti · {sub.reason}
                      </p>
                    )}
                    <p className="text-xs text-slate-400">
                      Ruang / Unit: {lookup.roomName(slot.roomId)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Berikutnya & Guru Pengganti */}
        <section className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white">Sesi Berikutnya Hari Ini</h2>
            <div className={`${bgActive ? "bg-slate-900/75 backdrop-blur" : "bg-slate-900"} border border-slate-800 rounded-xl divide-y divide-slate-800`}>
              {upcomingSlots.length === 0 ? (
                <p className="p-5 text-xs text-slate-400">
                  Seluruh sesi pelajaran hari {currentContext.day} telah selesai atau sedang berlangsung.
                </p>
              ) : (
                upcomingSlots.map((slot) => (
                  <div key={slot.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono text-amber-300">
                        {lookup.className(slot.classroomId)} · {lookup.roomName(slot.roomId)}
                      </p>
                      <p className="text-sm font-semibold text-white mt-0.5">
                        {lookup.subjectName(slot.subjectId)}
                      </p>
                      <p className="text-xs text-slate-400">
                        {lookup.teacherName(slot.teacherId)}
                      </p>
                    </div>
                    <div className="font-mono text-xs tabular-nums text-slate-300 shrink-0">
                      {slot.startTime} – {slot.endTime}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-400" />
              Pemberitahuan Guru Pengganti
            </h2>
            <div className={`${bgActive ? "bg-slate-900/75 backdrop-blur" : "bg-slate-900"} border border-slate-800 rounded-xl divide-y divide-slate-800`}>
              {data.substitutes.length === 0 ? (
                <p className="p-4 text-xs text-slate-400">Tidak ada perubahan guru hari ini.</p>
              ) : (
                data.substitutes.map((sub) => {
                  const slot = data.schedules.find((s) => s.id === sub.slotId);
                  return (
                    <div key={sub.id} className="p-4 text-xs space-y-1">
                      <p className="font-semibold text-amber-300">
                        {slot ? lookup.className(slot.classroomId) : '-'} · {slot ? lookup.subjectName(slot.subjectId) : '-'}
                      </p>
                      <p className="text-slate-300">
                        Pengganti: <strong>{lookup.teacherName(sub.substituteTeacherId)}</strong>
                      </p>
                      <p className="text-slate-400">Alasan: {sub.reason}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Running Text Pengumuman Aktif */}
      <footer className="bg-slate-950 border-t border-slate-800 py-3 overflow-hidden">
        {activeAnnouncements.length > 0 ? (
          <div className="animate-marquee flex items-center gap-12 px-8 text-sm">
            {[...activeAnnouncements, ...activeAnnouncements].map((ann, idx) => (
              <span key={`${ann.id}-${idx}`} className="whitespace-nowrap flex items-center gap-3">
                <span className="font-semibold text-emerald-400">INFO SEKOLAH</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{ann.title}:</span>
                <span className="text-slate-300">{ann.body}</span>
              </span>
            ))}
          </div>
        ) : (
          <div className="px-8 text-xs text-slate-500">
            Tidak ada pengumuman aktif saat ini.
          </div>
        )}
      </footer>
      </div>
    </div>
  );
};
