/* ──────────────────────────────────────────────────────────────
   SwasthyaLink — Normalized Type Definitions
   Denormalized display-name fields removed from:
     · Doctor       (removed: hospitalName)
     · MedicalRecord (removed: doctorName, hospitalName)
     · Consent      (removed: patientName, doctorName, hospitalName)
   Use src/utils/resolve.ts to derive display names at render time.
   AuditLog RETAINS actorName/targetName: audit trails intentionally
   snapshot names at time of event (name-change resilient records).
────────────────────────────────────────────────────────────── */

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export interface Patient {
  id: string;              // UUID (e.g. "p-1")
  healthId: string;        // 14-digit ABHA: XX-XXXX-XXXX-XXXX
  name: string;
  dob: string;             // ISO date "YYYY-MM-DD"
  gender: string;
  contact: string;
  address: string;
  bloodGroup: string;
  allergies: string[];
  medications: string[];
  chronicConditions: string[];
  emergencyContacts: EmergencyContact[];
  emergencyVisibleFields: string[]; // 'bloodGroup' | 'allergies' | 'medications' | 'chronicConditions' | 'emergencyContacts'
  qrToken: string;         // opaque random token tied to QR wristband
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  registrationNo: string;
  hospitalId: string;      // FK → Hospital.id
  // hospitalName intentionally removed; derive via:
  //   hospitals.find(h => h.id === doctor.hospitalId)?.name
  verified: boolean;
}

export interface Hospital {
  id: string;
  name: string;
  type: 'govt' | 'private' | 'clinic';
  address: string;
  verified: boolean;
}

/* ── Vitals ───────────────────────────────────────────────── */
export interface Vitals {
  bp: string;          // e.g. "120/80"
  pulse: string;       // bpm
  temperature: string; // °F
  sugar?: string;      // mg/dL
  weight?: string;     // kg
}

/* ── ICD-10 Diagnosis ─────────────────────────────────────── */
export interface Diagnosis {
  code: string;        // ICD-10 code
  description: string;
}

/* ── Prescription Line Item ───────────────────────────────── */
export interface PrescriptionItem {
  medicineName: string;
  dosage: string;      // e.g. "1-0-1"
  duration: string;    // e.g. "5 days"
  instructions?: string;
}

/* ── Attached File Reference ──────────────────────────────── */
export interface FileRef {
  name: string;
  url: string;
  type: string;
  checksum: string;    // MD5 of file for integrity check
}

/* ── Medical Record (append-only, hash-chained) ───────────── */
export interface MedicalRecord {
  id: string;
  patientId: string;   // FK → Patient.id
  doctorId: string;    // FK → Doctor.id
  // doctorName removed; derive via doctors.find(d => d.id === doctorId)?.name
  hospitalId: string;  // FK → Hospital.id
  // hospitalName removed; derive via hospitals.find(h => h.id === hospitalId)?.name
  timestamp: string;   // ISO 8601
  symptoms: string;
  vitals: Vitals;
  diagnoses: Diagnosis[];
  prescriptions: PrescriptionItem[];
  fileRefs: FileRef[];
  type: 'normal' | 'emergency';
  hash: string;        // SHA-256 of content + prevHash
  prevHash: string;
  signature: string;   // Doctor's simulated digital signature
  isCorrection?: boolean;
  correctionFor?: string;   // ID of the record this corrects
  correctionReason?: string;
}

/* ── Consent Grant ────────────────────────────────────────── */
export interface Consent {
  id: string;
  patientId: string;   // FK → Patient.id
  // patientName removed; derive via patients.find(p => p.id === patientId)?.name
  doctorId: string;    // FK → Doctor.id
  // doctorName removed; derive via doctors.find(d => d.id === doctorId)?.name
  // hospitalName removed; derive via doctor → hospital chain
  scope: string;       // 'All Records' | 'Only Vitals & Prescriptions' | 'Critical Summary Only'
  purpose: string;
  start: string;
  end: string;
  status: 'Requested' | 'Approved' | 'Denied' | 'Expired' | 'Revoked';
}

/* ── Emergency Intake Case ────────────────────────────────── */
export interface EmergencyCase {
  id: string;              // ER-YYYY-XXXXXX
  status: 'Active' | 'Resolved';
  approxAge?: string;
  sex?: string;
  location?: string;
  timeFound?: string;
  observations?: string;
  linkedPatientId?: string;   // null until identity confirmed
  linkedPatientName?: string; // snapshotted at time of linkage (audit-safe)
  linkedAt?: string;
}

/* ── Emergency Break-Glass Access Token ──────────────────── */
export interface EmergencyAccess {
  id: string;
  caseId?: string;
  patientId?: string;
  patientName?: string;    // snapshotted at time of grant
  providerId: string;
  providerName: string;    // snapshotted at time of grant
  hospitalName: string;    // snapshotted at time of grant
  justification: string;
  grantedAt: string;
  expiresAt: string;
}

/* ── Audit Log Entry (append-only, hash-chained) ─────────── */
export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;   // RETAINED: audit trails snapshot names at event time
  actorRole: string;   // 'Patient' | 'Doctor' | 'Hospital Admin' | 'Government Admin' | 'Emergency Responder'
  targetId: string;
  targetName: string;  // RETAINED: audit trails snapshot names at event time
  action: string;
  timestamp: string;
  reason: string;
  details?: string;
  hash: string;
  prevHash: string;
}
