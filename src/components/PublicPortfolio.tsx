import React from 'react';
import { Award, BadgeCheck, Briefcase, GraduationCap } from 'lucide-react';
import type { TenantWorkspaceData } from '../types/sis';

// Halaman portofolio publik siswa (tanpa login) — tujuan QR pada CV siswa.
// Hanya menampilkan bukti kompetensi: UKK, PKL, prestasi. Tanpa data pribadi sensitif.
export const PublicPortfolio: React.FC<{ data: TenantWorkspaceData; nis: string }> = ({ data, nis }) => {
  const student = data.students.find((s) => s.nis === nis);
  const primary = data.tenant.primaryColor || '#065F46';

  if (!student) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-2">
          <GraduationCap className="w-10 h-10 mx-auto text-slate-400" />
          <h1 className="font-bold text-slate-900">Portofolio tidak ditemukan</h1>
          <p className="text-sm text-slate-600">
            NIS {nis} tidak terdaftar di {data.tenant.name}. Periksa kembali tautan/QR yang dipindai.
          </p>
          <a href="#/" className="inline-block mt-2 text-sm font-semibold text-emerald-700 hover:underline">
            Ke website sekolah
          </a>
        </div>
      </div>
    );
  }

  const major = data.majors.find((m) => m.id === student.majorId);
  const classroom = data.classrooms.find((c) => c.id === student.classroomId);
  const ukks = data.ukkAssessments.filter((u) => u.studentId === student.id);
  const placements = data.pklPlacements.filter((p) => p.studentId === student.id);
  const achievements = data.achievements.filter(
    (a) => a.recipientName.toLowerCase() === student.name.toLowerCase()
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="text-white" style={{ backgroundColor: primary }}>
        <div className="max-w-3xl mx-auto px-6 py-10">
          <p className="text-xs uppercase tracking-widest opacity-80 flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4" /> Portofolio Terverifikasi · {data.tenant.name}
          </p>
          <h1 className="text-3xl font-extrabold mt-2">{student.name}</h1>
          <p className="opacity-90 mt-1">
            {major?.name ?? '-'} · {classroom?.name ?? '-'} · NIS {student.nis}
          </p>
          <div className="flex flex-wrap gap-2 mt-4 text-xs">
            <span className="bg-white/15 rounded-full px-3 py-1">
              {ukks.filter((u) => u.status === 'Kompeten').length} sertifikasi kompeten
            </span>
            <span className="bg-white/15 rounded-full px-3 py-1">{placements.length} penempatan PKL</span>
            <span className="bg-white/15 rounded-full px-3 py-1">{achievements.length} prestasi</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 mt-6 space-y-4 text-sm">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4" /> Sertifikasi & Uji Kompetensi (UKK)
          </h2>
          {ukks.length === 0 && <p className="text-slate-500">Belum ada hasil UKK tercatat.</p>}
          {ukks.map((u) => (
            <div key={u.id} className="border border-slate-100 rounded-lg p-4 space-y-1">
              <p className="font-semibold text-slate-900">{u.packageTitle}</p>
              <p className="text-slate-600">
                Nilai <strong>{u.score}</strong> ·{' '}
                <span className={u.status === 'Kompeten' ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                  {u.status}
                </span>{' '}
                · {u.examDate}
              </p>
              <p className="text-slate-500">Penguji eksternal: {u.externalExaminer}</p>
              <p className="font-mono text-xs text-slate-500">No. sertifikat {u.certificateNo}</p>
            </div>
          ))}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4" /> Pengalaman PKL / Magang Industri
          </h2>
          {placements.length === 0 && <p className="text-slate-500">Belum ada penempatan PKL tercatat.</p>}
          {placements.map((pl) => (
            <div key={pl.id} className="border border-slate-100 rounded-lg p-4 space-y-1">
              <p className="font-semibold text-slate-900">
                {data.dudiPartners.find((d) => d.id === pl.dudiId)?.name ?? 'Mitra DUDI'}
              </p>
              <p className="text-slate-600">
                {pl.periodName} · {pl.track} · {pl.startDate} s.d. {pl.endDate}
              </p>
              {pl.finalScore !== undefined && (
                <p className="text-slate-600">Nilai akhir PKL <strong>{pl.finalScore}</strong></p>
              )}
              {pl.certificateNo && (
                <p className="font-mono text-xs text-slate-500">No. sertifikat {pl.certificateNo}</p>
              )}
            </div>
          ))}
        </section>

        {achievements.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-bold text-slate-900">Prestasi</h2>
            {achievements.map((a) => (
              <div key={a.id} className="border border-slate-100 rounded-lg p-4">
                <p className="font-semibold text-slate-900">{a.rank} — {a.title}</p>
                <p className="text-slate-500">Tingkat {a.level} · {a.date}</p>
              </div>
            ))}
          </section>
        )}

        <p className="text-xs text-slate-400 text-center pt-2">
          Halaman ini diterbitkan otomatis dari sistem informasi {data.tenant.name}. Nomor sertifikat
          dapat diverifikasi langsung ke sekolah. ·{' '}
          <a href="#/" className="text-emerald-700 font-semibold hover:underline">Website sekolah</a>
        </p>
      </main>
    </div>
  );
};
