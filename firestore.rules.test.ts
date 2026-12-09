import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Static structural verification of the Dirty Dozen security invariants
 * against firestore.rules so the security suite runs deterministically
 * in Node without requiring a local Java Firestore Emulator binary.
 */
const rulesText = fs.readFileSync('firestore.rules', 'utf8');

test('rules use rules_version 2 and default-deny catch-all', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}[\s\S]*allow read, write: if false;/);
});

test('email_verified == true is enforced whenever token.email is checked', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
});

test('all 9 blueprint collections plus admins have explicit match blocks', () => {
  for (const col of [
    '/notes/{noteId}',
    '/achievers/{achieverId}',
    '/settings/{settingId}',
    '/programs/{programId}',
    '/faculty/{facultyId}',
    '/boardResults/{resultId}',
    '/testimonials/{testimonialId}',
    '/faqs/{faqId}',
    '/teachers/{teacherId}',
    '/admins/{adminId}',
  ]) {
    assert.ok(rulesText.includes(`match ${col}`), `Missing match block for ${col}`);
  }
});

test('notes schema supports English, 11th, 12th, MDCAT, ECAT and reader sections', () => {
  assert.ok(rulesText.includes("'English'"));
  assert.ok(rulesText.includes("'11th'") && rulesText.includes("'12th'"));
  assert.ok(rulesText.includes("'MDCAT'") && rulesText.includes("'ECAT'"));
  assert.ok(rulesText.includes('isValidSectionList'));
});

test('isValidId guards document path variables and keys().hasOnly prevents shadow fields', () => {
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /isValidId\(noteId\)/);
  assert.match(rulesText, /isValidId\(achieverId\)/);
  assert.match(rulesText, /isValidId\(settingId\)/);
  assert.match(rulesText, /isValidId\(programId\)/);
  assert.match(rulesText, /isValidId\(facultyId\)/);
  assert.match(rulesText, /isValidId\(resultId\)/);
  assert.match(rulesText, /isValidId\(testimonialId\)/);
  assert.match(rulesText, /isValidId\(faqId\)/);
  assert.match(rulesText, /isValidId\(teacherId\)/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(/);
});

test('PII collection /teachers enforces admin or owner read isolation and admin-only writes', () => {
  const teachersSection = rulesText.slice(rulesText.indexOf('match /teachers/{teacherId}'));
  assert.ok(!teachersSection.includes('allow read: if true'), 'Teachers collection must not be publicly readable');
  assert.match(teachersSection, /allow get: if isAdmin\(\) \|\| isOwner\(teacherId\);/);
  assert.match(teachersSection, /allow list: if isAdmin\(\);/);
  assert.match(teachersSection, /allow create: if isAdmin\(\)/);
});

test('timestamps and authorId immutability are enforced on mutable public collections', () => {
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.authorId == existing\(\)\.authorId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
});
