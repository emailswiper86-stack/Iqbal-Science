import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  LogOut,
  Paperclip,
  Plus,
  Save,
  Settings,
  Trash2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import {
  authorizeTeacherMember,
  createAchiever,
  createNote,
  deleteAcademicProgram,
  deleteAchiever,
  deleteAdmissionFaqItem,
  deleteBoardResultEntry,
  deleteCampusFacility,
  deleteCampusGalleryItem,
  deleteEntrySpotlight,
  deleteNote,
  deletePublicFacultyProfile,
  deleteTestimonialItem,
  removeTeacherMember,
  saveAcademicProgram,
  saveAcademySettings,
  saveAdmissionFaqItem,
  saveBoardResultEntry,
  saveCampusFacility,
  saveCampusGalleryItem,
  saveEntrySpotlight,
  savePublicFacultyProfile,
  saveTestimonialItem,
  subscribeTeachers,
  syncSampleDataToFirestore,
  updateAchiever,
  updateNote,
} from '../lib/academyService';
import {
  formatBytes,
  isImageMimeOrName,
  isPdfMimeOrName,
  isWordMimeOrName,
  uploadStudyFile,
} from '../lib/storageService';
import {
  ACADEMIC_LEVELS,
  ACHIEVER_DISTINCTIONS,
  ACHIEVER_PROGRAMS,
  GRADES,
  RESOURCE_TYPES,
  SUBJECTS,
  type AcademicLevel,
  type AcademicProgram,
  type AcademySettings,
  type AchieverDistinctionCategory,
  type AchieverProgramCategory,
  type AdmissionFaq,
  type BoardResultEntry,
  type CampusFacility,
  type CampusGalleryItem,
  type EntrySpotlight,
  type Grade,
  type HeroStatItem,
  type NoteAttachment,
  type NoteSection,
  type PublicFacultyMember,
  type ResourceType,
  type StudentTestimonial,
  type StudyNote,
  type StudyNoteInput,
  type Subject,
  type TeacherMember,
  type TeacherSessionUser,
  type TopAchiever,
  type TopAchieverInput,
} from '../types/academy';
import { normalizeNoteLevel } from '../utils/mpaFilters';
import { formatAcademicDate } from '../utils/notesLogic';
import { SUBJECT_STYLES } from '../utils/subjectStyles';
import { ConfirmModal } from './ConfirmModal';
import { ImageUploadPicker } from './ImageUploadPicker';
import { MarkdownViewer } from './MarkdownViewer';

interface TeacherDashboardProps {
  open: boolean;
  user: TeacherSessionUser;
  isAdmin: boolean;
  notes: StudyNote[];
  notesFromCloud: boolean;
  achievers: TopAchiever[];
  achieversFromCloud: boolean;
  settings: AcademySettings;
  settingsFromCloud: boolean;
  programs?: AcademicProgram[];
  faculty?: PublicFacultyMember[];
  campusGallery?: CampusGalleryItem[];
  facilities?: CampusFacility[];
  boardResults?: BoardResultEntry[];
  entrySpotlights?: EntrySpotlight[];
  testimonials?: StudentTestimonial[];
  faqs?: AdmissionFaq[];
  onSignOut: () => Promise<void> | void;
  onClose: () => void;
}

const DRAFT_STORAGE_KEY = 'iqbal_academy_note_draft_v1';

const EMPTY_NOTE_FORM: StudyNoteInput = {
  title: '',
  subject: 'Physics',
  grade: '9th',
  academicLevel: 'Matriculation',
  teacherName: '',
  summary: '',
  content: '',
  attachmentUrl: '',
  attachments: [],
  resourceType: 'Chapter Notes',
  chapterLabel: '',
  readTimeMinutes: undefined,
  featured: false,
};

const EMPTY_ACHIEVER_FORM: TopAchieverInput = {
  name: '',
  score: '',
  session: '',
  badge: '',
  subjectHighlight: '',
  photoUrl: '',
  sortOrder: 1,
  programCategory: 'intermediate',
  achievementCategory: 'merit',
  academicYear: '2026',
  isFeatured: false,
};

type DashboardTab = 'notes' | 'achievers' | 'content' | 'settings' | 'faculty';
type ContentSubTab =
  | 'publicFaculty'
  | 'programs'
  | 'campusGallery'
  | 'facilities'
  | 'boardResults'
  | 'entrySpotlights'
  | 'testimonials'
  | 'faqs';

const FACILITY_ICON_OPTIONS = [
  { value: 'presentation', label: 'Classrooms / Presentation' },
  { value: 'microscope', label: 'Science Lab / Microscope' },
  { value: 'book-open', label: 'Study Areas / Library' },
  { value: 'message-circle-heart', label: 'Student Support / Counseling' },
  { value: 'flask-conical', label: 'Chemistry / Practical Lab' },
  { value: 'laptop', label: 'Computing / ICS Lab' },
  { value: 'shield-check', label: 'Safety & Supervision' },
  { value: 'sparkles', label: 'Academic Enrichment' },
] as const;

interface SectionDraftItem {
  title: string;
  subtitle: string;
  bodyText: string;
  preservedHtml?: string;
  dirty?: boolean;
}

function escapeSectionHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sectionHtmlToPlainText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/li>/gi, '')
    .replace(/<\/(p|h3|h4|div|ul|ol)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function plainTextToSectionHtml(plain: string): string {
  const lines = plain.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${escapeSectionHtml(line.slice(2).trim())}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${escapeSectionHtml(line)}</p>`);
  }

  closeList();
  return out.join('') || '<p>Review this section carefully.</p>';
}

const EMPTY_PUBLIC_FACULTY: Omit<PublicFacultyMember, 'id'> = {
  name: '',
  subject: 'Biology',
  subjectKey: 'biology',
  role: '',
  bio: '',
  qualification: '',
  experience: '',
  departmentLabel: 'Science faculty',
  imageUrl: '',
  tagLabel: 'Faculty profile',
  sortOrder: 1,
};

const EMPTY_PROGRAM_FORM: Omit<AcademicProgram, 'id'> = {
  indexLabel: 'Pathway 01 · Academic level',
  title: '',
  description: '',
  ctaLabel: 'Explore this pathway',
  programChoice: '',
  imageUrl: '',
  tags: [],
  featured: false,
  sortOrder: 1,
};

const EMPTY_GALLERY_FORM: Omit<CampusGalleryItem, 'id'> = {
  kicker: '01 · Campus spaces',
  title: '',
  modalTitle: '',
  imageUrl: '',
  sortOrder: 1,
};

const EMPTY_FACILITY_FORM: Omit<CampusFacility, 'id'> = {
  icon: 'presentation',
  title: '',
  description: '',
  sortOrder: 1,
};

const EMPTY_BOARD_RESULT: Omit<BoardResultEntry, 'id'> = {
  studentLabel: '',
  classLevel: '10th',
  board: 'BISE Sahiwal',
  marks: '',
  year: '2026',
  recognition: '',
  sortOrder: 1,
};

const EMPTY_SPOTLIGHT_FORM: Omit<EntrySpotlight, 'id'> = {
  pathwayBadge: 'Pathway 01 · Medical',
  examTag: 'MDCAT',
  kicker: 'Curiosity · Care · Commitment',
  headline: '',
  description: '',
  footerLabel: 'Entry-test recognition',
  ctaLabel: 'Explore preparation',
  sortOrder: 1,
};

const EMPTY_TESTIMONIAL: Omit<StudentTestimonial, 'id'> = {
  headline: '',
  quote: '',
  attributionLabel: '',
  summary: '',
  avatarInitial: 'S',
  imageUrl: '',
  featuredOnHome: true,
  contextLabel: '',
  sortOrder: 1,
};

const EMPTY_FAQ: Omit<AdmissionFaq, 'id'> = {
  question: '',
  answer: '',
  sortOrder: 1,
};

const DEFAULT_HERO_STATS_SLOTS: HeroStatItem[] = [
  { value: '04', label: 'Academic pathways' },
  { value: '01', label: 'Commitment to every learner' },
  { value: '360°', label: 'Learning & student support' },
  { value: '∞', label: 'Potential to go further' },
];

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
  programs = [],
  faculty = [],
  campusGallery = [],
  facilities = [],
  boardResults = [],
  entrySpotlights = [],
  testimonials = [],
  faqs = [],
  onSignOut,
  onClose,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('notes');
  const [contentSubTab, setContentSubTab] =
    useState<ContentSubTab>('publicFaculty');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Notes editor state
  const [editingNoteTarget, setEditingNoteTarget] = useState<{
    id: string;
    isLocalOrSeed: boolean;
    authorId: string;
    createdAtMs: number;
    initialContent: string;
    sections?: NoteSection[];
  } | null>(null);
  const [noteForm, setNoteForm] = useState<StudyNoteInput>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StudyNoteInput>;
        return {
          ...EMPTY_NOTE_FORM,
          ...parsed,
          attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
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
  const [academicLevelManual, setAcademicLevelManual] = useState(false);
  const [showSectionsEditor, setShowSectionsEditor] = useState(false);
  const [sectionsDraft, setSectionsDraft] = useState<SectionDraftItem[]>([]);
  const [noteBusy, setNoteBusy] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string>('');
  const [noteDragActive, setNoteDragActive] = useState(false);
  const [noteUploadProgress, setNoteUploadProgress] = useState<{
    fileName: string;
    percent: number;
  } | null>(null);
  const noteFileInputRef = useRef<HTMLInputElement | null>(null);

  // Achievers manager state
  const [editingAchieverTarget, setEditingAchieverTarget] = useState<{
    id: string;
    isLocalOrSeed: boolean;
    authorId: string;
    createdAtMs: number;
  } | null>(null);
  const [achieverForm, setAchieverForm] =
    useState<TopAchieverInput>(EMPTY_ACHIEVER_FORM);
  const [achieverBusy, setAchieverBusy] = useState(false);

  // Public content editors
  const [editingFacultyId, setEditingFacultyId] = useState<string | null>(null);
  const [publicFacultyForm, setPublicFacultyForm] =
    useState<Omit<PublicFacultyMember, 'id'>>(EMPTY_PUBLIC_FACULTY);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] =
    useState<Omit<AcademicProgram, 'id'>>(EMPTY_PROGRAM_FORM);
  const [programTagsInput, setProgramTagsInput] = useState('');
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galleryForm, setGalleryForm] =
    useState<Omit<CampusGalleryItem, 'id'>>(EMPTY_GALLERY_FORM);
  const [editingFacilityId, setEditingFacilityId] = useState<string | null>(null);
  const [facilityForm, setFacilityForm] =
    useState<Omit<CampusFacility, 'id'>>(EMPTY_FACILITY_FORM);
  const [editingBoardResultId, setEditingBoardResultId] = useState<string | null>(
    null,
  );
  const [boardResultForm, setBoardResultForm] =
    useState<Omit<BoardResultEntry, 'id'>>(EMPTY_BOARD_RESULT);
  const [editingSpotlightId, setEditingSpotlightId] = useState<string | null>(
    null,
  );
  const [spotlightForm, setSpotlightForm] =
    useState<Omit<EntrySpotlight, 'id'>>(EMPTY_SPOTLIGHT_FORM);
  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(
    null,
  );
  const [testimonialForm, setTestimonialForm] =
    useState<Omit<StudentTestimonial, 'id'>>(EMPTY_TESTIMONIAL);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqForm, setFaqForm] = useState<Omit<AdmissionFaq, 'id'>>(EMPTY_FAQ);
  const [contentBusy, setContentBusy] = useState(false);

  // Academy settings state
  const [settingsForm, setSettingsForm] = useState<AcademySettings>(() => ({
    ...settings,
    heroStats:
      settings.heroStats && settings.heroStats.length > 0
        ? settings.heroStats
        : DEFAULT_HERO_STATS_SLOTS,
  }));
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
    kind:
      | 'note'
      | 'achiever'
      | 'teacher'
      | 'publicFaculty'
      | 'program'
      | 'campusGallery'
      | 'facility'
      | 'boardResult'
      | 'entrySpotlight'
      | 'testimonial'
      | 'faq';
    id: string;
    label: string;
    isLocalOrSeed?: boolean;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);

  useEffect(() => {
    setSettingsForm({
      ...settings,
      heroStats:
        settings.heroStats && settings.heroStats.length > 0
          ? settings.heroStats
          : DEFAULT_HERO_STATS_SLOTS,
    });
  }, [settings]);

  useEffect(() => {
    if (editingNoteTarget) return;
    try {
      // Skip storing huge inline data URLs inside localStorage draft to avoid quota errors
      const safeAttachments = (noteForm.attachments ?? []).filter(
        (att) => !att.url.startsWith('data:') || att.url.length < 40000,
      );
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ ...noteForm, attachments: safeAttachments }),
      );
      if (
        noteForm.title ||
        noteForm.summary ||
        noteForm.content ||
        (noteForm.attachments?.length ?? 0) > 0
      ) {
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
  }, [noteForm, editingNoteTarget]);

  useEffect(() => {
    if (!open || !isAdmin || user.isMasterDev) return;
    const unsub = subscribeTeachers(
      (list) => setTeachers(list),
      () => {
        // Ignore non-critical listener errors in preview mode
      },
    );
    return unsub;
  }, [open, isAdmin, user.isMasterDev]);

  if (!open) return null;

  const showSuccess = (text: string) => {
    setStatusBanner({ type: 'success', text });
  };
  const showError = (err: unknown) => {
    const raw = err instanceof Error ? err.message : String(err);
    setStatusBanner({ type: 'error', text: raw });
  };

  const handleNoteFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setStatusBanner(null);
    const uploaded: NoteAttachment[] = [];

    try {
      for (const file of files) {
        setNoteUploadProgress({ fileName: file.name, percent: 5 });
        const result = await uploadStudyFile(file, (pct) => {
          setNoteUploadProgress({ fileName: file.name, percent: pct });
        });
        uploaded.push(result);
      }

      setNoteForm((prev) => {
        const merged = [...(prev.attachments ?? []), ...uploaded].slice(0, 10);
        return {
          ...prev,
          attachments: merged,
          attachmentUrl: prev.attachmentUrl || merged[0]?.url || '',
        };
      });
      showSuccess(
        `Uploaded ${uploaded.length} study ${uploaded.length === 1 ? 'file' : 'files'}. Click "Publish Note" when ready.`,
      );
    } catch (err) {
      showError(err);
    } finally {
      setNoteUploadProgress(null);
      if (noteFileInputRef.current) {
        noteFileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setNoteForm((prev) => {
      const current = prev.attachments ?? [];
      const removed = current[idx];
      const nextList = current.filter((_, i) => i !== idx);
      const nextAttachmentUrl =
        prev.attachmentUrl === removed?.url
          ? nextList[0]?.url ?? ''
          : prev.attachmentUrl;
      return {
        ...prev,
        attachments: nextList,
        attachmentUrl: nextAttachmentUrl,
      };
    });
  };

  const buildSectionsPayload = (): NoteSection[] | undefined => {
    const cleaned = sectionsDraft
      .map((sec) => {
        const title = sec.title.trim();
        const subtitle = sec.subtitle.trim();
        const bodyText = sec.bodyText.trim();
        if (!title && !bodyText) return null;
        return {
          title: title || 'Section',
          subtitle,
          html:
            !sec.dirty && sec.preservedHtml
              ? sec.preservedHtml
              : plainTextToSectionHtml(bodyText),
        };
      })
      .filter((s): s is NoteSection => s !== null);
    return cleaned.length > 0 ? cleaned : undefined;
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setNoteBusy(true);
    try {
      const builtSections = buildSectionsPayload();
      const payload: StudyNoteInput = {
        ...noteForm,
        academicLevel:
          noteForm.academicLevel || normalizeNoteLevel(noteForm.grade),
        sections: builtSections,
      };
      if (editingNoteTarget) {
        await updateNote(editingNoteTarget.id, payload, {
          isLocalOrSeed: editingNoteTarget.isLocalOrSeed,
          authorId: editingNoteTarget.authorId,
          createdAtMs: editingNoteTarget.createdAtMs,
        });
        showSuccess('Study note updated and published live.');
        setEditingNoteTarget(null);
      } else {
        await createNote(payload, user.uid);
        showSuccess('New study note published to the student library.');
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftSavedAt('');
      }
      setAcademicLevelManual(false);
      setSectionsDraft([]);
      setShowSectionsEditor(false);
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
    setEditingNoteTarget({
      id: note.id,
      isLocalOrSeed: Boolean(note.isSeed || note.isLocalOnly),
      authorId: note.authorId,
      createdAtMs: note.createdAtMs,
      initialContent: note.content,
      sections: note.sections,
    });
    setAcademicLevelManual(Boolean(note.academicLevel));
    setNoteForm({
      title: note.title,
      subject: note.subject,
      grade: note.grade,
      academicLevel: note.academicLevel || normalizeNoteLevel(note.grade),
      teacherName: note.teacherName,
      summary: note.summary,
      content: note.content,
      attachmentUrl: note.attachmentUrl,
      attachments: note.attachments ?? [],
      resourceType: note.resourceType || 'Chapter Notes',
      chapterLabel: note.chapterLabel || '',
      readTimeMinutes: note.readTimeMinutes,
      featured: Boolean(note.featured),
    });
    if (note.sections && note.sections.length > 0) {
      setSectionsDraft(
        note.sections.map((s) => ({
          title: s.title,
          subtitle: s.subtitle,
          bodyText: sectionHtmlToPlainText(s.html),
          preservedHtml: s.html,
          dirty: false,
        })),
      );
      setShowSectionsEditor(true);
    } else {
      setSectionsDraft([]);
      setShowSectionsEditor(false);
    }
    setActiveTab('notes');
  };

  const handleCancelEditNote = () => {
    setEditingNoteTarget(null);
    setAcademicLevelManual(false);
    setSectionsDraft([]);
    setShowSectionsEditor(false);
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
      if (editingAchieverTarget) {
        await updateAchiever(editingAchieverTarget.id, achieverForm, {
          isLocalOrSeed: editingAchieverTarget.isLocalOrSeed,
          authorId: editingAchieverTarget.authorId,
          createdAtMs: editingAchieverTarget.createdAtMs,
        });
        showSuccess('Top achiever card updated.');
        setEditingAchieverTarget(null);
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

  const handleSavePublicFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await savePublicFacultyProfile(
        {
          ...(editingFacultyId ? { id: editingFacultyId } : {}),
          ...publicFacultyForm,
        },
        user.uid,
      );
      showSuccess(
        editingFacultyId
          ? 'Public faculty profile updated.'
          : 'Public faculty profile added.',
      );
      setEditingFacultyId(null);
      setPublicFacultyForm(EMPTY_PUBLIC_FACULTY);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveBoardResult = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveBoardResultEntry(
        {
          ...(editingBoardResultId ? { id: editingBoardResultId } : {}),
          ...boardResultForm,
        },
        user.uid,
      );
      showSuccess(
        editingBoardResultId
          ? 'Board result entry updated.'
          : 'Board result entry added.',
      );
      setEditingBoardResultId(null);
      setBoardResultForm(EMPTY_BOARD_RESULT);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveTestimonialItem(
        {
          ...(editingTestimonialId ? { id: editingTestimonialId } : {}),
          ...testimonialForm,
        },
        user.uid,
      );
      showSuccess(
        editingTestimonialId
          ? 'Student reflection updated.'
          : 'Student reflection published.',
      );
      setEditingTestimonialId(null);
      setTestimonialForm(EMPTY_TESTIMONIAL);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      const tags = programTagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6);
      await saveAcademicProgram(
        {
          ...(editingProgramId ? { id: editingProgramId } : {}),
          ...programForm,
          tags,
        },
        user.uid,
      );
      showSuccess(
        editingProgramId
          ? 'Academic program card updated.'
          : 'Academic program card added.',
      );
      setEditingProgramId(null);
      setProgramForm(EMPTY_PROGRAM_FORM);
      setProgramTagsInput('');
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveCampusGalleryItem(
        {
          ...(editingGalleryId ? { id: editingGalleryId } : {}),
          ...galleryForm,
        },
        user.uid,
      );
      showSuccess(
        editingGalleryId
          ? 'Campus gallery photograph updated.'
          : 'Campus gallery photograph added.',
      );
      setEditingGalleryId(null);
      setGalleryForm(EMPTY_GALLERY_FORM);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveCampusFacility(
        {
          ...(editingFacilityId ? { id: editingFacilityId } : {}),
          ...facilityForm,
        },
        user.uid,
      );
      showSuccess(
        editingFacilityId
          ? 'Campus facility updated.'
          : 'Campus facility added.',
      );
      setEditingFacilityId(null);
      setFacilityForm(EMPTY_FACILITY_FORM);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveSpotlight = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveEntrySpotlight(
        {
          ...(editingSpotlightId ? { id: editingSpotlightId } : {}),
          ...spotlightForm,
        },
        user.uid,
      );
      showSuccess(
        editingSpotlightId
          ? 'Entry-test spotlight updated.'
          : 'Entry-test spotlight added.',
      );
      setEditingSpotlightId(null);
      setSpotlightForm(EMPTY_SPOTLIGHT_FORM);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);
    setContentBusy(true);
    try {
      await saveAdmissionFaqItem(
        {
          ...(editingFaqId ? { id: editingFaqId } : {}),
          ...faqForm,
        },
        user.uid,
      );
      showSuccess(editingFaqId ? 'Admission FAQ updated.' : 'Admission FAQ added.');
      setEditingFaqId(null);
      setFaqForm(EMPTY_FAQ);
    } catch (err) {
      showError(err);
    } finally {
      setContentBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleteBusy(true);
    setStatusBanner(null);
    try {
      if (confirmTarget.kind === 'note') {
        await deleteNote(confirmTarget.id, {
          isLocalOrSeed: confirmTarget.isLocalOrSeed,
        });
        if (editingNoteTarget?.id === confirmTarget.id) {
          handleCancelEditNote();
        }
        showSuccess(`Deleted "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'achiever') {
        await deleteAchiever(confirmTarget.id, {
          isLocalOrSeed: confirmTarget.isLocalOrSeed,
        });
        if (editingAchieverTarget?.id === confirmTarget.id) {
          setEditingAchieverTarget(null);
          setAchieverForm(EMPTY_ACHIEVER_FORM);
        }
        showSuccess(`Removed "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'publicFaculty') {
        await deletePublicFacultyProfile(confirmTarget.id);
        if (editingFacultyId === confirmTarget.id) {
          setEditingFacultyId(null);
          setPublicFacultyForm(EMPTY_PUBLIC_FACULTY);
        }
        showSuccess(`Removed faculty profile "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'program') {
        await deleteAcademicProgram(confirmTarget.id);
        if (editingProgramId === confirmTarget.id) {
          setEditingProgramId(null);
          setProgramForm(EMPTY_PROGRAM_FORM);
          setProgramTagsInput('');
        }
        showSuccess(`Removed program "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'campusGallery') {
        await deleteCampusGalleryItem(confirmTarget.id);
        if (editingGalleryId === confirmTarget.id) {
          setEditingGalleryId(null);
          setGalleryForm(EMPTY_GALLERY_FORM);
        }
        showSuccess(`Removed campus photo "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'facility') {
        await deleteCampusFacility(confirmTarget.id);
        if (editingFacilityId === confirmTarget.id) {
          setEditingFacilityId(null);
          setFacilityForm(EMPTY_FACILITY_FORM);
        }
        showSuccess(`Removed facility "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'boardResult') {
        await deleteBoardResultEntry(confirmTarget.id);
        if (editingBoardResultId === confirmTarget.id) {
          setEditingBoardResultId(null);
          setBoardResultForm(EMPTY_BOARD_RESULT);
        }
        showSuccess(`Removed board result "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'entrySpotlight') {
        await deleteEntrySpotlight(confirmTarget.id);
        if (editingSpotlightId === confirmTarget.id) {
          setEditingSpotlightId(null);
          setSpotlightForm(EMPTY_SPOTLIGHT_FORM);
        }
        showSuccess(`Removed spotlight "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'testimonial') {
        await deleteTestimonialItem(confirmTarget.id);
        if (editingTestimonialId === confirmTarget.id) {
          setEditingTestimonialId(null);
          setTestimonialForm(EMPTY_TESTIMONIAL);
        }
        showSuccess(`Removed story "${confirmTarget.label}".`);
      } else if (confirmTarget.kind === 'faq') {
        await deleteAdmissionFaqItem(confirmTarget.id);
        if (editingFaqId === confirmTarget.id) {
          setEditingFaqId(null);
          setFaqForm(EMPTY_FAQ);
        }
        showSuccess(`Removed FAQ "${confirmTarget.label}".`);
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
      showSuccess(
        'Starter sample notes, achievers, and campus settings synced successfully.',
      );
    } catch (err) {
      showError(err);
    } finally {
      setSeedBusy(false);
    }
  };

  const needsInitialSync =
    !user.isMasterDev &&
    (!notesFromCloud || !achieversFromCloud || !settingsFromCloud);

  const attachedFiles = noteForm.attachments ?? [];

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
            <div className="flex items-center gap-2">
              <h2
                id="teacher-dashboard-title"
                className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
              >
                Teacher Management Portal
              </h2>
              {user.isMasterDev && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  Master Admin
                </span>
              )}
            </div>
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
              onClick={onSignOut}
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
                ? 'bg-[#081B4B] text-amber-300'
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
                ? 'bg-[#081B4B] text-amber-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Award className="w-4 h-4" aria-hidden="true" />
            <span>Top Achievers</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'content'}
            onClick={() => setActiveTab('content')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'content'
                ? 'bg-[#081B4B] text-amber-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Campus Content</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#081B4B] text-amber-300'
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
                  ? 'bg-[#081B4B] text-amber-300'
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Publish / Edit Note Form */}
              <form
                onSubmit={handleSaveNote}
                className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {editingNoteTarget ? 'Edit Study Note' : 'Publish New Study Note'}
                    </h3>
                    {!editingNoteTarget && draftSavedAt && (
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
                          ? 'bg-[#081B4B] border-[#081B4B] text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{showMarkdownPreview ? 'Edit Markdown' : 'Live Preview'}</span>
                    </button>
                    {editingNoteTarget && (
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

                {/* Primary Zero-Typing Drag & Drop File Upload Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setNoteDragActive(true);
                  }}
                  onDragLeave={() => setNoteDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setNoteDragActive(false);
                    if (e.dataTransfer.files?.length) {
                      void handleNoteFilesSelected(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                    noteDragActive
                      ? 'border-[#0B4F9F] bg-indigo-50/80 dark:bg-indigo-950/40'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 hover:border-[#0B4F9F]'
                  }`}
                >
                  <input
                    ref={noteFileInputRef}
                    id="note-file-upload"
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void handleNoteFilesSelected(e.target.files);
                      }
                    }}
                    className="sr-only"
                  />
                  <div className="w-11 h-11 rounded-xl bg-[#081B4B] text-amber-400 mx-auto mb-3 flex items-center justify-center shadow-sm">
                    <UploadCloud className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Drag &amp; Drop Study Files Here (Zero Typing Required)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">
                    Upload PDFs, handwritten note photos (JPG/PNG/WEBP), Word docs (.doc/.docx), or .txt files — single or multiple pages
                  </p>
                  <button
                    type="button"
                    onClick={() => noteFileInputRef.current?.click()}
                    disabled={Boolean(noteUploadProgress)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#081B4B] hover:bg-[#0D2563] text-amber-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Browse Files from Device</span>
                  </button>

                  {noteUploadProgress && (
                    <div className="mt-4 max-w-sm mx-auto text-left">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        <span className="truncate">{noteUploadProgress.fileName}</span>
                        <span className="tabular-nums">{noteUploadProgress.percent}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0B4F9F] to-amber-500 transition-all duration-150"
                          style={{ width: `${noteUploadProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {attachedFiles.length > 0 && (
                    <div className="mt-4 space-y-2 text-left">
                      {attachedFiles.map((att, idx) => {
                        const isImg = isImageMimeOrName(att.mimeType, att.name);
                        const isPdf = isPdfMimeOrName(att.mimeType, att.name);
                        const isWord = isWordMimeOrName(att.mimeType, att.name);
                        return (
                          <div
                            key={`${att.name}-${idx}`}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[#0B4F9F] dark:text-amber-400 inline-flex items-center justify-center shrink-0">
                                {isImg ? (
                                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <FileText className="w-4 h-4" aria-hidden="true" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {att.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {isPdf
                                    ? 'PDF Document'
                                    : isImg
                                      ? 'Image / Handwritten Page'
                                      : isWord
                                        ? 'Word Document'
                                        : 'Text / Study File'}{' '}
                                  · {formatBytes(att.sizeBytes)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(idx)}
                              aria-label={`Remove ${att.name}`}
                              className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-title"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Note Title *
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
                      placeholder="e.g., Chapter 2 Kinematics Handwritten Notes"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-subject"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Subject *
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
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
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
                      htmlFor="note-academic-level"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Academic Level *
                    </label>
                    <select
                      id="note-academic-level"
                      value={
                        noteForm.academicLevel ||
                        normalizeNoteLevel(noteForm.grade)
                      }
                      onChange={(e) => {
                        setAcademicLevelManual(true);
                        setNoteForm((p) => ({
                          ...p,
                          academicLevel: e.target.value as AcademicLevel,
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    >
                      {ACADEMIC_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="note-grade"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Class / Grade *
                    </label>
                    <select
                      id="note-grade"
                      value={noteForm.grade}
                      onChange={(e) => {
                        const nextGrade = e.target.value as Grade;
                        setNoteForm((p) => ({
                          ...p,
                          grade: nextGrade,
                          ...(academicLevelManual
                            ? {}
                            : { academicLevel: normalizeNoteLevel(nextGrade) }),
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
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
                      htmlFor="note-resource-type"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Resource Type
                    </label>
                    <select
                      id="note-resource-type"
                      value={noteForm.resourceType || 'Chapter Notes'}
                      onChange={(e) =>
                        setNoteForm((p) => ({
                          ...p,
                          resourceType: e.target.value as ResourceType,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    >
                      {RESOURCE_TYPES.map((rt) => (
                        <option key={rt} value={rt}>
                          {rt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="note-chapter-label"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Chapter / Unit Label (Optional)
                    </label>
                    <input
                      id="note-chapter-label"
                      type="text"
                      maxLength={60}
                      value={noteForm.chapterLabel || ''}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, chapterLabel: e.target.value }))
                      }
                      placeholder="e.g., Chapter 01 or Unit 04"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-read-time"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Estimated Read Time (Minutes)
                    </label>
                    <input
                      id="note-read-time"
                      type="number"
                      min={1}
                      max={180}
                      value={noteForm.readTimeMinutes ?? ''}
                      onChange={(e) =>
                        setNoteForm((p) => ({
                          ...p,
                          readTimeMinutes: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        }))
                      }
                      placeholder="Auto-calculated if empty"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div className="flex items-center gap-2.5 pt-5">
                    <input
                      id="note-featured"
                      type="checkbox"
                      checked={Boolean(noteForm.featured)}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, featured: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#081B4B] cursor-pointer"
                    />
                    <label
                      htmlFor="note-featured"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Feature at top of Study Notes Library
                    </label>
                  </div>

                  <div>
                    <label
                      htmlFor="note-teacher"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Teacher Name (Optional)
                    </label>
                    <input
                      id="note-teacher"
                      type="text"
                      maxLength={100}
                      value={noteForm.teacherName}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, teacherName: e.target.value }))
                      }
                      placeholder="e.g., Prof. Tariq Mahmood"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-attachment"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      External PDF / Drive Link (Optional)
                    </label>
                    <input
                      id="note-attachment"
                      type="text"
                      value={
                        noteForm.attachmentUrl.startsWith('data:') ||
                        noteForm.attachmentUrl.startsWith('isa-local://')
                          ? ''
                          : noteForm.attachmentUrl
                      }
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, attachmentUrl: e.target.value }))
                      }
                      placeholder="https://drive.google.com/..."
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-summary"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Short Summary (Optional)
                    </label>
                    <textarea
                      id="note-summary"
                      rows={2}
                      maxLength={400}
                      value={noteForm.summary}
                      onChange={(e) =>
                        setNoteForm((p) => ({ ...p, summary: e.target.value }))
                      }
                      placeholder="Optional 1–2 sentence overview for students..."
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="note-content"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Typed Study Notes / Markdown &amp; LaTeX (Optional if files uploaded)
                    </label>
                    {showMarkdownPreview ? (
                      <div className="min-h-[160px] max-h-[300px] overflow-y-auto p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                        {noteForm.content.trim() ? (
                          <MarkdownViewer content={noteForm.content} />
                        ) : (
                          <p className="text-sm text-slate-400">
                            No Markdown typed — uploaded files will display directly in the Full-Screen Student Viewer.
                          </p>
                        )}
                      </div>
                    ) : (
                      <textarea
                        id="note-content"
                        rows={5}
                        maxLength={40000}
                        value={noteForm.content}
                        onChange={(e) =>
                          setNoteForm((p) => ({ ...p, content: e.target.value }))
                        }
                        placeholder="Optional: type Markdown notes or formulas like $$F = ma$$..."
                        className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B4F9F]"
                      />
                    )}
                  </div>

                  {/* Optional Structured Chapters / Reader Sections Builder */}
                  <div className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5">
                    <button
                      type="button"
                      onClick={() => setShowSectionsEditor((prev) => !prev)}
                      aria-expanded={showSectionsEditor}
                      className="w-full flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <span>
                        Optional: Structured Reader Chapters / Sections (
                        {sectionsDraft.length})
                      </span>
                      {showSectionsEditor ? (
                        <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>

                    {showSectionsEditor && (
                      <div className="mt-3 space-y-3">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Break long study guides into navigable reader chapters. Use &quot;- &quot; at the start of a line for bullet points. Leave empty for file-only or Markdown notes.
                        </p>

                        {sectionsDraft.map((sec, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                                Section {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSectionsDraft((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                                aria-label={`Remove section ${idx + 1}`}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                value={sec.title}
                                onChange={(e) =>
                                  setSectionsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, title: e.target.value }
                                        : item,
                                    ),
                                  )
                                }
                                placeholder="Section title (e.g., Newton's First Law)"
                                aria-label={`Section ${idx + 1} title`}
                                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                              />
                              <input
                                type="text"
                                value={sec.subtitle}
                                onChange={(e) =>
                                  setSectionsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, subtitle: e.target.value }
                                        : item,
                                    ),
                                  )
                                }
                                placeholder="Subtitle (optional)"
                                aria-label={`Section ${idx + 1} subtitle`}
                                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                              />
                            </div>
                            <textarea
                              rows={3}
                              value={sec.bodyText}
                              onChange={(e) =>
                                setSectionsDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          bodyText: e.target.value,
                                          dirty: true,
                                        }
                                      : item,
                                  ),
                                )
                              }
                              placeholder="Plain paragraphs or '- bullet point' lines..."
                              aria-label={`Section ${idx + 1} content`}
                              className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                            />
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() =>
                            setSectionsDraft((prev) => [
                              ...prev,
                              {
                                title: '',
                                subtitle: '',
                                bodyText: '',
                                dirty: true,
                              },
                            ])
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#0B4F9F] text-xs font-semibold text-[#0B4F9F] dark:text-amber-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add Reader Section</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={noteBusy || Boolean(noteUploadProgress)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-md"
                  >
                    <Save className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    <span>
                      {noteBusy
                        ? 'Saving...'
                        : editingNoteTarget
                          ? 'Update Note'
                          : 'Publish Note'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Right: Published Notes List */}
              <div className="lg:col-span-5 lg:sticky lg:top-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Published Library ({notes.length})
                  </h3>
                  {!notesFromCloud && (
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      Synced Library
                    </span>
                  )}
                </div>

                <div className="space-y-3 overflow-y-auto max-h-[680px] pr-1">
                  {notes.map((n) => {
                    const fileCount =
                      n.attachments?.length || (n.attachmentUrl ? 1 : 0);
                    return (
                      <div
                        key={n.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${SUBJECT_STYLES[n.subject].badgeClass}`}
                              >
                                {n.subject}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                {n.grade}
                              </span>
                              {fileCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                  <Paperclip className="w-3 h-3" aria-hidden="true" />
                                  {fileCount} {fileCount === 1 ? 'File' : 'Files'}
                                </span>
                              )}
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
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({
                                  kind: 'note',
                                  id: n.id,
                                  label: n.title,
                                  isLocalOrSeed: Boolean(n.isSeed || n.isLocalOnly),
                                })
                              }
                              aria-label={`Delete ${n.title}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                    {editingAchieverTarget ? 'Edit Top Achiever' : 'Add Top Achiever'}
                  </h3>
                  {editingAchieverTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAchieverTarget(null);
                        setAchieverForm(EMPTY_ACHIEVER_FORM);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <ImageUploadPicker
                  id="achiever-photo-upload"
                  label="Student Photo (Auto-Resized)"
                  value={achieverForm.photoUrl}
                  folder="achievers"
                  shape="circle"
                  buttonLabel={
                    achieverForm.photoUrl
                      ? 'Change Student Photo'
                      : 'Upload Student Photo'
                  }
                  onChange={(url) =>
                    setAchieverForm((p) => ({ ...p, photoUrl: url }))
                  }
                  onUploaded={() =>
                    showSuccess('Student photo resized and ready to save.')
                  }
                  onError={showError}
                />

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

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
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
                        setAchieverForm((p) => ({
                          ...p,
                          session: e.target.value,
                        }))
                      }
                      placeholder="FSc Pre-Medical · 2026"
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="achiever-program"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Program Category
                    </label>
                    <select
                      id="achiever-program"
                      value={achieverForm.programCategory || 'intermediate'}
                      onChange={(e) =>
                        setAchieverForm((p) => ({
                          ...p,
                          programCategory: e.target.value as AchieverProgramCategory,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      {ACHIEVER_PROGRAMS.map((prog) => (
                        <option key={prog} value={prog}>
                          {prog.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="achiever-distinction"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Distinction Type
                    </label>
                    <select
                      id="achiever-distinction"
                      value={achieverForm.achievementCategory || 'merit'}
                      onChange={(e) =>
                        setAchieverForm((p) => ({
                          ...p,
                          achievementCategory:
                            e.target.value as AchieverDistinctionCategory,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      {ACHIEVER_DISTINCTIONS.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist.charAt(0).toUpperCase() + dist.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div>
                    <label
                      htmlFor="achiever-year"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Academic Year
                    </label>
                    <input
                      id="achiever-year"
                      type="text"
                      maxLength={12}
                      value={achieverForm.academicYear || ''}
                      onChange={(e) =>
                        setAchieverForm((p) => ({
                          ...p,
                          academicYear: e.target.value,
                        }))
                      }
                      placeholder="2026"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      id="achiever-featured"
                      type="checkbox"
                      checked={Boolean(achieverForm.isFeatured)}
                      onChange={(e) =>
                        setAchieverForm((p) => ({
                          ...p,
                          isFeatured: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#081B4B] cursor-pointer"
                    />
                    <label
                      htmlFor="achiever-featured"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Feature on Honor Roll Spotlight
                    </label>
                  </div>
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

                <button
                  type="submit"
                  disabled={achieverBusy}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md"
                >
                  <Plus className="w-4 h-4 text-amber-300" aria-hidden="true" />
                  <span>
                    {achieverBusy
                      ? 'Saving...'
                      : editingAchieverTarget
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
                      <div className="flex items-center gap-3 min-w-0">
                        {a.photoUrl && (
                          <img
                            src={a.photoUrl}
                            alt={a.name}
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-amber-400 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                            {a.badge} · {a.score}
                          </p>
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                            {a.name}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {a.session}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAchieverTarget({
                              id: a.id,
                              isLocalOrSeed: Boolean(a.isSeed || a.isLocalOnly),
                              authorId: a.authorId,
                              createdAtMs: a.createdAtMs,
                            });
                            setAchieverForm({
                              name: a.name,
                              score: a.score,
                              session: a.session,
                              badge: a.badge,
                              subjectHighlight: a.subjectHighlight,
                              photoUrl: a.photoUrl,
                              sortOrder: a.sortOrder,
                              programCategory: a.programCategory || 'intermediate',
                              achievementCategory: a.achievementCategory || 'merit',
                              academicYear: a.academicYear || '2026',
                              isFeatured: Boolean(a.isFeatured),
                            });
                          }}
                          aria-label={`Edit ${a.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              kind: 'achiever',
                              id: a.id,
                              label: a.name,
                              isLocalOrSeed: Boolean(a.isSeed || a.isLocalOnly),
                            })
                          }
                          aria-label={`Delete ${a.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'publicFaculty', label: `Public Faculty (${faculty.length})` },
                    { id: 'programs', label: `Academic Programs (${programs.length})` },
                    { id: 'campusGallery', label: `Campus Gallery (${campusGallery.length})` },
                    { id: 'facilities', label: `Facilities (${facilities.length})` },
                    { id: 'boardResults', label: `Board Results (${boardResults.length})` },
                    { id: 'entrySpotlights', label: `MDCAT / ECAT (${entrySpotlights.length})` },
                    { id: 'testimonials', label: `Student Stories (${testimonials.length})` },
                    { id: 'faqs', label: `Admission FAQs (${faqs.length})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setContentSubTab(sub.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      contentSubTab === sub.id
                        ? 'bg-[#081B4B] border-[#081B4B] text-amber-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {contentSubTab === 'publicFaculty' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSavePublicFaculty}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingFacultyId ? 'Edit Public Faculty' : 'Add Public Faculty'}
                      </h3>
                      {editingFacultyId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFacultyId(null);
                            setPublicFacultyForm(EMPTY_PUBLIC_FACULTY);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={publicFacultyForm.name}
                        onChange={(e) =>
                          setPublicFacultyForm((p) => ({ ...p, name: e.target.value }))
                        }
                        placeholder="Faculty name *"
                        className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <select
                        value={publicFacultyForm.subjectKey}
                        onChange={(e) => {
                          const key = e.target.value as PublicFacultyMember['subjectKey'];
                          const labelMap: Record<PublicFacultyMember['subjectKey'], string> = {
                            biology: 'Biology',
                            chemistry: 'Chemistry',
                            physics: 'Physics',
                            mathematics: 'Mathematics',
                            english: 'English',
                            'entry-test': 'Entry Test Preparation',
                          };
                          setPublicFacultyForm((p) => ({
                            ...p,
                            subjectKey: key,
                            subject: labelMap[key],
                          }));
                        }}
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="biology">Biology</option>
                        <option value="chemistry">Chemistry</option>
                        <option value="physics">Physics</option>
                        <option value="mathematics">Mathematics</option>
                        <option value="english">English</option>
                        <option value="entry-test">Entry Test</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={publicFacultyForm.sortOrder}
                        onChange={(e) =>
                          setPublicFacultyForm((p) => ({
                            ...p,
                            sortOrder: Number(e.target.value),
                          }))
                        }
                        placeholder="Order"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={publicFacultyForm.role}
                      onChange={(e) =>
                        setPublicFacultyForm((p) => ({ ...p, role: e.target.value }))
                      }
                      placeholder="Role / designation *"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={publicFacultyForm.qualification}
                        onChange={(e) =>
                          setPublicFacultyForm((p) => ({
                            ...p,
                            qualification: e.target.value,
                          }))
                        }
                        placeholder="Qualification"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={publicFacultyForm.experience}
                        onChange={(e) =>
                          setPublicFacultyForm((p) => ({
                            ...p,
                            experience: e.target.value,
                          }))
                        }
                        placeholder="Experience"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={publicFacultyForm.departmentLabel}
                      onChange={(e) =>
                        setPublicFacultyForm((p) => ({
                          ...p,
                          departmentLabel: e.target.value,
                        }))
                      }
                      placeholder="Department label"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <ImageUploadPicker
                      id="faculty-photo-upload"
                      label="Faculty Portrait Photo"
                      value={publicFacultyForm.imageUrl}
                      folder="faculty"
                      shape="circle"
                      buttonLabel={
                        publicFacultyForm.imageUrl
                          ? 'Change Portrait Photo'
                          : 'Upload Portrait Photo'
                      }
                      onChange={(url) =>
                        setPublicFacultyForm((p) => ({ ...p, imageUrl: url }))
                      }
                      onUploaded={() =>
                        showSuccess('Faculty portrait resized and ready to save.')
                      }
                      onError={showError}
                    />
                    <textarea
                      rows={3}
                      required
                      value={publicFacultyForm.bio}
                      onChange={(e) =>
                        setPublicFacultyForm((p) => ({ ...p, bio: e.target.value }))
                      }
                      placeholder="Faculty bio & teaching approach *"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingFacultyId
                          ? 'Update Faculty Profile'
                          : 'Add Faculty Profile'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {faculty.map((member) => (
                      <div
                        key={member.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                            {member.subject} · {member.departmentLabel}
                          </p>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {member.name}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {member.role}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFacultyId(member.id);
                              setPublicFacultyForm({
                                name: member.name,
                                subject: member.subject,
                                subjectKey: member.subjectKey,
                                role: member.role,
                                bio: member.bio,
                                qualification: member.qualification,
                                experience: member.experience,
                                departmentLabel: member.departmentLabel,
                                imageUrl: member.imageUrl,
                                tagLabel: member.tagLabel || '',
                                sortOrder: member.sortOrder,
                              });
                            }}
                            aria-label={`Edit ${member.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'publicFaculty',
                                id: member.id,
                                label: member.name,
                              })
                            }
                            aria-label={`Delete ${member.name}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'programs' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveProgram}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingProgramId
                          ? 'Edit Academic Program'
                          : 'Add Academic Program'}
                      </h3>
                      {editingProgramId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProgramId(null);
                            setProgramForm(EMPTY_PROGRAM_FORM);
                            setProgramTagsInput('');
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={programForm.indexLabel}
                        onChange={(e) =>
                          setProgramForm((p) => ({
                            ...p,
                            indexLabel: e.target.value,
                          }))
                        }
                        placeholder="Index label (e.g., Pathway 01)"
                        aria-label="Program index label"
                        className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={programForm.sortOrder}
                        onChange={(e) =>
                          setProgramForm((p) => ({
                            ...p,
                            sortOrder: Number(e.target.value),
                          }))
                        }
                        placeholder="Order"
                        aria-label="Program display order"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={programForm.title}
                      onChange={(e) =>
                        setProgramForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Program title (e.g., Matriculation) *"
                      aria-label="Program title"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={programForm.programChoice}
                        onChange={(e) =>
                          setProgramForm((p) => ({
                            ...p,
                            programChoice: e.target.value,
                          }))
                        }
                        placeholder="Admissions inquiry option"
                        aria-label="Admissions form choice"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={programForm.ctaLabel}
                        onChange={(e) =>
                          setProgramForm((p) => ({
                            ...p,
                            ctaLabel: e.target.value,
                          }))
                        }
                        placeholder="Button label"
                        aria-label="Program button label"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={programTagsInput}
                      onChange={(e) => setProgramTagsInput(e.target.value)}
                      placeholder="Subject tags (comma-separated, e.g., Biology, Chemistry, Physics)"
                      aria-label="Program tags"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <ImageUploadPicker
                      id="program-image-upload"
                      label="Pathway Cover Photo"
                      value={programForm.imageUrl}
                      folder="programs"
                      shape="landscape"
                      buttonLabel={
                        programForm.imageUrl
                          ? 'Change Pathway Photo'
                          : 'Upload Pathway Photo'
                      }
                      onChange={(url) =>
                        setProgramForm((p) => ({ ...p, imageUrl: url }))
                      }
                      onUploaded={() =>
                        showSuccess('Program cover photo resized and ready.')
                      }
                      onError={showError}
                    />
                    <textarea
                      rows={3}
                      required
                      value={programForm.description}
                      onChange={(e) =>
                        setProgramForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Program description *"
                      aria-label="Program description"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        id="program-featured"
                        type="checkbox"
                        checked={Boolean(programForm.featured)}
                        onChange={(e) =>
                          setProgramForm((p) => ({
                            ...p,
                            featured: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#081B4B] cursor-pointer"
                      />
                      <label
                        htmlFor="program-featured"
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Highlight as featured pathway on Admissions page
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingProgramId
                          ? 'Update Program'
                          : 'Add Program'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {programs.map((prog) => (
                      <div
                        key={prog.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {prog.imageUrl && (
                            <img
                              src={prog.imageUrl}
                              alt={prog.title}
                              className="w-14 h-10 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                              {prog.indexLabel}
                            </p>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {prog.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {prog.tags.join(' · ') || prog.ctaLabel}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProgramId(prog.id);
                              setProgramForm({
                                indexLabel: prog.indexLabel,
                                title: prog.title,
                                description: prog.description,
                                ctaLabel: prog.ctaLabel,
                                programChoice: prog.programChoice,
                                imageUrl: prog.imageUrl,
                                tags: prog.tags,
                                featured: Boolean(prog.featured),
                                sortOrder: prog.sortOrder,
                              });
                              setProgramTagsInput(prog.tags.join(', '));
                            }}
                            aria-label={`Edit ${prog.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'program',
                                id: prog.id,
                                label: prog.title,
                              })
                            }
                            aria-label={`Delete ${prog.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'campusGallery' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveGalleryItem}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingGalleryId
                          ? 'Edit Campus Photo'
                          : 'Add Campus Photo'}
                      </h3>
                      {editingGalleryId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGalleryId(null);
                            setGalleryForm(EMPTY_GALLERY_FORM);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={galleryForm.kicker}
                        onChange={(e) =>
                          setGalleryForm((p) => ({ ...p, kicker: e.target.value }))
                        }
                        placeholder="Kicker (e.g., 01 · Classrooms)"
                        aria-label="Gallery kicker"
                        className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={galleryForm.sortOrder ?? 1}
                        onChange={(e) =>
                          setGalleryForm((p) => ({
                            ...p,
                            sortOrder: Number(e.target.value),
                          }))
                        }
                        placeholder="Order"
                        aria-label="Gallery sort order"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={galleryForm.title}
                      onChange={(e) =>
                        setGalleryForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Card title (e.g., Science Laboratory) *"
                      aria-label="Gallery title"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={galleryForm.modalTitle}
                      onChange={(e) =>
                        setGalleryForm((p) => ({
                          ...p,
                          modalTitle: e.target.value,
                        }))
                      }
                      placeholder="Full-screen lightbox caption (optional)"
                      aria-label="Lightbox caption"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <ImageUploadPicker
                      id="gallery-photo-upload"
                      label="Campus Photograph *"
                      value={galleryForm.imageUrl}
                      folder="campus-gallery"
                      shape="landscape"
                      buttonLabel={
                        galleryForm.imageUrl
                          ? 'Change Campus Photo'
                          : 'Upload Campus Photo'
                      }
                      onChange={(url) =>
                        setGalleryForm((p) => ({ ...p, imageUrl: url }))
                      }
                      onUploaded={() =>
                        showSuccess('Campus photograph resized and ready.')
                      }
                      onError={showError}
                    />
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingGalleryId
                          ? 'Update Campus Photo'
                          : 'Add Campus Photo'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {campusGallery.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-16 h-11 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                              {item.kicker}
                            </p>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {item.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.modalTitle}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGalleryId(item.id);
                              setGalleryForm({
                                kicker: item.kicker,
                                title: item.title,
                                modalTitle: item.modalTitle,
                                imageUrl: item.imageUrl,
                                sortOrder: item.sortOrder ?? 1,
                              });
                            }}
                            aria-label={`Edit ${item.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'campusGallery',
                                id: item.id,
                                label: item.title,
                              })
                            }
                            aria-label={`Delete ${item.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'facilities' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveFacility}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingFacilityId
                          ? 'Edit Campus Facility'
                          : 'Add Campus Facility'}
                      </h3>
                      {editingFacilityId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFacilityId(null);
                            setFacilityForm(EMPTY_FACILITY_FORM);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <select
                        value={facilityForm.icon}
                        onChange={(e) =>
                          setFacilityForm((p) => ({ ...p, icon: e.target.value }))
                        }
                        aria-label="Facility icon"
                        className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      >
                        {FACILITY_ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={facilityForm.sortOrder ?? 1}
                        onChange={(e) =>
                          setFacilityForm((p) => ({
                            ...p,
                            sortOrder: Number(e.target.value),
                          }))
                        }
                        placeholder="Order"
                        aria-label="Facility sort order"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={facilityForm.title}
                      onChange={(e) =>
                        setFacilityForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Facility title (e.g., Science Facilities) *"
                      aria-label="Facility title"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      required
                      value={facilityForm.description}
                      onChange={(e) =>
                        setFacilityForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Short facility description *"
                      aria-label="Facility description"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingFacilityId
                          ? 'Update Facility'
                          : 'Add Facility'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {facilities.map((fac) => (
                      <div
                        key={fac.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                            Icon: {fac.icon}
                          </p>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {fac.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {fac.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFacilityId(fac.id);
                              setFacilityForm({
                                icon: fac.icon,
                                title: fac.title,
                                description: fac.description,
                                sortOrder: fac.sortOrder ?? 1,
                              });
                            }}
                            aria-label={`Edit ${fac.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'facility',
                                id: fac.id,
                                label: fac.title,
                              })
                            }
                            aria-label={`Delete ${fac.title}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'boardResults' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveBoardResult}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingBoardResultId ? 'Edit Board Result' : 'Add Board Result'}
                      </h3>
                      {editingBoardResultId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBoardResultId(null);
                            setBoardResultForm(EMPTY_BOARD_RESULT);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={boardResultForm.studentLabel}
                      onChange={(e) =>
                        setBoardResultForm((p) => ({
                          ...p,
                          studentLabel: e.target.value,
                        }))
                      }
                      placeholder="Student full name or label *"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={boardResultForm.classLevel}
                        onChange={(e) =>
                          setBoardResultForm((p) => ({
                            ...p,
                            classLevel: e.target.value as BoardResultEntry['classLevel'],
                          }))
                        }
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="9th">9th</option>
                        <option value="10th">10th</option>
                        <option value="11th">11th</option>
                        <option value="12th">12th</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={boardResultForm.year}
                        onChange={(e) =>
                          setBoardResultForm((p) => ({ ...p, year: e.target.value }))
                        }
                        placeholder="Year (e.g., 2026)"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={boardResultForm.board}
                        onChange={(e) =>
                          setBoardResultForm((p) => ({ ...p, board: e.target.value }))
                        }
                        placeholder="Board (e.g., BISE Sahiwal)"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        required
                        value={boardResultForm.marks}
                        onChange={(e) =>
                          setBoardResultForm((p) => ({ ...p, marks: e.target.value }))
                        }
                        placeholder="Marks (e.g., 1085 / 1100)"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={boardResultForm.recognition}
                      onChange={(e) =>
                        setBoardResultForm((p) => ({
                          ...p,
                          recognition: e.target.value,
                        }))
                      }
                      placeholder="Recognition (e.g., 1st Position)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingBoardResultId
                          ? 'Update Result Row'
                          : 'Add Result Row'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {boardResults.map((row) => (
                      <div
                        key={row.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            {row.classLevel} · {row.year} · {row.marks}
                          </p>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {row.studentLabel}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {row.board} · {row.recognition}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBoardResultId(row.id);
                              setBoardResultForm({
                                studentLabel: row.studentLabel,
                                classLevel: row.classLevel,
                                board: row.board,
                                marks: row.marks,
                                year: row.year,
                                recognition: row.recognition,
                                sortOrder: row.sortOrder,
                              });
                            }}
                            aria-label={`Edit ${row.studentLabel}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'boardResult',
                                id: row.id,
                                label: row.studentLabel,
                              })
                            }
                            aria-label={`Delete ${row.studentLabel}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'entrySpotlights' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveSpotlight}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingSpotlightId
                          ? 'Edit Entry Spotlight'
                          : 'Add Entry Spotlight'}
                      </h3>
                      {editingSpotlightId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSpotlightId(null);
                            setSpotlightForm(EMPTY_SPOTLIGHT_FORM);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={spotlightForm.pathwayBadge}
                        onChange={(e) =>
                          setSpotlightForm((p) => ({
                            ...p,
                            pathwayBadge: e.target.value,
                          }))
                        }
                        placeholder="Pathway 01 · Medical"
                        aria-label="Spotlight pathway badge"
                        className="col-span-2 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <select
                        value={spotlightForm.examTag}
                        onChange={(e) =>
                          setSpotlightForm((p) => ({
                            ...p,
                            examTag: e.target.value,
                          }))
                        }
                        aria-label="Exam tag"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="MDCAT">MDCAT</option>
                        <option value="ECAT">ECAT</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={spotlightForm.kicker}
                      onChange={(e) =>
                        setSpotlightForm((p) => ({ ...p, kicker: e.target.value }))
                      }
                      placeholder="Kicker (e.g., Curiosity · Care · Commitment)"
                      aria-label="Spotlight kicker"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      required
                      value={spotlightForm.headline}
                      onChange={(e) =>
                        setSpotlightForm((p) => ({
                          ...p,
                          headline: e.target.value,
                        }))
                      }
                      placeholder="Headline (e.g., Future medical professionals.) *"
                      aria-label="Spotlight headline"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      required
                      value={spotlightForm.description}
                      onChange={(e) =>
                        setSpotlightForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Entry-test spotlight milestones & description *"
                      aria-label="Spotlight description"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={spotlightForm.footerLabel}
                        onChange={(e) =>
                          setSpotlightForm((p) => ({
                            ...p,
                            footerLabel: e.target.value,
                          }))
                        }
                        placeholder="Footer label"
                        aria-label="Spotlight footer label"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={spotlightForm.ctaLabel}
                        onChange={(e) =>
                          setSpotlightForm((p) => ({
                            ...p,
                            ctaLabel: e.target.value,
                          }))
                        }
                        placeholder="CTA link text"
                        aria-label="Spotlight CTA label"
                        className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingSpotlightId
                          ? 'Update Spotlight'
                          : 'Add Spotlight'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {entrySpotlights.map((spot) => (
                      <div
                        key={spot.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-[#0B4F9F] dark:text-amber-400">
                            {spot.examTag} · {spot.pathwayBadge}
                          </p>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {spot.headline}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {spot.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSpotlightId(spot.id);
                              setSpotlightForm({
                                pathwayBadge: spot.pathwayBadge,
                                examTag: spot.examTag,
                                kicker: spot.kicker,
                                headline: spot.headline,
                                description: spot.description,
                                footerLabel: spot.footerLabel,
                                ctaLabel: spot.ctaLabel,
                                sortOrder: spot.sortOrder,
                              });
                            }}
                            aria-label={`Edit ${spot.headline}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'entrySpotlight',
                                id: spot.id,
                                label: spot.headline,
                              })
                            }
                            aria-label={`Delete ${spot.headline}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'testimonials' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveTestimonial}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingTestimonialId ? 'Edit Student Story' : 'Add Student Story'}
                      </h3>
                      {editingTestimonialId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTestimonialId(null);
                            setTestimonialForm(EMPTY_TESTIMONIAL);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={testimonialForm.headline}
                      onChange={(e) =>
                        setTestimonialForm((p) => ({ ...p, headline: e.target.value }))
                      }
                      placeholder="Headline *"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <input
                      type="text"
                      required
                      value={testimonialForm.attributionLabel}
                      onChange={(e) =>
                        setTestimonialForm((p) => ({
                          ...p,
                          attributionLabel: e.target.value,
                        }))
                      }
                      placeholder="Attribution (e.g., F.Sc Student · ISA) *"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      required
                      value={testimonialForm.quote}
                      onChange={(e) =>
                        setTestimonialForm((p) => ({ ...p, quote: e.target.value }))
                      }
                      placeholder="Student quote *"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={2}
                      value={testimonialForm.summary || ''}
                      onChange={(e) =>
                        setTestimonialForm((p) => ({ ...p, summary: e.target.value }))
                      }
                      placeholder="Story summary (optional)"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <ImageUploadPicker
                      id="story-photo-upload"
                      label="Student Story Photo (Optional)"
                      value={testimonialForm.imageUrl || ''}
                      folder="stories"
                      shape="circle"
                      buttonLabel={
                        testimonialForm.imageUrl
                          ? 'Change Story Photo'
                          : 'Upload Story Photo'
                      }
                      onChange={(url) =>
                        setTestimonialForm((p) => ({ ...p, imageUrl: url }))
                      }
                      onUploaded={() =>
                        showSuccess('Story photo resized and ready.')
                      }
                      onError={showError}
                    />
                    <div className="flex items-center gap-2">
                      <input
                        id="story-featured-home"
                        type="checkbox"
                        checked={Boolean(testimonialForm.featuredOnHome)}
                        onChange={(e) =>
                          setTestimonialForm((p) => ({
                            ...p,
                            featuredOnHome: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#081B4B] cursor-pointer"
                      />
                      <label
                        htmlFor="story-featured-home"
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Display on Homepage Voices section
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingTestimonialId
                          ? 'Update Story'
                          : 'Add Story'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {testimonials.map((t) => (
                      <div
                        key={t.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {t.headline}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            “{t.quote}”
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {t.attributionLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTestimonialId(t.id);
                              setTestimonialForm({
                                headline: t.headline,
                                quote: t.quote,
                                attributionLabel: t.attributionLabel,
                                summary: t.summary || '',
                                avatarInitial: t.avatarInitial || 'S',
                                imageUrl: t.imageUrl || '',
                                featuredOnHome: Boolean(t.featuredOnHome),
                                contextLabel: t.contextLabel || '',
                                sortOrder: t.sortOrder,
                              });
                            }}
                            aria-label={`Edit ${t.headline}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'testimonial',
                                id: t.id,
                                label: t.headline,
                              })
                            }
                            aria-label={`Delete ${t.headline}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {contentSubTab === 'faqs' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveFaq}
                    className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {editingFaqId ? 'Edit Admission FAQ' : 'Add Admission FAQ'}
                      </h3>
                      {editingFaqId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFaqId(null);
                            setFaqForm(EMPTY_FAQ);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      value={faqForm.question}
                      onChange={(e) =>
                        setFaqForm((p) => ({ ...p, question: e.target.value }))
                      }
                      placeholder="Question *"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={4}
                      required
                      value={faqForm.answer}
                      onChange={(e) =>
                        setFaqForm((p) => ({ ...p, answer: e.target.value }))
                      }
                      placeholder="Answer *"
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={contentBusy}
                      className="w-full min-h-[40px] rounded-xl bg-[#081B4B] text-amber-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {contentBusy
                        ? 'Saving...'
                        : editingFaqId
                          ? 'Update FAQ'
                          : 'Add FAQ'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    {faqs.map((faq) => (
                      <div
                        key={faq.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {faq.question}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {faq.answer}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFaqId(faq.id);
                              setFaqForm({
                                question: faq.question,
                                answer: faq.answer,
                                sortOrder: faq.sortOrder,
                              });
                            }}
                            aria-label={`Edit ${faq.question}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                kind: 'faq',
                                id: faq.id,
                                label: faq.question,
                              })
                            }
                            aria-label={`Delete ${faq.question}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
            >
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Academy Branding, Hero Stats, Campus Contact &amp; Map Settings
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Updates reflect immediately across the 5-page header, footer, WhatsApp admission handoff, and Campus Map.
                </p>
              </div>

              <ImageUploadPicker
                id="settings-logo-upload"
                label="Academy Crest / Logo (Optional Custom Override)"
                value={settingsForm.logoUrl || ''}
                folder="branding"
                shape="circle"
                helperText="Upload a square PNG, WEBP, or JPG emblem. Leave empty to keep the official built-in ISA crest across all pages."
                buttonLabel={
                  settingsForm.logoUrl
                    ? 'Change Academy Logo'
                    : 'Upload Custom Logo'
                }
                onChange={(url) =>
                  setSettingsForm((p) => ({ ...p, logoUrl: url }))
                }
                onUploaded={() =>
                  showSuccess('Custom academy logo resized and ready to save.')
                }
                onError={showError}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="settings-academy-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Academy Name
                  </label>
                  <input
                    id="settings-academy-name"
                    type="text"
                    maxLength={100}
                    value={settingsForm.academyName || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, academyName: e.target.value }))
                    }
                    placeholder="Iqbal Science Academy"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-tagline"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Institutional Tagline
                  </label>
                  <input
                    id="settings-tagline"
                    type="text"
                    maxLength={80}
                    value={settingsForm.tagline || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, tagline: e.target.value }))
                    }
                    placeholder="Knowledge is Power"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Admissions Email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    maxLength={120}
                    value={settingsForm.admissionsEmail || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        admissionsEmail: e.target.value,
                      }))
                    }
                    placeholder="admissions@iqbalacademy.pk"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Publish Verified Hero Statistics on Homepage
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Only checked when custom homepage hero metric tiles should override defaults.
                    </p>
                  </div>
                  <input
                    id="settings-hero-stats-approved"
                    type="checkbox"
                    checked={Boolean(settingsForm.heroStatsApproved)}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        heroStatsApproved: e.target.checked,
                      }))
                    }
                    className="w-5 h-5 accent-[#081B4B] cursor-pointer"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(settingsForm.heroStats ?? DEFAULT_HERO_STATS_SLOTS).map((stat, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={stat.value}
                        onChange={(e) =>
                          setSettingsForm((p) => {
                            const next = [
                              ...(p.heroStats ?? DEFAULT_HERO_STATS_SLOTS),
                            ];
                            next[idx] = { ...next[idx], value: e.target.value };
                            return { ...p, heroStats: next };
                          })
                        }
                        placeholder="Value"
                        className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        maxLength={60}
                        value={stat.label}
                        onChange={(e) =>
                          setSettingsForm((p) => {
                            const next = [
                              ...(p.heroStats ?? DEFAULT_HERO_STATS_SLOTS),
                            ];
                            next[idx] = { ...next[idx], label: e.target.value };
                            return { ...p, heroStats: next };
                          })
                        }
                        placeholder="Stat label"
                        className="col-span-2 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-phone"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Public Contact Phone Number
                  </label>
                  <input
                    id="settings-phone"
                    type="text"
                    maxLength={40}
                    value={settingsForm.phoneNumber || ''}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        phoneNumber: e.target.value,
                      }))
                    }
                    placeholder="+92 300 6984120"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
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
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#081B4B] to-[#0B4F9F] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-amber-300" aria-hidden="true" />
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
                  {user.isMasterDev
                    ? 'Note: Authorizing additional Firebase UIDs in Firestore requires a live Google Admin sign-in.'
                    : 'Ask a teacher to sign into the Teacher Portal and share their Firebase UID to grant publishing permissions.'}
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
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#081B4B] hover:bg-[#0D2563] text-amber-300 text-sm font-semibold cursor-pointer disabled:opacity-50"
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
        title={`Delete ${
          confirmTarget?.kind === 'teacher'
            ? 'Faculty Access'
            : confirmTarget?.kind === 'achiever'
              ? 'Achiever Card'
              : confirmTarget?.kind === 'publicFaculty'
                ? 'Faculty Profile'
                : confirmTarget?.kind === 'program'
                  ? 'Academic Program'
                  : confirmTarget?.kind === 'campusGallery'
                    ? 'Campus Photo'
                    : confirmTarget?.kind === 'facility'
                      ? 'Campus Facility'
                      : confirmTarget?.kind === 'boardResult'
                        ? 'Board Result'
                        : confirmTarget?.kind === 'entrySpotlight'
                          ? 'Entry Spotlight'
                          : confirmTarget?.kind === 'testimonial'
                            ? 'Student Story'
                            : confirmTarget?.kind === 'faq'
                              ? 'Admission FAQ'
                              : 'Study Note'
        }?`}
        description={`Are you sure you want to permanently remove "${confirmTarget?.label}"? This immediately updates the public portal.`}
        confirmLabel="Confirm Delete"
        busy={deleteBusy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
