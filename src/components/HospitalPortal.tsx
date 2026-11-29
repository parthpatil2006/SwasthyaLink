import React, { useState } from 'react';
import { Hospital, Doctor, EmergencyCase, Patient } from '../types';
import { Shield, Users, AlertTriangle, CheckCircle, Plus, UserPlus, Link, Clock } from 'lucide-react';

interface HospitalPortalProps {
  hospital: Hospital;
  hospitals?: Hospital[];
  doctors: Doctor[];
  emergencyCases: EmergencyCase[];
  patients: Patient[];
  onAddDoctor: (doctorData: Omit<Doctor, 'id' | 'hospitalId' | 'verified'>) => void;
  onLinkEmergencyCase: (caseId: string, patientId: string) => void;
}

export const HospitalPortal: React.FC<HospitalPortalProps> = ({
  hospital,
  doctors,
  emergencyCases,
  patients,
  onAddDoctor,
  onLinkEmergencyCase,
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'emergency'>('roster');

  // Form states for adding a doctor
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('Emergency Medicine');
  const [docQual, setDocQual] = useState('');
  const [docReg, setDocReg] = useState('');

  // Link form states
  const [linkingCaseId, setLinkingCaseId] = useState<string | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState('');

  // Filter doctors and emergency cases belonging to this hospital
  const hospitalDoctors = doctors.filter(d => d.hospitalId === hospital.id);
  const hospitalEmergencyCases = emergencyCases.filter(
    c => c.linkedPatientId === undefined || 
         patients.some(p => p.id === c.linkedPatientId && hospitalDoctors.some(d => d.id === p.id)) || // for demo, link emergency cases to this hospital
         c.id.includes('ER') // list all active ER cases for simplicity in mock
  );

  const handleAddDoctorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName || !docQual || !docReg) return;
    onAddDoctor({
      name: docName,
      specialty: docSpecialty,
      qualification: docQual,
      registrationNo: docReg,
    });
    setDocName('');
    setDocQual('');
    setDocReg('');
    alert('Doctor added to roster! Awaiting government administrator verification.');
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkingCaseId || !selectedPatientId) return;
    onLinkEmergencyCase(linkingCaseId, selectedPatientId);
    setLinkingCaseId(null);
    setSelectedPatientId('');
    alert('Emergency Case successfully merged with permanent health profile. Audit log generated.');
  };

  return (
    <div style={{ padding: '2rem' }}>
      {/* Top Welcome Bar */}
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>FACILITY ADMINISTRATION CONSOLE</span>
          <h1 style={{ fontSize: '1.75rem', margin: 0 }}>{hospital.name}</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Address: {hospital.address} | Type: <strong>{hospital.type.toUpperCase()}</strong>
          </p>
        </div>
        <div>
          {hospital.verified ? (
            <span className="badge badge-success">Verified Facility</span>
          ) : (
            <span className="badge badge-danger">Onboarding Review</span>
          )}
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'var(--accent-blue-light)', padding: '0.75rem', borderRadius: '10px' }}>
            <Users style={{ color: 'var(--accent-blue)', width: '24px', height: '24px' }} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>DOCTORS ON ROSTER</span>
            <h3 style={{ margin: 0, fontSize: '1.5rem' }}>{hospitalDoctors.length}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'var(--accent-rose-light)', padding: '0.75rem', borderRadius: '10px' }}>
            <AlertTriangle style={{ color: 'var(--accent-rose)', width: '24px', height: '24px' }} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>ACTIVE EMERGENCY CASES</span>
            <h3 style={{ margin: 0, fontSize: '1.5rem' }}>{hospitalEmergencyCases.filter(c => c.status === 'Active').length}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'var(--accent-emerald-light)', padding: '0.75rem', borderRadius: '10px' }}>
            <CheckCircle style={{ color: 'var(--accent-emerald)', width: '24px', height: '24px' }} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>COMPLIANCE STATUS</span>
            <h3 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--accent-emerald)' }}>100% Valid</h3>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-container">
        <button className={`tab-btn ${activeTab === 'roster' ? 'active' : ''}`} onClick={() => setActiveTab('roster')}>
          Manage Doctor Roster ({hospitalDoctors.length})
        </button>
        <button className={`tab-btn ${activeTab === 'emergency' ? 'active' : ''}`} onClick={() => setActiveTab('emergency')}>
          Emergency Case Desk ({hospitalEmergencyCases.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'roster' && (
          <div className="grid-cols-3" style={{ alignItems: 'start' }}>
            
            {/* Doctors Table Column */}
            <div style={{ gridColumn: 'span 2' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Roster Directory</h3>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Specialty</th>
                      <th>License Number</th>
                      <th>Verification Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hospitalDoctors.map(doc => (
                      <tr key={doc.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{doc.name}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{doc.qualification}</div>
                        </td>
                        <td>{doc.specialty}</td>
                        <td><code style={{ fontFamily: 'var(--font-mono)' }}>{doc.registrationNo}</code></td>
                        <td>
                          {doc.verified ? (
                            <span className="badge badge-success">Verified</span>
                          ) : (
                            <span className="badge badge-warning">Awaiting Review</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add Doctor Form Column */}
            <div className="card">
              <div className="card-title-row">
                <UserPlus style={{ color: 'var(--accent-blue)', width: '18px', height: '18px' }} />
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Add Doctor to Roster</h3>
              </div>
              <form onSubmit={handleAddDoctorSubmit}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label>FULL NAME</label>
                  <input type="text" placeholder="e.g. Dr. Rohan Patil" value={docName} onChange={e => setDocName(e.target.value)} required />
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label>SPECIALTY</label>
                  <select value={docSpecialty} onChange={e => setDocSpecialty(e.target.value)}>
                    <option value="Emergency Medicine">Emergency Medicine</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Neurology">Neurology</option>
                  </select>
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label>QUALIFICATIONS</label>
                  <input type="text" placeholder="e.g. MD (Med) - KEM Mumbai" value={docQual} onChange={e => setDocQual(e.target.value)} required />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label>REGISTRATION LICENSE NO</label>
                  <input type="text" placeholder="e.g. MCI-98765" value={docReg} onChange={e => setDocReg(e.target.value)} required />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Register Doctor</button>
              </form>
            </div>

          </div>
        )}

        {/* Emergency Case Desk Panel */}
        {activeTab === 'emergency' && (
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Intake Emergency Desk</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Case ID</th>
                    <th>Recorded Traits</th>
                    <th>Inflow Info</th>
                    <th>Observations</th>
                    <th>Status</th>
                    <th>Linking & Identity</th>
                  </tr>
                </thead>
                <tbody>
                  {hospitalEmergencyCases.map(c => {
                    const isActive = c.status === 'Active';
                    return (
                      <tr key={c.id} style={{ background: isActive ? 'var(--accent-rose-light)' : 'transparent' }}>
                        <td><code style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{c.id}</code></td>
                        <td>
                          <div style={{ fontSize: '0.85rem' }}>Gender: <strong>{c.sex || 'Unknown'}</strong></div>
                          <div style={{ fontSize: '0.85rem' }}>Approx Age: <strong>{c.approxAge || 'Unknown'}</strong></div>
                        </td>
                        <td>
                          <div style={{ fontSize: '0.85rem' }}><Clock style={{ width: '10px', height: '10px', display: 'inline' }} /> {c.timeFound}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{c.location}</div>
                        </td>
                        <td style={{ fontSize: '0.8rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.observations}
                        </td>
                        <td>
                          <span className={`badge ${isActive ? 'badge-danger' : 'badge-success'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td>
                          {isActive ? (
                            <button className="btn btn-secondary btn-sm" style={{ display: 'flex', gap: '0.35rem' }} onClick={() => setLinkingCaseId(c.id)}>
                              <Link style={{ width: '12px', height: '12px' }} /> Verify & Link Identity
                            </button>
                          ) : (
                            <div style={{ fontSize: '0.8rem' }}>
                              Linked to: <strong>{c.linkedPatientName}</strong>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Merged: {new Date(c.linkedAt || '').toLocaleDateString()}</div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Linking Dialog Modal */}
            {linkingCaseId && (
              <div className="modal-overlay" onClick={() => setLinkingCaseId(null)}>
                <div className="modal-content" onClick={e => e.stopPropagation()}>
                  <button className="modal-close" onClick={() => setLinkingCaseId(null)}><X /></button>
                  
                  <div className="card-title-row">
                    <Link style={{ color: 'var(--accent-blue)', width: '18px', height: '18px' }} />
                    <h3 style={{ margin: 0 }}>Link Emergency Case Profile</h3>
                  </div>
                  <p style={{ fontSize: '0.8rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                    Linking Case <strong>{linkingCaseId}</strong>. Confirm the patient's identity via family, documents, or regains consciousness, then link to their permanent lifelong record.
                  </p>

                  <form onSubmit={handleLinkSubmit}>
                    <div style={{ marginBottom: '1.25rem' }}>
                      <label>SELECT RESOLVED CITIZEN PROFILE</label>
                      <select 
                        value={selectedPatientId} 
                        onChange={e => setSelectedPatientId(e.target.value)}
                        required
                      >
                        <option value="">-- Choose verified patient profile --</option>
                        {patients.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} (ABHA: {p.healthId})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="alert alert-warning" style={{ fontSize: '0.75rem', marginBottom: '1.25rem' }}>
                      <AlertTriangle style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                      <div>
                        This linking event will irreversibly bind all diagnostic records recorded during the emergency episode to the selected patient's immutable ledger, and notify the patient.
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Confirm Linkage</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setLinkingCaseId(null)}>Cancel</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Simple mock close button
const X = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);
