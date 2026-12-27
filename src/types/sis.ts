export type RoleId =
  | 'super_admin'
  | 'kepala_sekolah'
  | 'waka_kurikulum'
  | 'tu_admin'
  | 'guru'
  | 'wali_kelas'
  | 'guru_bk'
  | 'koordinator_pkl'
  | 'bendahara'
  | 'siswa'
  | 'orang_tua'
  | 'alumni';

export type AppSurface = 'public' | 'admin' | 'portal' | 'display' | 'portofolio';

export interface SchoolTenant {
  id: string;
  name: string;
  shortName: string;
  npsn: string;
  status: 'Negeri' | 'Swasta';
  jenjang: 'SMK';
  address: string;
  district: string;
  regency: string;
  province: string;
  phone: string;
  email: string;
  website: string;
  headmaster: string;
  vision: string;
  mission: string[];
  history: string;
  greeting: string;
  primaryColor: string;
  accentColor: string;
  heroImage: string;
  activeAcademicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  isSeedDemo: boolean;
  isActive: boolean;
  financeConfig: {
    enabled: boolean;
    mode: 'off' | 'partial' | 'full';
    enabledTypes: string[];
  };
  emptyPagesWarningThresholdDays: number;
}

export interface Major {
  id: string;
  school_id: string;
  code: string;
  name: string;
  concentration: string;
  description: string;
  competencies: string[];
  careerProspects: string[];
  imageUrl: string;
  headOfMajor: string;
  quotaPpdb: number;
}

export interface Room {
  id: string;
  school_id: string;
  code: string;
  name: string;
  type:
    | 'Kelas'
    | 'Lab'
    | 'RPS'
    | 'Bengkel'
    | 'Lahan'
    | 'Kandang'
    | 'Perpustakaan'
    | 'Aula'
    | 'Mushollah';
  capacity: number;
  majorId?: string;
  description: string;
  location: string;
  isPublicFacility: boolean;
}

export interface TeacherStaff {
  id: string;
  school_id: string;
  nip: string;
  name: string;
  roleTitle: string;
  employmentStatus: 'PNS' | 'PPPK' | 'GTT' | 'GTY' | 'Tendik';
  subjectField: string;
  additionalDuty: string;
  showPublic: boolean;
  phone: string;
  email: string;
  isDummySeed?: boolean;
}

export interface Classroom {
  id: string;
  school_id: string;
  name: string;
  gradeLevel: 10 | 11 | 12;
  majorId: string;
  waliKelasId: string;
  academicYear: string;
  roomId: string;
}

export interface Student {
  id: string;
  school_id: string;
  nis: string;
  nisn: string;
  name: string;
  gender: 'L' | 'P';
  majorId: string;
  classroomId: string;
  enrollmentHistory: {
    academicYear: string;
    classroomName: string;
    status: string;
  }[];
  guardianName: string;
  guardianPhone: string;
  address: string;
  status: 'aktif' | 'mutasi_keluar' | 'lulus' | 'keluar';
  qrToken: string;
  qrActive: boolean;
  isDummySeed?: boolean;
}

export interface CmsAnnouncement {
  id: string;
  school_id: string;
  title: string;
  body: string;
  startDate: string;
  endDate: string;
  showInRunningText: boolean;
  createdBy: string;
  createdAt: string;
}

export interface CmsPost {
  id: string;
  school_id: string;
  title: string;
  category: 'Berita' | 'Praktisi Industri' | 'Prestasi' | 'Agenda';
  excerpt: string;
  body: string;
  author: string;
  status: 'draft' | 'published' | 'archived';
  publishedAt: string;
  eventDate?: string;
  isSeedExample?: boolean;
}

export interface CmsDownload {
  id: string;
  school_id: string;
  title: string;
  category: string;
  accessLevel: 'publik' | 'internal' | 'terbatas';
  fileType: string;
  sizeLabel: string;
  updatedAt: string;
  description: string;
}

export interface PpdbWave {
  id: string;
  school_id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'buka' | 'tutup';
  requirements: string[];
  feeAmount: number;
}

export interface PpdbApplicant {
  id: string;
  school_id: string;
  regNumber: string;
  waveId: string;
  name: string;
  nisn: string;
  gender: 'L' | 'P';
  originSchool: string;
  majorId: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  docStatus: 'menunggu' | 'terverifikasi' | 'kurang_berkas';
  docNote: string;
  selectionStatus: 'proses' | 'diterima' | 'cadangan' | 'ditolak' | 'daftar_ulang';
  convertedStudentId?: string;
  createdAt: string;
}

export interface Subject {
  id: string;
  school_id: string;
  code: string;
  name: string;
  group: 'Umum' | 'Kejuruan' | 'Muatan Lokal' | 'Proyek P5';
  gradeLevel: 10 | 11 | 12;
  majorId?: string;
  hoursPerWeek: number;
  teacherId: string;
  coTeacherId?: string;
}

export interface ScheduleSlot {
  id: string;
  school_id: string;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';
  periodNumber: number;
  startTime: string;
  endTime: string;
  classroomId: string;
  subjectId: string;
  teacherId: string;
  roomId: string;
  effectiveFrom: string;
  status: 'published' | 'draft';
}

export interface SubstituteSchedule {
  id: string;
  school_id: string;
  date: string;
  slotId: string;
  originalTeacherId: string;
  substituteTeacherId: string;
  reason: string;
}

export interface AttendanceRecord {
  id: string;
  school_id: string;
  date: string;
  classroomId: string;
  subjectId: string;
  studentId: string;
  status: 'H' | 'S' | 'I' | 'A';
  method: 'qr' | 'manual' | 'izin_ortu';
  scannedBy: string;
  note: string;
  timestamp: string;
}

export interface QrScanLog {
  id: string;
  school_id: string;
  studentId: string;
  studentName: string;
  qrToken: string;
  sessionLabel: string;
  scannedBy: string;
  timestamp: string;
}

export interface LeaveRequest {
  id: string;
  school_id: string;
  studentId: string;
  parentName: string;
  date: string;
  type: 'Sakit' | 'Izin';
  reason: string;
  attachmentName: string;
  status: 'menunggu' | 'disetujui' | 'ditolak';
  verifiedBy?: string;
}

export interface LmsMaterial {
  id: string;
  school_id: string;
  subjectId: string;
  classroomId: string;
  title: string;
  type: 'Teks' | 'Modul PDF' | 'Video Eksternal' | 'Tatap Maya';
  content: string;
  externalUrl?: string;
  createdBy: string;
  createdAt: string;
}

export interface LmsAssignment {
  id: string;
  school_id: string;
  subjectId: string;
  classroomId: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
}

export interface LmsSubmission {
  id: string;
  school_id: string;
  assignmentId: string;
  studentId: string;
  answerText: string;
  attachmentLabel: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  syncedToGrade: boolean;
}

export interface CbtQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

export interface CbtExam {
  id: string;
  school_id: string;
  subjectId: string;
  classroomId: string;
  title: string;
  durationMinutes: number;
  shuffleQuestions: boolean;
  status: 'aktif' | 'selesai' | 'draft';
  questions: CbtQuestion[];
}

export interface CbtAttempt {
  id: string;
  school_id: string;
  examId: string;
  studentId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  submittedAt: string;
  pulledToGradeBook: boolean;
}

export interface GradeRecord {
  id: string;
  school_id: string;
  studentId: string;
  subjectId: string;
  semester: 'Ganjil' | 'Genap';
  formative: number;
  summative: number;
  taskLms: number;
  practice: number;
  project: number;
  exam: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
  locked: boolean;
}

export interface DudiPartner {
  id: string;
  school_id: string;
  name: string;
  sector: string;
  city: string;
  contactPerson: string;
  phone: string;
  majorIds: string[];
  pklQuota: number;
  isActive: boolean;
}

export interface MouDocument {
  id: string;
  school_id: string;
  dudiId: string;
  number: string;
  scope: string;
  signedDate: string;
  expiryDate: string;
}

export interface PklPlacement {
  id: string;
  school_id: string;
  studentId: string;
  dudiId: string;
  periodName: string;
  mentorName: string;
  supervisorTeacherId: string;
  track: 'Reguler' | 'Persiapan Magang Jepang';
  startDate: string;
  endDate: string;
  mentorScore?: number;
  schoolScore?: number;
  finalScore?: number;
  certificateNo?: string;
}

export interface PklJournal {
  id: string;
  school_id: string;
  placementId: string;
  studentId: string;
  date: string;
  activity: string;
  hours: number;
  mentorValidated: boolean;
  mentorNote?: string;
}

export interface UkkAssessment {
  id: string;
  school_id: string;
  studentId: string;
  majorId: string;
  packageTitle: string;
  internalExaminer: string;
  externalExaminer: string;
  examDate: string;
  score: number;
  status: 'Kompeten' | 'Belum Kompeten';
  certificateNo: string;
}

export interface PracticeUnitItem {
  id: string;
  school_id: string;
  roomId: string;
  code: string;
  name: string;
  condition: 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
  qty: number;
  unit: string;
  minStock: number;
  isConsumable: boolean;
  borrowedBy?: string;
  returnDue?: string;
}

export interface JobPosting {
  id: string;
  school_id: string;
  dudiId?: string;
  companyName: string;
  title: string;
  location: string;
  majorIds: string[];
  deadline: string;
  requirements: string[];
  salaryRange: string;
}

export interface JobApplication {
  id: string;
  school_id: string;
  jobId: string;
  applicantName: string;
  graduationYear: string;
  majorCode: string;
  phone: string;
  status: 'terkirim' | 'seleksi' | 'diterima' | 'tidak_diterima';
  appliedAt: string;
}

export interface TracerResponse {
  id: string;
  school_id: string;
  alumniName: string;
  graduationYear: string;
  majorId: string;
  activityStatus: 'Bekerja' | 'Wirausaha' | 'Kuliah' | 'Menunggu';
  workplaceOrCampus: string;
  relevanceToMajor: 'Sangat Relevan' | 'Relevan' | 'Kurang Relevan';
  submittedAt: string;
}

export interface LibraryBook {
  id: string;
  school_id: string;
  code: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
}

export interface LibraryLoan {
  id: string;
  school_id: string;
  bookId: string;
  borrowerName: string;
  borrowerClass: string;
  loanDate: string;
  dueDate: string;
  returnedDate?: string;
}

export interface CounselingRecord {
  id: string;
  school_id: string;
  studentId: string;
  counselorName: string;
  date: string;
  topic: string;
  summary: string;
  followUp: string;
  isConfidential: true;
}

export interface AchievementRecord {
  id: string;
  school_id: string;
  title: string;
  level: 'Kabupaten' | 'Provinsi' | 'Nasional' | 'Internasional';
  rank: string;
  recipientName: string;
  recipientType: 'Siswa' | 'Guru' | 'Sekolah';
  date: string;
  publishedToWeb: boolean;
}

export interface LetterRecord {
  id: string;
  school_id: string;
  direction: 'Masuk' | 'Keluar';
  letterNumber: string;
  subject: string;
  counterparty: string;
  date: string;
  status: 'Diproses' | 'Disposisi' | 'Selesai';
  accessLevel: 'internal' | 'terbatas';
}

export interface FinanceInvoice {
  id: string;
  school_id: string;
  invoiceNumber: string;
  studentId: string;
  feeType: 'SPP' | 'Daftar Ulang' | 'PKL' | 'UKK' | 'Seragam' | 'Kegiatan';
  periodLabel: string;
  amount: number;
  paidAmount: number;
  status: 'belum_lunas' | 'sebagian' | 'lunas';
  dueDate: string;
  paidAt?: string;
  paymentMethod?: 'Tunai' | 'Transfer' | 'QRIS';
  receiptNo?: string;
}

export interface AuditLog {
  id: string;
  school_id: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetModule: string;
  detail: string;
  timestamp: string;
}

export interface TenantWorkspaceData {
  tenant: SchoolTenant;
  majors: Major[];
  rooms: Room[];
  teachers: TeacherStaff[];
  classrooms: Classroom[];
  students: Student[];
  announcements: CmsAnnouncement[];
  posts: CmsPost[];
  downloads: CmsDownload[];
  ppdbWaves: PpdbWave[];
  ppdbApplicants: PpdbApplicant[];
  subjects: Subject[];
  schedules: ScheduleSlot[];
  substitutes: SubstituteSchedule[];
  attendance: AttendanceRecord[];
  qrScanLogs: QrScanLog[];
  leaveRequests: LeaveRequest[];
  lmsMaterials: LmsMaterial[];
  lmsAssignments: LmsAssignment[];
  lmsSubmissions: LmsSubmission[];
  cbtExams: CbtExam[];
  cbtAttempts: CbtAttempt[];
  grades: GradeRecord[];
  dudiPartners: DudiPartner[];
  mous: MouDocument[];
  pklPlacements: PklPlacement[];
  pklJournals: PklJournal[];
  ukkAssessments: UkkAssessment[];
  practiceItems: PracticeUnitItem[];
  jobPostings: JobPosting[];
  jobApplications: JobApplication[];
  tracerResponses: TracerResponse[];
  libraryBooks: LibraryBook[];
  libraryLoans: LibraryLoan[];
  counselingRecords: CounselingRecord[];
  achievements: AchievementRecord[];
  letters: LetterRecord[];
  invoices: FinanceInvoice[];
  auditLogs: AuditLog[];
}

export interface SisDatabase {
  version: string;
  lastSavedAt: string;
  tenants: Record<string, TenantWorkspaceData>;
}
