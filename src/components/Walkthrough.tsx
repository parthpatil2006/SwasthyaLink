import React from 'react';
import { Play, CheckCircle, ChevronRight, HelpCircle, Shield, AlertTriangle } from 'lucide-react';

export interface WalkthroughStep {
  number: number;
  title: string;
  role: 'Patient' | 'Doctor' | 'Hospital Admin' | 'Government Admin' | 'Emergency Responder';
  description: string;
  technicalDetails: string;
}

export const steps: WalkthroughStep[] = [
  {
    number: 1,
    title: 'Patient Account Registration',
    role: 'Patient',
    description: 'Aarav Deshmukh registers on SwasthyaLink, linking his profile to his 14-digit ABHA health identifier.',
    technicalDetails: 'System generates Aarav\'s UUID (p-1) and secure QR token. PII fields are encrypted at rest; genesis audit log created.'
  },
  {
    number: 2,
    title: 'Provider Verification',
    role: 'Government Admin',
    description: 'Government administrator reviews and verifies Lotus Multispecialty Hospital and Dr. Vikram Nair.',
    technicalDetails: 'RBAC registry verification prevents unauthorized clinical writers. Verified flag enabled in Doctor/Hospital DB.'
  },
  {
    number: 3,
    title: 'Doctor Requests Access',
    role: 'Doctor',
    description: 'Dr. Anjali Rao searches for Aarav Deshmukh using his Health ID and requests access for Cardiology review.',
    technicalDetails: 'Consent service inserts a \'Requested\' consent token (c-3) with scope \'All Records\' and purpose \'Routine Follow-up\'.'
  },
  {
    number: 4,
    title: 'Patient Grants Consent',
    role: 'Patient',
    description: 'Aarav opens his app, reviews Dr. Rao\'s requested scope, and approves the consent for 1 day.',
    technicalDetails: 'Consent token status changes to \'Approved\'. System sets an automatic expiration date.'
  },
  {
    number: 5,
    title: 'Add Signed Medical Record',
    role: 'Doctor',
    description: 'Dr. Rao diagnoses Aarav with Hypertension, prescribes Amlodipine, and commits the record.',
    technicalDetails: 'Block is hash-chained to genesis block. Hash is computed, doctor signs it with private key. Entry is append-only.'
  },
  {
    number: 6,
    title: 'Patient Views Records',
    role: 'Patient',
    description: 'Aarav checks his medical timeline to confirm the new entry and its cryptographic signature.',
    technicalDetails: 'Timeline fetches blocks, validates hash links, and displays a green verified badge for Doctor Rao\'s signature.'
  },
  {
    number: 7,
    title: 'Cross-Provider Portability',
    role: 'Doctor',
    description: 'Aarav travels to Nashik and visits Dr. Vikram Nair. Dr. Nair requests and receives immediate consent.',
    technicalDetails: 'Demonstrates decentralization. Patient records aren\'t siloed in Sahyadri Hospital; they flow to Lotus Hospital securely.'
  },
  {
    number: 8,
    title: 'Pune Road Accident (Emergency)',
    role: 'Emergency Responder',
    description: 'Aarav is involved in a severe car crash. EMT Joshi arrives on-scene; Aarav is unconscious, with no ID or phone.',
    technicalDetails: 'Emergency responder overrides standard consent flow. Standard identity check fails. System triggers emergency routines.'
  },
  {
    number: 9,
    title: 'Unknown Patient Mode',
    role: 'Emergency Responder',
    description: 'EMT Joshi registers an Unknown Patient (ER-2026-000451) with approximate physical features.',
    technicalDetails: 'Generates a temporary Emergency Case ID. Care proceeds immediately; identity verification never gates treatment.'
  },
  {
    number: 10,
    title: 'Break-Glass Request',
    role: 'Doctor',
    description: 'Dr. Joshi (Emergency) at Sahyadri Hospital requests Break-Glass Access for the unconscious patient.',
    technicalDetails: 'Request triggers the Emergency Access Service. Doctor must provide a mandatory justification (\'Accident/Unconscious\').'
  },
  {
    number: 11,
    title: 'Summary Release & Treatment',
    role: 'Doctor',
    description: 'The system releases a restricted Critical Medical Summary (Blood group, allergies, medications).',
    technicalDetails: 'System only releases fields marked emergency-visible by the patient (Blood: O+, Allergy: Penicillin). Token expires in 1 hour.'
  },
  {
    number: 12,
    title: 'Audit Logging',
    role: 'Government Admin',
    description: 'The system records the emergency access event in the blockchain audit log for accountability.',
    technicalDetails: 'Tamper-evident audit block generated: who (Dr. Joshi), what (Viewed summary), when, why (Accident), and links to previous block.'
  },
  {
    number: 13,
    title: 'Identity Resolution',
    role: 'Hospital Admin',
    description: 'Aarav\'s brother arrives with ID. Hospital staff link the emergency case (ER-2026-000451) to Aarav\'s permanent profile.',
    technicalDetails: 'Merge logs are signed. The emergency treatment blocks are appended to Aarav\'s permanent longitudinal timeline.'
  },
  {
    number: 14,
    title: 'Transparency & Audit Review',
    role: 'Patient',
    description: 'Aarav regains consciousness and reviews the access history log to see who accessed his records.',
    technicalDetails: 'Patient views immutable audit chain. Transparency builds citizen trust in emergency override mechanisms.'
  },
  {
    number: 15,
    title: 'Medical Record Correction',
    role: 'Doctor',
    description: 'Dr. Rao discovers a dosage mistake in record #1. She submits a correction addendum.',
    technicalDetails: 'Original record is never modified (immutability). New correction block links to original; both show in patient timeline.'
  }
];

interface WalkthroughProps {
  currentStep: number;
  onExecuteStep: (stepNumber: number) => void;
  onReset: () => void;
}

export const Walkthrough: React.FC<WalkthroughProps> = ({
  currentStep,
  onExecuteStep,
  onReset,
}) => {
  const currentStepData = steps.find((s) => s.number === currentStep) || steps[0];

  return (
    <div className="walkthrough-sidebar" style={{ padding: '1.25rem', overflowY: 'auto' }}>
      <div className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield style={{ color: 'var(--accent-blue)', width: '20px', height: '20px' }} />
          <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Demo Controller</h2>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={onReset}>
          Reset
        </button>
      </div>

      <p style={{ fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
        Follow this 15-step interactive scenario to demonstrate SwasthyaLink's core capabilities in real-time.
      </p>

      {/* Current Step Focus Card */}
      <div className="card" style={{ background: 'var(--accent-blue-light)', borderColor: 'rgba(37,99,235,0.15)', marginBottom: '1.5rem', padding: '1rem' }}>
        <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-blue)', textTransform: 'uppercase' }}>
            Current Step {currentStep} of 15
          </span>
          <span className="badge badge-info" style={{ fontSize: '0.65rem' }}>
            Role: {currentStepData.role}
          </span>
        </div>
        <h4 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
          {currentStepData.title}
        </h4>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', opacity: 0.9, marginBottom: '0.75rem', lineHeight: '1.4' }}>
          {currentStepData.description}
        </p>

        <button 
          className="btn btn-primary btn-sm" 
          style={{ width: '100%', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}
          onClick={() => onExecuteStep(currentStep)}
        >
          <Play style={{ width: '14px', height: '14px', fill: 'currentColor' }} />
          Execute & Switch View
        </button>
      </div>

      {/* Technical Log Console */}
      <div className="card" style={{ background: '#09090b', borderColor: '#1e1e24', padding: '0.85rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--accent-blue)', marginBottom: '0.35rem' }}>
          <Shield style={{ width: '14px', height: '14px' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 'bold', textTransform: 'uppercase' }}>
            Cryptographic Log
          </span>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#38bdf8', minHeight: '65px', overflowWrap: 'anywhere', lineHeight: '1.3' }}>
          {currentStepData.technicalDetails}
        </div>
      </div>

      {/* Steps List */}
      <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
        Scenario Timeline
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {steps.map((step) => {
          const isCompleted = step.number < currentStep;
          const isActive = step.number === currentStep;

          return (
            <div 
              key={step.number} 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: isActive ? 'var(--accent-blue)' : 'var(--border-color)',
                background: isActive ? 'var(--accent-blue-light)' : isCompleted ? 'rgba(0,0,0,0.01)' : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onClick={() => onExecuteStep(step.number)}
            >
              {isCompleted ? (
                <CheckCircle style={{ color: 'var(--accent-emerald)', width: '16px', height: '16px', flexShrink: 0 }} />
              ) : isActive ? (
                <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '4px solid var(--accent-blue)', flexShrink: 0 }} />
              ) : (
                <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid var(--text-muted)', flexShrink: 0 }} />
              )}
              
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: isActive || isCompleted ? 'bold' : 'normal', color: isActive ? 'var(--accent-blue)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {step.number}. {step.title}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                  Role: {step.role}
                </div>
              </div>
              <ChevronRight style={{ width: '14px', height: '14px', color: 'var(--text-muted)' }} />
            </div>
          );
        })}
      </div>
    </div>
  );
};
