import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AnnouncementBar } from './components/AnnouncementBar';
import { CampusMapSection } from './components/CampusMapSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { NoteReaderModal } from './components/NoteReaderModal';
import { NotesCatalogSection } from './components/NotesCatalogSection';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TopAchieversSection } from './components/TopAchieversSection';
import { WhyAcademySection } from './components/WhyAcademySection';
import { DEFAULT_SETTINGS, SEED_ACHIEVERS, SEED_NOTES } from './data/seedData';
import {
  checkTeacherAuthorization,
  subscribeAcademySettings,
  subscribeAchievers,
  subscribeNotes,
} from './lib/academyService';
import { auth } from './lib/firebase';
import {
  getMasterDevSession,
  loadLocalState,
  setMasterDevSession,
  subscribeLocalStore,
  type LocalAcademyState,
  type MasterDevSession,
} from './lib/localFallbackStore';
import {
  SUBJECTS,
  type AcademySettings,
  type Grade,
  type StudyNote,
  type Subject,
  type TeacherSessionUser,
  type ThemeMode,
  type TopAchiever,
} from './types/academy';
import {
  extractNoteIdFromSearch,
  filterNotes,
  sortNotesByNewest,
} from './utils/notesLogic';

const THEME_STORAGE_KEY = 'iqbal_academy_theme_v1';

const EMPTY_OVERLAY: LocalAcademyState = {
  notes: [],
  deletedNoteIds: [],
  achievers: [],
  deletedAchieverIds: [],
  settings: null,
};

export default function App() {
  // Theme state synced to html.dark
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Public Firestore real-time data with instant seed fallback when empty
  const [cloudNotes, setCloudNotes] = useState<StudyNote[]>([]);
  const [notesFromCloud, setNotesFromCloud] = useState(false);
  const [notesLoading, setNotesLoading] = useState(true);

  const [cloudAchievers, setCloudAchievers] = useState<TopAchiever[]>([]);
  const [achieversFromCloud, setAchieversFromCloud] = useState(false);

  const [cloudSettings, setCloudSettings] =
    useState<AcademySettings>(DEFAULT_SETTINGS);
  const [settingsFromCloud, setSettingsFromCloud] = useState(false);

  // Local fallback overlay (for Master Dev session & offline/large-file persistence)
  const [localOverlay, setLocalOverlay] =
    useState<LocalAcademyState>(EMPTY_OVERLAY);
  const [masterSession, setMasterSessionState] =
    useState<MasterDevSession | null>(() => getMasterDevSession());

  const refreshLocalState = useCallback(async () => {
    setMasterSessionState(getMasterDevSession());
    const loaded = await loadLocalState();
    setLocalOverlay(loaded);
  }, []);

  useEffect(() => {
    void refreshLocalState();
    return subscribeLocalStore(() => {
      void refreshLocalState();
    });
  }, [refreshLocalState]);

  // Filter & UI state
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<'All' | Subject>('All');
  const [selectedGrade, setSelectedGrade] = useState<'All' | Grade>('All');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(() =>
    extractNoteIdFromSearch(window.location.search),
  );

  // Teacher Auth & Portal state
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthorizedTeacher, setIsAuthorizedTeacher] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);

  // Subscribe to public Firestore collections
  useEffect(() => {
    const unsubNotes = subscribeNotes(
      (list, fromCloud) => {
        setCloudNotes(list);
        setNotesFromCloud(fromCloud);
        setNotesLoading(false);
      },
      () => {
        setNotesLoading(false);
      },
    );

    const unsubAchievers = subscribeAchievers(
      (list, fromCloud) => {
        setCloudAchievers(list);
        setAchieversFromCloud(fromCloud);
      },
      () => {},
    );

    const unsubSettings = subscribeAcademySettings(
      (nextSettings, fromCloud) => {
        setCloudSettings(nextSettings);
        setSettingsFromCloud(fromCloud);
      },
      () => {},
    );

    return () => {
      unsubNotes();
      unsubAchievers();
      unsubSettings();
    };
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAuthorizedTeacher(false);
        setIsAdmin(false);
        setAuthChecking(false);
        return;
      }
      setAuthChecking(true);
      try {
        const result = await checkTeacherAuthorization(nextUser);
        setIsAuthorizedTeacher(result.isAuthorized);
        setIsAdmin(result.isAdmin);
      } catch {
        setIsAuthorizedTeacher(false);
        setIsAdmin(false);
      } finally {
        setAuthChecking(false);
      }
    });
    return unsubAuth;
  }, []);

  // Merge cloud/seed data with local fallback overlay
  const displayedNotes = useMemo(() => {
    const base = notesFromCloud ? cloudNotes : SEED_NOTES;
    const deletedSet = new Set(localOverlay.deletedNoteIds);
    const mergedMap = new Map<string, StudyNote>();
    for (const n of base) {
      if (!deletedSet.has(n.id)) mergedMap.set(n.id, n);
    }
    for (const ln of localOverlay.notes) {
      if (!deletedSet.has(ln.id)) mergedMap.set(ln.id, ln);
    }
    return sortNotesByNewest(Array.from(mergedMap.values()));
  }, [notesFromCloud, cloudNotes, localOverlay]);

  const filteredNotes = useMemo(
    () =>
      filterNotes(displayedNotes, {
        query: searchQuery,
        subject: selectedSubject,
        grade: selectedGrade,
      }),
    [displayedNotes, searchQuery, selectedSubject, selectedGrade],
  );

  const displayedAchievers = useMemo(() => {
    const base = achieversFromCloud ? cloudAchievers : SEED_ACHIEVERS;
    const deletedSet = new Set(localOverlay.deletedAchieverIds);
    const mergedMap = new Map<string, TopAchiever>();
    for (const a of base) {
      if (!deletedSet.has(a.id)) mergedMap.set(a.id, a);
    }
    for (const la of localOverlay.achievers) {
      if (!deletedSet.has(la.id)) mergedMap.set(la.id, la);
    }
    return Array.from(mergedMap.values()).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
  }, [achieversFromCloud, cloudAchievers, localOverlay]);

  const settings = useMemo(
    () => localOverlay.settings ?? cloudSettings,
    [localOverlay.settings, cloudSettings],
  );

  const activeNote = useMemo(
    () => displayedNotes.find((n) => n.id === activeNoteId) ?? null,
    [displayedNotes, activeNoteId],
  );

  const latestUpdatedMs = useMemo(() => {
    if (displayedNotes.length === 0) return Date.now();
    return Math.max(...displayedNotes.map((n) => n.updatedAtMs || n.createdAtMs));
  }, [displayedNotes]);

  const effectiveTeacherUser: TeacherSessionUser | null = useMemo(() => {
    if (user && isAuthorizedTeacher) {
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        isMasterDev: false,
      };
    }
    if (masterSession) {
      return {
        uid: masterSession.uid,
        email: masterSession.email,
        displayName: masterSession.displayName,
        isMasterDev: true,
      };
    }
    return null;
  }, [user, isAuthorizedTeacher, masterSession]);

  const effectiveIsAdmin = Boolean(
    (user && isAuthorizedTeacher && isAdmin) || masterSession?.isAdmin,
  );

  const handleSignOut = async () => {
    setMasterDevSession(null);
    setMasterSessionState(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  };

  const handleOpenNote = (note: StudyNote) => {
    setActiveNoteId(note.id);
    const url = new URL(window.location.href);
    url.searchParams.set('note', note.id);
    window.history.replaceState({}, '', url.toString());
  };

  const handleCloseNote = () => {
    setActiveNoteId(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('note')) {
      url.searchParams.delete('note');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('notes-catalog');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <AnnouncementBar
        text={settings.announcementText}
        active={settings.announcementActive}
        dismissed={announcementDismissed}
        onDismiss={() => setAnnouncementDismissed(true)}
      />

      <Navbar
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onOpenTeacherPortal={() => setPortalOpen(true)}
        isTeacherSignedIn={Boolean(effectiveTeacherUser)}
      />

      <main className="flex-1">
        <HeroSection
          totalNotes={displayedNotes.length}
          subjectsCount={SUBJECTS.length}
          latestUpdatedMs={latestUpdatedMs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onBrowseNotes={scrollToCatalog}
        />

        <WhyAcademySection />

        <NotesCatalogSection
          notes={filteredNotes}
          loading={notesLoading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedSubject={selectedSubject}
          onSelectSubject={setSelectedSubject}
          selectedGrade={selectedGrade}
          onSelectGrade={setSelectedGrade}
          onOpenNote={handleOpenNote}
        />

        <TopAchieversSection achievers={displayedAchievers} />

        <CampusMapSection settings={settings} />
      </main>

      <Footer
        campusAddress={settings.campusAddress}
        onOpenTeacherPortal={() => setPortalOpen(true)}
      />

      <NoteReaderModal
        note={activeNote}
        whatsappNumber={settings.whatsappNumber}
        onClose={handleCloseNote}
      />

      {portalOpen && effectiveTeacherUser ? (
        <TeacherDashboard
          open={portalOpen}
          user={effectiveTeacherUser}
          isAdmin={effectiveIsAdmin}
          notes={displayedNotes}
          notesFromCloud={notesFromCloud}
          achievers={displayedAchievers}
          achieversFromCloud={achieversFromCloud}
          settings={settings}
          settingsFromCloud={settingsFromCloud}
          onSignOut={handleSignOut}
          onClose={() => setPortalOpen(false)}
        />
      ) : (
        <TeacherAuthModal
          open={portalOpen}
          user={user}
          authChecking={authChecking}
          isAuthorized={Boolean(effectiveTeacherUser)}
          onMasterLogin={() => setMasterSessionState(getMasterDevSession())}
          onSignOut={handleSignOut}
          onClose={() => setPortalOpen(false)}
        />
      )}
    </div>
  );
}
