import { subscribeMergedAcademyBundle } from '../lib/academyService';
import type {
  AcademicProgram,
  AcademySettings,
  StudentTestimonial,
} from '../types/academy';
import { mountTeacherPortal, updatePortalBundle } from './portalMount';
import {
  applySharedBranding,
  escapeHtml,
  initSharedShell,
  refreshLucideIcons,
  refreshReveals,
} from './sharedShell';

function renderHeroStats(settings: AcademySettings): void {
  if (!settings.heroStatsApproved || !settings.heroStats?.length) return;
  const statsContainer = document.querySelector<HTMLElement>('.hero-stats');
  if (!statsContainer) return;

  statsContainer.innerHTML = settings.heroStats
    .slice(0, 4)
    .map(
      (stat) =>
        `<div class="hero-stat"><b>${escapeHtml(stat.value)}</b><span>${escapeHtml(
          stat.label,
        ).replaceAll('\n', '<br>')}</span></div>`,
    )
    .join('');
}

function renderHomePrograms(programs: AcademicProgram[]): void {
  const grid = document.querySelector<HTMLElement>('#programs .program-grid');
  if (!grid || programs.length === 0) return;

  grid.innerHTML = programs
    .map((prog, idx) => {
      const delayClass = idx > 0 ? ` reveal-delay-${Math.min(3, idx)}` : '';
      const shortIndex = prog.indexLabel
        ? prog.indexLabel.split('·')[0].trim().toUpperCase()
        : `PATHWAY ${String(idx + 1).padStart(2, '0')}`;
      const choice = prog.programChoice || prog.title;
      return `
        <article class="program-card reveal${delayClass} is-visible" style="--card-image:url('${escapeHtml(
          prog.imageUrl,
        )}')">
          <div class="program-card-inner">
            <div class="program-index"><span>${escapeHtml(
              shortIndex,
            )}</span><span><i data-lucide="arrow-up-right"></i></span></div>
            <h3>${escapeHtml(prog.title)}</h3>
            <p>${escapeHtml(prog.description)}</p>
            <a class="program-link" href="admissions.html?program=${encodeURIComponent(
              choice,
            )}">${escapeHtml(
              prog.ctaLabel || 'Explore pathway',
            )} <i data-lucide="arrow-right"></i></a>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderHomeVoices(testimonials: StudentTestimonial[]): void {
  const featuredList = testimonials.filter((t) => t.featuredOnHome !== false);
  const source = featuredList.length > 0 ? featuredList : testimonials;
  if (source.length === 0) return;

  const grid = document.querySelector<HTMLElement>('.voices-grid');
  if (!grid) return;

  const lead = source[0];
  const secondary = source.slice(1, 3);
  const avatarInitial = escapeHtml(
    (lead.avatarInitial || lead.headline || 'S').trim().charAt(0).toUpperCase(),
  );
  const avatarContent = lead.imageUrl?.trim()
    ? `<img src="${escapeHtml(lead.imageUrl)}" alt="${escapeHtml(
        lead.headline,
      )}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : avatarInitial;

  const asideHtml = secondary
    .map(
      (item, idx) => `
      <article class="voice-small reveal reveal-delay-${idx + 1} is-visible">
        <div class="stars">✦ ✦ ✦ ✦ ✦</div>
        <p>“${escapeHtml(item.quote)}”</p>
        <strong>${escapeHtml(item.headline)}</strong>
        <span>${escapeHtml(item.attributionLabel)}</span>
      </article>`,
    )
    .join('');

  grid.innerHTML = `
    <article class="voice-feature reveal is-visible">
      <div class="quote-mark">“</div>
      <blockquote>${escapeHtml(lead.quote)}</blockquote>
      <div class="voice-attribution">
        <div class="voice-avatar">${avatarContent}</div>
        <div><strong>${escapeHtml(lead.headline)}</strong><span>${escapeHtml(
          lead.attributionLabel,
        )}</span></div>
      </div>
    </article>
    <div class="voice-aside">${asideHtml}</div>
  `;
}

function bootstrapHomePage(): void {
  initSharedShell();
  mountTeacherPortal();

  subscribeMergedAcademyBundle((bundle) => {
    updatePortalBundle(bundle);
    applySharedBranding(bundle.settings);
    renderHeroStats(bundle.settings);
    renderHomePrograms(bundle.programs);
    renderHomeVoices(bundle.testimonials);
    refreshReveals();
    refreshLucideIcons();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapHomePage, {
    once: true,
  });
} else {
  bootstrapHomePage();
}
