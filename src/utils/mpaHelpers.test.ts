import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReaderSectionsFromNote,
  deriveNoteCardMeta,
  filterAchieverWallCards,
  filterAndSortMpaNotes,
  filterBoardResults,
  filterFacultyMembers,
  isVerifiedExternalUrl,
  normalizeNoteClass,
  normalizeNoteLevel,
} from './mpaFilters';
import {
  buildAdmissionWhatsappUrl,
  composeAdmissionWhatsappMessage,
  validateAdmissionInquiry,
  type AdmissionInquiryFields,
} from './admissionsWhatsapp';
import {
  buildGoogleDocsViewerUrl,
  buildNoteTextExport,
  buildReaderPages,
  canUseGoogleDocsViewer,
  clampImageZoom,
  clampReaderFontSize,
  detectAttachmentKind,
  resolveActiveDownloadTarget,
} from './readerEngine';
import type {
  BoardResultEntry,
  PublicFacultyMember,
  StudyNote,
  TopAchiever,
} from '../types/academy';

const SAMPLE_NOTES: StudyNote[] = [
  {
    id: 'n1',
    title: 'Cell Structure & Organization',
    subject: 'Biology',
    grade: '11th',
    teacherName: 'Dr. Ayesha',
    summary: 'Cellular components and organelles',
    content: '## Organelles\nMitochondria generates ATP.',
    attachmentUrl: '',
    resourceType: 'Chapter Notes',
    featured: true,
    authorId: 'seed',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'n2',
    title: 'Laws of Motion',
    subject: 'Physics',
    grade: '9th',
    teacherName: 'Prof. Tariq',
    summary: 'Force, inertia and momentum',
    content: '# Heading\nNewton second law states **F = ma**.\n\n## Review\n- Inertia',
    attachmentUrl: '',
    resourceType: 'Chapter Notes',
    authorId: 'seed',
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
  {
    id: 'n3',
    title: 'Human Physiology',
    subject: 'Biology',
    grade: 'MDCAT',
    teacherName: 'Dr. Ayesha',
    summary: 'Body systems overview',
    content: 'Circulation and respiration.',
    attachmentUrl: '',
    resourceType: 'Revision Notes',
    authorId: 'seed',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  },
];

test('normalizeNoteLevel and normalizeNoteClass handle legacy and MPA grades cleanly', () => {
  assert.equal(normalizeNoteLevel('9th'), 'Matriculation');
  assert.equal(normalizeNoteLevel('1st Year'), 'Intermediate');
  assert.equal(normalizeNoteLevel('12th'), 'Intermediate');
  assert.equal(normalizeNoteLevel('MDCAT'), 'Entry Test');
  assert.equal(normalizeNoteClass('1st Year'), '11th');
  assert.equal(normalizeNoteClass('2nd Year'), '12th');
  assert.equal(normalizeNoteClass('10th'), '10th');
});

test('filterAndSortMpaNotes filters by subject, level, class, search query and sorts reliably', () => {
  const bioOnly = filterAndSortMpaNotes(SAMPLE_NOTES, {
    query: '',
    levels: [],
    subjects: ['Biology'],
    types: [],
    classValue: '',
    sort: 'featured',
  });
  assert.equal(bioOnly.length, 2);
  assert.equal(bioOnly[0].id, 'n1');

  const mdcatOnly = filterAndSortMpaNotes(SAMPLE_NOTES, {
    query: 'physiology',
    levels: ['Entry Test'],
    subjects: ['Biology'],
    types: ['Revision Notes'],
    classValue: 'MDCAT',
    sort: 'az',
  });
  assert.equal(mdcatOnly.length, 1);
  assert.equal(mdcatOnly[0].id, 'n3');
});

test('buildReaderSectionsFromNote parses markdown headings into navigable sections and appends attachments', () => {
  const sections = buildReaderSectionsFromNote(SAMPLE_NOTES[1]);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].title, 'Overview & Core Concepts');
  assert.match(sections[0].html, /<strong>F = ma<\/strong>/);
  assert.equal(sections[1].title, 'Review');
  assert.match(sections[1].html, /<ul><li>Inertia<\/li><\/ul>/);

  const withAttachment = buildReaderSectionsFromNote({
    ...SAMPLE_NOTES[0],
    attachments: [
      {
        name: 'Chapter1.pdf',
        url: 'https://example.com/ch1.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
      },
    ],
  });
  assert.equal(withAttachment[withAttachment.length - 1].title, 'Attached Study Materials');
});

test('deriveNoteCardMeta returns expected classLabel and level with explicit academicLevel override', () => {
  const meta = deriveNoteCardMeta(SAMPLE_NOTES[0]);
  assert.equal(meta.level, 'Intermediate');
  assert.equal(meta.classLabel, '11th');
  assert.equal(meta.resourceType, 'Chapter Notes');

  const overridden = deriveNoteCardMeta({
    ...SAMPLE_NOTES[0],
    grade: '11th',
    academicLevel: 'Entry Test',
  });
  assert.equal(overridden.level, 'Entry Test');

  const structured = buildReaderSectionsFromNote({
    ...SAMPLE_NOTES[0],
    sections: [
      { title: 'Chapter 1', subtitle: 'Overview', html: '<p>Custom chapter</p>' },
    ],
  });
  assert.equal(structured.length, 1);
  assert.equal(structured[0].title, 'Chapter 1');

  const structuredWithAttachment = buildReaderSectionsFromNote({
    ...SAMPLE_NOTES[0],
    sections: [
      { title: 'Chapter 1', subtitle: 'Overview', html: '<p>Custom chapter</p>' },
    ],
    attachments: [
      {
        name: 'Handwritten.png',
        url: 'data:image/png;base64,abc',
        mimeType: 'image/png',
        sizeBytes: 512,
      },
    ],
  });
  assert.equal(structuredWithAttachment.length, 2);
  assert.equal(structuredWithAttachment[0].title, 'Chapter 1');
  assert.equal(structuredWithAttachment[1].title, 'Attached Study Materials');
});

test('admissions validation catches empty required fields and composes safe WhatsApp URL', () => {
  const empty: AdmissionInquiryFields = {
    studentName: '',
    guardianName: '',
    contactNumber: '123',
    emailAddress: 'bad-email',
    currentQualification: '',
    currentClass: '',
    desiredProgram: '',
    subjectGroup: '',
    previousResult: '',
    admissionSession: '',
    inquiryTopic: '',
    additionalMessage: '',
  };
  const invalid = validateAdmissionInquiry(empty);
  assert.equal(invalid.ok, false);
  assert.ok(invalid.fieldErrors.studentName);
  assert.ok(invalid.fieldErrors.guardianName);
  assert.ok(invalid.fieldErrors.contactNumber);
  assert.ok(invalid.fieldErrors.emailAddress);
  assert.ok(invalid.fieldErrors.desiredProgram);

  const validFields: AdmissionInquiryFields = {
    studentName: 'Ayesha Khan',
    guardianName: 'Tariq Khan',
    contactNumber: '0300 1234567',
    emailAddress: 'ayesha@example.com',
    currentQualification: 'Matriculation',
    currentClass: '10th',
    desiredProgram: 'F.Sc Pre-Medical',
    subjectGroup: 'Biology',
    previousResult: '980/1100',
    admissionSession: 'Upcoming session',
    inquiryTopic: 'Admission process',
    additionalMessage: 'Morning or evening timings?',
  };
  assert.equal(validateAdmissionInquiry(validFields).ok, true);
  const message = composeAdmissionWhatsappMessage(validFields);
  assert.match(message, /ISA ADMISSION INQUIRY/);
  assert.match(message, /F\.Sc Pre-Medical/);
  const url = buildAdmissionWhatsappUrl('+92 300 6984120', validFields);
  assert.ok(url.startsWith('https://wa.me/923006984120?text='));
});

test('achievers, board results, faculty filtering and verified external URL guards work cleanly', () => {
  const achievers: TopAchiever[] = [
    {
      id: 'a1',
      name: 'Student One',
      score: '1080/1100',
      session: 'FSc Pre-Medical · 2026',
      badge: '1st Position',
      subjectHighlight: 'MDCAT Merit',
      photoUrl: '',
      sortOrder: 1,
      programCategory: 'mdcat',
      achievementCategory: 'entry',
      academicYear: '2026',
      authorId: 'seed',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: 'a2',
      name: 'Student Two',
      score: '1040/1100',
      session: 'Matric Science · 2025',
      badge: 'Merit',
      subjectHighlight: 'Top scorer',
      photoUrl: '',
      sortOrder: 2,
      programCategory: 'matric',
      achievementCategory: 'merit',
      academicYear: '2025',
      authorId: 'seed',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
  ];
  assert.equal(filterAchieverWallCards(achievers, 'mdcat', 'entry').length, 1);
  assert.equal(filterAchieverWallCards(achievers, 'all', 'merit').length, 1);

  const boardRows: BoardResultEntry[] = [
    {
      id: 'r1',
      studentLabel: 'Demo Student A',
      classLevel: '10th',
      board: 'Sample board',
      marks: '— / —',
      year: '2025',
      recognition: 'Position profile',
      sortOrder: 1,
    },
    {
      id: 'r2',
      studentLabel: 'Demo Student C',
      classLevel: '12th',
      board: 'Sample board',
      marks: '— / —',
      year: '2024',
      recognition: 'Distinction profile',
      sortOrder: 2,
    },
  ];
  assert.equal(
    filterBoardResults(boardRows, {
      query: 'student c',
      classFilter: '12th',
      yearFilter: '2024',
    }).length,
    1,
  );

  const faculty: PublicFacultyMember[] = [
    {
      id: 'f1',
      name: 'Faculty Profile 01',
      subject: 'Biology',
      subjectKey: 'biology',
      role: 'Biology educator',
      bio: 'Bio',
      qualification: 'MPhil',
      experience: '5 yrs',
      departmentLabel: 'Science faculty',
      imageUrl: '',
      sortOrder: 1,
    },
    {
      id: 'f2',
      name: 'Faculty Profile 03',
      subject: 'Physics',
      subjectKey: 'physics',
      role: 'Physics educator',
      bio: 'Physics',
      qualification: 'MPhil',
      experience: '7 yrs',
      departmentLabel: 'Science faculty',
      imageUrl: '',
      sortOrder: 3,
    },
  ];
  assert.equal(filterFacultyMembers(faculty, 'physics').length, 1);
  assert.equal(filterFacultyMembers(faculty, 'all').length, 2);

  assert.equal(isVerifiedExternalUrl('https://www.google.com/maps?q=Okara'), true);
  assert.equal(isVerifiedExternalUrl('javascript:alert(1)'), false);
  assert.equal(isVerifiedExternalUrl(''), false);
});

test('readerEngine detects pdf, multi-page image scans, txt, word, and builds clean TOC pages', () => {
  assert.equal(
    detectAttachmentKind({
      name: 'lecture.PDF',
      mimeType: 'application/octet-stream',
      url: 'https://cdn.example.com/lecture.PDF',
    }),
    'pdf',
  );
  assert.equal(
    detectAttachmentKind({
      name: 'page1',
      mimeType: '',
      url: 'data:image/png;base64,iVBOR',
    }),
    'image',
  );
  assert.equal(
    detectAttachmentKind({
      name: 'chapter.docx',
      mimeType: 'application/octet-stream',
      url: 'isa-local://doc1',
    }),
    'word',
  );
  assert.equal(
    detectAttachmentKind({
      name: 'notes.txt',
      mimeType: 'text/plain',
      url: 'data:text/plain;base64,SGVsbG8=',
    }),
    'text',
  );

  // Zero-typing multi-page handwritten note
  const multiPhotoNote: StudyNote = {
    id: 'img-note',
    title: 'Organic Reactions Handwritten',
    subject: 'Chemistry',
    grade: '12th',
    teacherName: 'Prof. Hamza',
    summary: 'Alcohols and phenols class board notes',
    content: '',
    attachmentUrl: 'isa-local://img1',
    attachments: [
      { name: 'scan1.jpg', url: 'isa-local://img1', mimeType: 'image/jpeg', sizeBytes: 12000 },
      { name: 'scan2.jpg', url: 'isa-local://img2', mimeType: 'image/jpeg', sizeBytes: 14000 },
    ],
    authorId: 'u1',
    createdAtMs: 1,
    updatedAtMs: 1,
  };
  const photoPages = buildReaderPages(multiPhotoNote);
  assert.equal(photoPages.length, 2);
  assert.equal(photoPages[0].kind, 'image');
  assert.equal(photoPages[0].title, 'Page 1');
  assert.equal(photoPages[1].kind, 'image');
  assert.equal(photoPages[1].title, 'Page 2');

  // PDF note with empty typed body lands straight on PDF Document page
  const pdfNote: StudyNote = {
    ...multiPhotoNote,
    id: 'pdf-note',
    attachments: [
      {
        name: 'Thermodynamics.pdf',
        url: 'https://firebasestorage.googleapis.com/v0/b/app/o/thermo.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 50000,
      },
    ],
  };
  const pdfPages = buildReaderPages(pdfNote);
  assert.equal(pdfPages.length, 1);
  assert.equal(pdfPages[0].kind, 'pdf');
  assert.equal(pdfPages[0].title, 'PDF Document');

  // Hybrid structured chapters + .docx
  const hybridDocxNote: StudyNote = {
    ...SAMPLE_NOTES[0],
    attachments: [
      {
        name: 'Worksheet.docx',
        url: 'https://firebasestorage.googleapis.com/v0/b/app/o/worksheet.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: 32000,
      },
    ],
  };
  const hybridPages = buildReaderPages(hybridDocxNote);
  assert.equal(hybridPages.length, 2);
  assert.equal(hybridPages[0].kind, 'section');
  assert.equal(hybridPages[1].kind, 'word');
  assert.equal(hybridPages[1].title, 'Word Document');
});

test('readerEngine clamps zoom/font ranges, checks Google Docs Viewer eligibility, and resolves downloads', () => {
  assert.equal(clampReaderFontSize(9), 12);
  assert.equal(clampReaderFontSize(16), 16);
  assert.equal(clampReaderFontSize(28), 21);

  assert.equal(clampImageZoom(40), 75);
  assert.equal(clampImageZoom(150), 150);
  assert.equal(clampImageZoom(310), 250);

  assert.equal(
    canUseGoogleDocsViewer('https://firebasestorage.googleapis.com/file.docx'),
    true,
  );
  assert.equal(canUseGoogleDocsViewer('http://localhost:3000/file.docx'), false);
  assert.equal(canUseGoogleDocsViewer('data:application/msword;base64,AA=='), false);
  assert.equal(canUseGoogleDocsViewer('isa-local://blob_1'), false);
  assert.equal(
    buildGoogleDocsViewerUrl('https://example.com/a b.docx'),
    'https://docs.google.com/gview?url=https%3A%2F%2Fexample.com%2Fa%20b.docx&embedded=true',
  );

  const seedPages = buildReaderPages(SAMPLE_NOTES[0]);
  const textDownload = resolveActiveDownloadTarget(SAMPLE_NOTES[0], seedPages[0]);
  assert.equal(textDownload.mode, 'text-export');
  assert.equal(textDownload.filename, 'cell-structure-organization.txt');

  const exportedText = buildNoteTextExport(SAMPLE_NOTES[0], seedPages);
  assert.match(exportedText, /IQBAL SCIENCE ACADEMY/);
  assert.match(exportedText, /Mitochondria generates ATP/);
});

