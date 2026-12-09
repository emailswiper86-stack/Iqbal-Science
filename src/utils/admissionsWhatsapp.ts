import { sanitizePhoneDigits } from './notesLogic';

export interface AdmissionInquiryFields {
  studentName: string;
  guardianName: string;
  contactNumber: string;
  emailAddress: string;
  currentQualification: string;
  currentClass: string;
  desiredProgram: string;
  subjectGroup: string;
  previousResult: string;
  admissionSession: string;
  inquiryTopic: string;
  additionalMessage: string;
}

export interface AdmissionValidationResult {
  ok: boolean;
  fieldErrors: Partial<Record<keyof AdmissionInquiryFields, string>>;
}

export function validateAdmissionInquiry(
  fields: AdmissionInquiryFields,
): AdmissionValidationResult {
  const fieldErrors: Partial<Record<keyof AdmissionInquiryFields, string>> = {};

  if (fields.studentName.trim().length < 2) {
    fieldErrors.studentName = 'Please enter the student full name.';
  }
  if (fields.guardianName.trim().length < 2) {
    fieldErrors.guardianName = 'Please enter the parent or guardian name.';
  }
  const phoneDigits = sanitizePhoneDigits(fields.contactNumber);
  if (phoneDigits.length < 7) {
    fieldErrors.contactNumber = 'Please enter a valid contact number.';
  }
  const email = fields.emailAddress.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.emailAddress = 'Please enter a valid email address.';
  }
  if (!fields.currentQualification.trim()) {
    fieldErrors.currentQualification = 'Select current qualification.';
  }
  if (!fields.currentClass.trim()) {
    fieldErrors.currentClass = 'Select current or last class.';
  }
  if (!fields.desiredProgram.trim()) {
    fieldErrors.desiredProgram = 'Choose a desired program.';
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}

const ORDERED_LABELS: Array<{
  key: keyof AdmissionInquiryFields;
  label: string;
}> = [
  { key: 'studentName', label: 'Student name' },
  { key: 'guardianName', label: 'Parent / guardian' },
  { key: 'contactNumber', label: 'Contact number' },
  { key: 'emailAddress', label: 'Email address' },
  { key: 'currentQualification', label: 'Current qualification' },
  { key: 'currentClass', label: 'Current / last class' },
  { key: 'desiredProgram', label: 'Desired program' },
  { key: 'subjectGroup', label: 'Subject / academic group' },
  { key: 'previousResult', label: 'Previous examination result' },
  { key: 'admissionSession', label: 'Preferred admission session' },
  { key: 'inquiryTopic', label: 'Inquiry topic' },
  { key: 'additionalMessage', label: 'Additional message' },
];

export function composeAdmissionWhatsappMessage(
  fields: AdmissionInquiryFields,
): string {
  const lines = ['Assalam-o-Alaikum, *ISA ADMISSION INQUIRY*', ''];
  for (const item of ORDERED_LABELS) {
    const val = (fields[item.key] || '').trim();
    if (val) {
      lines.push(`• *${item.label}:* ${val}`);
    }
  }
  return lines.join('\n');
}

export function buildAdmissionWhatsappUrl(
  whatsappNumber: string,
  fields: AdmissionInquiryFields,
): string {
  const digits = sanitizePhoneDigits(whatsappNumber);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  const text = composeAdmissionWhatsappMessage(fields);
  return `${base}?text=${encodeURIComponent(text)}`;
}
