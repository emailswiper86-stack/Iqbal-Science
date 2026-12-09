import type { AcademySettings } from '../types/academy';
import { openTeacherPortalModal } from './portalMount';

interface LucideGlobal {
  createIcons: (opts?: { root?: ParentNode }) => void;
}

export function refreshLucideIcons(root?: ParentNode): void {
  const lucide = (window as unknown as { lucide?: LucideGlobal }).lucide;
  if (!lucide || typeof lucide.createIcons !== 'function') return;
  try {
    lucide.createIcons(root ? { root } : undefined);
  } catch {
    lucide.createIcons();
  }
}

export function openExternalSafeUrl(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

let revealObserver: IntersectionObserver | null = null;

export function refreshReveals(): void {
  const items = Array.from(
    document.querySelectorAll<HTMLElement>(
      '.reveal:not(.is-visible):not(.visible)',
    ),
  );
  if (items.length === 0) return;

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  if (prefersReduced || !('IntersectionObserver' in window)) {
    for (const item of items) {
      item.classList.add('is-visible', 'visible');
    }
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible', 'visible');
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
    );
  }

  for (const item of items) {
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      item.classList.add('is-visible', 'visible');
    } else {
      revealObserver.observe(item);
    }
  }
}

export function applySharedBranding(settings: AcademySettings): void {
  const academyName = settings.academyName?.trim() || 'Iqbal Science Academy';
  const tagline = settings.tagline?.trim() || 'Knowledge is Power';
  const campusAddress =
    settings.campusAddress?.trim() || 'Okara, Punjab, Pakistan';
  const admissionsEmail = settings.admissionsEmail?.trim() || '';
  const nextLogoSrc = settings.logoUrl?.trim() || 'logo.png';

  document
    .querySelectorAll<HTMLImageElement>(
      'img[src="logo.png"], img[data-isa-logo="true"]',
    )
    .forEach((img) => {
      img.dataset.isaLogo = 'true';
      if (img.getAttribute('src') !== nextLogoSrc) {
        img.src = nextLogoSrc;
      }
    });

  document.querySelectorAll<HTMLElement>('.brand-copy strong').forEach((el) => {
    el.textContent = academyName;
  });
  document.querySelectorAll<HTMLElement>('.brand-copy span').forEach((el) => {
    el.textContent = tagline;
  });
  document.querySelectorAll<HTMLElement>('.footer-brand strong').forEach((el) => {
    el.textContent = academyName;
  });
  document
    .querySelectorAll<HTMLElement>('.footer-brand span span')
    .forEach((el) => {
      el.textContent = tagline;
    });

  document
    .querySelectorAll<HTMLElement>('.site-footer .footer-contact-item')
    .forEach((el) => {
      const hasMapIcon = Boolean(el.querySelector('[data-lucide="map-pin"]'));
      if (hasMapIcon) {
        const span = el.querySelector<HTMLElement>('span');
        if (span) span.textContent = campusAddress;
      }
      const hasMailIcon = Boolean(el.querySelector('[data-lucide="mail"]'));
      if (hasMailIcon && admissionsEmail) {
        const span = el.querySelector<HTMLElement>('span');
        if (span) span.textContent = admissionsEmail;
      }
    });

  // Update footer address paragraph on faculty page if rendered without footer-contact-item class
  document.querySelectorAll<HTMLElement>('.site-footer .footer-col p').forEach((el) => {
    if (!el.classList.contains('footer-contact-item') && el.textContent?.includes('Pakistan')) {
      el.textContent = campusAddress;
    }
  });
}

let shellInitialized = false;

export function initSharedShell(): void {
  if (shellInitialized) return;
  shellInitialized = true;

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const header = document.querySelector<HTMLElement>('.site-header');
  const backTop = document.getElementById('backTop');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');

  const onScroll = () => {
    const y = window.scrollY || 0;
    header?.classList.toggle('scrolled', y > 24);
    backTop?.classList.toggle('visible', y > 500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (menuToggle && mobileMenu) {
    const setMenuOpen = (open: boolean) => {
      mobileMenu.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu',
      );
      menuToggle.innerHTML = open
        ? '<i data-lucide="x"></i>'
        : '<i data-lucide="menu"></i>';
      refreshLucideIcons(menuToggle);
    };

    menuToggle.addEventListener('click', () => {
      const nextOpen = !mobileMenu.classList.contains('open');
      setMenuOpen(nextOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const trigger = target?.closest('[data-teacher-portal-trigger]');
    if (trigger) {
      event.preventDefault();
      openTeacherPortalModal();
    }
  });

  refreshReveals();
  refreshLucideIcons();
}
