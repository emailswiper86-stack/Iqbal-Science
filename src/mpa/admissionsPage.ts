import { DEFAULT_SETTINGS } from '../data/seedData';
import { subscribeMergedAcademyBundle } from '../lib/academyService';
import type {
  AcademicProgram,
  AcademySettings,
  AdmissionFaq,
} from '../types/academy';
import {
  buildAdmissionWhatsappUrl,
  validateAdmissionInquiry,
  type AdmissionInquiryFields,
} from '../utils/admissionsWhatsapp';
import { mountTeacherPortal, updatePortalBundle } from './portalMount';
import {
  applySharedBranding,
  escapeHtml,
  initSharedShell,
  openExternalSafeUrl,
  refreshLucideIcons,
  refreshReveals,
} from './sharedShell';

const FIELD_MAP: Record<keyof AdmissionInquiryFields, string> = {
  studentName: 'studentName',
  guardianName: 'guardianName',
  contactNumber: 'contactNumber',
  emailAddress: 'emailAddress',
  currentQualification: 'currentQualification',
  currentClass: 'currentClass',
  desiredProgram: 'desiredProgram',
  subjectGroup: 'subjectGroup',
  previousResult: 'previousResult',
  admissionSession: 'admissionSession',
  inquiryTopic: 'inquiryTopic',
  additionalMessage: 'additionalMessage',
};

function selectProgramOption(desiredSelect: HTMLSelectElement | null, choice: string): void {
  if (!desiredSelect || !choice.trim()) return;
  const normalized = choice.trim().toLowerCase();
  const options = Array.from(desiredSelect.options);
  const exact = options.find(
    (opt) => (opt.textContent || opt.value).trim().toLowerCase() === normalized,
  );
  if (exact) {
    desiredSelect.value = exact.value || exact.textContent || '';
    return;
  }
  const partial = options.find((opt) => {
    const label = (opt.textContent || opt.value).trim().toLowerCase();
    return Boolean(label) && (normalized.includes(label) || label.includes(normalized));
  });
  if (partial) {
    desiredSelect.value = partial.value || partial.textContent || '';
  }
}

function bootstrapAdmissionsPage(): void {
  initSharedShell();
  mountTeacherPortal();

  let activeSettings: AcademySettings = DEFAULT_SETTINGS;
  const form = document.getElementById(
    'isaAdmissionInquiry',
  ) as HTMLFormElement | null;
  const desiredSelect = document.getElementById(
    'desiredProgram',
  ) as HTMLSelectElement | null;
  const whatsappBtn = document.getElementById('whatsappHandoff');
  const faqList = document.querySelector<HTMLElement>('.faq-list');

  // Preselect program from ?program= query param when coming from Home
  const params = new URLSearchParams(window.location.search);
  const queryProgram = params.get('program');
  if (queryProgram) {
    selectProgramOption(desiredSelect, queryProgram);
  }

  // Program cards select desiredProgram via delegation so dynamic renders stay interactive
  const programGrid = document.querySelector<HTMLElement>('#programs .program-grid');
  programGrid?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const link = target?.closest<HTMLElement>('[data-program-choice]');
    if (!link) return;
    const value = link.getAttribute('data-program-choice') || '';
    selectProgramOption(desiredSelect, value);
    if (desiredSelect) {
      desiredSelect.removeAttribute('aria-invalid');
      desiredSelect.style.borderColor = '';
    }
  });

  // Create inline error banner slot cleanly if not already in DOM
  let errorBanner = form?.querySelector<HTMLElement>('[data-admission-errors]');
  if (form && !errorBanner) {
    errorBanner = document.createElement('div');
    errorBanner.setAttribute('data-admission-errors', 'true');
    errorBanner.setAttribute('role', 'alert');
    errorBanner.setAttribute('aria-live', 'polite');
    errorBanner.hidden = true;
    errorBanner.style.cssText =
      'margin:16px 0 0;padding:12px 14px;border:1px solid rgba(217,44,56,.65);background:rgba(217,44,56,.12);color:#FECACA;font-size:11px;line-height:1.6';
    const actionsRow = form.querySelector('.form-actions');
    if (actionsRow) {
      form.insertBefore(errorBanner, actionsRow);
    } else {
      form.appendChild(errorBanner);
    }
  }

  const readFormFields = (): AdmissionInquiryFields => {
    const getVal = (id: string): string => {
      const el = document.getElementById(id) as
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement
        | null;
      return el?.value ?? '';
    };
    return {
      studentName: getVal('studentName'),
      guardianName: getVal('guardianName'),
      contactNumber: getVal('contactNumber'),
      emailAddress: getVal('emailAddress'),
      currentQualification: getVal('currentQualification'),
      currentClass: getVal('currentClass'),
      desiredProgram: getVal('desiredProgram'),
      subjectGroup: getVal('subjectGroup'),
      previousResult: getVal('previousResult'),
      admissionSession: getVal('admissionSession'),
      inquiryTopic: getVal('inquiryTopic'),
      additionalMessage: getVal('additionalMessage'),
    };
  };

  const clearFieldError = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.removeAttribute('aria-invalid');
    el.style.borderColor = '';
  };

  Object.values(FIELD_MAP).forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      clearFieldError(id);
      if (errorBanner) errorBanner.hidden = true;
    });
  });

  whatsappBtn?.addEventListener('click', () => {
    const fields = readFormFields();
    const validation = validateAdmissionInquiry(fields);

    Object.values(FIELD_MAP).forEach(clearFieldError);

    if (!validation.ok) {
      const messages: string[] = [];
      let firstInvalidEl: HTMLElement | null = null;
      for (const [key, msg] of Object.entries(validation.fieldErrors) as Array<
        [keyof AdmissionInquiryFields, string]
      >) {
        if (!msg) continue;
        messages.push(msg);
        const inputEl = document.getElementById(FIELD_MAP[key]);
        if (inputEl) {
          inputEl.setAttribute('aria-invalid', 'true');
          inputEl.style.borderColor = 'rgba(217, 44, 56, 0.85)';
          if (!firstInvalidEl) firstInvalidEl = inputEl;
        }
      }

      if (errorBanner) {
        errorBanner.hidden = false;
        errorBanner.innerHTML = `<strong>Please complete the required details before continuing:</strong><ul style="margin:6px 0 0 18px;padding:0;list-style:disc">${messages
          .map((m) => `<li>${escapeHtml(m)}</li>`)
          .join('')}</ul>`;
      }
      firstInvalidEl?.focus();
      return;
    }

    if (errorBanner) {
      errorBanner.hidden = true;
      errorBanner.innerHTML = '';
    }

    const whatsappUrl = buildAdmissionWhatsappUrl(
      activeSettings.whatsappNumber,
      fields,
    );
    openExternalSafeUrl(whatsappUrl);
  });

  // Single-open FAQ accordion delegation
  faqList?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>('.faq-question');
    if (!button || !faqList) return;
    const item = button.closest('.faq-item');
    if (!item) return;

    const willOpen = !item.classList.contains('open');
    faqList.querySelectorAll('.faq-item').forEach((row) => {
      row.classList.remove('open');
      row
        .querySelector('.faq-question')
        ?.setAttribute('aria-expanded', 'false');
    });
    if (willOpen) {
      item.classList.add('open');
      button.setAttribute('aria-expanded', 'true');
    }
  });

  const renderFaqs = (faqs: AdmissionFaq[]) => {
    if (!faqList || faqs.length === 0) return;
    const currentOpenIdx = Math.max(
      0,
      Array.from(faqList.querySelectorAll('.faq-item')).findIndex((el) =>
        el.classList.contains('open'),
      ),
    );
    faqList.innerHTML = faqs
      .map((faq, idx) => {
        const isOpen = idx === Math.min(currentOpenIdx, faqs.length - 1);
        return `
          <article class="faq-item${isOpen ? ' open' : ''}">
            <button class="faq-question" type="button" aria-expanded="${
              isOpen ? 'true' : 'false'
            }">
              <span>${escapeHtml(faq.question)}</span>
              <i data-lucide="plus"></i>
            </button>
            <div class="faq-answer"><div><p>${escapeHtml(
              faq.answer,
            )}</p></div></div>
          </article>
        `;
      })
      .join('');
    refreshLucideIcons(faqList);
  };

  const renderAsideDetails = (settings: AcademySettings) => {
    const asideItems = document.querySelectorAll<HTMLElement>(
      '.aside-contact .aside-contact-item span',
    );
    if (asideItems[0] && settings.campusAddress) {
      asideItems[0].textContent = settings.campusAddress;
    }
    if (asideItems[1] && settings.academyName) {
      asideItems[1].textContent = settings.academyName;
    }
  };

  const renderAdmissionsPrograms = (programs: AcademicProgram[]) => {
    if (!programGrid || programs.length === 0) return;
    programGrid.innerHTML = programs
      .map((prog, idx) => {
        const delayClass = idx > 0 ? ` reveal-delay-${Math.min(3, idx)}` : '';
        const isFeatured = prog.featured ?? idx === 0;
        const choice = prog.programChoice || prog.title;
        return `
          <article class="program-card${
            isFeatured ? ' featured' : ''
          } reveal${delayClass} is-visible">
            <img class="program-image" src="${escapeHtml(
              prog.imageUrl,
            )}" alt="${escapeHtml(prog.title)}" loading="lazy">
            <div class="program-content">
              <span class="program-index">${escapeHtml(prog.indexLabel)}</span>
              <h3>${escapeHtml(prog.title)}</h3>
              <p>${escapeHtml(prog.description)}</p>
              <div class="program-tags">${prog.tags
                .map((tag) => `<span>${escapeHtml(tag)}</span>`)
                .join('')}</div>
              <a class="program-link" href="#inquiry" data-program-choice="${escapeHtml(
                choice,
              )}">${escapeHtml(
                prog.ctaLabel || 'Explore this pathway',
              )} <i data-lucide="arrow-up-right"></i></a>
            </div>
          </article>
        `;
      })
      .join('');
    refreshLucideIcons(programGrid);
  };

  subscribeMergedAcademyBundle((bundle) => {
    updatePortalBundle(bundle);
    activeSettings = bundle.settings;
    applySharedBranding(bundle.settings);
    renderAdmissionsPrograms(bundle.programs);
    renderAsideDetails(bundle.settings);
    renderFaqs(bundle.faqs);
    refreshReveals();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapAdmissionsPage, {
    once: true,
  });
} else {
  bootstrapAdmissionsPage();
}
