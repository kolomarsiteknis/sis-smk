import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  Building,
  CheckCircle2,
  Printer,
  Wrench,
} from 'lucide-react';
import type {
  DudiPartner,
  JobApplication,
  JobPosting,
  PklPlacement,
  PracticeUnitItem,
  TenantWorkspaceData,
  TracerResponse,
} from '../../types/sis';
import { BengkelSection, KesiapanSection, RadarMouSection, SerapanSection } from './SmkDifferentiators';
import { QrMatrixSvg } from '../QrMatrixSvg';

interface SmkExcellencePanelProps {
  data: TenantWorkspaceData;
  onAddDudi: (dudi: Omit<DudiPartner, 'id' | 'school_id'>) => void;
  onAddPklPlacement: (pkl: Omit<PklPlacement, 'id' | 'school_id'>) => void;
  onValidateJournal: (journalId: string) => void;
  onSavePklGrades: (placementId: string, mentorScore: number, schoolScore: number) => void;
  onUpdatePracticeStock: (itemId: string, delta: number, borrowedBy?: string) => void;
  onAddPracticeItem: (item: Omit<PracticeUnitItem, 'id' | 'school_id'>) => void;
  onAddJobPosting: (job: Omit<JobPosting, 'id' | 'school_id'>) => void;
  onUpdateJobApplicationStatus: (applicationId: string, status: JobApplication['status']) => void;
  onAddTracerRecord: (resp: Omit<TracerResponse, 'id' | 'school_id' | 'submittedAt'>) => void;
  onDeleteTracerRecord: (tracerId: string) => void;
  onUpdateTracerRecord: (tracerId: string, resp: Omit<TracerResponse, 'id' | 'school_id' | 'submittedAt'>) => void;
}

export const SmkExcellencePanel: React.FC<SmkExcellencePanelProps> = ({
  data,
  onAddDudi,
  onAddPklPlacement,
  onValidateJournal,
  onSavePklGrades,
  onUpdatePracticeStock,
  onAddPracticeItem,
  onAddJobPosting,
  onUpdateJobApplicationStatus,
  onAddTracerRecord,
  onDeleteTracerRecord,
  onUpdateTracerRecord,
}) => {
  const [subTab, setSubTab] = useState<'kesiapan' | 'dudi_pkl' | 'radar_mou' | 'ukk' | 'unit_praktik' | 'bkk_tracer' | 'portofolio'>(
    'dudi_pkl'
  );

  const [dudiForm, setDudiForm] = useState({
    name: '',
    sector: '',
    city: '',
    contactPerson: '',
    phone: '',
    pklQuota: 10,
  });

  const [pklForm, setPklForm] = useState({
    studentId: data.students[0]?.id ?? '',
    dudiId: data.dudiPartners[0]?.id ?? '',
    periodName: 'Gelombang I 2026/2027',
    mentorName: '',
    supervisorTeacherId: data.teachers[1]?.id ?? data.teachers[0]?.id ?? '',
    track: 'Reguler' as PklPlacement['track'],
    startDate: '2026-08-03',
    endDate: '2026-12-18',
  });

  const [pklScoreDraft, setPklScoreDraft] = useState<
    Record<string, { mentor: number; school: number }>
  >({});

  const [certPreviewId, setCertPreviewId] = useState<string | null>(null);
  const [jobForm, setJobForm] = useState({
    companyName: '',
    title: '',
    location: '',
    majorId: data.majors[0]?.id ?? '',
    deadline: '2027-01-31',
    salaryRange: '',
    requirements: '',
  });
  const [alumniForm, setAlumniForm] = useState({
    alumniName: '',
    graduationYear: '2026',
    majorId: data.majors[0]?.id ?? '',
    activityStatus: 'Bekerja' as TracerResponse['activityStatus'],
    workplaceOrCampus: '',
    relevanceToMajor: 'Relevan' as TracerResponse['relevanceToMajor'],
  });
  const [editingAlumniId, setEditingAlumniId] = useState<string | null>(null);
  const [portfolioStudentId, setPortfolioStudentId] = useState<string>(
    data.ukkAssessments[0]?.studentId ?? data.students[0]?.id ?? ''
  );

  const [newItemForm, setNewItemForm] = useState({
    roomId: data.rooms[0]?.id ?? '',
    code: '',
    name: '',
    condition: 'Baik' as PracticeUnitItem['condition'],
    qty: 10,
    unit: 'Unit',
    minStock: 2,
    isConsumable: false,
  });

  const today = new Date().toISOString().slice(0, 10);
  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  // FR-DUD-02: warn MoUs expiring within 45 days
  const expiringMous = useMemo(() => {
    const nowMs = Date.parse(today);
    return data.mous.filter((m) => {
      const expMs = Date.parse(m.expiryDate);
      const diffDays = (expMs - nowMs) / (1000 * 60 * 60 * 24);
      return diffDays <= 45;
    });
  }, [data.mous, today]);

  const tracerSummary = useMemo(() => {
    const counts = { Bekerja: 0, Wirausaha: 0, Kuliah: 0, Menunggu: 0 };
    data.tracerResponses.forEach((r) => {
      counts[r.activityStatus]++;
    });
    return counts;
  }, [data.tracerResponses]);

  const certPlacement = data.pklPlacements.find((p) => p.id === certPreviewId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            Keunggulan SMK: DUDI, PKL, UKK, Unit Praktik & BKK (Modul K–O)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Siklus lengkap kemitraan industri, penempatan & sertifikat PKL, uji kompetensi, inventaris RPS/Lab, serta tracer study.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
          {(
            [
              ['kesiapan', 'Kesiapan PKL & UKK'],
              ['dudi_pkl', 'DUDI, MoU & PKL'],
              ['radar_mou', 'Radar MoU'],
              ['ukk', 'UKK & Sertifikasi'],
              ['unit_praktik', 'Unit Praktik & Alat'],
              ['bkk_tracer', 'BKK & Tracer Study'],
              ['portofolio', 'Portofolio Siswa'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                subTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'kesiapan' && <KesiapanSection data={data} />}

      {subTab === 'radar_mou' && <RadarMouSection data={data} />}

      {subTab === 'dudi_pkl' && (
        <div className="space-y-6">
          {expiringMous.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950 no-print">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-bold">
                  Peringatan Masa Berlaku MoU ({expiringMous.length} dokumen segera berakhir)
                </p>
                {expiringMous.map((m) => {
                  const dudi = data.dudiPartners.find((d) => d.id === m.dudiId);
                  return (
                    <p key={m.id} className="mt-0.5">
                      {dudi?.name} ({m.number}) — berakhir pada <strong>{m.expiryDate}</strong>
                    </p>
                  );
                })}
              </div>
            </div>
          )}

          {certPlacement && (
            <div className="bg-white border-2 border-slate-900 rounded-xl p-8 max-w-3xl mx-auto space-y-5">
              <div className="flex items-center justify-between no-print">
                <span className="text-xs font-semibold text-slate-500">
                  Pratinjau Sertifikat PKL Bernomor Seri
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    style={{ backgroundColor: primaryColor }}
                    className="px-3 py-1.5 text-xs font-semibold text-white rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setCertPreviewId(null)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-md cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
              <div className="text-center border-b border-slate-300 pb-4 space-y-1">
                <p className="text-xs uppercase tracking-widest text-slate-500">
                  {data.tenant.name} · NPSN {data.tenant.npsn}
                </p>
                <h3 className="text-2xl font-bold text-slate-950">
                  SERTIFIKAT PRAKTIK KERJA LAPANGAN (PKL)
                </h3>
                <p className="text-xs font-mono text-slate-600">
                  Nomor Seri: {certPlacement.certificateNo}
                </p>
              </div>
              <div className="text-sm space-y-2 text-center">
                <p>Diberikan kepada peserta didik:</p>
                <p className="text-xl font-bold text-slate-950">
                  {data.students.find((s) => s.id === certPlacement.studentId)?.name}
                </p>
                <p className="text-xs text-slate-600">
                  Telah menyelesaikan Praktik Kerja Lapangan ({certPlacement.track}) pada{' '}
                  <strong>
                    {data.dudiPartners.find((d) => d.id === certPlacement.dudiId)?.name}
                  </strong>{' '}
                  periode {certPlacement.startDate} s.d. {certPlacement.endDate}.
                </p>
                <p className="text-base font-bold text-emerald-800 pt-2">
                  Nilai Akhir Gabungan (DUDI + Sekolah): {certPlacement.finalScore}
                </p>
              </div>
              <div className="grid grid-cols-2 pt-6 text-xs">
                <div>
                  <p>Pembimbing / Mentor DUDI,</p>
                  <div className="h-12" />
                  <p className="font-bold underline">{certPlacement.mentorName}</p>
                </div>
                <div className="text-right">
                  <p>Kepala {data.tenant.shortName},</p>
                  <div className="h-12" />
                  <p className="font-bold underline">{data.tenant.headmaster}</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
            {/* Form Mitra DUDI + Penempatan PKL */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  Tambah Mitra DUDI
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!dudiForm.name.trim()) return;
                    onAddDudi({
                      ...dudiForm,
                      majorIds: data.majors.map((m) => m.id),
                      isActive: true,
                    });
                    setDudiForm({
                      name: '',
                      sector: '',
                      city: '',
                      contactPerson: '',
                      phone: '',
                      pklQuota: 10,
                    });
                  }}
                  className="space-y-2.5 text-xs"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nama Perusahaan / Instansi DUDI"
                    value={dudiForm.name}
                    onChange={(e) => setDudiForm({ ...dudiForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Sektor Usaha"
                      value={dudiForm.sector}
                      onChange={(e) => setDudiForm({ ...dudiForm, sector: e.target.value })}
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Kota/Kabupaten"
                      value={dudiForm.city}
                      onChange={(e) => setDudiForm({ ...dudiForm, city: e.target.value })}
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Kontak PIC"
                      value={dudiForm.contactPerson}
                      onChange={(e) =>
                        setDudiForm({ ...dudiForm, contactPerson: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Kuota PKL"
                      value={dudiForm.pklQuota}
                      onChange={(e) =>
                        setDudiForm({ ...dudiForm, pklQuota: Number(e.target.value) })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="w-full py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                  >
                    Simpan Mitra DUDI
                  </button>
                </form>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Penempatan Peserta PKL</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!pklForm.mentorName.trim()) return;
                    onAddPklPlacement(pklForm);
                    setPklForm((prev) => ({ ...prev, mentorName: '' }));
                  }}
                  className="space-y-2.5 text-xs"
                >
                  <select
                    value={pklForm.studentId}
                    onChange={(e) => setPklForm({ ...pklForm, studentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.nis})
                      </option>
                    ))}
                  </select>
                  <select
                    value={pklForm.dudiId}
                    onChange={(e) => setPklForm({ ...pklForm, dudiId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {data.dudiPartners.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} (Kuota {d.pklQuota})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Nama Mentor DUDI"
                      value={pklForm.mentorName}
                      onChange={(e) => setPklForm({ ...pklForm, mentorName: e.target.value })}
                      className="px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <select
                      value={pklForm.track}
                      onChange={(e) =>
                        setPklForm({
                          ...pklForm,
                          track: e.target.value as PklPlacement['track'],
                        })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Reguler">Reguler</option>
                      <option value="Persiapan Magang Jepang">Persiapan Magang Jepang</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    style={{ backgroundColor: primaryColor }}
                    className="w-full py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                  >
                    Tempatkan Peserta PKL
                  </button>
                </form>
              </div>
            </div>

            {/* Daftar Penempatan PKL, Penilaian 2 Sisi & Validasi Jurnal */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Penempatan & Penilaian Dua Sisi PKL ({data.pklPlacements.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {data.pklPlacements.map((p) => {
                    const stu = data.students.find((s) => s.id === p.studentId);
                    const dudi = data.dudiPartners.find((d) => d.id === p.dudiId);
                    const draft = pklScoreDraft[p.id] ?? {
                      mentor: p.mentorScore ?? 88,
                      school: p.schoolScore ?? 86,
                    };
                    return (
                      <div key={p.id} className="py-3.5 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900">
                              {stu?.name ?? '-'} · {dudi?.name ?? '-'}
                            </p>
                            <p className="text-slate-500">
                              Jalur: {p.track} · Mentor: {p.mentorName}
                            </p>
                          </div>
                          {p.certificateNo && (
                            <button
                              type="button"
                              onClick={() => setCertPreviewId(p.id)}
                              className="px-3 py-1.5 border border-slate-300 rounded-md font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                            >
                              Lihat Sertifikat
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-1">
                            <span>Nilai Mentor:</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.mentor}
                              onChange={(e) =>
                                setPklScoreDraft({
                                  ...pklScoreDraft,
                                  [p.id]: { ...draft, mentor: Number(e.target.value) },
                                })
                              }
                              className="w-14 px-2 py-1 border border-slate-300 rounded tabular-nums"
                            />
                          </label>
                          <label className="flex items-center gap-1">
                            <span>Pembimbing:</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.school}
                              onChange={(e) =>
                                setPklScoreDraft({
                                  ...pklScoreDraft,
                                  [p.id]: { ...draft, school: Number(e.target.value) },
                                })
                              }
                              className="w-14 px-2 py-1 border border-slate-300 rounded tabular-nums"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              onSavePklGrades(p.id, draft.mentor, draft.school)
                            }
                            style={{ backgroundColor: primaryColor }}
                            className="px-3 py-1 text-white font-semibold rounded cursor-pointer"
                          >
                            Hitung Nilai & Terbitkan Sertifikat
                          </button>
                          {p.finalScore !== undefined && (
                            <span className="font-bold text-emerald-700 tabular-nums">
                              Akhir: {p.finalScore}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Jurnal Harian PKL (Validasi Mentor DUDI)
                </h3>
                <div className="divide-y divide-slate-100">
                  {data.pklJournals.map((j) => {
                    const stu = data.students.find((s) => s.id === j.studentId);
                    return (
                      <div key={j.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <p className="font-bold text-slate-900">
                            {stu?.name} · {j.date} ({j.hours} jam)
                          </p>
                          <p className="text-slate-600">{j.activity}</p>
                        </div>
                        {j.mentorValidated ? (
                          <span className="text-emerald-700 font-semibold inline-flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Tervalidasi
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onValidateJournal(j.id)}
                            style={{ backgroundColor: primaryColor }}
                            className="px-3 py-1.5 text-white font-semibold rounded-md cursor-pointer shrink-0"
                          >
                            Validasi Mentor
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'ukk' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            Uji Kompetensi Keahlian (UKK) & Penguji Eksternal DUDI/LSP (Modul M)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Siswa</th>
                  <th className="py-2 pr-3">Paket Uji</th>
                  <th className="py-2 pr-3">Penguji Internal / Eksternal</th>
                  <th className="py-2 pr-3 text-right">Nilai</th>
                  <th className="py-2 text-right">Status & Sertifikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {data.ukkAssessments.map((u) => {
                  const stu = data.students.find((s) => s.id === u.studentId);
                  return (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {stu?.name ?? '-'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">{u.packageTitle}</td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {u.internalExaminer} · {u.externalExaminer}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold">{u.score}</td>
                      <td className="py-2.5 text-right">
                        <span className="font-bold text-emerald-700">{u.status}</span>
                        <div className="font-mono text-[11px] text-slate-500">
                          {u.certificateNo}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'unit_praktik' && (
        <div className="space-y-6">
          <BengkelSection data={data} />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4" />
              Tambah Alat / Bahan Habis Pakai
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newItemForm.name.trim()) return;
                onAddPracticeItem(newItemForm);
                setNewItemForm((prev) => ({ ...prev, code: '', name: '' }));
              }}
              className="space-y-2.5 text-xs"
            >
              <select
                value={newItemForm.roomId}
                onChange={(e) => setNewItemForm({ ...newItemForm, roomId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.rooms
                  .filter((r) => r.type !== 'Kelas')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
              <input
                type="text"
                required
                placeholder="Kode Barang (mis. DKV-PEN-01)"
                value={newItemForm.code}
                onChange={(e) => setNewItemForm({ ...newItemForm, code: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                required
                placeholder="Nama Alat atau Bahan Praktik"
                value={newItemForm.name}
                onChange={(e) => setNewItemForm({ ...newItemForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={newItemForm.qty}
                  onChange={(e) =>
                    setNewItemForm({ ...newItemForm, qty: Number(e.target.value) })
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                  placeholder="Jumlah"
                />
                <input
                  type="text"
                  value={newItemForm.unit}
                  onChange={(e) => setNewItemForm({ ...newItemForm, unit: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                  placeholder="Satuan"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newItemForm.isConsumable}
                  onChange={(e) =>
                    setNewItemForm({ ...newItemForm, isConsumable: e.target.checked })
                  }
                />
                <span>Bahan Habis Pakai (BHP)</span>
              </label>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Simpan Inventaris Unit
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Inventaris Alat, Peminjaman & Stok BHP Unit Praktik (Modul O)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Kode</th>
                    <th className="py-2 pr-3">Unit Praktik & Barang</th>
                    <th className="py-2 pr-3">Kondisi / Status</th>
                    <th className="py-2 pr-3 text-right">Stok</th>
                    <th className="py-2 text-right">Pemakaian / Pinjam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {data.practiceItems.map((item) => {
                    const room = data.rooms.find((r) => r.id === item.roomId);
                    const lowStock = item.isConsumable && item.qty < item.minStock;
                    return (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">{item.code}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="text-slate-500">{room?.name ?? '-'}</p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="text-slate-700">{item.condition}</span>
                          {item.borrowedBy && (
                            <p className="text-amber-700 font-medium">
                              Dipinjam: {item.borrowedBy}
                            </p>
                          )}
                          {lowStock && (
                            <p className="text-red-600 font-semibold">
                              Stok di bawah ambang ({item.minStock})
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold">
                          {item.qty} {item.unit}
                        </td>
                        <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                          {item.isConsumable ? (
                            <button
                              type="button"
                              onClick={() => onUpdatePracticeStock(item.id, -5)}
                              className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                            >
                              Pakai -5
                            </button>
                          ) : item.borrowedBy ? (
                            <button
                              type="button"
                              onClick={() => onUpdatePracticeStock(item.id, 0, '')}
                              className="px-2.5 py-1 bg-emerald-700 text-white rounded cursor-pointer"
                            >
                              Kembalikan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePracticeStock(item.id, 0, 'Praktik Siswa Rombel')
                              }
                              className="px-2.5 py-1 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                            >
                              Pinjam Alat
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
        </div>
      )}

      {subTab === 'bkk_tracer' && (
        <div className="space-y-6">
          <SerapanSection data={data} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Papan Lowongan BKK */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                Papan Lowongan BKK ({data.jobPostings.filter((j) => j.deadline >= today).length} aktif)
              </h3>
              <div className="space-y-3">
                {data.jobPostings.length === 0 && (
                  <p className="text-xs text-slate-500">Belum ada lowongan. Terbitkan lowongan pertama dari formulir di samping.</p>
                )}
                {data.jobPostings.map((job) => {
                  const active = job.deadline >= today;
                  const applicants = data.jobApplications.filter((a) => a.jobId === job.id).length;
                  return (
                    <div key={job.id} className={`border rounded-lg p-4 space-y-1.5 ${active ? 'border-slate-200' : 'border-slate-100 opacity-60'}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{job.title}</p>
                          <p className="text-xs text-slate-600">{job.companyName} · {job.location}</p>
                        </div>
                        <span className={`text-[11px] font-bold rounded-full px-2.5 py-1 ${active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                          {active ? `Batas ${job.deadline}` : 'Ditutup'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Jurusan: {job.majorIds.map((id) => data.majors.find((m) => m.id === id)?.code ?? id).join(', ') || 'Semua'}
                        {job.salaryRange && <> · {job.salaryRange}</>}
                        {' '}· {applicants} pelamar
                      </p>
                      {job.requirements.length > 0 && (
                        <ul className="text-xs text-slate-500 list-disc pl-4 space-y-0.5">
                          {job.requirements.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">Lowongan aktif otomatis tampil di website publik (BKK & Alumni) dan alumni dapat melamar dari sana.</p>
            </div>

            {/* Terbitkan Lowongan */}
            <form
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit"
              onSubmit={(e) => {
                e.preventDefault();
                if (!jobForm.companyName.trim() || !jobForm.title.trim()) return;
                onAddJobPosting({
                  companyName: jobForm.companyName.trim(),
                  title: jobForm.title.trim(),
                  location: jobForm.location.trim() || '-',
                  majorIds: jobForm.majorId ? [jobForm.majorId] : [],
                  deadline: jobForm.deadline,
                  salaryRange: jobForm.salaryRange.trim(),
                  requirements: jobForm.requirements.split('\n').map((r) => r.trim()).filter(Boolean),
                });
                setJobForm({ companyName: '', title: '', location: '', majorId: data.majors[0]?.id ?? '', deadline: '2027-01-31', salaryRange: '', requirements: '' });
              }}
            >
              <h3 className="text-sm font-bold text-slate-900">Terbitkan Lowongan Baru</h3>
              <input required value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder="Posisi, mis. Teknisi Jaringan" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <input required value={jobForm.companyName} onChange={(e) => setJobForm({ ...jobForm, companyName: e.target.value })} placeholder="Nama perusahaan / mitra DUDI" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <div className="grid grid-cols-2 gap-2">
                <input value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} placeholder="Lokasi" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
                <input value={jobForm.salaryRange} onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })} placeholder="Kisaran gaji (opsional)" className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={jobForm.majorId} onChange={(e) => setJobForm({ ...jobForm, majorId: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                  <option value="">Semua jurusan</option>
                  {data.majors.map((m) => <option key={m.id} value={m.id}>{m.code} — {m.name}</option>)}
                </select>
                <input type="date" required value={jobForm.deadline} onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              </div>
              <textarea rows={3} value={jobForm.requirements} onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })} placeholder={"Syarat, satu per baris\nMis. Lulusan TJKT\nPaham dasar routing"} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
              <button type="submit" style={{ backgroundColor: primaryColor }} className="w-full px-4 py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer">
                Terbitkan ke Papan Lowongan
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Lamaran Alumni + tindak lanjut status */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                Lamaran Alumni Masuk BKK ({data.jobApplications.length})
              </h3>
              {data.jobApplications.length === 0 && (
                <p className="text-xs text-slate-500">Belum ada lamaran. Alumni melamar dari papan lowongan di website publik.</p>
              )}
              <div className="space-y-3">
                {data.jobApplications.map((app) => {
                  const job = data.jobPostings.find((j) => j.id === app.jobId);
                  return (
                    <div key={app.id} className="p-3.5 border border-slate-200 rounded-lg space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{app.applicantName}</p>
                          <p className="text-[11px] text-slate-600">
                            {job?.title ?? '-'} · {job?.companyName ?? ''}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {app.majorCode} · Lulus {app.graduationYear} · {app.phone} · {app.appliedAt}
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-[11px] text-slate-600">
                        Status tindak lanjut
                        <select
                          value={app.status}
                          onChange={(e) => onUpdateJobApplicationStatus(app.id, e.target.value as JobApplication['status'])}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                        >
                          <option value="terkirim">Terkirim</option>
                          <option value="seleksi">Seleksi</option>
                          <option value="diterima">Diterima</option>
                          <option value="tidak_diterima">Tidak diterima</option>
                        </select>
                      </label>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <p className="text-xs font-bold text-slate-800">Statistik Keterserapan Lulusan (Tracer Study)</p>
                <div className="grid grid-cols-2 gap-3 tabular-nums">
                  {Object.entries(tracerSummary).map(([status, count]) => (
                    <div key={status} className="p-3.5 border border-slate-200 rounded-lg">
                      <p className="text-xs text-slate-500">{status}</p>
                      <p className="text-2xl font-bold text-slate-950 mt-0.5">{count}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Data Alumni (Diisi Staf/Admin)</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Data alumni dan tracer study hanya diisi staf/admin BKK — alumni tidak mengisi
                  sendiri, agar data serapan terverifikasi sekolah.
                </p>
              </div>
              <form
                className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!alumniForm.alumniName.trim() || !alumniForm.workplaceOrCampus.trim()) return;
                  if (editingAlumniId) {
                    onUpdateTracerRecord(editingAlumniId, alumniForm);
                    setEditingAlumniId(null);
                  } else {
                    onAddTracerRecord(alumniForm);
                  }
                  setAlumniForm((prev) => ({ ...prev, alumniName: '', workplaceOrCampus: '' }));
                }}
              >
                <input required placeholder="Nama alumni" value={alumniForm.alumniName}
                  onChange={(e) => setAlumniForm({ ...alumniForm, alumniName: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg" />
                <div className="grid grid-cols-2 gap-2">
                  <input required placeholder="Tahun lulus" value={alumniForm.graduationYear}
                    onChange={(e) => setAlumniForm({ ...alumniForm, graduationYear: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                  <select value={alumniForm.majorId}
                    onChange={(e) => setAlumniForm({ ...alumniForm, majorId: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {data.majors.map((m) => (<option key={m.id} value={m.id}>{m.code}</option>))}
                  </select>
                </div>
                <select value={alumniForm.activityStatus}
                  onChange={(e) => setAlumniForm({ ...alumniForm, activityStatus: e.target.value as TracerResponse['activityStatus'] })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="Bekerja">Bekerja</option>
                  <option value="Wirausaha">Wirausaha</option>
                  <option value="Kuliah">Kuliah</option>
                  <option value="Menunggu">Menunggu / mencari kerja</option>
                </select>
                <input required placeholder="Perusahaan / usaha / kampus" value={alumniForm.workplaceOrCampus}
                  onChange={(e) => setAlumniForm({ ...alumniForm, workplaceOrCampus: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg" />
                <select value={alumniForm.relevanceToMajor}
                  onChange={(e) => setAlumniForm({ ...alumniForm, relevanceToMajor: e.target.value as TracerResponse['relevanceToMajor'] })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="Sangat Relevan">Sangat Relevan</option>
                  <option value="Relevan">Relevan</option>
                  <option value="Kurang Relevan">Kurang Relevan</option>
                </select>
                <button type="submit" className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold cursor-pointer">
                  {editingAlumniId ? 'Simpan Perubahan' : 'Simpan Data Alumni'}
                </button>
                {editingAlumniId && (
                  <button type="button"
                    onClick={() => { setEditingAlumniId(null); setAlumniForm((prev) => ({ ...prev, alumniName: '', workplaceOrCampus: '' })); }}
                    className="px-3 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer">
                    Batal Edit
                  </button>
                )}
              </form>
              <h3 className="text-sm font-bold text-slate-900 pt-2">
                Data Alumni Tercatat ({data.tracerResponses.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Nama Alumni</th>
                      <th className="py-2 pr-3">Jurusan / Angkatan</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Instansi / Usaha / Kampus</th>
                      <th className="py-2">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.tracerResponses.map((r) => {
                      const maj = data.majors.find((m) => m.id === r.majorId);
                      return (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3 font-semibold text-slate-900">{r.alumniName}</td>
                          <td className="py-2.5 pr-3 text-slate-600">
                            {maj?.code ?? '-'} · {r.graduationYear}
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-emerald-700">
                            {r.activityStatus}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-700">{r.workplaceOrCampus}</td>
                          <td className="py-2.5">
                            <button type="button"
                              onClick={() => {
                                setEditingAlumniId(r.id);
                                setAlumniForm({
                                  alumniName: r.alumniName,
                                  graduationYear: r.graduationYear,
                                  majorId: r.majorId,
                                  activityStatus: r.activityStatus,
                                  workplaceOrCampus: r.workplaceOrCampus,
                                  relevanceToMajor: r.relevanceToMajor,
                                });
                              }}
                              className="text-emerald-700 font-semibold hover:underline cursor-pointer mr-3">Edit</button>
                            <button type="button" onClick={() => onDeleteTracerRecord(r.id)}
                              className="text-red-600 hover:underline cursor-pointer">Hapus</button>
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
      )}

      {subTab === 'portofolio' && (() => {
        const student = data.students.find((st) => st.id === portfolioStudentId) ?? data.students[0];
        if (!student) {
          return (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-sm text-slate-600">
              Belum ada data siswa untuk portofolio.
            </div>
          );
        }
        const major = data.majors.find((m) => m.id === student.majorId);
        const classroom = data.classrooms.find((c) => c.id === student.classroomId);
        const ukks = data.ukkAssessments.filter((u) => u.studentId === student.id);
        const placements = data.pklPlacements.filter((pl) => pl.studentId === student.id);
        const achievements = data.achievements.filter(
          (a) => a.recipientName.toLowerCase() === student.name.toLowerCase()
        );
        const grades = data.grades.filter((g) => g.studentId === student.id);
        const avg = grades.length
          ? Math.round((grades.reduce((sum, g) => sum + g.finalScore, 0) / grades.length) * 10) / 10
          : null;
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Portofolio & Sertifikat Digital Siswa</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Satu halaman bukti kompetensi untuk melamar kerja, magang, atau kuliah — terhubung ke UKK, PKL, dan prestasi.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={student.id}
                  onChange={(e) => setPortfolioStudentId(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white max-w-xs"
                >
                  {data.students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({data.classrooms.find((c) => c.id === st.classroomId)?.name ?? '-'})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ backgroundColor: primaryColor }}
                  className="px-3.5 py-2 text-xs font-semibold text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Cetak / PDF
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-6 sm:p-8 text-white" style={{ backgroundColor: primaryColor }}>
                <p className="text-xs uppercase tracking-widest opacity-80">Portofolio Siswa · {data.tenant.name}</p>
                <h3 className="text-2xl font-bold mt-2">{student.name}</h3>
                <p className="text-sm opacity-90 mt-1">
                  {major?.name ?? '-'} · {classroom?.name ?? '-'} · NIS {student.nis}
                </p>
                <div className="flex flex-wrap gap-2 mt-4 text-xs">
                  <span className="bg-white/15 rounded-full px-3 py-1">{ukks.filter((u) => u.status === 'Kompeten').length} sertifikasi kompeten</span>
                  <span className="bg-white/15 rounded-full px-3 py-1">{placements.length} penempatan PKL</span>
                  <span className="bg-white/15 rounded-full px-3 py-1">{achievements.length} prestasi tercatat</span>
                  {avg !== null && <span className="bg-white/15 rounded-full px-3 py-1">Rata-rata nilai {avg}</span>}
                </div>
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Award className="w-4 h-4" /> Sertifikasi & UKK</h4>
                  {ukks.length === 0 ? (
                    <p className="text-slate-500">Belum ada hasil UKK tercatat.</p>
                  ) : ukks.map((u) => (
                    <div key={u.id} className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-slate-900">{u.packageTitle}</p>
                      <p className="text-slate-600">
                        Nilai <strong>{u.score}</strong> · <span className={u.status === 'Kompeten' ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>{u.status}</span> · {u.examDate}
                      </p>
                      <p className="text-slate-500">Penguji eksternal: {u.externalExaminer}</p>
                      <p className="font-mono text-[11px] text-slate-500">No. sertifikat {u.certificateNo}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Briefcase className="w-4 h-4" /> Pengalaman PKL / Magang</h4>
                  {placements.length === 0 ? (
                    <p className="text-slate-500">Belum ada penempatan PKL tercatat.</p>
                  ) : placements.map((pl) => (
                    <div key={pl.id} className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-slate-900">{data.dudiPartners.find((d) => d.id === pl.dudiId)?.name ?? 'Mitra DUDI'}</p>
                      <p className="text-slate-600">{pl.periodName} · {pl.track} · {pl.startDate} s.d. {pl.endDate}</p>
                      <p className="text-slate-500">Mentor industri: {pl.mentorName}</p>
                      {pl.finalScore !== undefined && <p className="text-slate-600">Nilai akhir PKL <strong>{pl.finalScore}</strong></p>}
                      {pl.certificateNo && <p className="font-mono text-[11px] text-slate-500">No. sertifikat {pl.certificateNo}</p>}
                    </div>
                  ))}
                </div>

                <div className="space-y-3 lg:col-span-2">
                  <h4 className="text-sm font-bold text-slate-900">Prestasi</h4>
                  {achievements.length === 0 ? (
                    <p className="text-slate-500">Belum ada prestasi atas nama siswa ini.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {achievements.map((a) => (
                        <div key={a.id} className="border border-slate-200 rounded-lg p-3.5">
                          <p className="font-semibold text-slate-900">{a.rank} — {a.title}</p>
                          <p className="text-slate-500 mt-0.5">Tingkat {a.level} · {a.date}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-4 border border-slate-200 rounded-lg p-4">
                    <QrMatrixSvg
                      value={`${window.location.origin}${window.location.pathname}#/portofolio/${student.nis}`}
                      size={92}
                      darkColor="#0F172A"
                    />
                    <div>
                      <p className="font-bold text-slate-900">Portofolio QR Publik</p>
                      <p className="text-slate-600 mt-0.5">
                        Tempel QR ini di CV. Perusahaan memindai dan langsung melihat portofolio
                        terverifikasi sekolah tanpa login:
                      </p>
                      <p className="font-mono text-[11px] text-emerald-700 mt-1 break-all">
                        {window.location.origin}{window.location.pathname}#/portofolio/{student.nis}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 pt-2">
                    Dokumen portofolio diterbitkan dari sistem informasi {data.tenant.name}. Nomor sertifikat dapat diverifikasi ke sekolah.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
