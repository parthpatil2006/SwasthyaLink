/**
 * SwasthyaLink — Runtime Entity Resolver
 *
 * Since Doctor, MedicalRecord, and Consent no longer store denormalized
 * name strings, these helpers resolve display names from foreign key IDs
 * at render time — mimicking a relational JOIN operation.
 */

import { Doctor, Hospital, Patient, MedicalRecord, Consent } from '../types';

/* ── Primary Entity Lookups ─────────────────────────────── */

export function resolveDoctor(doctorId: string, doctors: Doctor[]): Doctor | undefined {
  return doctors.find(d => d.id === doctorId);
}

export function resolveHospital(hospitalId: string, hospitals: Hospital[]): Hospital | undefined {
  return hospitals.find(h => h.id === hospitalId);
}

export function resolvePatient(patientId: string, patients: Patient[]): Patient | undefined {
  return patients.find(p => p.id === patientId);
}

export function resolveHospitalForDoctor(doctor: Doctor, hospitals: Hospital[]): Hospital | undefined {
  return hospitals.find(h => h.id === doctor.hospitalId);
}

/* ── Display Name Getters ───────────────────────────────── */

export function getDoctorName(doctorId: string, doctors: Doctor[]): string {
  return resolveDoctor(doctorId, doctors)?.name ?? `[Doctor ${doctorId}]`;
}

export function getHospitalName(hospitalId: string, hospitals: Hospital[]): string {
  return resolveHospital(hospitalId, hospitals)?.name ?? `[Facility ${hospitalId}]`;
}

export function getPatientName(patientId: string, patients: Patient[]): string {
  return resolvePatient(patientId, patients)?.name ?? `[Patient ${patientId}]`;
}

/** Get the hospital name for a doctor via Doctor → Hospital join */
export function getDoctorHospitalName(
  doctorId: string,
  doctors: Doctor[],
  hospitals: Hospital[]
): string {
  const doctor = resolveDoctor(doctorId, doctors);
  if (!doctor) return `[Facility for ${doctorId}]`;
  return getHospitalName(doctor.hospitalId, hospitals);
}

/* ── Consent Display Resolvers ──────────────────────────── */

export function getConsentPatientName(consent: Consent, patients: Patient[]): string {
  return getPatientName(consent.patientId, patients);
}

export function getConsentDoctorName(consent: Consent, doctors: Doctor[]): string {
  return getDoctorName(consent.doctorId, doctors);
}

export function getConsentHospitalName(
  consent: Consent,
  doctors: Doctor[],
  hospitals: Hospital[]
): string {
  return getDoctorHospitalName(consent.doctorId, doctors, hospitals);
}

/* ── Medical Record Display Resolvers ───────────────────── */

export function getRecordDoctorName(record: MedicalRecord, doctors: Doctor[]): string {
  return getDoctorName(record.doctorId, doctors);
}

export function getRecordHospitalName(
  record: MedicalRecord,
  doctors: Doctor[],
  hospitals: Hospital[]
): string {
  return getHospitalName(record.hospitalId, hospitals);
}

/* ── Batch / Aggregation Helpers ────────────────────────── */

/** Returns the active (Approved, non-expired) consents for a given patient + doctor pair */
export function getActiveConsent(
  patientId: string,
  doctorId: string,
  consents: Consent[]
): Consent | undefined {
  const now = new Date();
  return consents.find(c =>
    c.patientId === patientId &&
    c.doctorId === doctorId &&
    c.status === 'Approved' &&
    (c.end === '' || new Date(c.end) > now)
  );
}
