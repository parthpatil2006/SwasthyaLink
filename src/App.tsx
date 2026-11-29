import React, { useState, useEffect } from 'react';
import { Patient, Doctor, Hospital, MedicalRecord, Consent, AuditLog, EmergencyCase } from './types';
import {
  initialPatients,
  initialDoctors,
  initialHospitals,
  generateInitialRecords,
  initialConsents,
  generateInitialAudits,
  initialEmergencyCases,
  SCHEMA_VERSION,
} from './mockData';
import { Walkthrough } from './components/Walkthrough';
import { PatientPortal } from './components/PatientPortal';
import { DoctorPortal } from './components/DoctorPortal';
import { HospitalPortal } from './components/HospitalPortal';
import { GovernmentPortal } from './components/GovernmentPortal';
import { EmergencyPortal } from './components/EmergencyPortal';
import { calculateRecordHash, generateDoctorSignature, calculateAuditHash } from './utils/crypto';
import { getDoctorName, getPatientName, getHospitalName } from './utils/resolve';
import { Shield, Sun, Moon, Database } from 'lucide-react';
import { dbService } from './services/db';
import { SupabaseHealth } from './services/supabase';

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

/** Check saved schema version; wipe localStorage if stale */
function initFromStorage<T>(key: string, fallback: T): T {
  try {
    const version = localStorage.getItem('sl_schema_version');
    if (version !== String(SCHEMA_VERSION)) {
      localStorage.clear();
      localStorage.setItem('sl_schema_version', String(SCHEMA_VERSION));
      return fallback;
    }
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const App: React.FC = () => {
  /* ── Persisted Database State ─────────────────────────── */
  const [patients,       setPatients]       = useState<Patient[]>(      () => initFromStorage('sl_patients',        initialPatients));
  const [doctors,        setDoctors]        = useState<Doctor[]>(       () => initFromStorage('sl_doctors',         initialDoctors));
  const [hospitals,      setHospitals]      = useState<Hospital[]>(     () => initFromStorage('sl_hospitals',       initialHospitals));
  const [records,        setRecords]        = useState<MedicalRecord[]>(() => initFromStorage('sl_records',         generateInitialRecords()));
  const [consents,       setConsents]       = useState<Consent[]>(      () => initFromStorage('sl_consents',        initialConsents));
  const [auditLogs,      setAuditLogs]      = useState<AuditLog[]>(     () => initFromStorage('sl_audit_logs',      generateInitialAudits()));
  const [emergencyCases, setEmergencyCases] = useState<EmergencyCase[]>(() => initFromStorage('sl_emergency_cases', initialEmergencyCases));

  /* ── UI State ─────────────────────────────────────────── */
  const [activeRole,      setActiveRole]      = useState<'Patient' | 'Doctor' | 'Hospital Admin' | 'Government Admin' | 'Emergency Responder'>('Patient');
  const [currentStep,     setCurrentStep]     = useState<number>(1);
  const [darkMode,        setDarkMode]        = useState<boolean>(true);
  const [scannedPatient,  setScannedPatient]  = useState<Patient | null>(null);
  const [isTampered,      setIsTampered]      = useState<boolean>(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchId,        setSearchId]        = useState('');
  const [supabaseStatus,  setSupabaseStatus]  = useState<SupabaseHealth>({
    connected: false,
    tablesReady: false,
    message: 'Checking Supabase cloud database...',
  });

  /* ── Initial Load: Synchronize from Supabase Cloud ─────── */
  useEffect(() => {
    let mounted = true;
    async function syncFromSupabase() {
      try {
        const health = await dbService.checkHealth();
        if (!mounted) return;
        setSupabaseStatus(health);

        if (health.tablesReady) {
          const cloudData = await dbService.fetchAll();
          if (cloudData && mounted) {
            if (cloudData.patients.length > 0) setPatients(cloudData.patients);
            if (cloudData.doctors.length > 0) setDoctors(cloudData.doctors);
            if (cloudData.hospitals.length > 0) setHospitals(cloudData.hospitals);
            if (cloudData.records.length > 0) setRecords(cloudData.records);
            if (cloudData.consents.length > 0) setConsents(cloudData.consents);
            if (cloudData.auditLogs.length > 0) setAuditLogs(cloudData.auditLogs);
            if (cloudData.emergencyCases.length > 0) setEmergencyCases(cloudData.emergencyCases);
          }
        }
      } catch (err) {
        console.warn('Supabase sync notice:', err);
      }
    }
    syncFromSupabase();
    return () => { mounted = false; };
  }, []);

  /* ── Persist to localStorage ──────────────────────────── */
  useEffect(() => {
    localStorage.setItem('sl_schema_version',  String(SCHEMA_VERSION));
    localStorage.setItem('sl_patients',        JSON.stringify(patients));
    localStorage.setItem('sl_doctors',         JSON.stringify(doctors));
    localStorage.setItem('sl_hospitals',       JSON.stringify(hospitals));
    localStorage.setItem('sl_records',         JSON.stringify(records));
    localStorage.setItem('sl_consents',        JSON.stringify(consents));
    localStorage.setItem('sl_audit_logs',      JSON.stringify(auditLogs));
    localStorage.setItem('sl_emergency_cases', JSON.stringify(emergencyCases));
  }, [patients, doctors, hospitals, records, consents, auditLogs, emergencyCases]);

  /* ── Dark mode toggle ─────────────────────────────────── */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  /* ── Audit log helper ─────────────────────────────────── */
  const logAuditEvent = (
    actorId: string, actorName: string, actorRole: string,
    targetId: string, targetName: string,
    action: string, reason: string, details?: string
  ) => {
    setAuditLogs(prev => {
      const prevLog = prev[prev.length - 1];
      const prevHash = prevLog ? prevLog.hash : GENESIS_HASH;
      const raw = { id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, actorId, actorName, actorRole, targetId, targetName, action, timestamp: new Date().toISOString(), reason, details, prevHash };
      const hash = calculateAuditHash(raw, prevHash);
      const newLog = { ...raw, hash };
      dbService.insertAuditLog(newLog);
      return [...prev, newLog];
    });
  };

  /* ── Callback: Verify hospital/doctor onboarding ─────── */
  const handleVerifyProvider = (type: 'hospital' | 'doctor', id: string) => {
    if (type === 'hospital') {
      setHospitals(prev => prev.map(h => h.id === id ? { ...h, verified: true } : h));
      const name = getHospitalName(id, hospitals);
      logAuditEvent('gov-admin', 'Gov Admin Panel', 'Government Admin', id, name, 'Verify Provider Hospital', 'Credentials audit verified successfully.');
    } else {
      setDoctors(prev => prev.map(d => d.id === id ? { ...d, verified: true } : d));
      const name = getDoctorName(id, doctors);
      logAuditEvent('gov-admin', 'Gov Admin Panel', 'Government Admin', id, name, 'Verify Provider Doctor', 'License verified against Medical Registry.');
    }
    dbService.verifyProvider(type, id);
  };

  /* ── Callback: Patient approves consent ──────────────── */
  const handleApproveConsent = (consentId: string) => {
    let updatedConsent: Consent | undefined;
    setConsents(prev => prev.map(c => {
      if (c.id === consentId) {
        updatedConsent = {
          ...c,
          status: 'Approved' as const,
          start: new Date().toISOString(),
          end: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        };
        return updatedConsent;
      }
      return c;
    }));
    if (updatedConsent) {
      dbService.updateConsent(updatedConsent);
    }
    const c = consents.find(x => x.id === consentId);
    if (c) {
      const patName = getPatientName(c.patientId, patients);
      const docName = getDoctorName(c.doctorId, doctors);
      logAuditEvent(c.patientId, patName, 'Patient', consentId, `Consent ${consentId}`, 'Approve Consent', `Approved access for ${docName}.`);
    }
  };

  /* ── Callback: Patient denies consent ────────────────── */
  const handleDenyConsent = (consentId: string) => {
    let updatedConsent: Consent | undefined;
    setConsents(prev => prev.map(c => {
      if (c.id === consentId) {
        updatedConsent = { ...c, status: 'Denied' as const };
        return updatedConsent;
      }
      return c;
    }));
    if (updatedConsent) {
      dbService.updateConsent(updatedConsent);
    }
    const c = consents.find(x => x.id === consentId);
    if (c) {
      const patName = getPatientName(c.patientId, patients);
      const docName = getDoctorName(c.doctorId, doctors);
      logAuditEvent(c.patientId, patName, 'Patient', consentId, `Consent ${consentId}`, 'Deny Consent', `Denied access from ${docName}.`);
    }
  };

  /* ── Callback: Patient revokes consent ───────────────── */
  const handleRevokeConsent = (consentId: string) => {
    let updatedConsent: Consent | undefined;
    setConsents(prev => prev.map(c => {
      if (c.id === consentId) {
        updatedConsent = { ...c, status: 'Revoked' as const };
        return updatedConsent;
      }
      return c;
    }));
    if (updatedConsent) {
      dbService.updateConsent(updatedConsent);
    }
    const c = consents.find(x => x.id === consentId);
    if (c) {
      const patName = getPatientName(c.patientId, patients);
      const docName = getDoctorName(c.doctorId, doctors);
      logAuditEvent(c.patientId, patName, 'Patient', consentId, `Consent ${consentId}`, 'Revoke Consent', `Revoked active access from ${docName}.`);
    }
  };

  /* ── Callback: Update emergency-visible fields ────────── */
  const handleUpdateEmergencyFields = (visibleFields: string[]) => {
    setPatients(prev => prev.map(p => p.id === 'p-1' ? { ...p, emergencyVisibleFields: visibleFields } : p));
    dbService.updatePatientEmergencyFields('p-1', visibleFields);
    logAuditEvent('p-1', 'Aarav Deshmukh', 'Patient', 'p-1', 'Aarav Deshmukh', 'Update Emergency Settings', 'Modified emergency-visible sections on health card.');
  };

  /* ── Callback: Doctor requests consent ───────────────── */
  const handleRequestConsent = (patientId: string, purpose: string, scope: string) => {
    const currentDoctor = doctors[0];
    const newConsent: Consent = {
      id: `c-${Date.now()}`,
      patientId,
      doctorId: currentDoctor.id,
      scope,
      purpose,
      start: '',
      end: '',
      status: 'Requested',
    };
    setConsents(prev => [...prev, newConsent]);
    dbService.insertConsent(newConsent);
    const patName = getPatientName(patientId, patients);
    logAuditEvent(currentDoctor.id, currentDoctor.name, 'Doctor', patientId, patName, 'Request Consent', `Request submitted for scope: ${scope}, purpose: ${purpose}.`);
  };

  /* ── Callback: Doctor Break-Glass override ───────────── */
  const handleEmergencyAccess = (patientId: string, justification: string) => {
    const pat = patients.find(p => p.id === patientId);
    if (!pat) return;
    const currentDoctor = doctors[0];

    logAuditEvent(currentDoctor.id, currentDoctor.name, 'Doctor', patientId, pat.name, 'Emergency Break-Glass Override', `Justification: ${justification}`);

    const emConsent: Consent = {
      id: `c-em-${Date.now()}`,
      patientId,
      doctorId: currentDoctor.id,
      scope: 'Critical Summary Only',
      purpose: `Emergency Break-Glass: ${justification}`,
      start: new Date().toISOString(),
      end: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1-hour token
      status: 'Approved',
    };
    setConsents(prev => [...prev, emConsent]);
    dbService.insertConsent(emConsent);
  };

  /* ── Callback: Doctor creates a medical record ────────── */
  const handleCreateRecord = (recordData: {
    patientId: string;
    symptoms: string;
    vitals: { bp: string; pulse: string; temperature: string; sugar?: string; weight?: string };
    diagnoses: { code: string; description: string }[];
    prescriptions: { medicineName: string; dosage: string; duration: string; instructions?: string }[];
    isCorrection?: boolean;
    correctionFor?: string;
    correctionReason?: string;
  }) => {
    const currentDoctor = doctors.find(d => d.hospitalId === hospitals[0].id) || doctors[0];
    const lastRecord = records[records.length - 1];
    const prevHash = lastRecord ? lastRecord.hash : GENESIS_HASH;

    const newRecordRaw: Omit<MedicalRecord, 'hash' | 'signature'> = {
      id: `mr-${Date.now()}`,
      patientId: recordData.patientId,
      doctorId: currentDoctor.id,
      hospitalId: currentDoctor.hospitalId,
      timestamp: new Date().toISOString(),
      symptoms: recordData.symptoms,
      vitals: recordData.vitals,
      diagnoses: recordData.diagnoses,
      prescriptions: recordData.prescriptions,
      fileRefs: [],
      type: 'normal',
      isCorrection: recordData.isCorrection,
      correctionFor: recordData.correctionFor,
      correctionReason: recordData.correctionReason,
      prevHash,
    };

    const hash = calculateRecordHash(newRecordRaw, prevHash);
    const signature = generateDoctorSignature(currentDoctor.id, hash);
    const finalRecord: MedicalRecord = { ...newRecordRaw, hash, signature };
    setRecords(prev => [...prev, finalRecord]);
    dbService.insertRecord(finalRecord);

    const patName = getPatientName(recordData.patientId, patients);
    logAuditEvent(
      currentDoctor.id, currentDoctor.name, 'Doctor',
      recordData.patientId, patName,
      recordData.isCorrection ? 'Commit Record Correction' : 'Commit Medical Record',
      recordData.isCorrection
        ? `Signed correction for Record ${recordData.correctionFor}. Reason: ${recordData.correctionReason}`
        : `Signed record: ${recordData.diagnoses[0]?.description}`
    );
  };

  /* ── Callback: First responder — unknown patient ─────── */
  const handleCreateEmergencyCase = (caseData: {
    sex: string; approxAge: string; location: string;
    timeFound: string; observations: string;
  }) => {
    const caseId = `ER-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const newCase: EmergencyCase = {
      id: caseId, status: 'Active',
      approxAge: caseData.approxAge, sex: caseData.sex,
      location: caseData.location, timeFound: caseData.timeFound,
      observations: caseData.observations,
    };
    setEmergencyCases(prev => [...prev, newCase]);
    dbService.insertEmergencyCase(newCase);
    logAuditEvent('emt-04', 'Paramedic Joshi (EMT-04)', 'Emergency Responder', caseId, `Emergency Case ${caseId}`, 'Create Emergency Intake Case', `Unidentified patient found at ${caseData.location}.`);
  };

  /* ── Callback: Hospital Admin links case to patient ──── */
  const handleLinkEmergencyCase = (caseId: string, patientId: string) => {
    const pat = patients.find(p => p.id === patientId);
    if (!pat) return;
    let linkedCase: EmergencyCase | undefined;
    setEmergencyCases(prev => prev.map(c => {
      if (c.id === caseId) {
        linkedCase = {
          ...c,
          status: 'Resolved' as const,
          linkedPatientId: patientId,
          linkedPatientName: pat.name,
          linkedAt: new Date().toISOString(),
        };
        return linkedCase;
      }
      return c;
    }));
    if (linkedCase) {
      dbService.updateEmergencyCase(linkedCase);
    }
    setRecords(prev => prev.map(r => r.patientId === caseId ? { ...r, patientId } : r));
    logAuditEvent('hosp-admin-h-1', 'Sahyadri Admin', 'Hospital Admin', patientId, pat.name, 'Link Emergency Case Identity', `Case ${caseId} linked to ABHA ID: ${pat.healthId}.`);
  };

  /* ── Callback: EMT scans QR token ────────────────────── */
  const handleScanQRToken = (token: string) => {
    const pat = patients.find(p => p.qrToken === token);
    if (pat) {
      setScannedPatient(pat);
      logAuditEvent('emt-04', 'Paramedic Joshi (EMT-04)', 'Emergency Responder', pat.id, pat.name, 'Scan Secure QR Token', 'Verified QR bracelet against registry.');
    }
  };

  const handleClearScan = () => setScannedPatient(null);

  /* ── Callback: Simulate DB tamper (USP) ──────────────── */
  const handleSimulateTamper = () => {
    setIsTampered(true);
    setRecords(prev => {
      const copy = [...prev];
      if (copy[1]) {
        copy[1] = {
          ...copy[1],
          symptoms: 'COMPROMISED: Maliciously edited block data.',
          vitals: { ...copy[1].vitals, bp: '190/110' },
          prescriptions: [{ medicineName: 'Insulin Glargine 50U', dosage: '0-0-1', duration: '90 days', instructions: 'Before bed' }],
        };
      }
      return copy;
    });
  };

  /* ── Callback: Restore after tamper ──────────────────── */
  const handleRestoreTamper = () => {
    setIsTampered(false);
    setRecords(generateInitialRecords());
  };

  /* ── Callback: Hard reset ─────────────────────────────── */
  const handleReset = () => {
    localStorage.clear();
    setPatients(initialPatients); setDoctors(initialDoctors); setHospitals(initialHospitals);
    setRecords(generateInitialRecords()); setConsents(initialConsents); setAuditLogs(generateInitialAudits());
    setEmergencyCases(initialEmergencyCases); setCurrentStep(1); setActiveRole('Patient');
    setIsTampered(false); setScannedPatient(null); setSelectedPatient(null); setSearchId('');
  };

  /* ── Callback: Walkthrough step executor ─────────────── */
  const handleExecuteStep = (stepNumber: number) => {
    setCurrentStep(stepNumber);
    switch (stepNumber) {
      case 1:  setActiveRole('Patient'); setPatients(initialPatients); break;
      case 2:
        setActiveRole('Government Admin');
        setDoctors(prev => prev.map((d, i) => i === 1 ? { ...d, verified: false } : d));
        break;
      case 3:
        setActiveRole('Doctor');
        setSearchId('12-3456-7890-1234');
        setSelectedPatient(patients.find(p => p.id === 'p-1') || null);
        break;
      case 4:
        setActiveRole('Patient');
        setConsents(prev => {
          const exists = prev.find(c => c.id === 'c-3');
          const newC: Consent = { id: 'c-3', patientId: 'p-1', doctorId: doctors[0].id, scope: 'All Records', purpose: 'Routine Follow-up', start: '', end: '', status: 'Requested' };
          return exists ? prev.map(c => c.id === 'c-3' ? newC : c) : [...prev, newC];
        });
        break;
      case 5:
        setActiveRole('Doctor');
        setSearchId('12-3456-7890-1234');
        setSelectedPatient(patients.find(p => p.id === 'p-1') || null);
        setConsents(prev => prev.map(c => c.id === 'c-3' ? { ...c, status: 'Approved' as const, start: new Date().toISOString(), end: new Date(Date.now() + 90 * 86400000).toISOString() } : c));
        handleCreateRecord({ patientId: 'p-1', symptoms: 'Routine review. BP elevated. Mild headache.', vitals: { bp: '145/95', pulse: '76', temperature: '98.4' }, diagnoses: [{ code: 'I10', description: 'Essential (primary) hypertension' }], prescriptions: [{ medicineName: 'Amlodipine 5mg', dosage: '1-0-0', duration: '30 days', instructions: 'Morning after food' }] });
        break;
      case 6:  setActiveRole('Patient'); break;
      case 7:  setActiveRole('Doctor'); setSearchId('98-7654-3210-9876'); setSelectedPatient(patients.find(p => p.id === 'p-2') || null); break;
      case 8:  setActiveRole('Emergency Responder'); break;
      case 9:  setActiveRole('Emergency Responder'); break;
      case 10:
        setActiveRole('Doctor');
        setSearchId('12-3456-7890-1234');
        setSelectedPatient(patients.find(p => p.id === 'p-1') || null);
        setConsents(prev => prev.map(c => c.patientId === 'p-1' ? { ...c, status: 'Expired' as const } : c));
        break;
      case 11:
        setActiveRole('Doctor');
        setSelectedPatient(patients.find(p => p.id === 'p-1') || null);
        handleEmergencyAccess('p-1', 'Road accident victim. Unconscious on arrival.');
        break;
      case 12: setActiveRole('Government Admin'); break;
      case 13:
        setActiveRole('Hospital Admin');
        if (!emergencyCases.some(c => c.id === 'ER-2026-000451')) {
          setEmergencyCases(prev => [...prev, { id: 'ER-2026-000451', status: 'Active', approxAge: '30s', sex: 'Male', location: 'Pune-Bangalore Highway', timeFound: '2026-08-30 08:30', observations: 'Car accident victim, unconscious.' }]);
        }
        break;
      case 14: setActiveRole('Patient'); break;
      case 15: setActiveRole('Doctor'); setSearchId('12-3456-7890-1234'); setSelectedPatient(patients.find(p => p.id === 'p-1') || null); break;
    }
    if (stepNumber < 15) setCurrentStep(stepNumber + 1);
  };

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div className={`app-container ${darkMode ? 'dark' : ''}`}>

      {/* Guided Walkthrough Sidebar */}
      <Walkthrough currentStep={currentStep} onExecuteStep={handleExecuteStep} onReset={handleReset} />

      {/* Main Workspace */}
      <div className="portal-content">

        {/* Header Bar */}
        <div className="portal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="portal-header-brand">
              <Shield style={{ width: 18, height: 18 }} />
              SwasthyaLink
            </div>

            <a
              href="https://supabase.com/dashboard/project/zyqikzvuzpbxignmulfw/sql/new"
              target="_blank"
              rel="noopener noreferrer"
              title={`${supabaseStatus.message} (Click to open Supabase SQL Editor)`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: '999px',
                textDecoration: 'none',
                backgroundColor: supabaseStatus.tablesReady
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'rgba(245, 158, 11, 0.12)',
                color: supabaseStatus.tablesReady ? '#10b981' : '#f59e0b',
                border: `1px solid ${
                  supabaseStatus.tablesReady
                    ? 'rgba(16, 185, 129, 0.25)'
                    : 'rgba(245, 158, 11, 0.25)'
                }`,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  backgroundColor: supabaseStatus.tablesReady ? '#10b981' : '#f59e0b',
                  boxShadow: `0 0 6px ${supabaseStatus.tablesReady ? '#10b981' : '#f59e0b'}`,
                }}
              />
              <Database style={{ width: 12, height: 12 }} />
              {supabaseStatus.tablesReady ? 'Supabase Connected' : 'Supabase (Run SQL)'}
            </a>
          </div>

          {/* Role Switcher */}
          <div className="segmented-control">
            {(['Patient', 'Doctor', 'Hospital Admin', 'Government Admin', 'Emergency Responder'] as const).map(role => (
              <button
                key={role}
                className={`segmented-btn ${activeRole === role ? 'active' : ''}`}
                onClick={() => { setActiveRole(role); setSelectedPatient(null); }}
              >
                {role === 'Hospital Admin' ? 'Hospital' : role === 'Government Admin' ? 'Gov Admin' : role === 'Emergency Responder' ? 'Responder' : role}
              </button>
            ))}
          </div>

          {/* Dark Mode Toggle */}
          <button
            className="btn btn-ghost btn-sm"
            style={{ borderRadius: '50%', width: 34, height: 34, padding: 0 }}
            onClick={() => setDarkMode(d => !d)}
            title="Toggle dark mode"
          >
            {darkMode ? <Sun style={{ width: 16, height: 16 }} /> : <Moon style={{ width: 16, height: 16 }} />}
          </button>
        </div>

        {/* Portal Views */}
        <div className="portal-scroll">
          {activeRole === 'Patient' && (
            <PatientPortal
              patient={patients.find(p => p.id === 'p-1') || patients[0]}
              records={records}
              consents={consents}
              auditLogs={auditLogs}
              doctors={doctors}
              hospitals={hospitals}
              onApproveConsent={handleApproveConsent}
              onDenyConsent={handleDenyConsent}
              onRevokeConsent={handleRevokeConsent}
              onUpdateEmergencyFields={handleUpdateEmergencyFields}
            />
          )}

          {activeRole === 'Doctor' && (
            <DoctorPortal
              doctor={doctors[0]}
              patients={patients}
              records={records}
              consents={consents}
              doctors={doctors}
              hospitals={hospitals}
              searchId={searchId}
              setSearchId={setSearchId}
              selectedPatient={selectedPatient}
              setSelectedPatient={setSelectedPatient}
              onRequestConsent={handleRequestConsent}
              onEmergencyAccess={handleEmergencyAccess}
              onCreateRecord={handleCreateRecord}
            />
          )}

          {activeRole === 'Hospital Admin' && (
            <HospitalPortal
              hospital={hospitals[0]}
              hospitals={hospitals}
              doctors={doctors}
              emergencyCases={emergencyCases}
              patients={patients}
              onAddDoctor={(data) => {
                const newDoc: Doctor = { id: `d-${Date.now()}`, hospitalId: hospitals[0].id, verified: false, ...data };
                setDoctors(prev => [...prev, newDoc]);
              }}
              onLinkEmergencyCase={handleLinkEmergencyCase}
            />
          )}

          {activeRole === 'Government Admin' && (
            <GovernmentPortal
              hospitals={hospitals}
              doctors={doctors}
              patients={patients}
              records={records}
              consents={consents}
              auditLogs={auditLogs}
              onVerifyProvider={handleVerifyProvider}
              onSimulateTamper={handleSimulateTamper}
              onRestoreTamper={handleRestoreTamper}
              isTampered={isTampered}
            />
          )}

          {activeRole === 'Emergency Responder' && (
            <EmergencyPortal
              patients={patients}
              emergencyCases={emergencyCases}
              onCreateEmergencyCase={handleCreateEmergencyCase}
              onScanQRToken={handleScanQRToken}
              scannedPatient={scannedPatient}
              onClearScan={handleClearScan}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default App;
