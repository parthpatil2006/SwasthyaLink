import React, { useState } from 'react';
import { Patient, EmergencyCase } from '../types';
import { Scan, ShieldAlert, Heart, MapPin, Clock, PlusCircle, AlertCircle, FilePlus } from 'lucide-react';

interface EmergencyPortalProps {
  patients: Patient[];
  emergencyCases: EmergencyCase[];
  onCreateEmergencyCase: (caseData: {
    sex: string;
    approxAge: string;
    location: string;
    timeFound: string;
    observations: string;
  }) => void;
  onScanQRToken: (token: string) => void;
  scannedPatient: Patient | null;
  onClearScan: () => void;
}

export const EmergencyPortal: React.FC<EmergencyPortalProps> = ({
  patients,
  emergencyCases,
  onCreateEmergencyCase,
  onScanQRToken,
  scannedPatient,
  onClearScan,
}) => {
  const [activeMode, setActiveMode] = useState<'scan' | 'unknown'>('scan');

  // Unknown patient states
  const [sex, setSex] = useState('Male');
  const [approxAge, setApproxAge] = useState('30s');
  const [location, setLocation] = useState('Pune-Bangalore Highway, near Baner Exit');
  const [timeFound, setTimeFound] = useState(new Date().toISOString().slice(0, 16));
  const [observations, setObservations] = useState('Road accident victim. Unconscious, bleeding from head trauma, multiple abrasions.');

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateEmergencyCase({
      sex,
      approxAge,
      location,
      timeFound: new Date(timeFound).toLocaleString('en-IN'),
      observations,
    });
    alert('Temporary Emergency Case created! Case ID generated and treatment logs initialized.');
  };

  const simulateQRScan = () => {
    // For demo, scan Aarav Deshmukh's QR token
    const targetPatient = patients.find(p => p.id === 'p-1');
    if (targetPatient) {
      onScanQRToken(targetPatient.qrToken);
    }
  };

  return (
    <div style={{ padding: '2rem' }}>
      {/* Top Header */}
      <div className="flex-between" style={{ marginBottom: '2rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>FIRST RESPONDER / EMT MOBILE NODE</span>
          <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Emergency Care Dashboard</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Terminal ID: <strong>EMT-PUNE-AMB-04</strong> | Operator: <strong>Paramedic Joshi</strong>
          </p>
        </div>
        <span className="badge badge-danger" style={{ display: 'flex', gap: '0.35rem', animation: 'pulse-red 2s infinite' }}>
          <Heart style={{ width: '12px', height: '12px', fill: 'currentColor' }} /> Emergency Ready
        </span>
      </div>

      {/* Select Mode Segmented */}
      <div className="segmented-control" style={{ marginBottom: '2rem' }}>
        <button 
          className={`segmented-btn ${activeMode === 'scan' ? 'active' : ''}`}
          onClick={() => { setActiveMode('scan'); onClearScan(); }}
        >
          Scan Secure Health QR
        </button>
        <button 
          className={`segmented-btn ${activeMode === 'unknown' ? 'active' : ''}`}
          onClick={() => { setActiveMode('unknown'); onClearScan(); }}
        >
          Register Unknown Patient
        </button>
      </div>

      {/* Mode A: SCAN SECURE HEALTH QR */}
      {activeMode === 'scan' && (
        <div className="grid-cols-2" style={{ alignItems: 'start' }}>
          
          {/* Scanner Simulator */}
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="card-title-row" style={{ justifyContent: 'center' }}>
              <Scan style={{ color: 'var(--accent-blue)', width: '20px', height: '20px' }} />
              <h3 style={{ margin: 0 }}>QR Optical Scanner</h3>
            </div>
            
            {/* Visual Scan Grid Target */}
            <div style={{ 
              width: '200px', 
              height: '200px', 
              border: '2px solid var(--accent-blue)', 
              borderRadius: '12px', 
              margin: '1.5rem auto', 
              position: 'relative',
              overflow: 'hidden',
              background: 'rgba(0,0,0,0.02)'
            }}>
              {/* Laser scanning line animation */}
              <div style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: '3px',
                background: 'var(--accent-blue)',
                boxShadow: '0 0 8px var(--accent-blue)',
                animation: 'scan-laser 2s linear infinite',
                top: 0
              }} />
              <div style={{ width: '160px', height: '160px', border: '1px dashed var(--border-color)', margin: '18px', opacity: 0.5 }} />
            </div>

            <style>{`
              @keyframes scan-laser {
                0% { top: 0%; }
                50% { top: 100%; }
                100% { top: 0%; }
              }
            `}</style>

            <button className="btn btn-primary" style={{ width: '100%' }} onClick={simulateQRScan}>
              Simulate QR Band Scan (Aarav Deshmukh)
            </button>
          </div>

          {/* Scanned Result Column */}
          <div className="card" style={{ height: '100%' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Scanner Results Console</h3>
            
            {scannedPatient ? (
              <div>
                <div className="alert alert-success" style={{ padding: '0.75rem', fontSize: '0.8rem', marginBottom: '1rem' }}>
                  Patient Identity Found! Linking token validated against national ABHA records registry.
                </div>
                
                <div style={{ marginBottom: '1rem' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>FULL NAME</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{scannedPatient.name}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>ABHA HEALTH ID</span>
                    <span style={{ fontSize: '0.9rem', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{scannedPatient.healthId}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block' }}>GENDER / DOB</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>{scannedPatient.gender} / {scannedPatient.dob}</span>
                  </div>
                </div>

                <div className="alert alert-warning" style={{ fontSize: '0.75rem', margin: 0, padding: '0.5rem 0.75rem' }}>
                  <AlertCircle style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                  <div>
                    To fetch clinical emergency history (Blood, Allergies), hand over control to the treating emergency room physician to trigger <strong>Break-Glass access</strong>.
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                <Scan style={{ width: '48px', height: '48px', margin: '0 auto 1rem', opacity: 0.3 }} />
                <p style={{ fontSize: '0.85rem' }}>Awaiting optical scanning input... Scan a patient's QR band to verify identity.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Mode B: REGISTER UNKNOWN PATIENT */}
      {activeMode === 'unknown' && (
        <div className="grid-cols-2" style={{ alignItems: 'start' }}>
          
          {/* Intake Registry Form */}
          <div className="card">
            <div className="card-title-row">
              <PlusCircle style={{ color: 'var(--accent-rose)', width: '18px', height: '18px' }} />
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Create Temporary Emergency Case</h3>
            </div>
            
            <form onSubmit={handleCreateCase}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <label>OBSERVED GENDER</label>
                  <select value={sex} onChange={e => setSex(e.target.value)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other / Unknown</option>
                  </select>
                </div>
                <div>
                  <label>ESTIMATED AGE RANGE</label>
                  <input type="text" value={approxAge} onChange={e => setApproxAge(e.target.value)} placeholder="e.g. 20s, 50s" required />
                </div>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <label>GEOGRAPHIC LOCATION FOUND</label>
                <div style={{ position: 'relative' }}>
                  <MapPin style={{ position: 'absolute', left: '0.75rem', top: '0.65rem', width: '14px', height: '14px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="text" 
                    value={location} 
                    onChange={e => setLocation(e.target.value)}
                    style={{ paddingLeft: '2.25rem' }} 
                    required 
                  />
                </div>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <label>APPROXIMATE TIME FOUND</label>
                <div style={{ position: 'relative' }}>
                  <Clock style={{ position: 'absolute', left: '0.75rem', top: '0.65rem', width: '14px', height: '14px', color: 'var(--text-secondary)' }} />
                  <input 
                    type="datetime-local" 
                    value={timeFound} 
                    onChange={e => setTimeFound(e.target.value)} 
                    style={{ paddingLeft: '2.25rem' }}
                    required 
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label>INITIAL CLINICAL OBSERVATIONS</label>
                <textarea 
                  rows={3} 
                  value={observations} 
                  onChange={e => setObservations(e.target.value)} 
                  required 
                />
              </div>

              <button type="submit" className="btn btn-danger" style={{ width: '100%', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                <ShieldAlert style={{ width: '16px', height: '16px' }} />
                Generate Emergency ID & Begin Triage
              </button>
            </form>
          </div>

          {/* Active Emergency Roster */}
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Active Emergency Cases</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '55vh', overflowY: 'auto' }}>
              {emergencyCases.filter(c => c.status === 'Active').length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>
                  <p style={{ fontSize: '0.85rem' }}>No active unidentified emergency cases currently registered.</p>
                </div>
              ) : (
                emergencyCases.filter(c => c.status === 'Active').map(c => (
                  <div key={c.id} style={{ padding: '0.85rem', background: 'var(--accent-rose-light)', border: '1px solid rgba(244,63,94,0.15)', borderRadius: '8px' }}>
                    <div className="flex-between" style={{ marginBottom: '0.35rem' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', fontSize: '0.8rem', color: 'var(--accent-rose)' }}>{c.id}</span>
                      <span className="badge badge-danger" style={{ fontSize: '0.55rem' }}>Active Triage</span>
                    </div>
                    <div style={{ fontSize: '0.8rem' }}>
                      Traits: <strong>{c.sex} / {c.approxAge}</strong>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      Found: {c.timeFound} at {c.location}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontStyle: 'italic', marginTop: '0.35rem', color: 'var(--text-primary)' }}>
                      Obs: {c.observations}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
