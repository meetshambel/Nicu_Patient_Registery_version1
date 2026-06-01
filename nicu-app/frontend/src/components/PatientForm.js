// ============================================================
// PatientForm.js – Multi-section NICU data entry form
// ============================================================
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { recordsApi } from '../api';

// ── Options ───────────────────────────────────────────────────
const HOSPITALS = ['DCSH','AGH','KGH'];
const WEREDAS = Array.from({length:20},(_,i)=>`Wereda_${i+1}`);
const YES_NO = [{label:'No (0)',value:'0'},{label:'Yes (1)',value:'1'}];
const HIV_OPTS = ['Positive','Negative','Not_tested'];
const FLUID_OPTS = ['Clear','Blood-stained','Meconium-stained','Purulent','Unknown'];
const REFLEXES_OPTS = ['Absent','Weak','Normal','Brisk','Depressed','Not_assessed'];
const BLOOD_CULTURES = ['Negative','Positive','Pending','Not_done','Not_indicated'];
const XRAY_OPTS = ['Normal','RDS','Pneumothorax','Pneumonia','Other','Not_done'];
const US_OPTS = ['Normal','PVL','IVH','Hydrocephalus','Other','Not_done'];
const DISEASE_CATS = ['RDS','Sepsis','NED','Perinatal Asphyxia','Jaundice','Congenital Pneumonia','TTN','NEC','HIE'];
const DISCHARGE_OPTS = ['Improved','Died','Transfer','LAMA'];
const NEURO_OPTS = ['Normal','Mild delay','Severe delay','Unknown'];
const DELIVERY_PLACES = ['Home','Health Center','Hospital'];
const DELIVERY_MODES = ['Vaginal','Assisted','C-section'];
const BLOOD_TYPES = ['A','B','O','AB'];
const SOCIO_OPTS = ['Low','Medium','High'];

// ── Reusable field components ──────────────────────────────────
function FieldWrapper({ label, error, warning, children, required }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {children}
      {error && <span className="text-red-500 text-xs flex items-center gap-1">⚠ {error}</span>}
      {warning && !error && <span className="text-amber-600 text-xs flex items-center gap-1">⚡ {warning}</span>}
    </div>
  );
}

function Input({ register, name, type='text', min, max, step, placeholder, required, error, warning, label }) {
  return (
    <FieldWrapper label={label} error={error} warning={warning} required={required}>
      <input
        type={type} step={step} min={min} max={max} placeholder={placeholder}
        {...register(name)}
        className={`border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 transition-all ${
          error ? 'border-red-400 focus:ring-red-200 bg-red-50' :
          warning ? 'border-amber-400 focus:ring-amber-200 bg-amber-50' :
          'border-gray-300 focus:ring-blue-200 focus:border-blue-400 bg-white'
        }`}
      />
    </FieldWrapper>
  );
}

function Select({ register, name, options, required, error, label, placeholder='Select...' }) {
  return (
    <FieldWrapper label={label} error={error} required={required}>
      <select {...register(name)}
        className={`border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 transition-all bg-white ${
          error ? 'border-red-400 focus:ring-red-200' : 'border-gray-300 focus:ring-blue-200 focus:border-blue-400'
        }`}>
        <option value="">{placeholder}</option>
        {options.map(o => typeof o === 'string'
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>
        )}
      </select>
    </FieldWrapper>
  );
}

// ── Section wrapper ───────────────────────────────────────────
function Section({ title, icon, children, sectionIndex, totalSections }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-4">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 bg-gradient-to-r from-blue-800 to-blue-600 text-white hover:from-blue-900 hover:to-blue-700 transition-all">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <div className="text-left">
            <div className="font-semibold text-base">{title}</div>
            <div className="text-blue-200 text-xs">Section {sectionIndex} of {totalSections}</div>
          </div>
        </div>
        <span className="text-xl font-light">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{children}</div>}
    </div>
  );
}

// ── Cross-field warnings ──────────────────────────────────────
function CrossFieldWarnings({ warnings }) {
  if (!warnings.length) return null;
  return (
    <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-amber-600 text-lg">⚠️</span>
        <span className="font-semibold text-amber-800">Clinical Warnings (non-blocking)</span>
      </div>
      <ul className="list-disc list-inside space-y-1">
        {warnings.map((w,i) => <li key={i} className="text-amber-700 text-sm">{w}</li>)}
      </ul>
    </div>
  );
}

// ── Progress bar ──────────────────────────────────────────────
function ProgressBar({ completed, total }) {
  const pct = Math.round((completed / total) * 100);
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-semibold text-gray-600">Form Completion</span>
        <span className={`text-sm font-bold ${pct === 100 ? 'text-green-600' : 'text-blue-600'}`}>{pct}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-3">
        <div className="h-3 rounded-full transition-all duration-500"
          style={{ width:`${pct}%`, background: pct===100 ? '#16a34a' : 'linear-gradient(90deg,#2563eb,#0ea5e9)' }}/>
      </div>
      <p className="text-xs text-gray-400 mt-1">{completed} of {total} required fields filled</p>
    </div>
  );
}

// ── Main Form ─────────────────────────────────────────────────
export default function PatientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [crossWarnings, setCrossWarnings] = useState([]);

  const REQUIRED_FIELDS = [
    'Hospital_Name','Sex','Wereda','AgeInHour','GA','weight','AgeMother','Gravidity','Parity',
    'HIV','UDRL','Hepatitis','ANC_Visits','SocioeconomicStatus','PlaceofDeli','ModeOfDelivery',
    'DurationOfLabor','MembraneRupture_Duration','MaternalFever','AmnioticFluid_Character',
    'Temp','HeartRate','RR','SpO2','Grunting','Seizures','Reflexes','Vomiting','Resuscitate',
    'APGAR_1min','APGAR_5min','TotalWBC','Hemoglobin','Hematocrit','Platelet','BloodABO1',
    'RBS','CRP','BloodCultures','Total','Na','Ca','K','Mg','Diagnosis','DiseaseCategory',
    'Temp_24h','HeartRate_24h','RR_24h','SpO2_24h','TotalWBC_24h','CRP_24h',
    'DischargeCondition','ReadmissionWithin30Days','NeurodevelopmentalFollowUp'
  ];

  const today = new Date().toISOString().split('T')[0];

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
    defaultValues: { RegistrationDate: today }
  });

  const watchedValues = watch();

  // Track required fields completion
  const completedCount = REQUIRED_FIELDS.filter(f => {
    const v = watchedValues[f];
    return v !== undefined && v !== null && v !== '';
  }).length;

  // Cross-field warnings
  useEffect(() => {
    const w = [];
    const v = watchedValues;
    if (parseFloat(v.APGAR_5min) < parseFloat(v.APGAR_1min) && v.APGAR_1min && v.APGAR_5min)
      w.push('APGAR at 5 min is lower than at 1 min – please verify.');
    if (parseFloat(v.weight) < 1.0 && parseFloat(v.GA) > 34 && v.weight && v.GA)
      w.push('Very low weight for GA – check data entry.');
    if (v.MaternalFever === '1' && v.AmnioticFluid_Character === 'Clear')
      w.push('Maternal fever with clear fluid – possible chorioamnionitis, verify.');
    if (parseInt(v.AgeInHour) > 168 && v.AgeInHour)
      w.push('Neonate >7 days old – confirm this is a NICU admission.');
    setCrossWarnings(w);
  }, [watchedValues]);

  // Load record for editing
  useEffect(() => {
    if (isEdit) {
      recordsApi.getOne(id)
        .then(res => {
          const d = res.data.data;
          // Convert dates to string format
          if (d.RegistrationDate) d.RegistrationDate = d.RegistrationDate.split('T')[0];
          if (d.DischargeDate) d.DischargeDate = d.DischargeDate.split('T')[0];
          // Convert 0/1 integers to strings for selects
          ['MaternalFever','Grunting','Seizures','Vomiting','Resuscitate','ReadmissionWithin30Days']
            .forEach(f => { if (d[f] !== undefined) d[f] = String(d[f]); });
          reset(d);
        })
        .catch(() => toast.error('Failed to load record'))
        .finally(() => setInitialLoading(false));
    }
  }, [id, isEdit, reset]);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      // Parse numeric fields
      const intFields = ['AgeInHour','AgeMother','Gravidity','Parity','ANC_Visits',
        'MaternalFever','HeartRate','RR','SpO2','Grunting','Seizures','Vomiting',
        'Resuscitate','APGAR_1min','APGAR_5min','TotalWBC','Platelet','HeartRate_24h',
        'RR_24h','SpO2_24h','TotalWBC_24h','ReadmissionWithin30Days'];
      const floatFields = ['GA','weight','BirthLength','HeadCircumference','DurationOfLabor',
        'MembraneRupture_Duration','Temp','Hemoglobin','Hematocrit','RBS','CRP','Total',
        'Na','Ca','K','Mg','Temp_24h','CRP_24h'];
      intFields.forEach(f => { if (data[f] !== '' && data[f] !== undefined) data[f] = parseInt(data[f]); });
      floatFields.forEach(f => { if (data[f] !== '' && data[f] !== undefined) data[f] = parseFloat(data[f]); });
      // Optional floats
      ['BirthLength','HeadCircumference'].forEach(f => { if (!data[f]) delete data[f]; });

      if (isEdit) {
        await recordsApi.update(id, data);
        toast.success('✅ Record updated successfully!');
      } else {
        await recordsApi.create(data);
        toast.success('✅ Patient record saved successfully!');
        reset({ RegistrationDate: today });
      }
      navigate('/');
    } catch (err) {
      toast.error(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const R = (field, opts={}) => register(field, {
    required: REQUIRED_FIELDS.includes(field) ? `${field} is required` : false,
    ...opts
  });

  if (initialLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"/>
    </div>
  );

  const numRules = (min, max, step) => ({
    valueAsNumber: false,
    validate: v => {
      if (!v && v !== 0) return true;
      const n = parseFloat(v);
      if (isNaN(n)) return 'Must be a number';
      if (n < min || n > max) return `Must be between ${min} and ${max}`;
      return true;
    }
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-5xl mx-auto">
      {/* Header card */}
      <div className="bg-gradient-to-r from-blue-900 to-teal-700 rounded-xl p-5 mb-4 text-white shadow-lg">
        <h2 className="text-2xl font-bold">{isEdit ? '✏️ Edit Patient Record' : '➕ New Neonatal Patient'}</h2>
        <p className="text-blue-200 text-sm mt-1">Complete all required fields marked with <span className="text-red-300">*</span></p>
      </div>

      <ProgressBar completed={completedCount} total={REQUIRED_FIELDS.length} />
      <CrossFieldWarnings warnings={crossWarnings} />

      {/* ── SECTION 1: Demography ── */}
      <Section title="Demography" icon="🏥" sectionIndex={1} totalSections={9}>
        <Select register={register} name="Hospital_Name" label="Hospital Name" required
          options={HOSPITALS} error={errors.Hospital_Name?.message}/>
        <Select register={register} name="Sex" label="Sex" required
          options={['M','F']} error={errors.Sex?.message}/>
        <Input  register={register}  name="Wereda"  label="Wereda"  required 
         type="text"  placeholder="Enter Wereda"  error={errors.Wereda?.message}/>
        <Input register={register} name="AgeInHour" label="Age in Hours" required
          type="number" min={0} max={720} placeholder="0–720" error={errors.AgeInHour?.message}
          warning={parseInt(watchedValues.AgeInHour)>168?'Neonate >7 days old':null}/>
        <Select register={register} name="SocioeconomicStatus" label="Socioeconomic Status" required
          options={SOCIO_OPTS} error={errors.SocioeconomicStatus?.message}/>
        <Input register={register} name="AgeMother" label="Mother's Age (years)" required
          type="number" min={12} max={55} placeholder="12–55" error={errors.AgeMother?.message}/>
        <Input register={register} name="Gravidity" label="Gravidity" required
          type="number" min={0} max={15} placeholder="0–15" error={errors.Gravidity?.message}/>
        <Input register={register} name="Parity" label="Parity" required
          type="number" min={0} max={15} placeholder="0–15" error={errors.Parity?.message}/>
      </Section>

      {/* ── SECTION 2: Neonatal Baseline ── */}
      <Section title="Neonatal Baseline" icon="👶" sectionIndex={2} totalSections={9}>
        <Input register={register} name="GA" label="Gestational Age (weeks)" required
          type="number" min={22} max={44} step={0.1} placeholder="22.0–44.0" error={errors.GA?.message}/>
        <Input register={register} name="weight" label="Birth Weight (kg)" required
          type="number" min={0.5} max={6} step={0.01} placeholder="0.50–6.00" error={errors.weight?.message}
          warning={parseFloat(watchedValues.weight)<1&&parseFloat(watchedValues.GA)>34?'Very low weight for GA':null}/>
        <Input register={register} name="BirthLength" label="Birth Length (cm)"
          type="number" min={30} max={60} step={0.1} placeholder="30.0–60.0" error={errors.BirthLength?.message}/>
        <Input register={register} name="HeadCircumference" label="Head Circumference (cm)"
          type="number" min={20} max={45} step={0.1} placeholder="20.0–45.0" error={errors.HeadCircumference?.message}/>
      </Section>

      {/* ── SECTION 3: Maternal & Obstetric ── */}
      <Section title="Maternal & Obstetric History" icon="🤰" sectionIndex={3} totalSections={9}>
        <Select register={register} name="HIV" label="HIV Status" required
          options={HIV_OPTS} error={errors.HIV?.message}/>
        <Select register={register} name="UDRL" label="UDRL" required
          options={HIV_OPTS} error={errors.UDRL?.message}/>
        <Select register={register} name="Hepatitis" label="Hepatitis" required
          options={HIV_OPTS} error={errors.Hepatitis?.message}/>
        <Input register={register} name="ANC_Visits" label="ANC Visits" required
          type="number" min={0} max={15} placeholder="0–15" error={errors.ANC_Visits?.message}/>
        <Select register={register} name="PlaceofDeli" label="Place of Delivery" required
          options={DELIVERY_PLACES} error={errors.PlaceofDeli?.message}/>
        <Select register={register} name="ModeOfDelivery" label="Mode of Delivery" required
          options={DELIVERY_MODES} error={errors.ModeOfDelivery?.message}/>
        <Input register={register} name="DurationOfLabor" label="Duration of Labor (h)" required
          type="number" min={0} max={100} step={0.1} placeholder="0–100" error={errors.DurationOfLabor?.message}/>
        <Input register={register} name="MembraneRupture_Duration"
          label="Membrane Rupture Duration (h)" required
          type="number" min={0} max={200} step={0.1} placeholder="0–200" error={errors.MembraneRupture_Duration?.message}/>
        <Select register={register} name="MaternalFever" label="Maternal Fever" required
          options={YES_NO} error={errors.MaternalFever?.message}
          />
        <Select register={register} name="AmnioticFluid_Character" label="Amniotic Fluid Character" required
          options={FLUID_OPTS} error={errors.AmnioticFluid_Character?.message}/>
      </Section>

      {/* ── SECTION 4: Clinical Assessment ── */}
      <Section title="Clinical Assessment at Admission" icon="🩺" sectionIndex={4} totalSections={9}>
        <Input register={register} name="Temp" label="Temperature (°C)" required
          type="number" min={32} max={42} step={0.1} placeholder="32.0–42.0" error={errors.Temp?.message}/>
        <Input register={register} name="HeartRate" label="Heart Rate (bpm)" required
          type="number" min={80} max={220} placeholder="80–220" error={errors.HeartRate?.message}/>
        <Input register={register} name="RR" label="Respiratory Rate" required
          type="number" min={20} max={100} placeholder="20–100" error={errors.RR?.message}/>
        <Input register={register} name="SpO2" label="SpO₂ (%)" required
          type="number" min={50} max={100} placeholder="50–100" error={errors.SpO2?.message}/>
        <Select register={register} name="Grunting" label="Grunting" required
          options={YES_NO} error={errors.Grunting?.message}/>
        <Select register={register} name="Seizures" label="Seizures" required
          options={YES_NO} error={errors.Seizures?.message}/>
        <Select register={register} name="Reflexes" label="Reflexes" required
          options={REFLEXES_OPTS} error={errors.Reflexes?.message}/>
        <Select register={register} name="Vomiting" label="Vomiting" required
          options={YES_NO} error={errors.Vomiting?.message}/>
        <Select register={register} name="Resuscitate" label="Resuscitated" required
          options={YES_NO} error={errors.Resuscitate?.message}/>
        <Input register={register} name="APGAR_1min" label="APGAR 1 min" required
          type="number" min={0} max={10} placeholder="0–10" error={errors.APGAR_1min?.message}/>
        <Input register={register} name="APGAR_5min" label="APGAR 5 min" required
          type="number" min={0} max={10} placeholder="0–10" error={errors.APGAR_5min?.message}
          warning={parseFloat(watchedValues.APGAR_5min)<parseFloat(watchedValues.APGAR_1min)&&watchedValues.APGAR_1min&&watchedValues.APGAR_5min?'5-min APGAR < 1-min APGAR':null}/>
      </Section>

      {/* ── SECTION 5: Lab Investigations ── */}
      <Section title="Laboratory Investigations" icon="🔬" sectionIndex={5} totalSections={9}>
        <Input register={register} name="TotalWBC" label="Total WBC (×10³/µL)" required
          type="number" min={0} max={100} placeholder="0–100" error={errors.TotalWBC?.message}/>
        <Input register={register} name="Hemoglobin" label="Hemoglobin (g/dL)" required
          type="number" min={5} max={25} step={0.1} placeholder="5.0–25.0" error={errors.Hemoglobin?.message}/>
        <Input register={register} name="Hematocrit" label="Hematocrit (%)" required
          type="number" min={15} max={70} step={0.1} placeholder="15–70" error={errors.Hematocrit?.message}/>
        <Input register={register} name="Platelet" label="Platelet (×10³/µL)" required
          type="number" min={0} max={1000} placeholder="0–1000" error={errors.Platelet?.message}/>
        <Select register={register} name="BloodABO1" label="Blood Type (ABO)" required
          options={BLOOD_TYPES} error={errors.BloodABO1?.message}/>
        <Input register={register} name="RBS" label="Random Blood Sugar (mg/dL)" required
          type="number" min={20} max={500} step={0.1} placeholder="20–500" error={errors.RBS?.message}/>
        <Input register={register} name="CRP" label="CRP (mg/L)" required
          type="number" min={0} max={200} step={0.1} placeholder="0–200" error={errors.CRP?.message}/>
        <Select register={register} name="BloodCultures" label="Blood Cultures" required
          options={BLOOD_CULTURES} error={errors.BloodCultures?.message}/>
        <Input register={register} name="Total" label="Total Bilirubin (mg/dL)" required
          type="number" min={0} max={30} step={0.1} placeholder="0–30" error={errors.Total?.message}/>
        <Input register={register} name="Na" label="Sodium Na (mmol/L)" required
          type="number" min={120} max={160} step={0.1} placeholder="120–160" error={errors.Na?.message}/>
        <Input register={register} name="Ca" label="Calcium Ca (mg/dL)" required
          type="number" min={5} max={15} step={0.1} placeholder="5–15" error={errors.Ca?.message}/>
        <Input register={register} name="K" label="Potassium K (mmol/L)" required
          type="number" min={2} max={8} step={0.1} placeholder="2–8" error={errors.K?.message}/>
        <Input register={register} name="Mg" label="Magnesium Mg (mg/dL)" required
          type="number" min={1} max={5} step={0.1} placeholder="1–5" error={errors.Mg?.message}/>
      </Section>

      {/* ── SECTION 6: Radiology ── */}
      <Section title="Radiologic & Imaging Findings" icon="🩻" sectionIndex={6} totalSections={9}>
        <Select register={register} name="Xray_Finding" label="X-Ray Finding"
          options={XRAY_OPTS} error={errors.Xray_Finding?.message}/>
        <Select register={register} name="US_Finding" label="Ultrasound Finding"
          options={US_OPTS} error={errors.US_Finding?.message}/>
      </Section>

      {/* ── SECTION 7: Diagnosis ── */}
      <Section title="Diagnosis & Classification" icon="📋" sectionIndex={7} totalSections={9}>
        <div className="sm:col-span-2 lg:col-span-2">
          <FieldWrapper label="Diagnosis (free text)" required error={errors.Diagnosis?.message}>
            <textarea {...register('Diagnosis')} rows={3}
              placeholder="Enter clinical diagnosis..."
              className={`border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 resize-none ${
                errors.Diagnosis ? 'border-red-400 focus:ring-red-200' : 'border-gray-300 focus:ring-blue-200'
              }`}/>
          </FieldWrapper>
        </div>
        <Select register={register} name="DiseaseCategory" label="Disease Category" required
          options={DISEASE_CATS} error={errors.DiseaseCategory?.message}/>
      </Section>

      {/* ── SECTION 8: Follow-up 24h ── */}
      <Section title="Follow-Up Monitoring (24h)" icon="📊" sectionIndex={8} totalSections={9}>
        <Input register={register} name="Temp_24h" label="Temperature 24h (°C)" required
          type="number" min={32} max={42} step={0.1} placeholder="32.0–42.0" error={errors.Temp_24h?.message}/>
        <Input register={register} name="HeartRate_24h" label="Heart Rate 24h (bpm)" required
          type="number" min={80} max={220} placeholder="80–220" error={errors.HeartRate_24h?.message}/>
        <Input register={register} name="RR_24h" label="Respiratory Rate 24h" required
          type="number" min={20} max={100} placeholder="20–100" error={errors.RR_24h?.message}/>
        <Input register={register} name="SpO2_24h" label="SpO₂ 24h (%)" required
          type="number" min={50} max={100} placeholder="50–100" error={errors.SpO2_24h?.message}/>
        <Input register={register} name="TotalWBC_24h" label="Total WBC 24h (×10³/µL)" required
          type="number" min={0} max={100} placeholder="0–100" error={errors.TotalWBC_24h?.message}/>
        <Input register={register} name="CRP_24h" label="CRP 24h (mg/L)" required
          type="number" min={0} max={200} step={0.1} placeholder="0–200" error={errors.CRP_24h?.message}/>
      </Section>

      {/* ── SECTION 9: Outcome ── */}
      <Section title="Outcome & Follow-Up" icon="🏁" sectionIndex={9} totalSections={9}>
        <Select register={register} name="DischargeCondition" label="Discharge Condition" required
          options={DISCHARGE_OPTS} error={errors.DischargeCondition?.message}/>
        <Select register={register} name="ReadmissionWithin30Days" label="Readmission within 30 Days" required
          options={YES_NO} error={errors.ReadmissionWithin30Days?.message}/>
        <Select register={register} name="NeurodevelopmentalFollowUp" label="Neurodevelopmental Follow-Up" required
          options={NEURO_OPTS} error={errors.NeurodevelopmentalFollowUp?.message}/>
        <Input register={register} name="RegistrationDate" label="Registration Date"
          type="date" error={errors.RegistrationDate?.message}/>
        <Input register={register} name="DischargeDate" label="Discharge Date"
          type="date" error={errors.DischargeDate?.message}/>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
            Time to Event (hours)
          </label>
          <div className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-500 italic">
            Auto-calculated from Registration → Discharge dates
          </div>
        </div>
      </Section>

      {/* Submit */}
      <div className="flex gap-3 justify-end mt-4 mb-8">
        <button type="button" onClick={() => navigate('/')}
          className="px-6 py-3 rounded-xl border border-gray-300 text-gray-600 font-medium hover:bg-gray-50 transition-all">
          Cancel
        </button>
        <button type="submit" disabled={loading || completedCount < REQUIRED_FIELDS.length}
          className={`px-8 py-3 rounded-xl font-semibold text-white transition-all shadow-md flex items-center gap-2 ${
            loading || completedCount < REQUIRED_FIELDS.length
              ? 'bg-gray-300 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-700 to-blue-500 hover:from-blue-800 hover:to-blue-600 hover:shadow-lg'
          }`}>
          {loading ? (
            <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"/>Saving...</>
          ) : isEdit ? '✏️ Update Record' : '💾 Save to Database'}
        </button>
      </div>
    </form>
  );
}