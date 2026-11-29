import { MedicalRecord, AuditLog } from '../types';

/**
 * A fast, deterministic hash function that generates a 64-character hex string.
 * Used to mock SHA-256 for the blockchain-style ledger.
 */
export function sha256(str: string): string {
  let hash1 = 0;
  let hash2 = 0;
  let hash3 = 0;
  let hash4 = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash1 = (hash1 << 5) - hash1 + char;
    hash1 = hash1 & hash1; // Convert to 32bit integer
    
    hash2 = (hash2 << 7) - hash2 + char + 45;
    hash2 = hash2 & hash2;

    hash3 = (hash3 << 9) - hash3 + char + 123;
    hash3 = hash3 & hash3;

    hash4 = (hash4 << 11) - hash4 + char + 987;
    hash4 = hash4 & hash4;
  }
  
  const hex1 = Math.abs(hash1).toString(16).padStart(8, '0');
  const hex2 = Math.abs(hash2).toString(16).padStart(8, '0');
  const hex3 = Math.abs(hash3).toString(16).padStart(8, '0');
  const hex4 = Math.abs(hash4).toString(16).padStart(8, '0');

  // Concatenate to form a 64-character deterministic hex string
  return (hex1 + hex2 + hex3 + hex4 + hex1 + hex2 + hex3 + hex4).slice(0, 64);
}

/**
 * Computes the hash for a medical record block.
 */
export function calculateRecordHash(
  record: Omit<MedicalRecord, 'hash' | 'signature' | 'prevHash'>,
  prevHash: string
): string {
  const content = JSON.stringify({
    patientId: record.patientId,
    doctorId: record.doctorId,
    hospitalId: record.hospitalId,
    timestamp: record.timestamp,
    symptoms: record.symptoms,
    vitals: record.vitals,
    diagnoses: record.diagnoses,
    prescriptions: record.prescriptions,
    isCorrection: record.isCorrection || false,
    correctionFor: record.correctionFor || '',
    prevHash
  });
  return sha256(content);
}

/**
 * Simulates a cryptographic digital signature using the doctor's private key (represented by their ID).
 */
export function generateDoctorSignature(doctorId: string, recordHash: string): string {
  return sha256(`signature-key-${doctorId}-${recordHash}`).slice(0, 48) + '_doc_signed';
}

/**
 * Verifies if a record's digital signature is authentic and matches the doctor's ID and record content.
 */
export function verifyRecordSignature(record: MedicalRecord): boolean {
  const expectedSig = generateDoctorSignature(record.doctorId, record.hash);
  return record.signature === expectedSig;
}

/**
 * Validates the integrity of a patient's append-only medical record chain.
 * Returns the index of the first tampered record, or -1 if the entire chain is valid.
 */
export function validateRecordChain(records: MedicalRecord[]): { isValid: boolean; brokenIndex: number; errorReason: string } {
  for (let i = 0; i < records.length; i++) {
    const current = records[i];
    
    // 1. Verify prevHash links
    if (i === 0) {
      if (current.prevHash !== '0000000000000000000000000000000000000000000000000000000000000000') {
        return { isValid: false, brokenIndex: 0, errorReason: 'Genesis block prevHash mismatch' };
      }
    } else {
      const prev = records[i - 1];
      if (current.prevHash !== prev.hash) {
        return { isValid: false, brokenIndex: i, errorReason: `Previous block hash mismatch (Block links broken between index ${i-1} and ${i})` };
      }
    }

    // 2. Re-compute block hash to verify content integrity
    const recomputedHash = calculateRecordHash(current, current.prevHash);
    if (current.hash !== recomputedHash) {
      return { isValid: false, brokenIndex: i, errorReason: `Block data content tampered (Recomputed hash does not match stored hash)` };
    }

    // 3. Verify Doctor Signature
    if (!verifyRecordSignature(current)) {
      return { isValid: false, brokenIndex: i, errorReason: `Doctor signature verification failed` };
    }
  }

  return { isValid: true, brokenIndex: -1, errorReason: '' };
}

/**
 * Computes the hash for an audit log entry.
 */
export function calculateAuditHash(
  log: Omit<AuditLog, 'hash' | 'prevHash'>,
  prevHash: string
): string {
  const content = JSON.stringify({
    actorId: log.actorId,
    actorRole: log.actorRole,
    targetId: log.targetId,
    action: log.action,
    timestamp: log.timestamp,
    reason: log.reason,
    details: log.details || '',
    prevHash
  });
  return sha256(content);
}

/**
 * Validates the entire system audit ledger.
 */
export function validateAuditLedger(logs: AuditLog[]): { isValid: boolean; brokenIndex: number } {
  for (let i = 0; i < logs.length; i++) {
    const current = logs[i];
    
    if (i === 0) {
      if (current.prevHash !== '0000000000000000000000000000000000000000000000000000000000000000') {
        return { isValid: false, brokenIndex: 0 };
      }
    } else {
      const prev = logs[i - 1];
      if (current.prevHash !== prev.hash) {
        return { isValid: false, brokenIndex: i };
      }
    }

    const recomputedHash = calculateAuditHash(current, current.prevHash);
    if (current.hash !== recomputedHash) {
      return { isValid: false, brokenIndex: i };
    }
  }

  return { isValid: true, brokenIndex: -1 };
}
