import type {
  CmsAnnouncement,
  RoleId,
  ScheduleSlot,
  SchoolTenant,
  TenantWorkspaceData,
} from '../types/sis';

export const ROLE_META: Record<
  RoleId,
  { label: string; shortDesc: string; scopeLabel: string }
> = {
  super_admin: {
    label: 'Super Admin Platform',
    shortDesc: 'Mengelola tenant sekolah dan status layanan platform',
    scopeLabel: 'Lintas Tenant (Tanpa Data Operasional)',
  },
  kepala_sekolah: {
    label: 'Kepala Sekolah',
    shortDesc: 'Menyetujui publikasi penting dan memantau dasbor eksekutif',
    scopeLabel: 'Seluruh Sekolah',
  },
  waka_kurikulum: {
    label: 'Waka Kurikulum',
    shortDesc: 'Mengelola kurikulum, mata pelajaran, guru pengampu, dan jadwal',
    scopeLabel: 'Kurikulum & Jadwal Sekolah',
  },
  tu_admin: {
    label: 'Tata Usaha / Admin Website',
    shortDesc: 'Operator master data, PPDB, CMS website, impor/ekspor, dan surat',
    scopeLabel: 'Administrasi & CMS Sekolah',
  },
  guru: {
    label: 'Guru Pengampu',
    shortDesc: 'Mengelola LMS, CBT, presensi QR, dan input nilai kelas ampuan',
    scopeLabel: 'Kelas yang Diampu',
  },
  wali_kelas: {
    label: 'Wali Kelas',
    shortDesc: 'Memantau presensi, verifikasi izin orang tua, dan tinjau rapor rombel',
    scopeLabel: 'Rombel Binaan',
  },
  guru_bk: {
    label: 'Guru BK',
    shortDesc: 'Mengelola catatan konseling rahasia, disiplin, dan peringatan dini',
    scopeLabel: 'Siswa Bimbingan (Rahasia)',
  },
  koordinator_pkl: {
    label: 'Koordinator PKL / Humas / BKK',
    shortDesc: 'Mengelola mitra DUDI, MoU, penempatan PKL, UKK, dan BKK',
    scopeLabel: 'Kemitraan & Vokasi',
  },
  bendahara: {
    label: 'Bendahara',
    shortDesc: 'Mengelola tagihan, pembayaran manual, dan laporan penerimaan',
    scopeLabel: 'Keuangan Sekolah',
  },
  siswa: {
    label: 'Siswa',
    shortDesc: 'Akses LMS, CBT, kartu pelajar QR, jadwal, nilai, dan jurnal PKL',
    scopeLabel: 'Data Pribadi Siswa',
  },
  orang_tua: {
    label: 'Orang Tua / Wali',
    shortDesc: 'Memantau kehadiran harian, izin/sakit, nilai rapor, dan tagihan anak',
    scopeLabel: 'Anak Terdaftar',
  },
  alumni: {
    label: 'Alumni',
    shortDesc: 'Mengisi tracer study dan melamar lowongan BKK',
    scopeLabel: 'Profil & Lamaran Alumni',
  },
};

export function isAnnouncementActive(ann: CmsAnnouncement, referenceDate?: string): boolean {
  const today = referenceDate ?? new Date().toISOString().slice(0, 10);
  return ann.startDate <= today && today <= ann.endDate;
}

export function validateTenantProfile(tenant: SchoolTenant): string[] {
  const issues: string[] = [];
  if (!/^\d{8}$/.test(tenant.npsn.trim())) {
    issues.push('NPSN harus tepat 8 digit angka.');
  }
  if (!tenant.phone.trim() || tenant.phone.includes('0000') || tenant.phone.length < 7) {
    issues.push('Nomor telepon resmi belum valid atau masih placeholder.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tenant.email.trim())) {
    issues.push('Format alamat email sekolah belum valid.');
  }
  if (!tenant.address.trim() || tenant.address.toLowerCase().includes('belum dilengkapi')) {
    issues.push('Alamat resmi sekolah belum dilengkapi.');
  }
  return issues;
}

export function getCmsCompletenessIssues(data: TenantWorkspaceData): {
  emptySections: string[];
  expiredAnnouncements: number;
  draftPosts: number;
} {
  const emptySections: string[] = [];
  if (data.majors.length === 0) emptySections.push('Program Keahlian / Jurusan');
  if (data.teachers.filter((t) => t.showPublic).length === 0) emptySections.push('Direktori GTK Publik');
  if (data.rooms.filter((r) => r.isPublicFacility).length === 0) emptySections.push('Halaman Fasilitas Sekolah');
  if (data.posts.filter((p) => p.status === 'published').length === 0) emptySections.push('Berita & Artikel Publik');
  if (!data.tenant.vision.trim() || data.tenant.mission.length === 0) emptySections.push('Visi & Misi Sekolah');

  const today = new Date().toISOString().slice(0, 10);
  const expiredAnnouncements = data.announcements.filter((a) => a.endDate < today).length;
  const draftPosts = data.posts.filter((p) => p.status === 'draft').length;

  return { emptySections, expiredAnnouncements, draftPosts };
}

export function detectScheduleConflicts(
  candidate: Omit<ScheduleSlot, 'id' | 'school_id'>,
  existing: ScheduleSlot[],
  ignoreSlotId?: string
): string[] {
  const conflicts: string[] = [];
  for (const slot of existing) {
    if (ignoreSlotId && slot.id === ignoreSlotId) continue;
    if (slot.day !== candidate.day || slot.periodNumber !== candidate.periodNumber) continue;

    if (slot.teacherId === candidate.teacherId) {
      conflicts.push('Bentrok Guru: Guru pengampu sudah terjadwal di kelas lain pada hari & jam ke- tersebut.');
    }
    if (slot.classroomId === candidate.classroomId) {
      conflicts.push('Bentrok Rombel: Rombongan belajar sudah memiliki mata pelajaran lain pada jam ke- tersebut.');
    }
    if (slot.roomId === candidate.roomId) {
      conflicts.push('Bentrok Ruang/Lab: Ruang praktik atau kelas sedang dipakai rombel lain pada jam ke- tersebut.');
    }
  }
  return Array.from(new Set(conflicts));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function computePredicate(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  return 'D';
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
