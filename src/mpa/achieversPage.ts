import { subscribeMergedAcademyBundle } from '../lib/academyService';
import type {
  BoardResultEntry,
  EntrySpotlight,
  StudentTestimonial,
  TopAchiever,
} from '../types/academy';
import {
  deriveAchieverCategories,
  filterAchieverWallCards,
  filterBoardResults,
} from '../utils/mpaFilters';
import { mountTeacherPortal, updatePortalBundle } from './portalMount';
import {
  applySharedBranding,
  escapeHtml,
  initSharedShell,
  refreshLucideIcons,
  refreshReveals,
} from './sharedShell';

const FALLBACK_PORTRAIT =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85';

function getAchieverSealIcon(
  program: string,
  achievement: string,
  index: number,
): string {
  if (program === 'mdcat') return 'stethoscope';
  if (program === 'ecat') return index % 2 === 0 ? 'compass' : 'zap';
  if (achievement === 'position') return index === 0 ? 'trophy' : 'crown';
  if (achievement === 'progress') return 'star';
  return index % 2 === 0 ? 'medal' : 'book-marked';
}

function formatProgramLabel(program: string): string {
  switch (program) {
    case 'matric':
      return 'Matriculation';
    case 'intermediate':
      return 'Intermediate';
    case 'mdcat':
      return 'MDCAT';
    case 'ecat':
      return 'ECAT';
    default:
      return 'Academic';
  }
}

function renderHonorRoll(achievers: TopAchiever[]): void {
  const layout = document.querySelector<HTMLElement>('#honor-roll .honor-layout');
  if (!layout || achievers.length === 0) return;

  const featured =
    achievers.find((a) => a.isFeatured) || achievers[0];
  const featuredMeta = deriveAchieverCategories(featured);
  const stackItems = achievers
    .filter((a) => a.id !== featured.id)
    .slice(0, 3);

  const stackHtml = stackItems
    .map((item, idx) => {
      const meta = deriveAchieverCategories(item);
      const delayClass = `delay-${Math.min(3, idx + 1)}`;
      return `
        <article class="honor-card reveal ${delayClass} visible">
          <div class="honor-card-image">
            <img src="${escapeHtml(
              item.photoUrl || FALLBACK_PORTRAIT,
            )}" alt="${escapeHtml(item.name)}">
          </div>
          <div class="honor-card-content">
            <span class="rank">0${idx + 1} · ${escapeHtml(
              item.badge || formatProgramLabel(meta.program),
            )}</span>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.subjectHighlight || item.score)}</p>
            <div class="tag-row">
              <span class="mini-tag">${escapeHtml(
                formatProgramLabel(meta.program),
              )}</span>
              <span class="mini-tag">${escapeHtml(
                item.score || item.session,
              )}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  layout.innerHTML = `
    <article class="featured-achiever reveal visible">
      <img src="${escapeHtml(
        featured.photoUrl || FALLBACK_PORTRAIT,
      )}" alt="${escapeHtml(featured.name)}">
      <div class="featured-topline">
        <span class="badge-gold"><i data-lucide="crown"></i> ${escapeHtml(
          featured.badge || 'Featured distinction',
        )}</span>
        <span class="demo-flag">${
          featured.isSeed ? 'Illustrative profile' : escapeHtml(featured.score)
        }</span>
      </div>
      <div class="featured-copy">
        <span class="section-kicker">${escapeHtml(featured.session)}</span>
        <h3>${escapeHtml(featured.name)}</h3>
        <p>${escapeHtml(featured.subjectHighlight)}</p>
        <div class="featured-meta">
          <span><i data-lucide="graduation-cap"></i> ${escapeHtml(
            formatProgramLabel(featuredMeta.program),
          )}</span>
          <span><i data-lucide="calendar-days"></i> ${escapeHtml(
            featured.academicYear || featuredMeta.year,
          )}</span>
          <span><i data-lucide="award"></i> ${escapeHtml(
            featured.score || 'Honor roll',
          )}</span>
        </div>
      </div>
    </article>
    <div class="feature-stack">${stackHtml}</div>
  `;
  refreshLucideIcons(layout);
}

function renderAchieverWall(
  achievers: TopAchiever[],
  activeProgram: string,
  achievementFilter: string,
): void {
  const grid = document.getElementById('achieverGrid');
  if (!grid) return;

  const filtered = filterAchieverWallCards(
    achievers,
    activeProgram,
    achievementFilter,
  );

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;padding:42px 24px;border:1px dashed rgba(14,36,58,.24);text-align:center;color:#536273;font-size:12px">
        No achiever profiles match the selected program and distinction filter.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((item, idx) => {
      const cats = deriveAchieverCategories(item);
      const delayClass = idx % 4 > 0 ? ` delay-${idx % 4}` : '';
      const iconName = getAchieverSealIcon(cats.program, cats.achievement, idx);
      return `
        <article class="achiever-card reveal${delayClass} visible" data-program="${
          cats.program
        }" data-achievement="${cats.achievement}" data-year="${escapeHtml(
          cats.year,
        )}">
          <div class="achiever-photo">
            <img src="${escapeHtml(
              item.photoUrl || FALLBACK_PORTRAIT,
            )}" alt="${escapeHtml(item.name)}">
            <span class="photo-index">ISA · ${String(idx + 1).padStart(
              3,
              '0',
            )}</span>
            <span class="achievement-seal"><i data-lucide="${iconName}"></i></span>
          </div>
          <div class="achiever-info">
            <span class="program-label">${escapeHtml(item.session)}</span>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.subjectHighlight)}</p>
            <div class="achiever-bottom">
              <span>${escapeHtml(item.badge || item.score)}</span>
              <i data-lucide="arrow-up-right"></i>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  refreshLucideIcons(grid);
}

function syncYearOptions(
  yearSelect: HTMLSelectElement | null,
  rows: BoardResultEntry[],
): void {
  if (!yearSelect) return;
  const previous = yearSelect.value || 'all';
  const years = Array.from(
    new Set(rows.map((r) => r.year).filter(Boolean)),
  ).sort((a, b) => b.localeCompare(a));

  yearSelect.innerHTML =
    '<option value="all">All sample years</option>' +
    years
      .map(
        (yr) =>
          `<option value="${escapeHtml(yr)}">${escapeHtml(yr)}</option>`,
      )
      .join('');

  if (previous === 'all' || years.includes(previous)) {
    yearSelect.value = previous;
  } else {
    yearSelect.value = 'all';
  }
}

function renderBoardResultsTable(
  rows: BoardResultEntry[],
  criteria: { query: string; classFilter: string; yearFilter: string },
): void {
  const tbody = document.getElementById('resultRows');
  const tableEmpty = document.getElementById('tableEmpty');
  if (!tbody || !tableEmpty) return;

  const filtered = filterBoardResults(rows, criteria);
  tbody.innerHTML = filtered
    .map(
      (row) => `
      <tr data-class="${escapeHtml(row.classLevel)}" data-year="${escapeHtml(
        row.year,
      )}">
        <td>${escapeHtml(row.studentLabel)}</td>
        <td>${escapeHtml(row.classLevel)}</td>
        <td>${escapeHtml(row.board)}</td>
        <td class="mark-value">${escapeHtml(row.marks)}</td>
        <td>${escapeHtml(row.year)}</td>
        <td><span class="result-type">${escapeHtml(
          row.recognition,
        )}</span></td>
      </tr>
    `,
    )
    .join('');

  tableEmpty.style.display = filtered.length === 0 ? 'block' : 'none';
}

function renderEntrySpotlights(spotlights: EntrySpotlight[]): void {
  const grid = document.querySelector<HTMLElement>('.entry-section .entry-grid');
  if (!grid || spotlights.length === 0) return;

  grid.innerHTML = spotlights
    .map((spot, idx) => {
      const variant = spot.examTag.toLowerCase().includes('ecat')
        ? 'ecat'
        : 'mdcat';
      const delayClass = idx > 0 ? ` delay-${Math.min(3, idx)}` : '';
      const words = spot.headline.trim().split(/\s+/).filter(Boolean);
      const headlineHtml =
        words.length > 1
          ? `${escapeHtml(words.slice(0, -1).join(' '))}<br><em>${escapeHtml(
              words[words.length - 1],
            )}</em>`
          : escapeHtml(spot.headline);
      return `
        <article class="entry-card ${variant} reveal${delayClass} visible">
          <div class="entry-number"><span>${escapeHtml(
            spot.pathwayBadge,
          )}</span><span>${escapeHtml(spot.examTag)}</span></div>
          <div>
            <span class="section-kicker">${escapeHtml(spot.kicker)}</span>
            <h3>${headlineHtml}</h3>
            <p>${escapeHtml(spot.description)}</p>
          </div>
          <div class="entry-footer">
            <span>${escapeHtml(spot.footerLabel)}</span>
            <a href="admissions.html?program=${encodeURIComponent(
              spot.examTag,
            )}">${escapeHtml(
              spot.ctaLabel || 'Explore preparation',
            )} <i data-lucide="arrow-up-right"></i></a>
          </div>
        </article>
      `;
    })
    .join('');

  refreshLucideIcons(grid);
}

function renderStoriesGrid(testimonials: StudentTestimonial[]): void {
  const grid = document.querySelector<HTMLElement>('.stories-grid');
  if (!grid || testimonials.length === 0) return;

  grid.innerHTML = testimonials
    .slice(0, 3)
    .map((story, idx) => {
      const delayClass = idx > 0 ? ` delay-${idx}` : '';
      return `
        <article class="story-card reveal${delayClass} visible">
          <span class="quote-mark">“</span>
          <blockquote>${escapeHtml(story.quote)}</blockquote>
          <p>${escapeHtml(story.summary || story.headline)}</p>
          <div class="story-author">
            <img src="${escapeHtml(
              story.imageUrl || FALLBACK_PORTRAIT,
            )}" alt="${escapeHtml(story.headline)}">
            <div>
              <strong>${escapeHtml(story.headline)}</strong>
              <span>${escapeHtml(
                story.contextLabel || story.attributionLabel,
              )}</span>
            </div>
          </div>
          <span class="story-demo">${escapeHtml(story.attributionLabel)}</span>
        </article>
      `;
    })
    .join('');
}

function bootstrapAchieversPage(): void {
  initSharedShell();
  mountTeacherPortal();

  let allAchievers: TopAchiever[] = [];
  let allResults: BoardResultEntry[] = [];
  let activeProgram = 'all';

  const programButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-program-filter]'),
  );
  const achievementFilter = document.getElementById(
    'achievementFilter',
  ) as HTMLSelectElement | null;
  const resultSearch = document.getElementById(
    'resultSearch',
  ) as HTMLInputElement | null;
  const classFilter = document.getElementById(
    'classFilter',
  ) as HTMLSelectElement | null;
  const resultYearFilter = document.getElementById(
    'resultYearFilter',
  ) as HTMLSelectElement | null;

  const updateAchieversView = () => {
    renderAchieverWall(
      allAchievers,
      activeProgram,
      achievementFilter?.value || 'all',
    );
  };

  const updateResultsView = () => {
    renderBoardResultsTable(allResults, {
      query: resultSearch?.value || '',
      classFilter: classFilter?.value || 'all',
      yearFilter: resultYearFilter?.value || 'all',
    });
  };

  programButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeProgram = btn.dataset.programFilter || 'all';
      programButtons.forEach((item) => {
        const selected = item === btn;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      updateAchieversView();
    });
  });

  achievementFilter?.addEventListener('change', updateAchieversView);
  resultSearch?.addEventListener('input', updateResultsView);
  classFilter?.addEventListener('change', updateResultsView);
  resultYearFilter?.addEventListener('change', updateResultsView);

  subscribeMergedAcademyBundle((bundle) => {
    updatePortalBundle(bundle);
    applySharedBranding(bundle.settings);
    allAchievers = bundle.achievers;
    allResults = bundle.boardResults;

    renderHonorRoll(allAchievers);
    updateAchieversView();
    syncYearOptions(resultYearFilter, allResults);
    updateResultsView();
    renderEntrySpotlights(bundle.entrySpotlights);
    renderStoriesGrid(bundle.testimonials);
    refreshReveals();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapAchieversPage, {
    once: true,
  });
} else {
  bootstrapAchieversPage();
}
