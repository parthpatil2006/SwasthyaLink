import React, { useState } from 'react';
import { Doctor, Patient, MedicalRecord, Consent, Hospital } from '../types';
import { Search, ShieldAlert, FileText, CheckCircle, Plus, Trash, AlertTriangle, Key, History, Activity, Sparkles, Clock } from 'lucide-react';
import { getDoctorName, getHospitalName } from '../utils/resolve';

interface DoctorPortalProps {
  doctor: Doctor;
  patients: Patient[];
  records: MedicalRecord[];
  consents: Consent[];
  doctors?: Doctor[];
  hospitals?: Hospital[];
  searchId: string;
  setSearchId: (id: string) => void;
  selectedPatient: Patient | null;
  setSelectedPatient: (p: Patient | null) => void;
  onRequestConsent: (patientId: string, purpose: string, scope: string, durationDays: number) => void;
  onEmergencyAccess: (patientId: string, justification: string) => void;
  onCreateRecord: (recordData: {
    patientId: string;
    symptoms: string;
    vitals: { bp: string; pulse: string; temperature: string; sugar?: string; weight?: string };
    diagnoses: { code: string; description: string }[];
    prescriptions: { medicineName: string; dosage: string; duration: string; instructions?: string }[];
    isCorrection?: boolean;
    correctionFor?: string;
    correctionReason?: string;
  }) => void;
}

export const DoctorPortal: React.FC<DoctorPortalProps> = ({
  doctor,
  patients,
  records,
  consents,
  doctors,
  hospitals,
  searchId,
  setSearchId,
  selectedPatient,
  setSelectedPatient,
  onRequestConsent,
  onEmergencyAccess,
  onCreateRecord,
}) => {
  
  // Consent configuration states
  const [consentPurpose, setConsentPurpose] = useState('Routine Follow-up');
  const [consentScope, setConsentScope] = useState('All Records');
  const [consentDuration, setConsentDuration] = useState(1); // 1 day
  
  // Emergency justification
  const [emergencyJustification, setEmergencyJustification] = useState('Unconscious patient - Road Accident');
  
  // New Consultation Form States
  const [symptoms, setSymptoms] = useState('');
  const [bp, setBp] = useState('120/80');
  const [pulse, setPulse] = useState('72');
  const [temp, setTemp] = useState('98.6');
  const [sugar, setSugar] = useState('');
  const [weight, setWeight] = useState('');
  const [icdCode, setIcdCode] = useState('I10');
  const [icdDesc, setIcdDesc] = useState('Essential (primary) hypertension');
  
  const [prescriptions, setPrescriptions] = useState<{ medicineName: string; dosage: string; duration: string; instructions?: string }[]>([]);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('1-0-1');
  const [newMedDuration, setNewMedDuration] = useState('5 days');
  const [newMedInst, setNewMedInst] = useState('After food');

  // Correction Mode States
  const [correctionMode, setCorrectionMode] = useState(false);
  const [correctionRecordId, setCorrectionRecordId] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');

  // Handle patient lookup
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = searchId.trim();
    const match = patients.find(p => p.healthId === cleanId || p.name.toLowerCase() === cleanId.toLowerCase());
    if (match) {
      setSelectedPatient(match);
      // Reset form states
      setSymptoms('');
      setPrescriptions([]);
      setCorrectionMode(false);
      setCorrectionRecordId('');
    } else {
      alert('Patient not found in the national registry.');
      setSelectedPatient(null);
    }
  };

  // Add prescription item to local array
  const addPrescriptionItem = () => {
    if (!newMedName.trim()) return;
    setPrescriptions([...prescriptions, {
      medicineName: newMedName,
      dosage: newMedDosage,
      duration: newMedDuration,
      instructions: newMedInst
    }]);
    setNewMedName('');
  };

  // Remove prescription item
  const removePrescriptionItem = (index: number) => {
    setPrescriptions(prescriptions.filter((_, idx) => idx !== index));
  };

  // Submit new consultation record
  const handleSubmitRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    
    onCreateRecord({
      patientId: selectedPatient.id,
      symptoms,
      vitals: { bp, pulse, temperature: temp, sugar: sugar || undefined, weight: weight || undefined },
      diagnoses: [{ code: icdCode, description: icdDesc }],
      prescriptions,
      isCorrection: correctionMode,
      correctionFor: correctionMode ? correctionRecordId : undefined,
      correctionReason: correctionMode ? correctionReason : undefined,
    });

    // Reset Form
    setSymptoms('');
    setPrescriptions([]);
    setCorrectionMode(false);
    setCorrectionRecordId('');
    alert(correctionMode ? 'Record correction submitted & signed!' : 'New consultation record committed & signed!');
  };

  // Check access authorization status
  const getAccessStatus = () => {
    if (!selectedPatient) return 'none';
    
    // Check approved consents
    const approved = consents.find(
      c => c.patientId === selectedPatient.id && 
           c.doctorId === doctor.id && 
           c.status === 'Approved'
    );
    if (approved) return 'authorized';

    // Check emergency break-glass active tokens (mocked check)
    const emergencyActive = consents.some(
      c => c.patientId === selectedPatient.id && 
           c.doctorId === doctor.id && 
           c.status === 'Expired' && 
           c.purpose.includes('Emergency') // For demo, expired emergency indicates emergency summary release
    );

    // Filter consents requested but pending
    const requested = consents.find(
      c => c.patientId === selectedPatient.id && 
           c.doctorId === doctor.id && 
           c.status === 'Requested'
    );
    if (requested) return 'requested';

    return 'denied';
  };

  const accessStatus = getAccessStatus();
  
  // Records search patient has
  const patientRecords = selectedPatient ? records.filter(r => r.patientId === selectedPatient.id) : [];

  return (
    <div style={{ padding: '2rem' }}>
      {/* Top Welcome Bar */}
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>LICENSED MEDICAL PROVIDER PORTAL</span>
          <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Dr. {doctor.name}</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Specialty: <strong>{doctor.specialty}</strong> | Facility: <strong>{hospitals ? getHospitalName(doctor.hospitalId, hospitals) : 'Healthcare Facility'}</strong>
          </p>
        </div>
        <div>
          {doctor.verified ? (
            <span className="badge badge-success">Verified Credentials</span>
          ) : (
            <span className="badge badge-danger">Verification Pending</span>
          )}
        </div>
      </div>

      {/* Patient Registry Search Form */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>National Health ID / ABHA Registry Search</h3>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '0.75rem', top: '0.65rem', width: '16px', height: '16px', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search by Health ID (e.g., 12-3456-7890-1234) or Full Name..." 
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          <button type="submit" className="btn btn-primary">Search Registry</button>
        </form>
      </div>

      {/* Selected Patient Workspace */}
      {selectedPatient ? (
        <div>
          <div className="card flex-between" style={{ borderLeft: '4px solid var(--accent-blue)', marginBottom: '1.5rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>PATIENT FOUND</span>
              <h2 style={{ fontSize: '1.25rem', margin: '0.1rem 0' }}>{selectedPatient.name}</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                DOB: {selectedPatient.dob} ({selectedPatient.gender}) | Health ID: <code>{selectedPatient.healthId}</code>
              </p>
            </div>
            <div>
              {accessStatus === 'authorized' ? (
                <span className="badge badge-success">Access Granted</span>
              ) : accessStatus === 'requested' ? (
                <span className="badge badge-warning">Consent Pending</span>
              ) : (
                <span className="badge badge-danger">Access Locked</span>
              )}
            </div>
          </div>

          {/* If Access is Locked (Consent Denied) */}
          {accessStatus === 'denied' && (
            <div className="grid-cols-2" style={{ alignItems: 'start' }}>
              {/* Option A: Request Consent */}
              <div className="card">
                <div className="card-title-row">
                  <Key style={{ color: 'var(--accent-blue)', width: '18px', height: '18px' }} />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Request Access Consent</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Submit a digital consent request. The patient will receive a notification in their portal to approve or deny.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <div>
                    <label>CONSENT PURPOSE</label>
                    <select value={consentPurpose} onChange={e => setConsentPurpose(e.target.value)}>
                      <option value="Routine Follow-up">Routine Follow-up</option>
                      <option value="Specialist Consultation">Specialist Consultation</option>
                      <option value="Diagnostic Assessment">Diagnostic Assessment</option>
                    </select>
                  </div>
                  <div>
                    <label>ACCESS SCOPE</label>
                    <select value={consentScope} onChange={e => setConsentScope(e.target.value)}>
                      <option value="All Records">All Records (Full History)</option>
                      <option value="Only Vitals & Prescriptions">Only Vitals & Prescriptions</option>
                      <option value="Only Lab Reports">Only Lab Reports</option>
                    </select>
                  </div>
                  <div>
                    <label>DURATION (DAYS)</label>
                    <select value={consentDuration} onChange={e => setConsentDuration(Number(e.target.value))}>
                      <option value={1}>1 Day (Short visit)</option>
                      <option value={7}>7 Days (Treatment week)</option>
                      <option value={30}>30 Days (Chronic review)</option>
                    </select>
                  </div>
                </div>
                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%' }}
                  onClick={() => onRequestConsent(selectedPatient.id, consentPurpose, consentScope, consentDuration)}
                >
                  Send Access Request
                </button>
              </div>

              {/* Option B: Break-Glass Emergency Access */}
              <div className="card" style={{ borderColor: 'rgba(244,63,94,0.3)', background: 'var(--accent-rose-light)' }}>
                <div className="card-title-row">
                  <ShieldAlert style={{ color: 'var(--accent-rose)', width: '18px', height: '18px' }} />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--accent-rose)' }}>Break-Glass Emergency Access</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', opacity: 0.9, marginBottom: '1rem' }}>
                  <strong>CRITICAL OVERRIDE:</strong> Bypasses patient consent to retrieve the <em>Critical Medical Summary</em> only. Use ONLY when patient is unconscious, incompetent, or in life-threatening distress.
                </p>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ color: 'var(--accent-rose)', fontWeight: 'bold' }}>MANDATORY CLINICAL JUSTIFICATION</label>
                  <select 
                    value={emergencyJustification} 
                    onChange={e => setEmergencyJustification(e.target.value)}
                    style={{ borderColor: 'var(--accent-rose)' }}
                  >
                    <option value="Unconscious patient - Road Accident">Unconscious patient - Road Accident</option>
                    <option value="Cardiac arrest - Unconscious and unresponsive">Cardiac arrest - Unconscious and unresponsive</option>
                    <option value="Severe trauma / Shock - Unable to authenticate">Severe trauma / Shock - Unable to authenticate</option>
                    <option value="Psychiatric emergency - Incompetent patient">Psychiatric emergency - Incompetent patient</option>
                  </select>
                </div>
                <button 
                  className="btn btn-danger" 
                  style={{ width: '100%', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}
                  onClick={() => onEmergencyAccess(selectedPatient.id, emergencyJustification)}
                >
                  <AlertTriangle style={{ width: '16px', height: '16px' }} />
                  Bypass Consent (Break Glass)
                </button>
              </div>
            </div>
          )}

          {/* If Consent is Requested but Pending */}
          {accessStatus === 'requested' && (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <Clock style={{ width: '48px', height: '48px', color: 'var(--accent-amber)', margin: '0 auto 1rem', animation: 'spin 4s linear infinite' }} />
              <h3>Consent Request Pending Approval</h3>
              <p style={{ maxWidth: '500px', margin: '0.5rem auto' }}>
                We have transmitted an access request to {selectedPatient.name}. Please ask the patient to approve the request via their SwasthyaLink app.
              </p>
            </div>
          )}

          {/* If Access is Granted (Authorized) */}
          {accessStatus === 'authorized' && (
            <div className="grid-cols-2" style={{ alignItems: 'start' }}>
              
              {/* Left Column: Patient Medical History Timeline */}
              <div>
                <div className="flex-between" style={{ marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <History style={{ width: '18px', height: '18px', color: 'var(--accent-blue)' }} />
                    Medical History Timeline
                  </h3>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '70vh', overflowY: 'auto', paddingRight: '0.5rem' }}>
                  {patientRecords.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                      <FileText style={{ width: '32px', height: '32px', color: 'var(--text-muted)', margin: '0 auto 0.5rem' }} />
                      <p style={{ fontSize: '0.85rem' }}>No clinical records link to this health profile yet.</p>
                    </div>
                  ) : (
                    patientRecords.map(record => (
                      <div className="card" key={record.id} style={{ padding: '1rem', position: 'relative' }}>
                        <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                            {new Date(record.timestamp).toLocaleDateString('en-IN')}
                          </span>
                          <span className={`badge ${record.type === 'emergency' ? 'badge-danger' : 'badge-info'}`} style={{ fontSize: '0.6rem' }}>
                            {record.type.toUpperCase()}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '0.9rem', margin: '0.2rem 0' }}>
                          {record.isCorrection ? `Correction: ` : ''}{record.diagnoses[0]?.description || 'Consultation'}
                        </h4>
                        
                        {record.correctionFor && (
                          <div style={{ fontSize: '0.75rem', background: 'var(--accent-amber-light)', padding: '0.25rem 0.5rem', borderRadius: '4px', color: 'var(--accent-amber)', marginBottom: '0.5rem' }}>
                            Corrects original record (ID: <code>{record.correctionFor.slice(0, 8)}</code>)
                          </div>
                        )}

                        <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                          {record.symptoms}
                        </p>
                        
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          <span>BP: <strong>{record.vitals.bp}</strong></span>
                          <span>Pulse: <strong>{record.vitals.pulse} bpm</strong></span>
                          <span>Sugar: <strong>{record.vitals.sugar || 'N/A'}</strong></span>
                        </div>

                        {record.prescriptions.length > 0 && (
                          <div style={{ fontSize: '0.75rem', background: 'rgba(0,0,0,0.02)', padding: '0.4rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                            <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Prescribed:</div>
                            {record.prescriptions.map((m, idx) => (
                              <div key={idx}>• {m.medicineName} - {m.dosage} ({m.duration})</div>
                            ))}
                          </div>
                        )}

                        <div className="flex-between" style={{ marginTop: '0.75rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          <span>Doc: {getDoctorName(record.doctorId, doctors || [doctor])}</span>
                          <span>Sig: <code>{record.signature.slice(0, 10)}...</code></span>
                        </div>

                        {/* Open Correction Form Trigger */}
                        {record.doctorId === doctor.id && !record.isCorrection && (
                          <button 
                            className="btn btn-secondary btn-sm" 
                            style={{ position: 'absolute', bottom: '0.5rem', right: '0.5rem', fontSize: '0.65rem', padding: '0.2rem 0.4rem' }}
                            onClick={() => {
                              setCorrectionMode(true);
                              setCorrectionRecordId(record.id);
                              setSymptoms(`Correction for record dated ${new Date(record.timestamp).toLocaleDateString()}: `);
                              setIcdCode(record.diagnoses[0].code);
                              setIcdDesc(record.diagnoses[0].description);
                            }}
                          >
                            Correct This Record
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Add Consultation / Correction Record Form */}
              <div className="card">
                <div className="card-title-row">
                  <Activity style={{ color: 'var(--accent-blue)', width: '18px', height: '18px' }} />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                    {correctionMode ? 'Submit Signed Record Correction' : 'Add New Consultation Entry'}
                  </h3>
                </div>

                {correctionMode && (
                  <div className="alert alert-warning" style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', marginBottom: '1rem' }}>
                    <AlertTriangle style={{ width: '14px', height: '14px', flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong>Immutability Rule:</strong> The original medical record will NOT be deleted or modified. The system will append this correction as a new linked block in the ledger.
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitRecord}>
                  {correctionMode && (
                    <div style={{ marginBottom: '0.75rem' }}>
                      <label>REASON FOR CORRECTION</label>
                      <input 
                        type="text" 
                        placeholder="Explain the error (e.g., incorrect dosage of Metformin entered)..." 
                        value={correctionReason}
                        onChange={e => setCorrectionReason(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  <div style={{ marginBottom: '0.75rem' }}>
                    <label>CLINICAL SYMPTOMS & OBSERVATIONS</label>
                    <textarea 
                      rows={3} 
                      placeholder="Input patient chief complaints, clinical observations, physical exam details..."
                      value={symptoms}
                      onChange={e => setSymptoms(e.target.value)}
                      required
                    />
                  </div>

                  {/* Vitals Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label>BLOOD PRESSURE</label>
                      <input type="text" value={bp} onChange={e => setBp(e.target.value)} placeholder="120/80" required />
                    </div>
                    <div>
                      <label>PULSE RATE</label>
                      <input type="text" value={pulse} onChange={e => setPulse(e.target.value)} placeholder="72" required />
                    </div>
                    <div>
                      <label>TEMP (°F)</label>
                      <input type="text" value={temp} onChange={e => setTemp(e.target.value)} placeholder="98.6" required />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label>RANDOM SUGAR (OPTIONAL)</label>
                      <input type="text" value={sugar} onChange={e => setSugar(e.target.value)} placeholder="mg/dL" />
                    </div>
                    <div>
                      <label>WEIGHT (OPTIONAL)</label>
                      <input type="text" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg" />
                    </div>
                  </div>

                  {/* Diagnosis */}
                  <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label>ICD-10</label>
                      <input type="text" value={icdCode} onChange={e => setIcdCode(e.target.value)} required />
                    </div>
                    <div>
                      <label>DIAGNOSIS DESCRIPTION</label>
                      <input type="text" value={icdDesc} onChange={e => setIcdDesc(e.target.value)} required />
                    </div>
                  </div>

                  {/* Prescription Section */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.75rem', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>
                      STRUCTURED PRESCRIPTION BUILDER
                    </span>
                    <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.5rem' }}>
                      <input 
                        type="text" 
                        placeholder="Drug name..." 
                        value={newMedName} 
                        onChange={e => setNewMedName(e.target.value)}
                        style={{ flex: 2 }}
                      />
                      <input 
                        type="text" 
                        placeholder="Dosage..." 
                        value={newMedDosage} 
                        onChange={e => setNewMedDosage(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button type="button" className="btn btn-secondary btn-sm" onClick={addPrescriptionItem}>
                        <Plus style={{ width: '14px', height: '14px' }} />
                      </button>
                    </div>

                    {prescriptions.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.5rem' }}>
                        {prescriptions.map((med, idx) => (
                          <div key={idx} className="flex-between" style={{ background: 'rgba(0,0,0,0.02)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                            <span><strong>{med.medicineName}</strong> ({med.dosage}) - {med.duration}</span>
                            <button type="button" className="btn-ghost" style={{ padding: '0.1rem 0.3rem', color: 'var(--accent-rose)' }} onClick={() => removePrescriptionItem(idx)}>
                              <Trash style={{ width: '12px', height: '12px' }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit" className="btn btn-success" style={{ flex: 1, display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      <Sparkles style={{ width: '16px', height: '16px' }} />
                      Cryptographically Sign & Commit
                    </button>
                    {correctionMode && (
                      <button type="button" className="btn btn-secondary" onClick={() => {
                        setCorrectionMode(false);
                        setSymptoms('');
                      }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

            </div>
          )}

        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '5rem 0', color: 'var(--text-secondary)' }}>
          <FileText style={{ width: '64px', height: '64px', margin: '0 auto 1rem', opacity: 0.5 }} />
          <h3>No Active Patient Workspace</h3>
          <p>Please enter a patient's Health ID or Name in the search bar above to fetch their registry record.</p>
        </div>
      )}
    </div>
  );
};
