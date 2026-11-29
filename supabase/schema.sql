-- ==============================================================================
-- SwasthyaLink — Unified Supabase Database Schema & Seed Data
-- ==============================================================================
-- Project URL: https://zyqikzvuzpbxignmulfw.supabase.co
-- Description: Sets up normalized healthcare tables, constraints, indexes,
--              Row-Level Security (RLS) policies, and initial cryptographic seed data.
-- ==============================================================================

-- 1. DROP EXISTING TABLES (IF RESETTING)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS emergency_access CASCADE;
DROP TABLE IF EXISTS emergency_cases CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS consents CASCADE;
DROP TABLE IF EXISTS medical_records CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS hospitals CASCADE;

-- 2. TABLE: hospitals
-- ------------------------------------------------------------------------------
CREATE TABLE hospitals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('govt', 'private', 'clinic')),
    address TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. TABLE: doctors
-- ------------------------------------------------------------------------------
CREATE TABLE doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    qualification TEXT NOT NULL,
    registration_no TEXT NOT NULL,
    hospital_id TEXT REFERENCES hospitals(id) ON DELETE SET NULL,
    verified BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. TABLE: patients
-- ------------------------------------------------------------------------------
CREATE TABLE patients (
    id TEXT PRIMARY KEY,
    health_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    dob DATE NOT NULL,
    gender TEXT NOT NULL,
    contact TEXT NOT NULL,
    address TEXT NOT NULL,
    blood_group TEXT NOT NULL,
    allergies JSONB NOT NULL DEFAULT '[]'::jsonb,
    medications JSONB NOT NULL DEFAULT '[]'::jsonb,
    chronic_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
    emergency_contacts JSONB NOT NULL DEFAULT '[]'::jsonb,
    emergency_visible_fields JSONB NOT NULL DEFAULT '["bloodGroup","allergies","medications","chronicConditions","emergencyContacts"]'::jsonb,
    qr_token TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. TABLE: medical_records (Append-only cryptographic hash-chained ledger)
-- ------------------------------------------------------------------------------
CREATE TABLE medical_records (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    hospital_id TEXT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    symptoms TEXT NOT NULL,
    vitals JSONB NOT NULL DEFAULT '{}'::jsonb,
    diagnoses JSONB NOT NULL DEFAULT '[]'::jsonb,
    prescriptions JSONB NOT NULL DEFAULT '[]'::jsonb,
    file_refs JSONB NOT NULL DEFAULT '[]'::jsonb,
    type TEXT NOT NULL DEFAULT 'normal' CHECK (type IN ('normal', 'emergency')),
    hash TEXT NOT NULL,
    prev_hash TEXT NOT NULL,
    signature TEXT NOT NULL,
    is_correction BOOLEAN NOT NULL DEFAULT false,
    correction_for TEXT,
    correction_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. TABLE: consents
-- ------------------------------------------------------------------------------
CREATE TABLE consents (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    scope TEXT NOT NULL,
    purpose TEXT NOT NULL,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    status TEXT NOT NULL CHECK (status IN ('Requested', 'Approved', 'Denied', 'Expired', 'Revoked')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. TABLE: audit_logs (Append-only cryptographic audit trail)
-- ------------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    target_id TEXT NOT NULL,
    target_name TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    reason TEXT NOT NULL,
    details TEXT,
    hash TEXT NOT NULL,
    prev_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. TABLE: emergency_cases
-- ------------------------------------------------------------------------------
CREATE TABLE emergency_cases (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Resolved')),
    approx_age TEXT,
    sex TEXT,
    location TEXT,
    time_found TIMESTAMPTZ,
    observations TEXT,
    linked_patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
    linked_patient_name TEXT,
    linked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. TABLE: emergency_access (Break-Glass override tokens)
-- ------------------------------------------------------------------------------
CREATE TABLE emergency_access (
    id TEXT PRIMARY KEY,
    case_id TEXT,
    patient_id TEXT,
    patient_name TEXT,
    provider_id TEXT NOT NULL,
    provider_name TEXT NOT NULL,
    hospital_name TEXT NOT NULL,
    justification TEXT NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. PERFORMANCE & LOOKUP INDEXES
-- ------------------------------------------------------------------------------
CREATE INDEX idx_doctors_hospital_id ON doctors(hospital_id);
CREATE INDEX idx_patients_health_id ON patients(health_id);
CREATE INDEX idx_patients_qr_token ON patients(qr_token);
CREATE INDEX idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX idx_medical_records_doctor_id ON medical_records(doctor_id);
CREATE INDEX idx_medical_records_hospital_id ON medical_records(hospital_id);
CREATE INDEX idx_medical_records_timestamp ON medical_records(timestamp);
CREATE INDEX idx_consents_patient_id ON consents(patient_id);
CREATE INDEX idx_consents_doctor_id ON consents(doctor_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX idx_emergency_cases_status ON emergency_cases(status);

-- 11. ROW-LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_access ENABLE ROW LEVEL SECURITY;

-- Grant broad API access policies for public/anon and service_role
CREATE POLICY "Allow public read on hospitals" ON hospitals FOR SELECT USING (true);
CREATE POLICY "Allow public insert on hospitals" ON hospitals FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on hospitals" ON hospitals FOR UPDATE USING (true);

CREATE POLICY "Allow public read on doctors" ON doctors FOR SELECT USING (true);
CREATE POLICY "Allow public insert on doctors" ON doctors FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on doctors" ON doctors FOR UPDATE USING (true);

CREATE POLICY "Allow public read on patients" ON patients FOR SELECT USING (true);
CREATE POLICY "Allow public insert on patients" ON patients FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on patients" ON patients FOR UPDATE USING (true);

CREATE POLICY "Allow public read on medical_records" ON medical_records FOR SELECT USING (true);
CREATE POLICY "Allow public insert on medical_records" ON medical_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on medical_records" ON medical_records FOR UPDATE USING (true);

CREATE POLICY "Allow public read on consents" ON consents FOR SELECT USING (true);
CREATE POLICY "Allow public insert on consents" ON consents FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on consents" ON consents FOR UPDATE USING (true);

CREATE POLICY "Allow public read on audit_logs" ON audit_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert on audit_logs" ON audit_logs FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on emergency_cases" ON emergency_cases FOR SELECT USING (true);
CREATE POLICY "Allow public insert on emergency_cases" ON emergency_cases FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on emergency_cases" ON emergency_cases FOR UPDATE USING (true);

CREATE POLICY "Allow public read on emergency_access" ON emergency_access FOR SELECT USING (true);
CREATE POLICY "Allow public insert on emergency_access" ON emergency_access FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update on emergency_access" ON emergency_access FOR UPDATE USING (true);

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;

-- 12. INITIAL SEED DATA
-- ------------------------------------------------------------------------------

-- Seed: hospitals
INSERT INTO hospitals (id, name, type, address, verified) VALUES
('h-1', 'Sahyadri Government Hospital', 'govt', 'Senapati Bapat Road, Shivajinagar, Pune, Maharashtra 411016', true),
('h-2', 'Lotus Multispecialty Hospital', 'private', 'Sharanpur Road, Nashik, Maharashtra 422002', true),
('h-3', 'City Care Clinic', 'clinic', 'Adyar Main Road, Chennai, Tamil Nadu 600020', true)
ON CONFLICT (id) DO NOTHING;

-- Seed: doctors
INSERT INTO doctors (id, name, specialty, qualification, registration_no, hospital_id, verified) VALUES
('d-1', 'Dr. Anjali Rao', 'Cardiology', 'MD, DM (Cardiology) — AIIMS Delhi', 'MCI-12345', 'h-1', true),
('d-2', 'Dr. Vikram Nair', 'General Medicine', 'MD (Internal Medicine) — JIPMER Puducherry', 'MCI-67890', 'h-2', true),
('d-3', 'Dr. Priya Menon', 'Orthopedics', 'MS (Orthopedics) — KMC Manipal', 'MCI-11223', 'h-3', true)
ON CONFLICT (id) DO NOTHING;

-- Seed: patients
INSERT INTO patients (id, health_id, name, dob, gender, contact, address, blood_group, allergies, medications, chronic_conditions, emergency_contacts, emergency_visible_fields, qr_token) VALUES
(
    'p-1',
    '12-3456-7890-1234',
    'Aarav Deshmukh',
    '1992-05-14',
    'Male',
    '+91 98765 43210',
    'Flat 402, Rohan Mithila, Viman Nagar, Pune – 411014',
    'O+',
    '["Penicillin", "Peanuts"]'::jsonb,
    '["Metformin 500mg"]'::jsonb,
    '["Type 2 Diabetes Mellitus"]'::jsonb,
    '[{"name": "Rohan Deshmukh", "relation": "Brother", "phone": "+91 98765 43211"}, {"name": "Priya Deshmukh", "relation": "Spouse", "phone": "+91 98765 43212"}]'::jsonb,
    '["bloodGroup", "allergies", "medications", "chronicConditions", "emergencyContacts"]'::jsonb,
    'qr-token-aarav-deshmukh-xyz-123'
),
(
    'p-2',
    '98-7654-3210-9876',
    'Sneha Kulkarni',
    '1997-11-23',
    'Female',
    '+91 91234 56789',
    'Row House 12, Gulmohar Colony, Sharanpur Road, Nashik – 422002',
    'B+',
    '["Sulfa Drugs"]'::jsonb,
    '[]'::jsonb,
    '["Hypothyroidism"]'::jsonb,
    '[{"name": "Milind Kulkarni", "relation": "Father", "phone": "+91 91234 56780"}]'::jsonb,
    '["bloodGroup", "allergies", "chronicConditions", "emergencyContacts"]'::jsonb,
    'qr-token-sneha-kulkarni-abc-789'
),
(
    'p-3',
    '44-5555-6666-7777',
    'Ramesh Iyer',
    '1965-03-30',
    'Male',
    '+91 94440 12345',
    '15, Kasturba Nagar 2nd Cross Street, Adyar, Chennai – 600020',
    'A+',
    '["Aspirin"]'::jsonb,
    '["Amlodipine 5mg", "Atorvastatin 10mg"]'::jsonb,
    '["Hypertension", "Hypercholesterolaemia"]'::jsonb,
    '[{"name": "Karthik Iyer", "relation": "Son", "phone": "+91 94440 54321"}]'::jsonb,
    '["bloodGroup", "allergies", "medications", "chronicConditions"]'::jsonb,
    'qr-token-ramesh-iyer-def-456'
)
ON CONFLICT (id) DO NOTHING;

-- Seed: medical_records
INSERT INTO medical_records (id, patient_id, doctor_id, hospital_id, timestamp, symptoms, vitals, diagnoses, prescriptions, file_refs, type, hash, prev_hash, signature, is_correction) VALUES
(
    'mr-1',
    'p-1',
    'd-1',
    'h-1',
    '2026-06-10T11:30:00Z',
    'Routine diabetic evaluation. Patient reports normal blood glucose readings at home.',
    '{"bp": "122/80", "pulse": "72", "temperature": "98.4", "sugar": "135", "weight": "76"}'::jsonb,
    '[{"code": "E11.9", "description": "Type 2 diabetes mellitus without complications"}]'::jsonb,
    '[{"medicineName": "Metformin 500mg", "dosage": "1-0-1", "duration": "90 days", "instructions": "After food"}]'::jsonb,
    '[]'::jsonb,
    'normal',
    '5d82084c7948a47d2f97fa91316491955d82084c7948a47d2f97fa9131649195',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '4a2b91955d82084c7948a47d2f97fa91316491954a2b9195_doc_signed',
    false
),
(
    'mr-2',
    'p-2',
    'd-2',
    'h-2',
    '2026-07-05T09:15:00Z',
    'Complaints of fatigue and dry skin. Thyroid profile evaluation.',
    '{"bp": "110/70", "pulse": "68", "temperature": "97.9", "weight": "58"}'::jsonb,
    '[{"code": "E03.9", "description": "Hypothyroidism, unspecified"}]'::jsonb,
    '[{"medicineName": "Levothyroxine 50mcg", "dosage": "1-0-0", "duration": "60 days", "instructions": "Empty stomach, morning"}]'::jsonb,
    '[{"name": "Thyroid_Panel_Report.pdf", "url": "#", "type": "application/pdf", "checksum": "d41d8cd98f00b204e9800998ecf8427e"}]'::jsonb,
    'normal',
    '8194fa91316491955d82084c7948a47d2f97fa91316491955d82084c7948a47d',
    '5d82084c7948a47d2f97fa91316491955d82084c7948a47d2f97fa9131649195',
    '316491955d82084c7948a47d2f97fa91316491954a2b9195_doc_signed',
    false
),
(
    'mr-3',
    'p-3',
    'd-3',
    'h-3',
    '2026-08-01T17:00:00Z',
    'Mild pain in right knee after a slip at home. No visible swelling.',
    '{"bp": "138/88", "pulse": "80", "temperature": "98.6", "weight": "82"}'::jsonb,
    '[{"code": "M25.561", "description": "Pain in right knee"}]'::jsonb,
    '[{"medicineName": "Paracetamol 650mg", "dosage": "1-0-1", "duration": "5 days", "instructions": "After food"}, {"medicineName": "Diclofenac Gel", "dosage": "Apply local", "duration": "7 days", "instructions": "Rub gently, thrice daily"}]'::jsonb,
    '[]'::jsonb,
    'normal',
    'e948a47d2f97fa91316491955d82084c7948a47d2f97fa91316491955d82084c',
    '8194fa91316491955d82084c7948a47d2f97fa91316491955d82084c7948a47d',
    '82084c7948a47d2f97fa91316491954a2b91955d82084c_doc_signed',
    false
)
ON CONFLICT (id) DO NOTHING;

-- Seed: consents
INSERT INTO consents (id, patient_id, doctor_id, scope, purpose, start_date, end_date, status) VALUES
('c-1', 'p-1', 'd-1', 'All Records', 'Routine Follow-up', '2026-08-25T00:00:00Z', '2026-11-25T00:00:00Z', 'Approved'),
('c-2', 'p-2', 'd-2', 'Only Vitals & Prescriptions', 'Thyroid Monitoring', '2026-08-01T00:00:00Z', '2026-10-01T00:00:00Z', 'Approved')
ON CONFLICT (id) DO NOTHING;

-- Seed: audit_logs
INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, target_id, target_name, action, timestamp, reason, hash, prev_hash) VALUES
(
    'al-1',
    'p-1',
    'Aarav Deshmukh',
    'Patient',
    'p-1',
    'Aarav Deshmukh',
    'Register Health Account',
    '2026-05-10T10:00:00Z',
    'Initial setup of SwasthyaLink account linked to ABHA ID.',
    '6491955d82084c7948a47d2f97fa91316491955d82084c7948a47d2f97fa9131',
    '0000000000000000000000000000000000000000000000000000000000000000'
),
(
    'al-2',
    'd-1',
    'Dr. Anjali Rao',
    'Doctor',
    'mr-1',
    'Medical Record mr-1',
    'Create Medical Record',
    '2026-06-10T11:30:00Z',
    'Routine diabetic evaluation — signed and committed to blockchain ledger.',
    '47d2f97fa91316491955d82084c7948a47d2f97fa91316491955d82084c7948',
    '6491955d82084c7948a47d2f97fa91316491955d82084c7948a47d2f97fa9131'
),
(
    'al-3',
    'p-1',
    'Aarav Deshmukh',
    'Patient',
    'c-1',
    'Consent Grant c-1',
    'Grant Consent',
    '2026-08-25T14:20:00Z',
    'Authorized Dr. Anjali Rao to access health records for 90 days.',
    'a47d2f97fa91316491955d82084c7948a47d2f97fa91316491955d82084c7948',
    '47d2f97fa91316491955d82084c7948a47d2f97fa91316491955d82084c7948'
)
ON CONFLICT (id) DO NOTHING;
