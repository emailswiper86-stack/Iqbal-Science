import { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import './portalStyles.css';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TeacherAuthModal } from '../components/TeacherAuthModal';
import { TeacherDashboard } from '../components/TeacherDashboard';
import { DEFAULT_SETTINGS } from '../data/seedData';
import {
  checkTeacherAuthorization,
  type MergedAcademyBundle,
} from '../lib/academyService';
import { auth } from '../lib/firebase';
import {
  getMasterDevSession,
  setMasterDevSession,
  subscribeLocalStore,
  type MasterDevSession,
} from '../lib/localFallbackStore';
import type { TeacherSessionUser } from '../types/academy';

const INITIAL_BUNDLE: MergedAcademyBundle = {
  notes: [],
  notesFromCloud: false,
  achievers: [],
  achieversFromCloud: false,
  settings: DEFAULT_SETTINGS,
  settingsFromCloud: false,
  programs: [],
  faculty: [],
  campusGallery: [],
  facilities: [],
  boardResults: [],
  entrySpotlights: [],
  testimonials: [],
  faqs: [],
};

let currentBundle: MergedAcademyBundle = INITIAL_BUNDLE;
const bundleListeners = new Set<(bundle: MergedAcademyBundle) => void>();

export function updatePortalBundle(bundle: MergedAcademyBundle): void {
  currentBundle = bundle;
  for (const listener of bundleListeners) {
    listener(bundle);
  }
}

export function openTeacherPortalModal(): void {
  window.dispatchEvent(new CustomEvent('isa:open-teacher-portal'));
}

function TeacherPortalController() {
  const [bundle, setBundle] = useState<MergedAcademyBundle>(currentBundle);
  const [portalOpen, setPortalOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isAuthorizedTeacher, setIsAuthorizedTeacher] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [masterSession, setMasterSessionState] =
    useState<MasterDevSession | null>(() => getMasterDevSession());

  useEffect(() => {
    setBundle(currentBundle);
    const onBundle = (next: MergedAcademyBundle) => setBundle(next);
    bundleListeners.add(onBundle);
    return () => {
      bundleListeners.delete(onBundle);
    };
  }, []);

  useEffect(() => {
    const onOpen = () => setPortalOpen(true);
    window.addEventListener('isa:open-teacher-portal', onOpen);
    return () => {
      window.removeEventListener('isa:open-teacher-portal', onOpen);
    };
  }, []);

  useEffect(() => {
    setMasterSessionState(getMasterDevSession());
    return subscribeLocalStore(() => {
      setMasterSessionState(getMasterDevSession());
    });
  }, []);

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

  const handleSignOut = useCallback(async () => {
    setMasterDevSession(null);
    setMasterSessionState(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  if (portalOpen && effectiveTeacherUser) {
    return (
      <TeacherDashboard
        open={portalOpen}
        user={effectiveTeacherUser}
        isAdmin={effectiveIsAdmin}
        notes={bundle.notes}
        notesFromCloud={bundle.notesFromCloud}
        achievers={bundle.achievers}
        achieversFromCloud={bundle.achieversFromCloud}
        settings={bundle.settings}
        settingsFromCloud={bundle.settingsFromCloud}
        programs={bundle.programs}
        faculty={bundle.faculty}
        campusGallery={bundle.campusGallery}
        facilities={bundle.facilities}
        boardResults={bundle.boardResults}
        entrySpotlights={bundle.entrySpotlights}
        testimonials={bundle.testimonials}
        faqs={bundle.faqs}
        onSignOut={handleSignOut}
        onClose={() => setPortalOpen(false)}
      />
    );
  }

  return (
    <TeacherAuthModal
      open={portalOpen}
      user={user}
      authChecking={authChecking}
      isAuthorized={Boolean(effectiveTeacherUser)}
      onMasterLogin={() => setMasterSessionState(getMasterDevSession())}
      onSignOut={handleSignOut}
      onClose={() => setPortalOpen(false)}
    />
  );
}

let mountedRoot: Root | null = null;

export function mountTeacherPortal(): void {
  const container = document.getElementById('isaTeacherPortalRoot');
  if (!container || mountedRoot) return;
  mountedRoot = createRoot(container);
  mountedRoot.render(
    <ErrorBoundary>
      <TeacherPortalController />
    </ErrorBoundary>,
  );
}
