import { useEffect, useState } from 'react';
import { signOut, type User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  CheckCircle2,
  CloudUpload,
  Edit3,
  Eye,
  LogOut,
  Plus,
  Save,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  authorizeTeacherMember,
  createAchiever,
  createNote,
  deleteAchiever,
  deleteNote,
  removeTeacherMember,
  saveAcademySettings,
  subscribeTeachers,
  syncSampleDataToFirestore,
  updateAchiever,
  updateNote,
} from '../lib/academyService';
import {
  GRADES,
  SUBJECTS,
  type AcademySettings,
  type Grade,
  type StudyNote,
  type StudyNoteInput,
  type Subject,
  type TeacherMember,
  type TopAchiever,
  type TopAchieverInput,
} from '../types/academy';
import { formatAcademicDate } from '../utils/notesLogic';
import { SUBJECT_STYLES } from '../utils/subjectStyles';
import { ConfirmModal } from './ConfirmModal';
import { MarkdownViewer } from './MarkdownViewer';

interface TeacherDashboardProps {
  open: boolean;
  user: User;
  isAdmin: boolean;
  notes: StudyNote[];
  notesFromCloud: boolean;
  achievers: TopAchiever[];
  achieversFromCloud: boolean;
  settings: AcademySettings;
  settingsFromCloud: boolean;
  onClose: () => void;
}

const DRAFT_STORAGE_KEY = 'iqbal_academy_note_draft_v1';

const EMPTY_NOTE_FORM: StudyNoteInput = {
  title: '',
  subject: 'Physics',
  grade: '9th',
  teacherName: '',
  summary: '',
  content: '',
  attachmentUrl: '',
};

const EMPTY_ACHIEVER_FORM: TopAchieverInput = {
  name: '',
  score: '',
  session: '',
  badge: '',
  subjectHighlight: '',
  photoUrl: '',
  sortOrder: 1,
};

type DashboardTab = 'notes' | 'achievers' | 'settings' | 'faculty';

export function TeacherDashboard({
  open,
  user,
  isAdmin,
  notes,
  notesFromCloud,
  achievers,
  achieversFromCloud,
  settings,
  settingsFromCloud,
  onClose,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('notes');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Notes editor state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteForm, setNoteForm] = useState<StudyNoteInput>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StudyNoteInput>;
        return {
          ...EMPTY_NOTE_FORM,
          ...parsed,
          teacherName: parsed.teacherName || user.displayName || '',
        };
      }
    } catch {
      // Ignore storage errors
    }
    return {
      ...EMPTY_NOTE_FORM,
      teacherName: user.displayName || '',
    };
  });
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string>('');

  // Achievers manager state
  const [editingAchieverId, setEditingAchieverId] = useState<string | null>(null);
  const [achieverForm, setAchieverForm] =
    useState<TopAchieverInput>(EMPTY_ACHIEVER_FORM);
  const [achieverBusy, setAchieverBusy] = useState(false);

  // Academy settings state
  const [settingsForm, setSettingsForm] = useState<AcademySettings>(settings);
  const [settingsBusy, setSettingsBusy] = useState(false);

  // Faculty management state (Admin only)
  const [teachers, setTeachers] = useState<TeacherMember[]>([]);
  const [newTeacherUid, setNewTeacherUid] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherEmail, setNewTeacherEmail] = useState('');
  const [newTeacherSpecialty, setNewTeacherSpecialty] = useState('');
  const [facultyBusy, setFacultyBusy] = useState(false);

  // Confirmation modal state
  const [confirmTarget, setConfirmTarget] = useState<{
    kind: 'note' | 'achiever' | 'teacher';
    id: string;
    label: string;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);

  // Sync settings form when cloud settings arrive
  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  // Auto-save note draft to localStorage while composing a new note
  useEffect(() => {
    if (editingNoteId) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(noteForm));
      if (noteForm.title || noteForm.summary || noteForm.content) {
        setDraftSavedAt(
          new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        );
      }
    } catch {
      // Ignore storage errors
    }
  }, [noteForm, editingNoteId]);

  // Subscribe to authorized teachers list for Admins
  useEffect(() => {
    if (!open || !isAdmin) return;
    const unsub = subscribeTeachers(
      (list) => setTeachers(list),
      (err) => {
        setStatusBanner({ type: 'error', text: err.message });
      },
    );
    return unsub;
  }, [open, isAdmin]);

  if (!open) return null;

  const showSuccess = (text: string) => {
    setStatusBanner({ type: 'success', text });
  };
  const showError = (err: unknown) => {
    const raw = err instanceof Error ? err.message : String(err);
    setStatusBanner({ type: 'error', text: raw });
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setNoteBusy(true);
    try {
      if (editingNoteId) {
        await updateNote(editingNoteId, noteForm);
        showSuccess('Study note updated and published live.');
        setEditingNoteId(null);
      } else {
        await createNote(noteForm, user.uid);
        showSuccess('New study note published to the student library.');
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftSavedAt('');
      }
      setNoteForm({
        ...EMPTY_NOTE_FORM,
        teacherName: user.displayName || '',
      });
    } catch (err) {
      showError(err);
    } finally {
      setNoteBusy(false);
    }
  };

  const handleStartEditNote = (note: StudyNote) => {
    if (note.isSeed) {
      // Allow editing a seed note as a brand-new cloud note if not synced yet
      setEditingNoteId(null);
    } else {
      setEditingNoteId(note.id);
    }
    setNoteForm({
      title: note.title,
      subject: note.subject,
      grade: note.grade,
      teacherName: note.teacherName,
      summary: note.summary,
      content: note.content,
      attachmentUrl: note.attachmentUrl,
    });
    setActiveTab('notes');
  };

  const handleCancelEditNote = () => {
    setEditingNoteId(null);
    setNoteForm({
      ...EMPTY_NOTE_FORM,
      teacherName: user.displayName || '',
    });
  };

  const handleSaveAchiever = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setAchieverBusy(true);
    try {
      if (editingAchieverId) {
        await updateAchiever(editingAchieverId, achieverForm);
        showSuccess('Top achiever card updated.');
        setEditingAchieverId(null);
      } else {
        await createAchiever(achieverForm, user.uid);
        showSuccess('Top achiever added to spotlight.');
      }
      setAchieverForm(EMPTY_ACHIEVER_FORM);
    } catch (err) {
      showError(err);
    } finally {
      setAchieverBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setSettingsBusy(true);
    try {
      await saveAcademySettings(settingsForm, user.uid);
      showSuccess('Academy announcement, campus contact, and map settings saved.');
    } catch (err) {
      showError(err);
    } finally {
      setSettingsBusy(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setFacultyBusy(true);
    try {
      await authorizeTeacherMember(
        newTeacherUid,
        {
          name: newTeacherName,
          email: newTeacherEmail,
          subjectSpecialty: newTeacherSpecialty,
        },
        user.uid,
      );
      setNewTeacherUid('');
      setNewTeacherName('');
      setNewTeacherEmail('');
      setNewTeacherSpecialty('');
      showSuccess('Faculty member authorized.');
    } catch (err) {
      showError(err);
    } finally {
      setFacultyBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleteBusy(true);
    setStatusBanner(null);
    try {
      if (confirmTarget.kind === 'note') {
        await deleteNote(confirmTarget.id);
        if (editingNoteId === confirmTarget.id) {
          handleCancelEditNote();
        }
        showSuccess(`Deleted "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'achiever') {
        await deleteAchiever(confirmTarget.id);
        if (editingAchieverId === confirmTarget.id) {
          setEditingAchieverId(null);
          setAchieverForm(EMPTY_ACHIEVER_FORM);
        }
        showSuccess(`Removed "${confirmTarget.label}".`);
      } else {
        await removeTeacherMember(confirmTarget.id);
        showSuccess(`Revoked faculty access for "${confirmTarget.label}".`);
      }
      setConfirmTarget(null);
    } catch (err) {
      showError(err);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSyncSeedToCloud = async () => {
    setSeedBusy(true);
    setStatusBanner(null);
    try {
      await syncSampleDataToFirestore(user.uid, {
        seedNotes: !notesFromCloud,
        seedAchievers: !achieversFromCloud,
        seedSettings: !settingsFromCloud,
      });
      showSuccess('Starter sample notes, achievers, and campus settings synced to Firestore.');
    } catch (err) {
      showError(err);
    } finally {
      setSeedBusy(false);
    }
  };

  const needsInitialSync =
    !notesFromCloud || !achieversFromCloud || !settingsFromCloud;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-dashboard-title"
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full h-full sm:h-[92vh] max-w-6xl bg-[#F8FAFC] dark:bg-slate-950 sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Dashboard Header */}
        <header className="px-4 sm:px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="teacher-dashboard-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
            >
              Teacher Management Portal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Signed in as {user.displayName || user.email}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {needsInitialSync && (
              <button
                type="button"
                disabled={seedBusy}
                onClick={handleSyncSeedToCloud}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{seedBusy ? 'Syncing...' : 'Sync Sample Data to Cloud'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close teacher dashboard"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Dashboard Tabs */}
        <div
          role="tablist"
          aria-label="Teacher dashboard sections"
          className="px-4 sm:px-6 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notes'}
            onClick={() => setActiveTab('notes')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Publish &amp; Manage Notes</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'achievers'}
            onClick={() => setActiveTab('achievers')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'achievers'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Award className="w-4 h-4" aria-hidden="true" />
            <span>Top Achievers</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>Academy &amp; Map Settings</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'faculty'}
              onClick={() => setActiveTab('faculty')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'faculty'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Faculty Access</span>
            </button>
          )}
        </div>

        {/* Status Alert */}
        {statusBanner && (
          <div
            role="status"
            className={`mx-4 sm:mx-6 mt-4 px-4 py-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusBanner.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'notes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Publish / Edit Note Form */}
              <form
                onSubmit={handleSaveNote}
                className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {editingNoteId ? 'Edit Study Note' : 'Publish New Study Note'}
                    </h3>
                    {!editingNoteId && draftSavedAt && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                        Draft auto-saved locally at {draftSavedAt}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMarkdownPreview((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        showMarkdownPreview
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{showMarkdownPreview ? 'Edit Markdown' : 'Live Preview'}</span>
                    </button>
                    {editingNoteId && (
                      <button
                        type="button"
                        onClick={handleCancelEditNote}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Note Title
                    </label>
                    <input
                      id="note-title"
                      type="text"
                      required
                      maxLength={160}
                      value={noteForm.title}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="e.g., Kinematics Equations & Free Fall"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-subject"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Subject
                    </label>
                    <select
                      id="note-subject"
                      value={noteForm.subject}
                      onChange={(e) =>
                        setNoteForm((p) => ({
                          ...p,
                          subject: e.target.value as Subject,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="note-grade"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Class / Grade
                    </label>
                    <select
                      id="note-grade"
                      value={noteForm.grade}
                      onChange={(e) =>
                        setNoteForm((p) => ({
                          ...p,
                          grade: e.target.value as Grade,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="note-teacher"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Teacher Name
                    </label>
                    <input
                      id="note-teacher"
                      type="text"
                      required
                      maxLength={100}
                      value={noteForm.teacherName}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, teacherName: e.target.value }))
                      }
                      placeholder="e.g., Prof. Tariq Mahmood"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-attachment"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Google Drive / PDF URL (Optional)
                    </label>
                    <input
                      id="note-attachment"
                      type="url"
                      maxLength={500}
                      value={noteForm.attachmentUrl}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, attachmentUrl: e.target.value }))
                      }
                      placeholder="https://drive.google.com/..."
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-summary"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Short Summary
                    </label>
                    <textarea
                      id="note-summary"
                      required
                      rows={2}
                      maxLength={400}
                      value={noteForm.summary}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, summary: e.target.value }))
                      }
                      placeholder="Concise 1–2 sentence overview for students..."
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-content"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Study Note Content (Markdown &amp; LaTeX Math `$E=mc^2$`)
                    </label>
                    {showMarkdownPreview ? (
                      <div className="min-h-[240px] max-h-[360px] overflow-y-auto p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                        {noteForm.content.trim() ? (
                          <MarkdownViewer content={noteForm.content} />
                        ) : (
                          <p className="text-sm text-slate-400">
                            Start typing content to preview formatted formulas and headings.
                          </p>
                        )}
                      </div>
                    ) : (
                      <textarea
                        id="note-content"
                        required
                        rows={10}
                        maxLength={40000}
                        value={noteForm.content}
                        onChange={(e) =>
                          setNoteForm((p) => ({ ...p, content: e.target.value }))
                        }
                        placeholder="# Topic Heading&#10;Write structured concepts, tables, and formulas like $$F = ma$$..."
                        className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={noteBusy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {noteBusy
                        ? 'Saving...'
                        : editingNoteId
                          ? 'Update Note'
                          : 'Publish Note'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Right: Published Notes List */}
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Published Library ({notes.length})
                  </h3>
                  {!notesFromCloud && (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      Local Starter Preview
                    </span>
                  )}
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[600px] pr-1">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${SUBJECT_STYLES[n.subject].badgeClass}`}
                            >
                              {n.subject}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {n.grade}
                            </span>
                          </div>
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                            {n.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {n.teacherName} · {formatAcademicDate(n.createdAtMs)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditNote(n)}
                            aria-label={`Edit ${n.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          {!n.isSeed && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({
                                  kind: 'note',
                                  id: n.id,
                                  label: n.title,
                                })
                              }
                              aria-label={`Delete ${n.title}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'achievers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveAchiever}
                className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {editingAchieverId ? 'Edit Top Achiever' : 'Add Top Achiever'}
                  </h3>
                  {editingAchieverId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAchieverId(null);
                        setAchieverForm(EMPTY_ACHIEVER_FORM);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="achiever-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Student Full Name
                  </label>
                  <input
                    id="achiever-name"
                    type="text"
                    required
                    value={achieverForm.name}
                    onChange={(e) =>
                      setAchieverForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g., Ayesha Siddiqa"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="achiever-score"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Marks / Score
                    </label>
                    <input
                      id="achiever-score"
                      type="text"
                      required
                      value={achieverForm.score}
                      onChange={(e) =>
                        setAchieverForm((p) => ({ ...p, score: e.target.value }))
                      }
                      placeholder="1085/1100"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="achiever-badge"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Position Badge
                    </label>
                    <input
                      id="achiever-badge"
                      type="text"
                      required
                      value={achieverForm.badge}
                      onChange={(e) =>
                        setAchieverForm((p) => ({ ...p, badge: e.target.value }))
                      }
                      placeholder="1st Position"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="achiever-session"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Class &amp; Session
                  </label>
                  <input
                    id="achiever-session"
                    type="text"
                    required
                    value={achieverForm.session}
                    onChange={(e) =>
                      setAchieverForm((p) => ({ ...p, session: e.target.value }))
                    }
                    placeholder="FSc Pre-Medical · 2026"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="achiever-highlight"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Highlight Note
                  </label>
                  <input
                    id="achiever-highlight"
                    type="text"
                    value={achieverForm.subjectHighlight}
                    onChange={(e) =>
                      setAchieverForm((p) => ({
                        ...p,
                        subjectHighlight: e.target.value,
                      }))
                    }
                    placeholder="BISE Sahiwal Topper"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label
                      htmlFor="achiever-photo"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Photo URL (Optional)
                    </label>
                    <input
                      id="achiever-photo"
                      type="text"
                      value={achieverForm.photoUrl}
                      onChange={(e) =>
                        setAchieverForm((p) => ({ ...p, photoUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="achiever-order"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Order
                    </label>
                    <input
                      id="achiever-order"
                      type="number"
                      min={0}
                      max={1000}
                      value={achieverForm.sortOrder}
                      onChange={(e) =>
                        setAchieverForm((p) => ({
                          ...p,
                          sortOrder: Number(e.target.value),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={achieverBusy}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {achieverBusy
                      ? 'Saving...'
                      : editingAchieverId
                        ? 'Update Achiever'
                        : 'Add Achiever'}
                  </span>
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                  Spotlight Roster ({achievers.length})
                </h3>
                <div className="space-y-3">
                  {achievers.map((a) => (
                    <div
                      key={a.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                          {a.badge} · {a.score}
                        </p>
                        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {a.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {a.session}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAchieverId(a.isSeed ? null : a.id);
                            setAchieverForm({
                              name: a.name,
                              score: a.score,
                              session: a.session,
                              badge: a.badge,
                              subjectHighlight: a.subjectHighlight,
                              photoUrl: a.photoUrl,
                              sortOrder: a.sortOrder,
                            });
                          }}
                          aria-label={`Edit ${a.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {!a.isSeed && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'achiever',
                                id: a.id,
                                label: a.name,
                              })
                            }
                            aria-label={`Delete ${a.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
            >
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Announcement Ticker, Campus Contact &amp; Map Settings
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Updates reflect immediately on the top announcement bar, WhatsApp inquiry links, and campus map.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Show Top Announcement Bar
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toggle visibility of the admission notice banner for visitors.
                  </p>
                </div>
                <input
                  id="settings-announcement-active"
                  type="checkbox"
                  checked={settingsForm.announcementActive}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      announcementActive: e.target.checked,
                    }))
                  }
                  className="w-5 h-5 accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-announcement"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Announcement Banner Text
                </label>
                <input
                  id="settings-announcement"
                  type="text"
                  maxLength={280}
                  value={settingsForm.announcementText}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      announcementText: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-address"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Campus Address
                  </label>
                  <input
                    id="settings-address"
                    type="text"
                    required
                    maxLength={200}
                    value={settingsForm.campusAddress}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        campusAddress: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-timings"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Daily Class Timings
                  </label>
                  <input
                    id="settings-timings"
                    type="text"
                    required
                    maxLength={140}
                    value={settingsForm.classTimings}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        classTimings: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-whatsapp"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  WhatsApp Contact Number (with country code)
                </label>
                <input
                  id="settings-whatsapp"
                  type="text"
                  required
                  maxLength={24}
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      whatsappNumber: e.target.value,
                    }))
                  }
                  placeholder="+92 300 6984120"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-map-embed"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Google Maps Embed URL
                </label>
                <input
                  id="settings-map-embed"
                  type="url"
                  maxLength={600}
                  value={settingsForm.mapEmbedUrl}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, mapEmbedUrl: e.target.value }))
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-map-directions"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Google Maps Directions Link
                </label>
                <input
                  id="settings-map-directions"
                  type="url"
                  maxLength={600}
                  value={settingsForm.mapsDirectionsUrl}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      mapsDirectionsUrl: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={settingsBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{settingsBusy ? 'Saving...' : 'Save Academy Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'faculty' && isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddTeacher}
                className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
                  Authorize Faculty Member
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ask a teacher to sign into the Teacher Portal and share their Firebase UID to grant publishing permissions.
                </p>

                <div>
                  <label
                    htmlFor="faculty-uid"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Firebase User UID
                  </label>
                  <input
                    id="faculty-uid"
                    type="text"
                    required
                    value={newTeacherUid}
                    onChange={(e) => setNewTeacherUid(e.target.value)}
                    placeholder="Paste teacher UID"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="faculty-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Teacher Name
                  </label>
                  <input
                    id="faculty-name"
                    type="text"
                    required
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                    placeholder="Prof. Kamran Siddiqui"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="faculty-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Teacher Email
                  </label>
                  <input
                    id="faculty-email"
                    type="email"
                    required
                    value={newTeacherEmail}
                    onChange={(e) => setNewTeacherEmail(e.target.value)}
                    placeholder="kamran@iqbalacademy.pk"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="faculty-specialty"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Subject Specialty
                  </label>
                  <input
                    id="faculty-specialty"
                    type="text"
                    value={newTeacherSpecialty}
                    onChange={(e) => setNewTeacherSpecialty(e.target.value)}
                    placeholder="Chemistry"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={facultyBusy}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {facultyBusy ? 'Authorizing...' : 'Authorize Teacher'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                  Authorized Faculty ({teachers.length})
                </h3>
                {teachers.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No additional faculty members added yet. As Academy Admin, you always have full publishing access.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {teachers.map((t) => (
                      <div
                        key={t.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {t.name}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.email} {t.subjectSpecialty ? `· ${t.subjectSpecialty}` : ''}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                            UID: {t.id}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              kind: 'teacher',
                              id: t.id,
                              label: t.name,
                            })
                          }
                          aria-label={`Remove ${t.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={`Delete ${confirmTarget?.kind === 'teacher' ? 'Faculty Access' : confirmTarget?.kind === 'achiever' ? 'Achiever Card' : 'Study Note'}?`}
        description={`Are you sure you want to permanently remove "${confirmTarget?.label}"? This immediately updates the public portal.`}
        confirmLabel="Confirm Delete"
        busy={deleteBusy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
