import { DEFAULT_SETTINGS, SEED_CAMPUS_GALLERY } from '../data/seedData';
import { subscribeMergedAcademyBundle } from '../lib/academyService';
import type {
  AcademySettings,
  CampusFacility,
  CampusGalleryItem,
  PublicFacultyMember,
} from '../types/academy';
import {
  filterFacultyMembers,
  isVerifiedExternalUrl,
} from '../utils/mpaFilters';
import { mountTeacherPortal, updatePortalBundle } from './portalMount';
import {
  applySharedBranding,
  escapeHtml,
  initSharedShell,
  openExternalSafeUrl,
  refreshLucideIcons,
  refreshReveals,
} from './sharedShell';

const FALLBACK_FACULTY_PHOTO =
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=85';

function bootstrapFacultyPage(): void {
  initSharedShell();
  mountTeacherPortal();

  let allFaculty: PublicFacultyMember[] = [];
  let allCampusGallery: CampusGalleryItem[] = [...SEED_CAMPUS_GALLERY];
  let activeSubject = 'all';
  let activeSettings: AcademySettings = DEFAULT_SETTINGS;
  let lastFocused: HTMLElement | null = null;
  let galleryIndex = 0;
  let toastTimer: number | undefined;

  const facultyGrid = document.getElementById('facultyGrid');
  const facultyEmpty = document.getElementById('facultyEmpty');
  const facultyCount = document.getElementById('facultyCount');
  const filterButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.filter-btn'),
  );
  const mapShell = document.getElementById('isaMapIntegration');
  const defaultMapHtml = mapShell?.innerHTML ?? '';

  const openOverlay = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    lastFocused = document.activeElement as HTMLElement | null;
    el.classList.add('open');
    document.body.classList.add('modal-open');
    const closeBtn = el.querySelector<HTMLElement>('.modal-close');
    closeBtn?.focus();
  };

  const closeOverlay = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open');
    if (!document.querySelector('.overlay.open')) {
      document.body.classList.remove('modal-open');
    }
    lastFocused?.focus?.();
  };

  const showToast = (message: string) => {
    const toast = document.getElementById('integrationToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
    }, 3600);
  };

  const renderFacultyGrid = () => {
    if (!facultyGrid || !facultyEmpty) return;
    const filtered = filterFacultyMembers(allFaculty, activeSubject);

    facultyGrid
      .querySelectorAll('.faculty-card')
      .forEach((card) => card.remove());

    filtered.forEach((member, idx) => {
      const card = document.createElement('article');
      card.className = 'faculty-card reveal visible';
      card.dataset.subject = member.subjectKey;
      card.dataset.profileId = member.id;
      card.innerHTML = `
        <div class="faculty-image">
          <img src="${escapeHtml(
            member.imageUrl || FALLBACK_FACULTY_PHOTO,
          )}" alt="${escapeHtml(member.name)}">
          <span class="demo-tag">${escapeHtml(
            member.tagLabel || 'Faculty profile',
          )}</span>
          <span class="faculty-number">${String(idx + 1).padStart(
            2,
            '0',
          )} / ${String(Math.max(filtered.length, 1)).padStart(2, '0')}</span>
        </div>
        <div class="faculty-info">
          <span class="faculty-subject">${escapeHtml(member.subject)}</span>
          <h3>${escapeHtml(member.name)}</h3>
          <div class="faculty-role">${escapeHtml(member.role)}</div>
          <div class="faculty-bottom">
            <span>${escapeHtml(member.departmentLabel)}</span>
            <button class="text-link profile-open" type="button" data-profile-id="${escapeHtml(
              member.id,
            )}">View profile <i data-lucide="arrow-up-right"></i></button>
          </div>
        </div>
      `;
      facultyGrid.insertBefore(card, facultyEmpty);
    });

    facultyEmpty.style.display = filtered.length === 0 ? 'block' : 'none';
    if (facultyCount) {
      const hasCustom = filtered.some((m) => m.tagLabel !== 'Demo profile');
      const noun = hasCustom ? 'faculty profile' : 'demonstration profile';
      facultyCount.textContent = `${String(filtered.length).padStart(
        2,
        '0',
      )} ${noun}${filtered.length === 1 ? '' : 's'}`;
    }
    refreshLucideIcons(facultyGrid);
  };

  const openProfileModal = (member: PublicFacultyMember) => {
    const img = document.getElementById(
      'profileImage',
    ) as HTMLImageElement | null;
    const sub = document.getElementById('profileSubject');
    const name = document.getElementById('profileName');
    const role = document.getElementById('profileRole');
    const bio = document.getElementById('profileBio');
    const qual = document.getElementById('profileQualification');
    const exp = document.getElementById('profileExperience');

    if (img) img.src = member.imageUrl || FALLBACK_FACULTY_PHOTO;
    if (sub) sub.textContent = member.subject;
    if (name) name.textContent = member.name;
    if (role) role.textContent = member.role;
    if (bio) bio.textContent = member.bio;
    if (qual) qual.textContent = member.qualification;
    if (exp) exp.textContent = member.experience;

    openOverlay('profileModal');
  };

  const renderCampusGallery = (items: CampusGalleryItem[]) => {
    const galleryEl = document.getElementById('campusGallery');
    if (!galleryEl || items.length === 0) return;
    galleryEl.innerHTML = items
      .map(
        (item, idx) => `
        <button class="campus-photo" type="button" data-gallery="${idx}" aria-label="View ${escapeHtml(
          item.title,
        )} photograph">
          <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(
            item.title,
          )}">
          <span><small>${escapeHtml(item.kicker)}</small>${escapeHtml(
            item.title,
          )}</span>
        </button>
      `,
      )
      .join('');
  };

  const renderFacilities = (items: CampusFacility[]) => {
    const listEl = document.querySelector<HTMLElement>('.facility-list');
    if (!listEl || items.length === 0) return;
    listEl.innerHTML = items
      .map((fac) => {
        const safeIcon = /^[a-z0-9-]+$/.test(fac.icon)
          ? fac.icon
          : 'presentation';
        return `
          <div class="facility-item">
            <div class="icon-wrap"><i data-lucide="${safeIcon}"></i></div>
            <h3>${escapeHtml(fac.title)}</h3>
            <p>${escapeHtml(fac.description)}</p>
          </div>
        `;
      })
      .join('');
    refreshLucideIcons(listEl);
  };

  const showGallery = (index: number) => {
    if (allCampusGallery.length === 0) return;
    galleryIndex =
      (index + allCampusGallery.length) % allCampusGallery.length;
    const item = allCampusGallery[galleryIndex];
    const img = document.getElementById(
      'galleryImage',
    ) as HTMLImageElement | null;
    const title = document.getElementById('galleryTitle');
    const count = document.getElementById('galleryCount');
    if (img) img.src = item.imageUrl;
    if (title) title.textContent = item.modalTitle || item.title;
    if (count) {
      count.textContent = `${String(galleryIndex + 1).padStart(
        2,
        '0',
      )} / ${String(allCampusGallery.length).padStart(
        2,
        '0',
      )} · Campus gallery`;
    }
  };

  const renderLocationAndMap = (settings: AcademySettings) => {
    const rows = document.querySelectorAll<HTMLElement>(
      '.location-details .location-row span',
    );
    if (rows[0]) {
      rows[0].textContent =
        settings.campusAddress || 'Okara, Punjab, Pakistan';
    }
    if (rows[1]) {
      rows[1].textContent =
        settings.phoneNumber ||
        settings.whatsappNumber ||
        'Official contact number to be added.';
    }
    if (rows[2]) {
      rows[2].textContent =
        settings.classTimings || 'Confirmed campus timings to be added.';
    }

    const visitFirstSpan = document.querySelector<HTMLElement>(
      '.visit-cards .visit-card span',
    );
    if (visitFirstSpan && settings.campusAddress) {
      visitFirstSpan.textContent = settings.campusAddress;
    }

    if (!mapShell) return;
    if (isVerifiedExternalUrl(settings.mapEmbedUrl)) {
      mapShell.setAttribute('data-location-status', 'verified-map');
      mapShell.innerHTML = `
        <iframe
          src="${escapeHtml(settings.mapEmbedUrl)}"
          title="Iqbal Science Academy Campus Map"
          style="position:absolute;inset:0;width:100%;height:100%;border:0"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
        ></iframe>
      `;
    } else {
      mapShell.setAttribute(
        'data-location-status',
        'awaiting-verified-address',
      );
      mapShell.innerHTML = defaultMapHtml;
    }
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSubject = btn.dataset.filter || 'all';
      filterButtons.forEach((item) => {
        const selected = item === btn;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      renderFacultyGrid();
    });
  });

  facultyGrid?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>('.profile-open');
    if (!btn) return;
    const id =
      btn.getAttribute('data-profile-id') ||
      btn.closest<HTMLElement>('.faculty-card')?.dataset.profileId;
    if (!id) return;
    const found = allFaculty.find((m) => m.id === id);
    if (found) openProfileModal(found);
  });

  document
    .querySelectorAll<HTMLElement>('[data-close]')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-close');
        if (targetId) closeOverlay(targetId);
      });
    });

  document.querySelectorAll<HTMLElement>('.overlay').forEach((overlayEl) => {
    overlayEl.addEventListener('click', (event) => {
      if (event.target === overlayEl) closeOverlay(overlayEl.id);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document
        .querySelectorAll<HTMLElement>('.overlay.open')
        .forEach((o) => closeOverlay(o.id));
    }
    const galleryModal = document.getElementById('galleryModal');
    if (galleryModal?.classList.contains('open')) {
      if (event.key === 'ArrowLeft') showGallery(galleryIndex - 1);
      if (event.key === 'ArrowRight') showGallery(galleryIndex + 1);
    }
  });

  const galleryEl = document.getElementById('campusGallery');
  galleryEl?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>('.campus-photo');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-gallery') || 0);
    showGallery(idx);
    openOverlay('galleryModal');
  });

  document
    .getElementById('galleryPrev')
    ?.addEventListener('click', () => showGallery(galleryIndex - 1));
  document
    .getElementById('galleryNext')
    ?.addEventListener('click', () => showGallery(galleryIndex + 1));

  let touchStartX = 0;
  const galleryImg = document.getElementById('galleryImage');
  galleryImg?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = (e as TouchEvent).changedTouches[0]?.screenX ?? 0;
    },
    { passive: true },
  );
  galleryImg?.addEventListener(
    'touchend',
    (e) => {
      const delta =
        ((e as TouchEvent).changedTouches[0]?.screenX ?? 0) - touchStartX;
      if (Math.abs(delta) > 45) {
        showGallery(galleryIndex + (delta < 0 ? 1 : -1));
      }
    },
    { passive: true },
  );

  document
    .querySelectorAll<HTMLButtonElement>('[data-integration]')
    .forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-integration');
        const targetUrl =
          mode === 'directions'
            ? activeSettings.mapsDirectionsUrl || activeSettings.mapEmbedUrl
            : activeSettings.mapsDirectionsUrl || activeSettings.mapEmbedUrl;

        if (isVerifiedExternalUrl(targetUrl)) {
          openExternalSafeUrl(targetUrl);
          return;
        }
        showToast(
          btn.dataset.toast ||
            'Map destination awaits ISA verified campus address.',
        );
      });
    });

  subscribeMergedAcademyBundle((bundle) => {
    updatePortalBundle(bundle);
    activeSettings = bundle.settings;
    applySharedBranding(bundle.settings);
    allFaculty = bundle.faculty;
    allCampusGallery =
      bundle.campusGallery.length > 0
        ? bundle.campusGallery
        : [...SEED_CAMPUS_GALLERY];
    renderFacultyGrid();
    renderCampusGallery(allCampusGallery);
    renderFacilities(bundle.facilities);
    renderLocationAndMap(bundle.settings);
    refreshReveals();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapFacultyPage, {
    once: true,
  });
} else {
  bootstrapFacultyPage();
}
