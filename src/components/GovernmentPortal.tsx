import React, { useState } from 'react';
import { Hospital, Doctor, Patient, MedicalRecord, AuditLog, Consent } from '../types';
import { ShieldAlert, ShieldCheck, AlertOctagon, ArrowDown, Database, Key, Lock, Users } from 'lucide-react';
import { validateRecordChain } from '../utils/crypto';
import { getDoctorName, getHospitalName, getPatientName } from '../utils/resolve';

interface GovernmentPortalProps {
  hospitals: Hospital[];
  doctors: Doctor[];
  patients: Patient[];
  records: MedicalRecord[];
  consents: Consent[];
  auditLogs: AuditLog[];
  onVerifyProvider: (type: 'hospital' | 'doctor', id: string) => void;
  onSimulateTamper: () => void;
  onRestoreTamper: () => void;
  isTampered: boolean;
}

type ActiveTab = 'ledger' | 'monitoring' | 'onboarding' | 'database' | 'rbac';
type DbTable   = 'patients' | 'doctors' | 'hospitals' | 'records' | 'consents' | 'audit_logs';

export const GovernmentPortal: React.FC<GovernmentPortalProps> = ({
  hospitals, doctors, patients, records, consents, auditLogs,
  onVerifyProvider, onSimulateTamper, onRestoreTamper, isTampered,
}) => {
  const [activeTab,        setActiveTab]        = useState<ActiveTab>('monitoring');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id || '');
  const [activeDbTable,    setActiveDbTable]    = useState<DbTable>('patients');

  const pendingHospitals = hospitals.filter(h => !h.verified);
  const pendingDoctors   = doctors.filter(d => !d.verified);

  const chainPatientRecords = records.filter(r => r.patientId === selectedPatientId);
  const chainStatus = validateRecordChain(chainPatientRecords);

  const totalBreakGlass = auditLogs.filter(a =>
    a.action.includes('Break-Glass') || a.action.includes('Emergency Access')
  ).length;

  return (
    <div className="page-pad">

      {/* ── Page Header ─────────────────────────────────── */}
      <div className="flex-between mb-lg">
        <div>
          <div className="section-eyebrow">Ministry of Health & Family Welfare — Digital Health Authority</div>
          <h1 style={{ marginTop: '0.2rem' }}>SwasthyaLink National Registry</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <span className="badge badge-success">National Node Active</span>
          <span className="badge badge-info">DPDP Act Compliant</span>
        </div>
      </div>

      {/* ── Stats Row ────────────────────────────────────── */}
      <div className="grid-cols-4 mb-lg">
        <div className="stat-tile">
          <div className="stat-tile-label">Registered Citizens</div>
          <div className="stat-tile-value">{patients.length}</div>
          <div className="stat-tile-sub">100% ABHA-mapped</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Verified Facilities</div>
          <div className="stat-tile-value">{hospitals.filter(h => h.verified).length}</div>
          <div className="stat-tile-sub">{pendingHospitals.length} pending review</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Break-Glass Overrides</div>
          <div className="stat-tile-value" style={{ color: totalBreakGlass > 0 ? 'var(--warning)' : 'var(--text-primary)' }}>
            {totalBreakGlass}
          </div>
          <div className="stat-tile-sub">All overrides audited</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Ledger Integrity</div>
          <div className="stat-tile-value" style={{ color: chainStatus.isValid && !isTampered ? 'var(--success)' : 'var(--danger)' }}>
            {chainStatus.isValid && !isTampered ? 'SECURE' : 'ALERT'}
          </div>
          <div className="stat-tile-sub">{chainStatus.isValid && !isTampered ? 'Chain verified' : 'Tamper event flagged'}</div>
        </div>
      </div>

      {/* ── Tab Navigation ───────────────────────────────── */}
      <div className="tabs-container mb-md" style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', border: '1px solid var(--border-color)', borderBottom: 'none' }}>
        {([
          { key: 'monitoring', label: 'Audit Log' },
          { key: 'ledger',     label: `Ledger Audit (${records.length} blocks)` },
          { key: 'onboarding', label: `Provider Approvals (${pendingHospitals.length + pendingDoctors.length} pending)` },
          { key: 'database',   label: 'Database Inspector' },
          { key: 'rbac',       label: 'Access Control (RBAC)' },
        ] as const).map(tab => (
          <button key={tab.key} className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`} onClick={() => setActiveTab(tab.key)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ border: '1px solid var(--border-color)', borderRadius: '0 0 var(--radius-md) var(--radius-md)', background: 'var(--bg-surface)', padding: '1.25rem' }}>

        {/* ═══════════════════════════════════════════════
            AUDIT LOG TAB
        ════════════════════════════════════════════════ */}
        {activeTab === 'monitoring' && (
          <div>
            <h3 style={{ margin: '0 0 0.85rem' }}>System-Wide Telemetry Audit Records</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Role</th>
                    <th>Action</th>
                    <th>Target ID</th>
                    <th>Reason</th>
                    <th>Block Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {[...auditLogs].reverse().map(log => {
                    const isBG = log.action.includes('Break-Glass') || log.action.includes('Emergency');
                    return (
                      <tr key={log.id} style={{ background: isBG ? 'var(--warning-light)' : undefined }}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>{new Date(log.timestamp).toLocaleString('en-IN')}</td>
                        <td style={{ fontWeight: 600 }}>{log.actorName}</td>
                        <td><span className="badge badge-neutral">{log.actorRole}</span></td>
                        <td style={{ color: isBG ? 'var(--warning)' : undefined, fontWeight: isBG ? 700 : 500 }}>{log.action}</td>
                        <td className="col-pk">{log.targetId.slice(0, 10)}…</td>
                        <td style={{ fontSize: '0.8rem', maxWidth: 240 }}>{log.reason}</td>
                        <td className="hash-text">{log.hash.slice(0, 14)}…</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            BLOCKCHAIN LEDGER TAB
        ════════════════════════════════════════════════ */}
        {activeTab === 'ledger' && (
          <div className="grid-cols-3" style={{ alignItems: 'start', gap: '1.5rem' }}>

            {/* Chain Visualizer */}
            <div style={{ gridColumn: 'span 2' }}>
              <div className="flex-between mb-md">
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Database style={{ width: 17, height: 17, color: 'var(--accent)' }} />
                  Tamper-Evident Medical Ledger
                </h3>
                <select
                  className="input"
                  value={selectedPatientId}
                  onChange={e => setSelectedPatientId(e.target.value)}
                  style={{ maxWidth: 240 }}
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.healthId})</option>
                  ))}
                </select>
              </div>

              {isTampered || !chainStatus.isValid ? (
                <div className="alert alert-danger mb-md" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                  <ShieldAlert style={{ width: 18, height: 18, flexShrink: 0 }} />
                  LEDGER TAMPER DETECTED — {chainStatus.errorReason}
                </div>
              ) : (
                <div className="alert alert-success mb-md" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                  <ShieldCheck style={{ width: 18, height: 18, flexShrink: 0 }} />
                  All SHA-256 block hashes authenticated. Ledger integrity confirmed.
                </div>
              )}

              {chainPatientRecords.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No records in this patient's chain.
                </div>
              ) : (
                <div className="blockchain-viz">
                  {chainPatientRecords.map((block, idx) => {
                    const nodeValid = chainStatus.isValid && !isTampered
                      ? true
                      : idx < chainStatus.brokenIndex;
                    const linkValid = chainStatus.isValid && !isTampered
                      ? true
                      : idx <= chainStatus.brokenIndex;

                    return (
                      <React.Fragment key={block.id}>
                        {idx > 0 && (
                          <div className={`blockchain-link ${linkValid ? 'valid' : 'invalid'}`}>
                            <ArrowDown style={{ width: 16, height: 16 }} />
                            <span style={{ marginLeft: '0.5rem' }}>
                              {linkValid ? 'PREV_HASH ✓ MATCH' : '✗ PREV_HASH BROKEN — DISCREPANCY AT THIS BLOCK'}
                            </span>
                          </div>
                        )}
                        <div className={`blockchain-node ${nodeValid ? 'valid' : 'invalid'}`}>
                          <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                            <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                              Block #{idx + 1} · {block.id}
                            </span>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <span className="badge badge-neutral">{block.type.toUpperCase()}</span>
                              {block.isCorrection && <span className="badge badge-warning">CORRECTION</span>}
                            </div>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', fontSize: '0.82rem', marginBottom: '0.5rem' }}>
                            <div>
                              <div><strong>Author:</strong> {getDoctorName(block.doctorId, doctors)}</div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{getHospitalName(block.hospitalId, hospitals)}</div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{new Date(block.timestamp).toLocaleString('en-IN')}</div>
                            </div>
                            <div>
                              <div><strong>Diagnosis:</strong> {block.diagnoses[0]?.description}</div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                                BP: {block.vitals.bp} · Pulse: {block.vitals.pulse} bpm
                              </div>
                            </div>
                          </div>
                          <div className="code-block" style={{ fontSize: '0.7rem' }}>
                            <div>prev_hash: <code>{block.prevHash.slice(0, 32)}…</code></div>
                            <div>curr_hash: <code style={{ color: nodeValid ? 'var(--success)' : 'var(--danger)' }}>{block.hash.slice(0, 32)}…</code></div>
                            <div>signature: <code>{block.signature.slice(0, 28)}…</code></div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tamper Simulation Panel */}
            <div className="card" style={{ borderColor: 'var(--danger)', borderWidth: 1 }}>
              <div className="card-title-row">
                <AlertOctagon style={{ width: 16, height: 16, color: 'var(--danger)' }} />
                <h4 style={{ margin: 0 }}>Ledger Integrity Test</h4>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Tests the cryptographic immutability guarantee by simulating a silent direct-database rewrite on Block #2 — bypassing the application layer.
              </p>
              {isTampered ? (
                <>
                  <div className="alert alert-danger mb-md" style={{ fontSize: '0.8rem' }}>
                    Silent tamper committed to records table. Hash chain now shows verification failure.
                  </div>
                  <button className="btn btn-success w-full" onClick={onRestoreTamper}>
                    Restore Backup & Re-verify
                  </button>
                </>
              ) : (
                <>
                  <div className="alert alert-success mb-md" style={{ fontSize: '0.8rem' }}>
                    Chain is clean. All hashes and doctor digital signatures verified.
                  </div>
                  <button className="btn btn-danger w-full" onClick={onSimulateTamper}>
                    Simulate Silent DB Tamper
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            PROVIDER APPROVALS TAB
        ════════════════════════════════════════════════ */}
        {activeTab === 'onboarding' && (
          <div className="grid-cols-2" style={{ alignItems: 'start' }}>
            <div>
              <h4 style={{ marginBottom: '0.75rem' }}>Pending Healthcare Facilities ({pendingHospitals.length})</h4>
              {pendingHospitals.length === 0 ? (
                <p className="text-muted">No facilities awaiting onboarding review.</p>
              ) : pendingHospitals.map(h => (
                <div key={h.id} className="card-inset flex-between mb-sm">
                  <div>
                    <div style={{ fontWeight: 600 }}>{h.name}</div>
                    <div className="text-muted">{h.type.toUpperCase()} · {h.address}</div>
                  </div>
                  <button className="btn btn-success btn-sm" onClick={() => onVerifyProvider('hospital', h.id)}>Approve</button>
                </div>
              ))}
            </div>
            <div>
              <h4 style={{ marginBottom: '0.75rem' }}>Pending Physician Credentials ({pendingDoctors.length})</h4>
              {pendingDoctors.length === 0 ? (
                <p className="text-muted">No physicians awaiting credentials verification.</p>
              ) : pendingDoctors.map(d => (
                <div key={d.id} className="card-inset flex-between mb-sm">
                  <div>
                    <div style={{ fontWeight: 600 }}>{d.name}</div>
                    <div className="text-muted">{d.specialty} · <code style={{ fontSize: '0.76rem' }}>{d.registrationNo}</code></div>
                    <div className="text-muted">{d.qualification}</div>
                  </div>
                  <button className="btn btn-success btn-sm" onClick={() => onVerifyProvider('doctor', d.id)}>Verify</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            DATABASE INSPECTOR TAB
        ════════════════════════════════════════════════ */}
        {activeTab === 'database' && (
          <div>
            <div className="flex-between mb-md">
              <div>
                <h3 style={{ margin: 0 }}>Database Schema Inspector</h3>
                <div className="text-muted mt-sm">Live normalized tables — schema v2 · no denormalized name duplication</div>
              </div>
              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                {(['patients', 'doctors', 'hospitals', 'records', 'consents', 'audit_logs'] as DbTable[]).map(t => (
                  <button
                    key={t}
                    className={`btn btn-sm ${activeDbTable === t ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setActiveDbTable(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* ERD relationship legend */}
            <div className="card-inset mb-md" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', lineHeight: 2, color: 'var(--text-secondary)' }}>
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>patients</span> ──&lt;&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>medical_records</span> &gt;──&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>doctors</span> &gt;──&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>hospitals</span>
              &nbsp;&nbsp;·&nbsp;&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>patients</span> ──&lt;&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>consents</span> &gt;──&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>doctors</span>
              &nbsp;&nbsp;·&nbsp;&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>patients</span> ──&lt;&nbsp;
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>audit_logs</span>
            </div>

            {/* Live Table Views */}
            {activeDbTable === 'patients' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th>healthId (ABHA)</th>
                    <th>name</th>
                    <th>dob</th>
                    <th>gender</th>
                    <th>bloodGroup</th>
                    <th>allergies</th>
                    <th>chronicConditions</th>
                  </tr></thead>
                  <tbody>{patients.map(p => (
                    <tr key={p.id}>
                      <td className="col-pk">{p.id}</td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>{p.healthId}</td>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td>{p.dob}</td>
                      <td>{p.gender}</td>
                      <td>{p.bloodGroup}</td>
                      <td>{p.allergies.join(', ') || '—'}</td>
                      <td>{p.chronicConditions.join(', ') || '—'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}

            {activeDbTable === 'doctors' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th>name</th>
                    <th>specialty</th>
                    <th>registrationNo</th>
                    <th className="col-fk">→ hospitalId</th>
                    <th>Resolved Hospital</th>
                    <th>verified</th>
                  </tr></thead>
                  <tbody>{doctors.map(d => (
                    <tr key={d.id}>
                      <td className="col-pk">{d.id}</td>
                      <td style={{ fontWeight: 600 }}>{d.name}</td>
                      <td>{d.specialty}</td>
                      <td className="mono" style={{ fontSize: '0.78rem' }}>{d.registrationNo}</td>
                      <td className="col-fk">{d.hospitalId}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{getHospitalName(d.hospitalId, hospitals)}</td>
                      <td><span className={`badge ${d.verified ? 'badge-success' : 'badge-danger'}`}>{d.verified ? 'YES' : 'NO'}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}

            {activeDbTable === 'hospitals' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th>name</th>
                    <th>type</th>
                    <th>address</th>
                    <th>verified</th>
                  </tr></thead>
                  <tbody>{hospitals.map(h => (
                    <tr key={h.id}>
                      <td className="col-pk">{h.id}</td>
                      <td style={{ fontWeight: 600 }}>{h.name}</td>
                      <td><span className="badge badge-neutral">{h.type.toUpperCase()}</span></td>
                      <td style={{ fontSize: '0.8rem' }}>{h.address}</td>
                      <td><span className={`badge ${h.verified ? 'badge-success' : 'badge-warning'}`}>{h.verified ? 'YES' : 'PENDING'}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}

            {activeDbTable === 'records' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th className="col-fk">→ patientId</th>
                    <th className="col-fk">→ doctorId</th>
                    <th className="col-fk">→ hospitalId</th>
                    <th>timestamp</th>
                    <th>type</th>
                    <th>ICD-10</th>
                    <th>hash (truncated)</th>
                  </tr></thead>
                  <tbody>{records.map(r => (
                    <tr key={r.id}>
                      <td className="col-pk">{r.id}</td>
                      <td className="col-fk">{r.patientId}</td>
                      <td className="col-fk">{r.doctorId}</td>
                      <td className="col-fk">{r.hospitalId}</td>
                      <td style={{ fontSize: '0.76rem' }}>{new Date(r.timestamp).toLocaleDateString('en-IN')}</td>
                      <td><span className="badge badge-neutral">{r.type}</span></td>
                      <td style={{ fontSize: '0.78rem' }}>{r.diagnoses[0]?.code}</td>
                      <td className="hash-text">{r.hash.slice(0, 20)}…</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}

            {activeDbTable === 'consents' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th className="col-fk">→ patientId</th>
                    <th>Resolved Patient</th>
                    <th className="col-fk">→ doctorId</th>
                    <th>Resolved Doctor</th>
                    <th>scope</th>
                    <th>status</th>
                    <th>end</th>
                  </tr></thead>
                  <tbody>{consents.map(c => (
                    <tr key={c.id}>
                      <td className="col-pk">{c.id}</td>
                      <td className="col-fk">{c.patientId}</td>
                      <td style={{ fontSize: '0.8rem' }}>{getPatientName(c.patientId, patients)}</td>
                      <td className="col-fk">{c.doctorId}</td>
                      <td style={{ fontSize: '0.8rem' }}>{getDoctorName(c.doctorId, doctors)}</td>
                      <td style={{ fontSize: '0.8rem' }}>{c.scope}</td>
                      <td>
                        <span className={`badge ${
                          c.status === 'Approved' ? 'badge-success' :
                          c.status === 'Requested' ? 'badge-info' :
                          c.status === 'Revoked' || c.status === 'Denied' ? 'badge-danger' : 'badge-neutral'
                        }`}>{c.status}</span>
                      </td>
                      <td style={{ fontSize: '0.76rem' }}>{c.end ? new Date(c.end).toLocaleDateString('en-IN') : '—'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}

            {activeDbTable === 'audit_logs' && (
              <div className="table-container">
                <table>
                  <thead><tr>
                    <th className="col-pk">🔑 id</th>
                    <th>actorId</th>
                    <th>actorName</th>
                    <th>actorRole</th>
                    <th>action</th>
                    <th>timestamp</th>
                    <th>hash</th>
                  </tr></thead>
                  <tbody>{[...auditLogs].reverse().map(a => (
                    <tr key={a.id}>
                      <td className="col-pk">{a.id.slice(0, 14)}…</td>
                      <td className="col-fk">{a.actorId}</td>
                      <td style={{ fontWeight: 600, fontSize: '0.82rem' }}>{a.actorName}</td>
                      <td><span className="badge badge-neutral">{a.actorRole}</span></td>
                      <td style={{ fontSize: '0.8rem' }}>{a.action}</td>
                      <td style={{ fontSize: '0.76rem' }}>{new Date(a.timestamp).toLocaleString('en-IN')}</td>
                      <td className="hash-text">{a.hash.slice(0, 18)}…</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            RBAC ACCESS CONTROL TAB
        ════════════════════════════════════════════════ */}
        {activeTab === 'rbac' && (
          <div>
            <div className="flex-between mb-md">
              <div>
                <h3 style={{ margin: 0 }}>Role-Based Access Control Matrix</h3>
                <div className="text-muted mt-sm">Formal permission definitions per stakeholder role</div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', alignItems: 'center' }}>
                <span><span className="rbac-allow">✓</span> Permitted</span>
                <span><span className="rbac-partial">◑</span> Conditional</span>
                <span><span className="rbac-deny">✕</span> Denied</span>
              </div>
            </div>

            <div className="table-container">
              <table className="rbac-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', minWidth: 260 }}>Permission</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Hospital Admin</th>
                    <th>Gov Admin</th>
                    <th>First Responder</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { perm: 'View own health records',              p: '✓', d: '✕', h: '✕', g: '✕', e: '✕' },
                    { perm: 'View consented patient records',        p: '✕', d: '✓', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Grant / revoke consent',                p: '✓', d: '✕', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Approve / deny consent request',        p: '✓', d: '✕', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Create medical record (append-only)',   p: '✕', d: '✓', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Commit record correction addendum',     p: '✕', d: '✓', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Emergency Break-Glass access (1 hr)',   p: '✕', d: '◑', h: '✕', g: '✕', e: '✕' },
                    { perm: 'Scan patient QR token',                 p: '✕', d: '✕', h: '✕', g: '✕', e: '✓' },
                    { perm: 'Register unknown emergency patient',    p: '✕', d: '✕', h: '✕', g: '✕', e: '✓' },
                    { perm: 'View emergency critical summary',       p: '✕', d: '◑', h: '✕', g: '✕', e: '◑' },
                    { perm: 'Link emergency case to ABHA profile',   p: '✕', d: '✕', h: '✓', g: '✕', e: '✕' },
                    { perm: 'Add / manage hospital staff roster',    p: '✕', d: '✕', h: '✓', g: '✕', e: '✕' },
                    { perm: 'Onboard new hospital facility',         p: '✕', d: '✕', h: '◑', g: '✓', e: '✕' },
                    { perm: 'Verify doctor license (MCI registry)',  p: '✕', d: '✕', h: '✕', g: '✓', e: '✕' },
                    { perm: 'View full system audit ledger',         p: '✕', d: '✕', h: '✕', g: '✓', e: '✕' },
                    { perm: 'Inspect database schema tables',        p: '✕', d: '✕', h: '✕', g: '✓', e: '✕' },
                    { perm: 'Run ledger tamper simulation',          p: '✕', d: '✕', h: '✕', g: '✓', e: '✕' },
                    { perm: 'Update emergency-visible fields',       p: '✓', d: '✕', h: '✕', g: '✕', e: '✕' },
                    { perm: 'View own consent history & audit log',  p: '✓', d: '✕', h: '✕', g: '✕', e: '✕' },
                  ].map(row => (
                    <tr key={row.perm}>
                      <td style={{ textAlign: 'left', fontWeight: 500 }}>{row.perm}</td>
                      {[row.p, row.d, row.h, row.g, row.e].map((val, i) => (
                        <td key={i}>
                          <span className={val === '✓' ? 'rbac-allow' : val === '◑' ? 'rbac-partial' : 'rbac-deny'}>
                            {val}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="alert alert-neutral mt-md" style={{ fontSize: '0.8rem' }}>
              <strong>◑ Conditional access</strong> — Doctor break-glass requires mandatory clinical justification and generates a permanent audit entry. Emergency responder access to critical summary is limited to blood group, allergies, and active medications only.
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
