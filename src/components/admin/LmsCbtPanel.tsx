import React, { useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardCheck, Plus, Timer } from 'lucide-react';
import type {
  CbtExam,
  LmsAssignment,
  LmsMaterial,
  TenantWorkspaceData,
} from '../../types/sis';

interface LmsCbtPanelProps {
  data: TenantWorkspaceData;
  onAddMaterial: (mat: Omit<LmsMaterial, 'id' | 'school_id' | 'createdAt'>) => void;
  onAddAssignment: (task: Omit<LmsAssignment, 'id' | 'school_id'>) => void;
  onGradeSubmission: (submissionId: string, score: number, feedback: string, syncToGrade: boolean) => void;
  onAddCbtExam: (exam: Omit<CbtExam, 'id' | 'school_id'>) => void;
  onPullCbtToGrade: (attemptId: string) => void;
}

export const LmsCbtPanel: React.FC<LmsCbtPanelProps> = ({
  data,
  onAddMaterial,
  onAddAssignment,
  onGradeSubmission,
  onAddCbtExam,
  onPullCbtToGrade,
}) => {
  const [subTab, setSubTab] = useState<'materi' | 'tugas' | 'cbt'>('materi');

  const [matForm, setMatForm] = useState({
    subjectId: data.subjects[0]?.id ?? '',
    classroomId: data.classrooms[0]?.id ?? '',
    title: '',
    type: 'Modul PDF' as LmsMaterial['type'],
    content: '',
    externalUrl: '',
  });

  const [taskForm, setTaskForm] = useState({
    subjectId: data.subjects[0]?.id ?? '',
    classroomId: data.classrooms[0]?.id ?? '',
    title: '',
    description: '',
    dueDate: '2026-12-28',
    maxScore: 100,
  });

  const [gradingInput, setGradingInput] = useState<
    Record<string, { score: number; feedback: string }>
  >({});

  const [examForm, setExamForm] = useState({
    subjectId: data.subjects[0]?.id ?? '',
    classroomId: data.classrooms[0]?.id ?? '',
    title: '',
    durationMinutes: 30,
    shuffleQuestions: true,
    questionPrompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctIndex: 0,
  });

  const primaryColor = data.tenant.primaryColor || '#0F4C3A';

  const getSubjName = (id: string) => data.subjects.find((s) => s.id === id)?.name ?? '-';
  const getClassName = (id: string) => data.classrooms.find((c) => c.id === id)?.name ?? '-';
  const getStudentName = (id: string) => data.students.find((s) => s.id === id)?.name ?? '-';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-950">
            LMS & Ujian Daring CBT (Modul R)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Kelola materi pembelajaran, penugasan, bank soal CBT objektif, serta sinkronisasi nilai ke Modul Penilaian.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs">
          {(
            [
              ['materi', 'Materi Kelas'],
              ['tugas', 'Penugasan & Nilai'],
              ['cbt', 'CBT & Bank Soal'],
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

      {subTab === 'materi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Terbitkan Materi Pembelajaran
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!matForm.title.trim()) return;
                const subj = data.subjects.find((s) => s.id === matForm.subjectId);
                const teacher = data.teachers.find((t) => t.id === subj?.teacherId);
                onAddMaterial({
                  ...matForm,
                  createdBy: teacher?.name ?? 'Guru Pengampu',
                });
                setMatForm((prev) => ({ ...prev, title: '', content: '', externalUrl: '' }));
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={matForm.classroomId}
                  onChange={(e) => setMatForm({ ...matForm, classroomId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={matForm.subjectId}
                  onChange={(e) => setMatForm({ ...matForm, subjectId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Judul Materi (mis. Topologi Routing Dinamis OSPF)"
                value={matForm.title}
                onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <select
                value={matForm.type}
                onChange={(e) =>
                  setMatForm({ ...matForm, type: e.target.value as LmsMaterial['type'] })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Teks">Teks Ringkasan</option>
                <option value="Modul PDF">Modul PDF</option>
                <option value="Video Eksternal">Tautan Video Eksternal</option>
                <option value="Tatap Maya">Tautan Sesi Tatap Maya (Meet/Zoom)</option>
              </select>
              <textarea
                rows={3}
                required
                placeholder="Uraian materi pembelajaran..."
                value={matForm.content}
                onChange={(e) => setMatForm({ ...matForm, content: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                placeholder="Tautan video / tatap maya eksternal (opsional)"
                value={matForm.externalUrl}
                onChange={(e) => setMatForm({ ...matForm, externalUrl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Simpan & Publikasikan ke Portal Siswa
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Daftar Materi Aktif ({data.lmsMaterials.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {data.lmsMaterials.map((m) => (
                <div key={m.id} className="py-3.5 space-y-1">
                  <div className="text-xs text-slate-500">
                    {getClassName(m.classroomId)} · {getSubjName(m.subjectId)} · {m.type}
                  </div>
                  <p className="text-sm font-bold text-slate-900">{m.title}</p>
                  <p className="text-xs text-slate-600">{m.content}</p>
                  {m.externalUrl && (
                    <p className="text-xs font-mono text-emerald-700">{m.externalUrl}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'tugas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Buat Penugasan Baru</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!taskForm.title.trim()) return;
                onAddAssignment(taskForm);
                setTaskForm((prev) => ({ ...prev, title: '', description: '' }));
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={taskForm.classroomId}
                  onChange={(e) => setTaskForm({ ...taskForm, classroomId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={taskForm.subjectId}
                  onChange={(e) => setTaskForm({ ...taskForm, subjectId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Judul Tugas"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                required
                placeholder="Instruksi pengerjaan tugas..."
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                />
                <input
                  type="number"
                  value={taskForm.maxScore}
                  onChange={(e) => setTaskForm({ ...taskForm, maxScore: Number(e.target.value) })}
                  className="px-3 py-2 border border-slate-300 rounded-lg"
                  placeholder="Skor Maks"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Terbitkan Tugas
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" />
              Pengumpulan Tugas Siswa ({data.lmsSubmissions.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {data.lmsSubmissions.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada tugas yang dikumpulkan siswa.</p>
              ) : (
                data.lmsSubmissions.map((sub) => {
                  const task = data.lmsAssignments.find((a) => a.id === sub.assignmentId);
                  const currentInput = gradingInput[sub.id] ?? {
                    score: sub.score ?? 85,
                    feedback: sub.feedback ?? 'Pekerjaan baik',
                  };
                  return (
                    <div key={sub.id} className="py-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {getStudentName(sub.studentId)} · {task?.title ?? '-'}
                        </span>
                        <span className="text-slate-500">{sub.submittedAt}</span>
                      </div>
                      <p className="text-slate-600">{sub.answerText}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={currentInput.score}
                          onChange={(e) =>
                            setGradingInput({
                              ...gradingInput,
                              [sub.id]: { ...currentInput, score: Number(e.target.value) },
                            })
                          }
                          className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-md tabular-nums"
                        />
                        <input
                          type="text"
                          value={currentInput.feedback}
                          onChange={(e) =>
                            setGradingInput({
                              ...gradingInput,
                              [sub.id]: { ...currentInput, feedback: e.target.value },
                            })
                          }
                          placeholder="Catatan guru"
                          className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onGradeSubmission(
                              sub.id,
                              currentInput.score,
                              currentInput.feedback,
                              true
                            )
                          }
                          style={{ backgroundColor: primaryColor }}
                          className="px-3 py-1.5 text-white font-semibold rounded-md cursor-pointer"
                        >
                          Nilai & Sinkron ke Rapor
                        </button>
                      </div>
                      {sub.syncedToGrade && (
                        <p className="text-emerald-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Tersinkron ke komponen Tugas LMS (Modul H)
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'cbt' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Timer className="w-4 h-4" />
              Buat Paket Ujian CBT Objektif
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!examForm.title.trim() || !examForm.questionPrompt.trim()) return;
                onAddCbtExam({
                  subjectId: examForm.subjectId,
                  classroomId: examForm.classroomId,
                  title: examForm.title,
                  durationMinutes: examForm.durationMinutes,
                  shuffleQuestions: examForm.shuffleQuestions,
                  status: 'aktif',
                  questions: [
                    {
                      id: `q-${Date.now()}`,
                      prompt: examForm.questionPrompt,
                      options: [
                        examForm.optA || 'Pilihan A',
                        examForm.optB || 'Pilihan B',
                        examForm.optC || 'Pilihan C',
                        examForm.optD || 'Pilihan D',
                      ],
                      correctIndex: examForm.correctIndex,
                    },
                  ],
                });
                setExamForm((prev) => ({
                  ...prev,
                  title: '',
                  questionPrompt: '',
                  optA: '',
                  optB: '',
                  optC: '',
                  optD: '',
                }));
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={examForm.classroomId}
                  onChange={(e) => setExamForm({ ...examForm, classroomId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={examForm.subjectId}
                  onChange={(e) => setExamForm({ ...examForm, subjectId: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Nama Paket Ujian CBT"
                value={examForm.title}
                onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <textarea
                rows={2}
                required
                placeholder="Butir Soal Objektif"
                value={examForm.questionPrompt}
                onChange={(e) => setExamForm({ ...examForm, questionPrompt: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Opsi A"
                  value={examForm.optA}
                  onChange={(e) => setExamForm({ ...examForm, optA: e.target.value })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Opsi B"
                  value={examForm.optB}
                  onChange={(e) => setExamForm({ ...examForm, optB: e.target.value })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Opsi C"
                  value={examForm.optC}
                  onChange={(e) => setExamForm({ ...examForm, optC: e.target.value })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Opsi D"
                  value={examForm.optD}
                  onChange={(e) => setExamForm({ ...examForm, optD: e.target.value })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Kunci Jawaban:</span>
                <select
                  value={examForm.correctIndex}
                  onChange={(e) =>
                    setExamForm({ ...examForm, correctIndex: Number(e.target.value) })
                  }
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>Opsi A</option>
                  <option value={1}>Opsi B</option>
                  <option value={2}>Opsi C</option>
                  <option value={3}>Opsi D</option>
                </select>
              </div>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="w-full py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                Aktifkan Paket CBT
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Paket Ujian Terdaftar ({data.cbtExams.length})
              </h3>
              <div className="divide-y divide-slate-100 mt-2">
                {data.cbtExams.map((ex) => (
                  <div key={ex.id} className="py-3 text-xs flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{ex.title}</p>
                      <p className="text-slate-500">
                        {getClassName(ex.classroomId)} · {getSubjName(ex.subjectId)} ·{' '}
                        {ex.questions.length} soal · {ex.durationMinutes} menit
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-700 uppercase">{ex.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Hasil CBT Siswa & Tarik Nilai ke Modul H ({data.cbtAttempts.length})
              </h3>
              {data.cbtAttempts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada siswa yang menyelesaikan ujian CBT (uji melalui Portal Siswa).
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.cbtAttempts.map((att) => (
                    <div key={att.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{getStudentName(att.studentId)}</p>
                        <p className="text-slate-600 tabular-nums">
                          Skor: <strong>{att.score}</strong> ({att.correctCount}/{att.totalQuestions} benar)
                        </p>
                      </div>
                      {att.pulledToGradeBook ? (
                        <span className="text-emerald-700 font-semibold">
                          Tersinkron ke Nilai Ujian
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPullCbtToGrade(att.id)}
                          style={{ backgroundColor: primaryColor }}
                          className="px-3 py-1.5 text-white font-semibold rounded-md cursor-pointer"
                        >
                          Setujui & Tarik ke Nilai
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
