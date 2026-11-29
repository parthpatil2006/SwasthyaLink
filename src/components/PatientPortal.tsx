import React, { useState } from 'react';
import { Patient, MedicalRecord, Consent, AuditLog, Doctor, Hospital } from '../types';
import { Shield, Eye, Key, User, FileText, Check, X, AlertOctagon, Heart, Clock } from 'lucide-react';
import { verifyRecordSignature } from '../utils/crypto';
import { getDoctorName, getHospitalName, getDoctorHospitalName } from '../utils/resolve';

interface PatientPortalProps {
  patient: Patient;
  records: MedicalRecord[];
  consents: Consent[];
  auditLogs: AuditLog[];
  doctors: Doctor[];
  hospitals: Hospital[];
  onApproveConsent: (consentId: string) => void;
  onDenyConsent: (consentId: string) => void;
  onRevokeConsent: (consentId: string) => void;
  onUpdateEmergencyFields: (visibleFields: string[]) => void;
}

export const PatientPortal: React.FC<PatientPortalProps> = ({
  patient,
  records,
  consents,
  auditLogs,
  doctors,
  hospitals,
  onApproveConsent,
  onDenyConsent,
  onRevokeConsent,
  onUpdateEmergencyFields,
}) => {
  const [activeTab, setActiveTab] = useState<'timeline' | 'consent' | 'emergency' | 'audit'>('timeline');
  const [qrExpanded, setQrExpanded] = useState(false);

  // Filter records, consents, and audits belonging to this patient
  const patientRecords = records.filter(r => r.patientId === patient.id);
  const patientConsents = consents.filter(c => c.patientId === patient.id);
  const patientAudits = auditLogs.filter(a => a.targetId === patient.id || patientRecords.some(r => r.id === a.targetId));

  // Handle emergency settings checkboxes
  const handleEmergencyCheckbox = (field: string, checked: boolean) => {
    let updated = [...patient.emergencyVisibleFields];
    if (checked && !updated.includes(field)) {
      updated.push(field);
    } else if (!checked && updated.includes(field)) {
      updated = updated.filter(f => f !== field);
    }
    onUpdateEmergencyFields(updated);
  };

  return (
    <div style={{ padding: '2rem' }}>
      {/* Top Welcome Bar */}
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>PATIENT ACCESS PORTAL</span>
          <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Welcome, {patient.name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <span className="badge badge-success">ABHA Connected</span>
          <span className="badge badge-info">ID Verified</span>
        </div>
      </div>

      {/* Grid: Health Card and Summary */}
      <div className="grid-cols-2" style={{ marginBottom: '2rem', alignItems: 'start' }}>
        {/* Health Card */}
        <div className="health-card" style={{ cursor: 'pointer' }} onClick={() => setQrExpanded(!qrExpanded)}>
          <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
            <div className="health-card-logo">
              <Shield style={{ width: '18px', height: '18px' }} />
              SWASTHYALINK
            </div>
            <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.15)', padding: '0.2rem 0.5rem', borderRadius: '4px', textTransform: 'uppercase' }}>
              Ministry of Health
            </span>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Citizen Name
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>
              {patient.name}
            </div>
          </div>

          <div className="flex-between" style={{ alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>
                ABHA Health ID
              </div>
              <div style={{ fontSize: '1.05rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                {patient.healthId}
              </div>
            </div>
            {/* Mock Animated Secure QR Code */}
            <div style={{ background: '#fff', padding: '0.35rem', borderRadius: '6px', width: '50px', height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: '38px', height: '38px', background: 'repeating-conic-gradient(from 45deg, #000 0% 25%, #fff 0% 50%) 50%/ 8px 8px', borderRadius: '2px' }} />
            </div>
          </div>
        </div>

        {/* Dynamic Critical Medical Summary */}
        <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="card-title-row">
              <Heart style={{ color: 'var(--accent-rose)', width: '18px', height: '18px' }} />
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Emergency Critical Summary</h3>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
              This data is released to emergency doctors during a "Break-Glass" event without consent. Configure visible fields below.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div style={{ padding: '0.5rem', background: 'rgba(0,0,0,0.02)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block' }}>BLOOD GROUP</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{patient.bloodGroup}</span>
              </div>
              <div style={{ padding: '0.5rem', background: 'rgba(0,0,0,0.02)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block' }}>ALLERGIES</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                  {patient.allergies.join(', ') || 'None'}
                </span>
              </div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: '1rem', width: '100%' }} onClick={() => setActiveTab('emergency')}>
            Manage Emergency settings
          </button>
        </div>
      </div>

      {/* QR Code Expanded Dialog */}
      {qrExpanded && (
        <div className="modal-overlay" onClick={() => setQrExpanded(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ textAlign: 'center', maxWidth: '400px' }}>
            <button className="modal-close" onClick={() => setQrExpanded(false)}><X /></button>
            <h3 style={{ marginBottom: '0.5rem' }}>Secure Health QR Token</h3>
            <p style={{ fontSize: '0.8rem', marginBottom: '1.5rem' }}>
              This QR code generates a temporary single-use cryptographic token. It contains no raw medical history.
            </p>
            <div style={{ background: '#fff', padding: '1rem', borderRadius: '12px', width: '200px', height: '200px', margin: '0 auto 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 10px rgba(0,0,0,0.05)' }}>
              <div style={{ width: '160px', height: '160px', background: 'repeating-conic-gradient(from 45deg, #000 0% 25%, #fff 0% 50%) 50%/ 12px 12px', borderRadius: '4px' }} />
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', background: 'var(--bg-primary)', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
              Token: {patient.qrToken}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs-container">
        <button className={`tab-btn ${activeTab === 'timeline' ? 'active' : ''}`} onClick={() => setActiveTab('timeline')}>
          Medical Timeline ({patientRecords.length})
        </button>
        <button className={`tab-btn ${activeTab === 'consent' ? 'active' : ''}`} onClick={() => setActiveTab('consent')}>
          Consent Manager ({patientConsents.length})
        </button>
        <button className={`tab-btn ${activeTab === 'emergency' ? 'active' : ''}`} onClick={() => setActiveTab('emergency')}>
          Emergency override settings
        </button>
        <button className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`} onClick={() => setActiveTab('audit')}>
          Access Audit Log ({patientAudits.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <div>
            {patientRecords.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <FileText style={{ width: '48px', height: '48px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                <h3>No Medical Records Yet</h3>
                <p>Your lifelong medical timeline is empty. Records added by verified healthcare providers will appear here.</p>
              </div>
            ) : (
              <div className="timeline">
                {patientRecords.map(record => {
                  const isSigValid = verifyRecordSignature(record);
                  return (
                    <div className="timeline-item" key={record.id}>
                      <div className={`timeline-dot ${record.type === 'emergency' ? 'emergency' : record.isCorrection ? 'correction' : ''}`} />
                      <div className="timeline-content">
                        <div className="flex-between" style={{ marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                              {new Date(record.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <h4 style={{ margin: '0.2rem 0 0', fontSize: '1rem' }}>
                              {record.isCorrection ? `Record Correction: ${record.diagnoses[0]?.description}` : record.diagnoses[0]?.description || 'General Consultation'}
                            </h4>
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            {record.type === 'emergency' && (
                              <span className="badge badge-danger">EMERGENCY ACCESS</span>
                            )}
                            {isSigValid ? (
                              <span className="badge badge-success" title="Doctor digital signature verified successfully.">
                                <Check style={{ width: '12px', height: '12px' }} /> Verified Signature
                              </span>
                            ) : (
                              <span className="badge badge-danger" title="Signature mismatch: Tampering detected!">
                                <X style={{ width: '12px', height: '12px' }} /> Tampered/Invalid
                              </span>
                            )}
                          </div>
                        </div>

                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                          Author: <strong>{getDoctorName(record.doctorId, doctors)}</strong> | Facility: <strong>{getHospitalName(record.hospitalId, hospitals)}</strong>
                        </div>

                        {/* Correction References */}
                        {record.correctionFor && (
                          <div className="alert alert-warning" style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                            <Clock style={{ width: '14px', height: '14px', flexShrink: 0, marginTop: '2px' }} />
                            <div>
                              This is an official correction referencing original record (ID: <code>{record.correctionFor.slice(0, 8)}</code>). Reason: <em>{record.correctionReason}</em>
                            </div>
                          </div>
                        )}

                        <div style={{ marginBottom: '0.75rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>SYMPTOMS & OBS</span>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{record.symptoms}</p>
                        </div>

                        {/* Vitals row */}
                        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '0.75rem', background: 'rgba(0,0,0,0.01)', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>BP</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{record.vitals.bp}</span>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>PULSE</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{record.vitals.pulse} bpm</span>
                          </div>
                          <div>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>TEMP</span>
                            <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{record.vitals.temperature} °F</span>
                          </div>
                          {record.vitals.sugar && (
                            <div>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>RBS (Sugar)</span>
                              <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{record.vitals.sugar} mg/dL</span>
                            </div>
                          )}
                        </div>

                        {/* Prescriptions */}
                        {record.prescriptions.length > 0 && (
                          <div style={{ marginBottom: '0.75rem' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>PRESCRIPTION</span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
                              {record.prescriptions.map((p, idx) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '0.25rem 0.5rem', background: 'rgba(0,0,0,0.02)', borderRadius: '4px' }}>
                                  <span><strong>{p.medicineName}</strong> - {p.dosage} ({p.duration})</span>
                                  <span style={{ color: 'var(--text-secondary)' }}>{p.instructions}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Reports */}
                        {record.fileRefs.length > 0 && (
                          <div>
                            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>ATTACHED LAB REPORTS</span>
                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                              {record.fileRefs.map((f, idx) => (
                                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '0.25rem 0.5rem' }}>
                                  <FileText style={{ width: '12px', height: '12px' }} />
                                  <span>{f.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Cryptographic block details */}
                        <details style={{ marginTop: '0.75rem' }}>
                          <summary style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', cursor: 'pointer', outline: 'none' }}>
                            View Blockchain Block Metadata
                          </summary>
                          <div style={{ marginTop: '0.5rem' }}>
                            <div className="code-block">
                              <div className="code-block-header">BLOCK DATA (SHA-256 APPEND-ONLY RECORD)</div>
                              Block ID: {record.id}<br />
                              Prev Block Hash: {record.prevHash}<br />
                              Current Hash: {record.hash}<br />
                              Doctor Signature: {record.signature}
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Consent Manager Tab */}
        {activeTab === 'consent' && (
          <div className="grid-cols-1">
            {patientConsents.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <Clock style={{ width: '48px', height: '48px', color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                <h3>No Access Consent Requests</h3>
                <p>Doctors will request permission to view your timeline when you seek consultation.</p>
              </div>
            ) : (
              patientConsents.map(consent => (
                <div className="card flex-between" key={consent.id} style={{ flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{getDoctorName(consent.doctorId, doctors)}</h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>({getDoctorHospitalName(consent.doctorId, doctors, hospitals)})</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Purpose: <strong>{consent.purpose}</strong> | Scope: <strong>{consent.scope}</strong>
                    </p>
                    {consent.status === 'Approved' && (
                      <p style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', display: 'flex', gap: '0.25rem', alignItems: 'center', marginTop: '0.25rem' }}>
                        <Check style={{ width: '12px', height: '12px' }} /> Active grant until: {new Date(consent.end).toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {consent.status === 'Requested' && (
                      <>
                        <button className="btn btn-success btn-sm" onClick={() => onApproveConsent(consent.id)}>
                          Approve
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => onDenyConsent(consent.id)}>
                          Deny
                        </button>
                      </>
                    )}
                    {consent.status === 'Approved' && (
                      <button className="btn btn-danger btn-sm" onClick={() => onRevokeConsent(consent.id)}>
                        Revoke Immediately
                      </button>
                    )}
                    {consent.status === 'Revoked' && (
                      <span className="badge badge-secondary">Revoked</span>
                    )}
                    {consent.status === 'Denied' && (
                      <span className="badge badge-danger">Denied</span>
                    )}
                    {consent.status === 'Expired' && (
                      <span className="badge badge-secondary">Expired</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Emergency Configuration Tab */}
        {activeTab === 'emergency' && (
          <div className="card">
            <div className="card-title-row">
              <Heart style={{ color: 'var(--accent-rose)', width: '18px', height: '18px' }} />
              <h3 style={{ margin: 0 }}>Emergency Configuration</h3>
            </div>
            <p style={{ fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Under the DPDP Act and SwasthyaLink design, you maintain ultimate ownership of your data. You can decide exactly which sections of your critical medical summary are visible to emergency responders during an unconscious "Break-Glass" event.
            </p>

            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>Visible Fields</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                <input 
                  type="checkbox" 
                  checked={patient.emergencyVisibleFields.includes('bloodGroup')} 
                  onChange={(e) => handleEmergencyCheckbox('bloodGroup', e.target.checked)}
                  style={{ width: 'auto' }}
                />
                Blood Group (Critical for transfusions)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                <input 
                  type="checkbox" 
                  checked={patient.emergencyVisibleFields.includes('allergies')} 
                  onChange={(e) => handleEmergencyCheckbox('allergies', e.target.checked)}
                  style={{ width: 'auto' }}
                />
                Drug Allergies (Prevents anaphylactic shock)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                <input 
                  type="checkbox" 
                  checked={patient.emergencyVisibleFields.includes('medications')} 
                  onChange={(e) => handleEmergencyCheckbox('medications', e.target.checked)}
                  style={{ width: 'auto' }}
                />
                Current Chronic Medications (Avoids dangerous drug interactions)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                <input 
                  type="checkbox" 
                  checked={patient.emergencyVisibleFields.includes('chronicConditions')} 
                  onChange={(e) => handleEmergencyCheckbox('chronicConditions', e.target.checked)}
                  style={{ width: 'auto' }}
                />
                Chronic Medical Conditions (e.g., Diabetes, Cardiac history)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0 }}>
                <input 
                  type="checkbox" 
                  checked={patient.emergencyVisibleFields.includes('emergencyContacts')} 
                  onChange={(e) => handleEmergencyCheckbox('emergencyContacts', e.target.checked)}
                  style={{ width: 'auto' }}
                />
                Emergency Family Contacts (Notifies relatives instantly)
              </label>
            </div>

            <div className="alert alert-warning" style={{ fontSize: '0.8rem', margin: 0 }}>
              <AlertOctagon style={{ width: '16px', height: '16px', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Warning:</strong> Restricting access to critical details like Blood Group or Drug Allergies during emergency situations can create severe clinical risks if you are admitted unconscious.
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Tab */}
        {activeTab === 'audit' && (
          <div>
            <p style={{ fontSize: '0.85rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
              Below is the tamper-evident record access ledger. In accordance with DPDP requirements, every view, creation, or override of your records is audited permanently.
            </p>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Reason / Purpose</th>
                    <th>Security Badge</th>
                  </tr>
                </thead>
                <tbody>
                  {patientAudits.map(log => {
                    const isEmergency = log.action.includes('Emergency') || log.action.includes('Break-Glass');
                    return (
                      <tr key={log.id} style={{ background: isEmergency ? 'var(--accent-rose-light)' : 'transparent' }}>
                        <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                          {new Date(log.timestamp).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{log.actorName}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Role: {log.actorRole}</div>
                        </td>
                        <td>
                          <span style={{ color: isEmergency ? 'var(--accent-rose)' : 'inherit', fontWeight: isEmergency ? 'bold' : 'normal' }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem' }}>{log.reason}</td>
                        <td>
                          <span className={`badge ${isEmergency ? 'badge-danger' : 'badge-info'}`} style={{ fontSize: '0.65rem' }}>
                            {isEmergency ? 'Override Logged' : 'Normal Log'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
