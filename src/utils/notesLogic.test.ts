import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNoteShareUrl,
  buildWhatsAppUrl,
  estimateReadTimeMinutes,
  extractNoteIdFromSearch,
  filterNotes,
  sortNotesByNewest,
} from './notesLogic';
import {
  isValidSafeUrl,
  validateAchieverInput,
  validateNoteInput,
  validateSettingsInput,
} from './validation';
import type { StudyNote } from '../types/academy';

const SAMPLE_NOTES: StudyNote[] = [
  {
    id: 'n1',
    title: "Newton's Laws of Motion",
    subject: 'Physics',
    grade: '9th',
    teacherName: 'Prof. Tariq Mahmood',
    summary: 'Inertia, F=ma, and action-reaction pairs.',
    content: 'Detailed physics lecture on inertia and momentum $F = ma$.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  },
  {
    id: 'n2',
    title: 'Quadratic Equations',
    subject: 'Mathematics',
    grade: '10th',
    teacherName: 'Sir Bilal Ahmad',
    summary: 'Completing the square and discriminant analysis.',
    content: 'Solve $ax^2 + bx + c = 0$ using quadratic formula.',
    attachmentUrl: 'https://example.com/quadratics.pdf',
    authorId: 'seed',
    createdAtMs: 3000,
    updatedAtMs: 3000,
  },
  {
    id: 'n3',
    title: 'Cell Division & Mitosis',
    subject: 'Biology',
    grade: '1st Year',
    teacherName: 'Dr.Ayesha Noor',
    summary: 'Phases of cell cycle and karyokinesis.',
    content: 'Prophase, metaphase, anaphase, and telophase stages.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: 2000,
    updatedAtMs: 2000,
  },
];

test('filterNotes filters by subject, grade, and text query', () => {
  assert.equal(
    filterNotes(SAMPLE_NOTES, { query: '', subject: 'All', grade: 'All' }).length,
    3,
  );
  const physicsOnly = filterNotes(SAMPLE_NOTES, {
    query: '',
    subject: 'Physics',
    grade: 'All',
  });
  assert.equal(physicsOnly.length, 1);
  assert.equal(physicsOnly[0].id, 'n1');

  const queryMatch = filterNotes(SAMPLE_NOTES, {
    query: 'discriminant',
    subject: 'All',
    grade: 'All',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'n2');

  const combinedNoMatch = filterNotes(SAMPLE_NOTES, {
    query: 'Quadratic',
    subject: 'Physics',
    grade: 'All',
  });
  assert.equal(combinedNoMatch.length, 0);
});

test('sortNotesByNewest orders descending by createdAtMs', () => {
  const sorted = sortNotesByNewest(SAMPLE_NOTES);
  assert.deepEqual(
    sorted.map((n) => n.id),
    ['n2', 'n3', 'n1'],
  );
});

test('buildWhatsAppUrl formats digits and encodes note title', () => {
  const url = buildWhatsAppUrl('+92 300-1234567', "Newton's Laws");
  assert.ok(url.startsWith('https://wa.me/923001234567?text='));
  assert.ok(decodeURIComponent(url).includes("Newton's Laws"));
});

test('buildNoteShareUrl and extractNoteIdFromSearch roundtrip cleanly', () => {
  const shareUrl = buildNoteShareUrl('https://iqbalacademy.pk/?foo=1', 'note-42');
  const parsed = new URL(shareUrl);
  assert.equal(extractNoteIdFromSearch(parsed.search), 'note-42');
});

test('estimateReadTimeMinutes returns at least 1 minute', () => {
  assert.equal(estimateReadTimeMinutes('Short formula'), 1);
  assert.equal(estimateReadTimeMinutes('word '.repeat(400)), 3);
});

test('validateNoteInput rejects invalid fields and accepts file-only notes without summary or content', () => {
  const bad = validateNoteInput({
    title: 'A',
    subject: 'Physics',
    grade: '9th',
    teacherName: '',
    summary: '',
    content: '',
    attachmentUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 2);

  const fileOnlyGood = validateNoteInput({
    title: 'Chapter 2 Handwritten Notes',
    subject: 'Physics',
    grade: '9th',
    academicLevel: 'Matriculation',
    teacherName: '',
    summary: '',
    content: '',
    attachmentUrl: '',
    attachments: [
      {
        name: 'page1.jpg',
        url: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        mimeType: 'image/jpeg',
        sizeBytes: 24000,
      },
    ],
    sections: [
      {
        title: 'Key Equations',
        subtitle: 'Unit summary',
        html: '<p>v = u + at</p>',
      },
    ],
  });
  assert.equal(fileOnlyGood.ok, true);
  assert.equal(fileOnlyGood.data?.academicLevel, 'Matriculation');
  assert.equal(fileOnlyGood.data?.sections?.length, 1);
  assert.equal(fileOnlyGood.data?.teacherName, 'Iqbal Science Academy Faculty');
  assert.equal(
    fileOnlyGood.data?.attachmentUrl,
    'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  );
});

test('isValidSafeUrl allows safe protocols, isa-local, and safe media data URLs while blocking XSS', () => {
  assert.equal(isValidSafeUrl('https://example.com/notes.pdf'), true);
  assert.equal(isValidSafeUrl('isa-local://note_12345'), true);
  assert.equal(isValidSafeUrl('data:application/pdf;base64,JVBERi0='), true);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('data:text/html;base64,PHNjcmlwdD4='), false);
});

test('validateAchieverInput and validateSettingsInput enforce boundaries', () => {
  assert.equal(
    validateAchieverInput({
      name: 'Zainab Fatima',
      score: '1085/1100',
      session: 'FSc Pre-Medical',
      badge: '1st Position',
      subjectHighlight: 'BISE Sahiwal',
      photoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      sortOrder: 1,
    }).ok,
    true,
  );

  const settingsOk = validateSettingsInput({
    academyName: 'Iqbal Science Academy',
    tagline: 'Knowledge is Power',
    logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
    phoneNumber: '+92 300 6984120',
    announcementText: 'Admissions Open',
    announcementActive: true,
    campusAddress: 'Main Campus, Okara',
    classTimings: 'Mon – Sat: 3:00 PM – 8:00 PM',
    whatsappNumber: '+923001234567',
    mapEmbedUrl: 'https://www.google.com/maps?q=Okara&output=embed',
    mapsDirectionsUrl: 'https://www.google.com/maps/search/?api=1&query=Okara',
  });
  assert.equal(settingsOk.ok, true);
  assert.equal(settingsOk.data?.phoneNumber, '+92 300 6984120');

  assert.equal(
    validateSettingsInput({
      logoUrl: 'javascript:alert(1)',
      announcementText: 'Admissions Open',
      announcementActive: true,
      campusAddress: 'Main Campus, Okara',
      classTimings: 'Mon – Sat: 3:00 PM – 8:00 PM',
      whatsappNumber: '+923001234567',
      mapEmbedUrl: '',
      mapsDirectionsUrl: '',
    }).ok,
    false,
  );
});
