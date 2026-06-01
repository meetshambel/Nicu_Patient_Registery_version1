// ============================================================
// NICU Patient Registry - Express Backend
// ============================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const ExcelJS = require('exceljs');
const Papa = require('papaparse');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json({ limit: '10mb' }));

// ── Helpers ───────────────────────────────────────────────────
function computeTimeToEvent(registrationDate, dischargeDate) {
  if (!registrationDate || !dischargeDate) return null;
  const reg = new Date(registrationDate);
  const dis = new Date(dischargeDate);
  const diffMs = dis - reg;
  if (diffMs < 0) return null;
  return parseFloat((diffMs / (1000 * 60 * 60)).toFixed(1));
}

// Columns to export (exclude internal ids/timestamps)
const EXPORT_COLUMNS = [
  'Hospital_Name','Sex','Wereda','AgeInHour','GA','weight','BirthLength',
  'HeadCircumference','AgeMother','Gravidity','Parity','HIV','UDRL','Hepatitis',
  'ANC_Visits','SocioeconomicStatus','PlaceofDeli','ModeOfDelivery','DurationOfLabor',
  'MembraneRupture_Duration','MaternalFever','AmnioticFluid_Character','Temp','HeartRate',
  'RR','SpO2','Grunting','Seizures','Reflexes','Vomiting','Resuscitate','APGAR_1min',
  'APGAR_5min','TotalWBC','Hemoglobin','Hematocrit','Platelet','BloodABO1','RBS','CRP',
  'BloodCultures','Total','Na','Ca','K','Mg','Xray_Finding','US_Finding','Diagnosis',
  'DiseaseCategory','Temp_24h','HeartRate_24h','RR_24h','SpO2_24h','TotalWBC_24h',
  'CRP_24h','DischargeCondition','TimeToEvent_Hours','ReadmissionWithin30Days',
  'NeurodevelopmentalFollowUp','RegistrationDate','DischargeDate'
];

// ── Backend Validation ────────────────────────────────────────
function validateRecord(data) {
  const errors = [];
  const required = [
    'Hospital_Name','Sex','Wereda','AgeInHour','GA','weight','AgeMother','Gravidity',
    'Parity','HIV','UDRL','Hepatitis','ANC_Visits','SocioeconomicStatus','PlaceofDeli',
    'ModeOfDelivery','DurationOfLabor','MembraneRupture_Duration','MaternalFever',
    'AmnioticFluid_Character','Temp','HeartRate','RR','SpO2','Grunting','Seizures',
    'Reflexes','Vomiting','Resuscitate','APGAR_1min','APGAR_5min','TotalWBC','Hemoglobin',
    'Hematocrit','Platelet','BloodABO1','RBS','CRP','BloodCultures','Total','Na','Ca','K',
    'Mg','Diagnosis','DiseaseCategory','Temp_24h','HeartRate_24h','RR_24h','SpO2_24h',
    'TotalWBC_24h','CRP_24h','DischargeCondition','ReadmissionWithin30Days',
    'NeurodevelopmentalFollowUp'
  ];
  for (const f of required) {
    if (data[f] === undefined || data[f] === null || data[f] === '') {
      errors.push(`${f} is required`);
    }
  }
  // Range checks
  const ranges = {
    AgeInHour:[0,720], GA:[22,44], weight:[0.5,6], BirthLength:[30,60],
    HeadCircumference:[20,45], AgeMother:[12,55], Gravidity:[0,15], Parity:[0,15],
    ANC_Visits:[0,15], DurationOfLabor:[0,100], MembraneRupture_Duration:[0,200],
    Temp:[32,42], HeartRate:[80,220], RR:[20,100], SpO2:[50,100],
    APGAR_1min:[0,10], APGAR_5min:[0,10], TotalWBC:[0,100], Hemoglobin:[5,25],
    Hematocrit:[15,70], Platelet:[0,1000], RBS:[20,500], CRP:[0,200],
    Total:[0,30], Na:[120,160], Ca:[5,15], K:[2,8], Mg:[1,5],
    Temp_24h:[32,42], HeartRate_24h:[80,220], RR_24h:[20,100], SpO2_24h:[50,100],
    TotalWBC_24h:[0,100], CRP_24h:[0,200],
  };
  for (const [field, [min, max]] of Object.entries(ranges)) {
    const val = parseFloat(data[field]);
    if (data[field] !== undefined && data[field] !== null && data[field] !== '') {
      if (isNaN(val) || val < min || val > max) {
        errors.push(`${field} must be between ${min} and ${max}`);
      }
    }
  }
  return errors;
}

// ── Routes ────────────────────────────────────────────────────

// CREATE
app.post('/api/records', async (req, res) => {
  try {
    const data = { ...req.body };
    // Compute TimeToEvent_Hours
    if (data.RegistrationDate && data.DischargeDate) {
      data.TimeToEvent_Hours = computeTimeToEvent(data.RegistrationDate, data.DischargeDate);
    }
    // Parse dates
    if (data.RegistrationDate) data.RegistrationDate = new Date(data.RegistrationDate);
    if (data.DischargeDate) data.DischargeDate = data.DischargeDate ? new Date(data.DischargeDate) : null;

    const errors = validateRecord(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }
    // Cast numerics
    const numericInts = ['AgeInHour','AgeMother','Gravidity','Parity','ANC_Visits',
      'MaternalFever','HeartRate','RR','SpO2','Grunting','Seizures','Vomiting',
      'Resuscitate','APGAR_1min','APGAR_5min','TotalWBC','Platelet','HeartRate_24h',
      'RR_24h','SpO2_24h','TotalWBC_24h','ReadmissionWithin30Days'];
    const numericFloats = ['GA','weight','BirthLength','HeadCircumference','DurationOfLabor',
      'MembraneRupture_Duration','Temp','Hemoglobin','Hematocrit','RBS','CRP','Total',
      'Na','Ca','K','Mg','Temp_24h','CRP_24h'];
    for (const f of numericInts) { if (data[f] !== undefined) data[f] = parseInt(data[f]); }
    for (const f of numericFloats) { if (data[f] !== undefined) data[f] = parseFloat(data[f]); }

    const record = await prisma.neonatalRecord.create({ data });
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// LIST (with pagination)
app.get('/api/records', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const skip = (page - 1) * limit;

    const where = search ? {
      OR: [
        { Hospital_Name: { contains: search, mode: 'insensitive' } },
        { Diagnosis: { contains: search, mode: 'insensitive' } },
        { DiseaseCategory: { contains: search, mode: 'insensitive' } },
      ]
    } : {};

    const [total, records] = await Promise.all([
      prisma.neonatalRecord.count({ where }),
      prisma.neonatalRecord.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' }
      })
    ]);

    res.json({
      success: true,
      data: records,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// EXPORT - must come before /:id
app.get('/api/records/export', async (req, res) => {
  try {
    const records = await prisma.neonatalRecord.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// EXPORT CSV
app.get('/api/records/export/csv', async (req, res) => {
  try {
    const records = await prisma.neonatalRecord.findMany({ orderBy: { createdAt: 'desc' } });
    const filtered = records.map(r => {
      const obj = {};
      EXPORT_COLUMNS.forEach(col => { obj[col] = r[col] ?? ''; });
      return obj;
    });
    const csv = Papa.unparse(filtered, { header: true });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="nicu_records.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// EXPORT EXCEL
app.get('/api/records/export/excel', async (req, res) => {
  try {
    const records = await prisma.neonatalRecord.findMany({ orderBy: { createdAt: 'desc' } });
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'NICU Registry';
    const sheet = workbook.addWorksheet('NICU Records');

    // Headers
    sheet.columns = EXPORT_COLUMNS.map(col => ({ header: col, key: col, width: 20 }));
    // Style header row
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Data rows
    records.forEach(r => {
      const row = {};
      EXPORT_COLUMNS.forEach(col => { row[col] = r[col] ?? ''; });
      sheet.addRow(row);
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="nicu_records.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET SINGLE
app.get('/api/records/:id', async (req, res) => {
  try {
    const record = await prisma.neonatalRecord.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!record) return res.status(404).json({ success: false, error: 'Record not found' });
    res.json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// UPDATE
app.put('/api/records/:id', async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.RegistrationDate && data.DischargeDate) {
      data.TimeToEvent_Hours = computeTimeToEvent(data.RegistrationDate, data.DischargeDate);
    }
    if (data.RegistrationDate) data.RegistrationDate = new Date(data.RegistrationDate);
    if (data.DischargeDate) data.DischargeDate = data.DischargeDate ? new Date(data.DischargeDate) : null;

    const errors = validateRecord(req.body);
    if (errors.length > 0) return res.status(400).json({ success: false, errors });

    const numericInts = ['AgeInHour','AgeMother','Gravidity','Parity','ANC_Visits',
      'MaternalFever','HeartRate','RR','SpO2','Grunting','Seizures','Vomiting',
      'Resuscitate','APGAR_1min','APGAR_5min','TotalWBC','Platelet','HeartRate_24h',
      'RR_24h','SpO2_24h','TotalWBC_24h','ReadmissionWithin30Days'];
    const numericFloats = ['GA','weight','BirthLength','HeadCircumference','DurationOfLabor',
      'MembraneRupture_Duration','Temp','Hemoglobin','Hematocrit','RBS','CRP','Total',
      'Na','Ca','K','Mg','Temp_24h','CRP_24h'];
    for (const f of numericInts) { if (data[f] !== undefined) data[f] = parseInt(data[f]); }
    for (const f of numericFloats) { if (data[f] !== undefined) data[f] = parseFloat(data[f]); }

    // Remove immutable fields
    delete data.id; delete data.createdAt; delete data.updatedAt;

    const record = await prisma.neonatalRecord.update({
      where: { id: parseInt(req.params.id) },
      data
    });
    res.json({ success: true, data: record });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ success: false, error: 'Record not found' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE
app.delete('/api/records/:id', async (req, res) => {
  try {
    await prisma.neonatalRecord.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ success: false, error: 'Record not found' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// ── Start Server ──────────────────────────────────────────────

app.get('/', (req, res) => {
  res.send('NICU Backend is running');
});
app.listen(PORT, () => {
  console.log(`✅ NICU Backend running on http://localhost:${PORT}`);
});
