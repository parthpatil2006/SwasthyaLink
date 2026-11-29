/**
 * SwasthyaLink — Seed / Mock Database
 *
 * All entities are stored in normalized form — no denormalized
 * name strings duplicated across tables. Display names are
 * resolved at render time via src/utils/resolve.ts.
 *
 * Schema version: 2  (bump to force localStorage reset)
 */
import { Patient, Doctor, Hospital, MedicalRecord, Consent, AuditLog, EmergencyCase } from './types';
import { calculateRecordHash, generateDoctorSignature, calculateAuditHash } from './utils/crypto';

export const SCHEMA_VERSION = 2;

/* ══════════════════════════════════════════════════════════
   TABLE: hospitals
══════════════════════════════════════════════════════════ */
export const initialHospitals: Hospital[] = [
  {
    id: 'h-1',
    name: 'Sahyadri Government Hospital',
    type: 'govt',
    address: 'Senapati Bapat Road, Shivajinagar, Pune, Maharashtra 411016',
    verified: true,
  },
  {
    id: 'h-2',
    name: 'Lotus Multispecialty Hospital',
    type: 'private',
    address: 'Sharanpur Road, Nashik, Maharashtra 422002',
    verified: true,
  },
  {
    id: 'h-3',
    name: 'City Care Clinic',
    type: 'clinic',
    address: 'Adyar Main Road, Chennai, Tamil Nadu 600020',
    verified: true,
  },
];

/* ══════════════════════════════════════════════════════════
   TABLE: doctors
   Note: hospitalName REMOVED — derive via hospitals[hospitalId]
══════════════════════════════════════════════════════════ */
export const initialDoctors: Doctor[] = [
  {
    id: 'd-1',
    name: 'Dr. Anjali Rao',
    specialty: 'Cardiology',
    qualification: 'MD, DM (Cardiology) — AIIMS Delhi',
    registrationNo: 'MCI-12345',
    hospitalId: 'h-1',   // → Sahyadri Government Hospital
    verified: true,
  },
  {
    id: 'd-2',
    name: 'Dr. Vikram Nair',
    specialty: 'General Medicine',
    qualification: 'MD (Internal Medicine) — JIPMER Puducherry',
    registrationNo: 'MCI-67890',
    hospitalId: 'h-2',   // → Lotus Multispecialty Hospital
    verified: true,
  },
  {
    id: 'd-3',
    name: 'Dr. Priya Menon',
    specialty: 'Orthopedics',
    qualification: 'MS (Orthopedics) — KMC Manipal',
    registrationNo: 'MCI-11223',
    hospitalId: 'h-3',   // → City Care Clinic
    verified: true,
  },
];

/* ══════════════════════════════════════════════════════════
   TABLE: patients
══════════════════════════════════════════════════════════ */
export const initialPatients: Patient[] = [
  {
    id: 'p-1',
    healthId: '12-3456-7890-1234',
    name: 'Aarav Deshmukh',
    dob: '1992-05-14',
    gender: 'Male',
    contact: '+91 98765 43210',
    address: 'Flat 402, Rohan Mithila, Viman Nagar, Pune – 411014',
    bloodGroup: 'O+',
    allergies: ['Penicillin', 'Peanuts'],
    medications: ['Metformin 500mg'],
    chronicConditions: ['Type 2 Diabetes Mellitus'],
    emergencyContacts: [
      { name: 'Rohan Deshmukh', relation: 'Brother', phone: '+91 98765 43211' },
      { name: 'Priya Deshmukh', relation: 'Spouse',  phone: '+91 98765 43212' },
    ],
    emergencyVisibleFields: ['bloodGroup', 'allergies', 'medications', 'chronicConditions', 'emergencyContacts'],
    qrToken: 'qr-token-aarav-deshmukh-xyz-123',
  },
  {
    id: 'p-2',
    healthId: '98-7654-3210-9876',
    name: 'Sneha Kulkarni',
    dob: '1997-11-23',
    gender: 'Female',
    contact: '+91 91234 56789',
    address: 'Row House 12, Gulmohar Colony, Sharanpur Road, Nashik – 422002',
    bloodGroup: 'B+',
    allergies: ['Sulfa Drugs'],
    medications: [],
    chronicConditions: ['Hypothyroidism'],
    emergencyContacts: [
      { name: 'Milind Kulkarni', relation: 'Father', phone: '+91 91234 56780' },
    ],
    emergencyVisibleFields: ['bloodGroup', 'allergies', 'chronicConditions', 'emergencyContacts'],
    qrToken: 'qr-token-sneha-kulkarni-abc-789',
  },
  {
    id: 'p-3',
    healthId: '44-5555-6666-7777',
    name: 'Ramesh Iyer',
    dob: '1965-03-30',
    gender: 'Male',
    contact: '+91 94440 12345',
    address: '15, Kasturba Nagar 2nd Cross Street, Adyar, Chennai – 600020',
    bloodGroup: 'A+',
    allergies: ['Aspirin'],
    medications: ['Amlodipine 5mg', 'Atorvastatin 10mg'],
    chronicConditions: ['Hypertension', 'Hypercholesterolaemia'],
    emergencyContacts: [
      { name: 'Karthik Iyer', relation: 'Son', phone: '+91 94440 54321' },
    ],
    emergencyVisibleFields: ['bloodGroup', 'allergies', 'medications', 'chronicConditions'],
    qrToken: 'qr-token-ramesh-iyer-def-456',
  },
];

/* ══════════════════════════════════════════════════════════
   TABLE: medical_records  (hash-chained ledger)
   Note: doctorName + hospitalName REMOVED — derive via FK lookups
══════════════════════════════════════════════════════════ */
const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

const rawRecords: Omit<MedicalRecord, 'hash' | 'prevHash' | 'signature'>[] = [
  {
    id: 'mr-1',
    patientId: 'p-1',
    doctorId: 'd-1',    // → Dr. Anjali Rao
    hospitalId: 'h-1',  // → Sahyadri Government Hospital
    timestamp: '2026-06-10T11:30:00Z',
    symptoms: 'Routine diabetic evaluation. Patient reports normal blood glucose readings at home.',
    vitals: { bp: '122/80', pulse: '72', temperature: '98.4', sugar: '135', weight: '76' },
    diagnoses: [{ code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' }],
    prescriptions: [{ medicineName: 'Metformin 500mg', dosage: '1-0-1', duration: '90 days', instructions: 'After food' }],
    fileRefs: [],
    type: 'normal',
  },
  {
    id: 'mr-2',
    patientId: 'p-2',
    doctorId: 'd-2',    // → Dr. Vikram Nair
    hospitalId: 'h-2',  // → Lotus Multispecialty Hospital
    timestamp: '2026-07-05T09:15:00Z',
    symptoms: 'Complaints of fatigue and dry skin. Thyroid profile evaluation.',
    vitals: { bp: '110/70', pulse: '68', temperature: '97.9', weight: '58' },
    diagnoses: [{ code: 'E03.9', description: 'Hypothyroidism, unspecified' }],
    prescriptions: [{ medicineName: 'Levothyroxine 50mcg', dosage: '1-0-0', duration: '60 days', instructions: 'Empty stomach, morning' }],
    fileRefs: [{ name: 'Thyroid_Panel_Report.pdf', url: '#', type: 'application/pdf', checksum: 'd41d8cd98f00b204e9800998ecf8427e' }],
    type: 'normal',
  },
  {
    id: 'mr-3',
    patientId: 'p-3',
    doctorId: 'd-3',    // → Dr. Priya Menon
    hospitalId: 'h-3',  // → City Care Clinic
    timestamp: '2026-08-01T17:00:00Z',
    symptoms: 'Mild pain in right knee after a slip at home. No visible swelling.',
    vitals: { bp: '138/88', pulse: '80', temperature: '98.6', weight: '82' },
    diagnoses: [{ code: 'M25.561', description: 'Pain in right knee' }],
    prescriptions: [
      { medicineName: 'Paracetamol 650mg',  dosage: '1-0-1', duration: '5 days', instructions: 'After food' },
      { medicineName: 'Diclofenac Gel',     dosage: 'Apply local', duration: '7 days', instructions: 'Rub gently, thrice daily' },
    ],
    fileRefs: [],
    type: 'normal',
  },
];

/** Build the initial hash-chained ledger from raw seed records */
export const generateInitialRecords = (): MedicalRecord[] => {
  const records: MedicalRecord[] = [];
  let prevHash = GENESIS_HASH;

  for (const raw of rawRecords) {
    const hash = calculateRecordHash(raw, prevHash);
    const signature = generateDoctorSignature(raw.doctorId, hash);
    records.push({ ...raw, prevHash, hash, signature });
    prevHash = hash;
  }

  return records;
};

/* ══════════════════════════════════════════════════════════
   TABLE: consents
   Note: patientName, doctorName, hospitalName REMOVED
         — derive via FK lookups at render time
══════════════════════════════════════════════════════════ */
export const initialConsents: Consent[] = [
  {
    id: 'c-1',
    patientId: 'p-1',  // → Aarav Deshmukh
    doctorId: 'd-1',   // → Dr. Anjali Rao
    scope: 'All Records',
    purpose: 'Routine Follow-up',
    start: '2026-08-25T00:00:00Z',
    end:   '2026-11-25T00:00:00Z',
    status: 'Approved',
  },
  {
    id: 'c-2',
    patientId: 'p-2',  // → Sneha Kulkarni
    doctorId: 'd-2',   // → Dr. Vikram Nair
    scope: 'Only Vitals & Prescriptions',
    purpose: 'Thyroid Monitoring',
    start: '2026-08-01T00:00:00Z',
    end:   '2026-10-01T00:00:00Z',
    status: 'Approved',
  },
];

/* ══════════════════════════════════════════════════════════
   TABLE: audit_logs  (hash-chained)
   actorName / targetName RETAINED per audit trail best practice
══════════════════════════════════════════════════════════ */
const rawAudits = [
  {
    id: 'al-1',
    actorId: 'p-1',
    actorName: 'Aarav Deshmukh',
    actorRole: 'Patient',
    targetId: 'p-1',
    targetName: 'Aarav Deshmukh',
    action: 'Register Health Account',
    timestamp: '2026-05-10T10:00:00Z',
    reason: 'Initial setup of SwasthyaLink account linked to ABHA ID.',
  },
  {
    id: 'al-2',
    actorId: 'd-1',
    actorName: 'Dr. Anjali Rao',
    actorRole: 'Doctor',
    targetId: 'mr-1',
    targetName: 'Medical Record mr-1',
    action: 'Create Medical Record',
    timestamp: '2026-06-10T11:30:00Z',
    reason: 'Routine diabetic evaluation — signed and committed to blockchain ledger.',
  },
  {
    id: 'al-3',
    actorId: 'p-1',
    actorName: 'Aarav Deshmukh',
    actorRole: 'Patient',
    targetId: 'c-1',
    targetName: 'Consent Grant c-1',
    action: 'Grant Consent',
    timestamp: '2026-08-25T14:20:00Z',
    reason: 'Authorized Dr. Anjali Rao to access health records for 90 days.',
  },
];

/** Build the initial hash-chained audit log from raw seed entries */
export const generateInitialAudits = (): AuditLog[] => {
  const audits: AuditLog[] = [];
  let prevHash = GENESIS_HASH;

  for (const raw of rawAudits) {
    const hash = calculateAuditHash(raw, prevHash);
    audits.push({ ...raw, prevHash, hash });
    prevHash = hash;
  }

  return audits;
};

/* ══════════════════════════════════════════════════════════
   TABLE: emergency_cases  (starts empty)
══════════════════════════════════════════════════════════ */
export const initialEmergencyCases: EmergencyCase[] = [];
