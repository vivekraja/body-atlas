// Run with Node.js. No patient examples, external dependencies or network.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const guide=fs.existsSync(path.join(__dirname,'guide.js')) ? './guide.js' : '../assets/guide.js';
require(guide);
const {lookup, systems, sources}=globalThis.AtlasGuide;
const expected = {
  blood:'Hb|RBC count|HCT|MCV|MCH|MCHC|RDW-CV|Total leucocyte count|Neutrophils %|Lymphocytes %|Monocytes %|Eosinophils %|Basophils %|ANC|ALC|AMC|AEC|Absolute basophil count|Platelet count|MPV|PDW',
  bladder:'Urine color|Urine appearance|Urine specific gravity|Urine pH|Urine glucose|Urine protein|Urine ketones|Blood in urine|Urine bilirubin|Urobilinogen|Urine leucocyte esterase|Urine nitrite|Urine pus cells|Urine RBC|Urine epithelial cells|Urine casts|Urine crystals|Urine yeast|Urine bacteria',
  bones:'25-OH vitamin D', brain:'Vitamin B12', pancreas:'HbA1c|eAG|Fasting blood sugar|Blood glucose',
  heart:'Total cholesterol|Triglycerides|HDL-C|LDL-C|VLDL|TC/HDL Ratio|LDL/HDL Ratio|Non-HDL cholesterol',
  liver:'Bilirubin, total|Direct bilirubin|Indirect bilirubin|Serum protein total|Albumin (serum)|Globulin|A/G ratio|SGOT (AST)|SGPT (ALT)|AST/ALT ratio|ALP|GGT',
  kidneys:'BUN|Blood urea|Serum creatinine|Uric acid|BUN/creatinine ratio',
  whole:'Sodium|Potassium|Chloride', thyroid:'Total T3|T4 total|TSH'
};
const labels=new Set();
for(const [key,list] of Object.entries(expected)) {
  for(const name of list.split('|')) {
    const r=lookup(name);
    assert.equal(r?.key,key,name);
    assert.deepEqual(Object.keys(r).sort(),['high','key','label','low','refs','step','what']);
    assert.ok([r.label,r.what,r.high,r.low,r.step].every(v=>typeof v==='string' && v.trim()),name);
    assert.ok(r.refs.length && r.refs.every(k=>sources[k]),name);
    assert.ok(!labels.has(r.label),r.label);
    labels.add(r.label);
  }
}
assert.equal(labels.size,77);
for(const [title,url] of Object.values(sources)) {
  assert.ok(title && new URL(url).protocol==='https:');
  assert.ok(!new URL(url).search && !new URL(url).username);
}
for(const key of 'heart blood liver pancreas kidneys bladder thyroid brain lungs gut bones whole'.split(' ')) {
  assert.ok(systems[key]?.title && systems[key]?.about,key);
}
assert.equal(lookup('Neutrophils','%').label,'Neutrophils (%)');
assert.equal(lookup('Neutrophils','× 10⁹/L').label,'Absolute neutrophil count');
assert.equal(lookup('Eosinophils','cells/µL').label,'Absolute eosinophil count');
assert.equal(lookup('Haemoglobin','g/dL').key,'blood');
assert.equal(lookup('Na+','mmol/L').label,'Sodium');
assert.equal(lookup('K+','mEq/L').label,'Potassium');
assert.equal(lookup('RBC, Urine','/HPF').key,'bladder');
assert.equal(lookup('urine blood').label,'Urine blood strip');
for(const [name,unit] of [
  ['Glucose',''],['Urine albumin','mg/dL'],['Creatinine, urine'],['Bilirubin'],['Protein'],['pH'],
  ['WBC','/HPF'],['RBC','/HPF'],['Yeast'],['Ketones'],['Blood in stool'],['Urine serum glucose'],
  ['WBC (CSF)'],['Urine hemoglobin','/HPF'],['Serum ketones'],['Basophils'],['Basophils %','cells/µL'],
  ['Absolute neutrophil count','%'],['ALT antibody'],['Free T4'],['LDH'],['1,25-Dihydroxyvitamin D'],
  ['Urine sodium'],['K'],['尿 Creatinine'],['<img src=x onerror=1>'],['constructor'],['__proto__'],[''],[null]
]) assert.equal(lookup(name,unit),null,String(name));
console.log('Guide passed for '+labels.size+' educational entries, '+Object.keys(sources).length+' source records, specimen distinctions and unknown names.');
