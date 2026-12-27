/* Synthetic software tests only. Run with node test-parser.cjs from the tests directory. */
'use strict';
const assert=require('node:assert/strict');
const {parse,classify}=require('../assets/parser.js');
let checks=0;
// Every parsed row also carries its source line and, when a rule fires, a review warning.
// Field comparisons leave those two out. They are checked on their own further down.
const core=v=>Array.isArray(v)?v.map(core):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k!=='source'&&k!=='check').map(([k,x])=>[k,core(x)])):v;
const equal=(actual,expected,message='')=>{assert.deepEqual(core(actual),expected,message || undefined);checks++;};
const p1 = 'SYNTHETIC DEMO ONLY\nTest  Value  Unit  Range  Flag\nHemoglobin  14.1  g/dL  12.0 - 16.0\nPlatelets  110  10^3/uL  150 - 450  L\nGlucose  106  mg/dL  70 - 99  H\nIllustrative arbitrary values for software testing only.';
const p2 = 'Test  Value  Unit  Range  Flag\nUrine glucose  Negative  Negative\nFerritin  <5  ng/mL  15 - 150  L\nSodium  141  mmol/L  135 - 145';
const a=parse(p1), b=parse(p2);
equal(a.ignored.length,2);
equal(b.ignored.length,0);
equal([...a.rows,...b.rows].map(r=>[r.name,r.value,r.unit,r.range,r.flag,classify(r).status]),[
  ['Hemoglobin','14.1','g/dL','12.0 - 16.0','','inside'],
  ['Platelets','110','10^3/uL','150 - 450','L','outside'],
  ['Glucose','106','mg/dL','70 - 99','H','outside'],
  ['Urine glucose','Negative','','Negative','','inside'],
  ['Ferritin','<5','ng/mL','15 - 150','L','outside'],
  ['Sodium','141','mmol/L','135 - 145','','inside']
]);
const csv='\uFEFFDate,Test Name,Value,Unit,Reference Range,Flag,Previous Reading\r\n2024-05-21,"Protein, urine",Negative,,Negative,,Trace\r\n2024-05-21,Fictitious,≥ 7.00,U/L,0–5,H,"4,00"\n';
equal(parse(csv),{rows:[
  {name:'Protein, urine',value:'Negative',unit:'',range:'Negative',flag:'',date:'2024-05-21',previous:'Trace'},
  {name:'Fictitious',value:'≥ 7.00',unit:'U/L',range:'0–5',flag:'H',date:'2024-05-21',previous:'4,00'}
],ignored:[]});
const headings=['Parameter','Observed value','Units','Biological Ref. Interval','Flag','Collection date','Previous'];
const sample=['A marker','0.60','mg/dL','0.31 - 0.56','H','21/05/2024','0.41'];
for (const sep of ['\t','|',',',';','  ']) {
  const t=parse(headings.join(sep)+'\n'+sample.join(sep));
  equal(t.rows.map(x=>Object.values(core(x))),[sample]);
  equal(t.rows[0].source,sample.join(sep));
}
equal(parse('Test,Value,Reference\n"marker ""row""",Pale yellow,Yellow').rows[0].name,'marker "row"');
equal(parse('Test,Value,Reference\n"sample,Negative,Negative').ignored.length,1);
equal(parse('Test,Value,Reference\nA,7,0-8\nA,7,0-8').rows.length,2);
equal(parse('Patient ID  1204\nName  47\nPage 1\nNotes: 4\n\nTest  Value  Range\nAddress  165\nPhone  123\nUrgent instruction here').ignored.length,7);
equal(parse('Test,Value,Reference\n<script>alert(1)</script>,4,0-3').rows[0].name,'<script>alert(1)</script>');
equal(parse('Test,Value,__proto__,Reference\nA,9,payload,2-6').rows[0].range,'2-6');
equal(parse('A'.repeat(8193)).ignored.length,1);
equal(parse('').rows.length,0);
for (const [line,name,value,unit,range,flag=''] of [
 ['X   2.4L   IU/L  3–4','X','2.4','IU/L','3–4','L'],
 ['Y > 14.5 mg/dL < 7 H','Y','> 14.5','mg/dL','< 7','H'],
 ['X 12.8 mg/dL H 0.4 - 6.2','X','12.8','mg/dL','0.4 - 6.2','H'],
 ['X  13.4%  10 - 17%','X','13.4','%','10 - 17%'],
 ['TSH:2.4 µIU/mL     1 - 4','TSH','2.4','µIU/mL','1 - 4'],
 ['Protein, urine  Not detected  Not detected','Protein, urine','Not detected','','Not detected'],
 ['Urine colour Pale yellow','Urine colour','Pale yellow','',''],
 ['Urine leukocytes 0-2 /HPF  0-5','Urine leukocytes','0-2','/HPF','0-5'],
 ['A  42  mg/dL  1 - 9  CRITICAL HIGH','A','42','mg/dL','1 - 9','CRITICAL HIGH'],
 ['C  4,500 /cumm 4,000 - 10,000','C','4,500','/cumm','4,000 - 10,000'],
 ['D  -0.3  -1.0 - -0.4','D','-0.3','','-1.0 - -0.4'],
 ['E  5.1  3.4 to 5.3  g/dL','E','5.1','g/dL','3.4 to 5.3'],
 ['F 4.3 10^3/µL 2 - 4 (H)','F','4.3','10^3/µL','2 - 4','(H)'],
 ['25 OH Vitamin D 22.4 ng/mL 20–100','25 OH Vitamin D','22.4','ng/mL','20–100'],
 ['eGFR 88 mL/min/1.73m2 >60','eGFR','88','mL/min/1.73m2','>60'],
 ['Urine RBC 0–2/HPF 0–5/HPF','Urine RBC','0–2','/HPF','0–5/HPF'],
 ['Protein 0.5mg/dL 0-1 mg/dL','Protein','0.5','mg/dL','0-1 mg/dL'],
 ['RBC 4.5 million/cmm (4.0 - 5.5)','RBC','4.5','million/cmm','(4.0 - 5.5)'],
 ['X 7.8 mmol/L Critical High 3.5-5.0','X','7.8','mmol/L','3.5-5.0','Critical High'],
 ['Y 7.8 Critical High mmol/L 3.5-5.0','Y','7.8','mmol/L','3.5-5.0','Critical High'],
 ['Z Critical High 7.8 mmol/L 3.5-5.0','Z','7.8','mmol/L','3.5-5.0','Critical High'],
 ['X ∙ sample  0.01  mg/dL  ≤ 1.3','X ∙ sample','0.01','mg/dL','≤ 1.3']
]) equal(parse(line).rows,[{name,value,unit,range,flag,date:'',previous:''}],line);
for (const [value,range,status,direction='',flag='',critical=false,unit=''] of [
 ['0','0–5','inside'],['5','0-5','inside'],['6','0 to 5','outside','high'],['-1','0-5','outside','low'],
 ['2.01','≥ 2.01','inside'],['2','>2','outside','low'],['-1','<−1','outside','high'],
 ['0.03','<=0.03','inside'],['.04','≤.03','outside','high'],
 ['<5','5–10','outside','low'],['≤5','5–10','unknown'],['>10','5–10','outside','high'],['≥10','5–10','unknown'],
 ['<4','<5','inside'],['≤4','<4','unknown'],['≥4','≥4','inside'],['>4','≥4','inside'],
 ['<4','0-5','unknown'],['<4','>=4','outside','low'],['4-8','0-5','unknown'],['0 - 2','0-5','inside'],
 ['1.05e-3','0.0001-0.001','outside','high'],['0.00000001','0.01-0.1','outside','low'],
 ['3.4 mg/dL','1.0-5.5 mg/dL','inside','','',false,'mg/dL'],
 ['3.4','1.0-5.5 mmol/L','unknown','','',false,'mg/dL'],
 ['3.4 mg/dL','1.0-5.5','unknown','','',false,'mmol/L'],
 ['3.4','1.0-5.5 mg/dL','unknown'],['3.4','M 1-5 F 1-4','unknown'],['3.4','5–1','unknown'],
 ['3.4','3.4','unknown'],['3,4','1-5','unknown'],['3','1,0-5,0','unknown'],['','1–6','unknown'],
 ['12','1-6','outside','high','HH',true],['0','1-6','outside','low','CL',true],
 ['0','1-6','unknown','','H'],['6','1-6','unknown','','L'],['6','1-6','unknown','','Critical',true],
 ['3','1-6','unknown','','*'],['3','1-6','inside','','N'],['33','1-6','unknown','','N'],
 ['70','','unknown','','HH',true],['70','','unknown','','H'],['70','1-6','outside','high','Alert',true],
 ['Negative','negative','inside'],['POSITIVE','Negative','outside'],['negative','positive','outside'],
 ['Detected','Not detected','outside'],['Not detected','Not detected','inside'],['Positive','','unknown'],
 ['Positive','Negative','unknown','','N'],['Nil','Absent','unknown'],['No growth','No growth','inside'],
 ['PENDING','PENDING','unknown'],['See report','See report','unknown'],['N/A','N/A','unknown'],
 ['1e309','0-4','unknown'],['1e-999','0-4','unknown'],['12345678901234567','10-100','unknown'],
 ['0–2','0–5/HPF','inside','','',false,'/HPF'],
 [0,'0-1','inside']
]) {
  const r=classify({value,range,flag,unit});
  equal([r.status,r.direction,r.critical],[status,direction,critical],JSON.stringify({value,range,flag,unit}));
  if (!r.reason) throw Error('Missing reason');
}
for(const [line,expected] of [
 ['Marker  3.0  mg/dL  1-2  URGENT','URGENT'],
 ['Test,Value,Unit,Range,Flag\nMarker,3.0 Critical High,mg/dL,1-2,','Critical High'],
 ['Test,Value,Unit,Range,Flag\nMarker,Panic High 3.0,mg/dL,1-2,','Panic High'],
 ['Marker URGENT 3.0 mg/dL 1-2','URGENT']
]){
 const parsed=parse(line).rows[0];
 equal([parsed.name,parsed.value,parsed.flag],['Marker','3.0',expected]);
 equal(classify(parsed).critical,true)
}
equal(classify({value:'3.0 Critical High',range:'1-2'}).critical,true);
// Regression: headings with dates, units without a column heading and conditional reference lines.
// Fictional names and values only.
for (const line of [
 'HAEMATOLOGY 21 May 2024','Complete Blood Count  21 May 2024','LIPID PROFILE  May 21, 2024','Vitamin Panel May 2024',
 'Kidney Panel 21-May-2024','Thyroid Panel 21/05/2024','Liver Panel 2024-05-21','Liver Panel 21/05/2024 10:30',
 'Urine Routine  21 May 2024  09:15','Electrolytes Thursday 21st May, 2024','FICTIONAL HAEMATOLOGY PANEL  21 May 2024',
 'Male : 4.0 - 6.0','Female : 3.5 - 5.5','Male 13.0 - 17.0','Adult male: 13-17 g/dL','Females  < 5'
]) equal(parse(line),{rows:[],ignored:[line]},line);
// Decimal ranges and names that merely resemble a month or a sex label are still results.
equal(parse('X 4.1 g/dL 12.0-16.0').rows,[{name:'X',value:'4.1',unit:'g/dL',range:'12.0-16.0',flag:'',date:'',previous:''}]);
equal(parse('Maleate 3 mg/dL 1-5').rows[0].name,'Maleate');
equal(parse('Mayer index 3 ratio 1 - 5').rows.map(r=>[r.name,r.value,r.unit,r.range]),[['Mayer index','3','ratio','1 - 5']]);
// Text as rebuilt from a positional PDF. Only three headings are printed, so the unit has none.
const layout=parse([
 'SYNTHETIC DEMO ONLY','FICTIONAL HAEMATOLOGY PANEL  21 May 2024','Test  Result  Reference Interval',
 'Zorbium  14.1  g/dL  12.0 - 16.0','Quillate count  110  10^3/uL  150 - 450  L','Male : 4.0 - 6.0','Vexin  5.2  mmol/L',
 'Female : 3.5 - 5.5','FICTIONAL LIPID PANEL  May 21, 2024','Plim  6.4  mg/dL  1.0 - 5.5  H',
 'Illustrative arbitrary values for software testing only.'
].join('\n'));
equal(layout.rows.map(r=>[r.name,r.value,r.unit,r.range,r.flag,classify(r).status,classify(r).direction]),[
 ['Zorbium','14.1','g/dL','12.0 - 16.0','','inside',''],
 ['Quillate count','110','10^3/uL','150 - 450','L','outside','low'],
 ['Vexin','5.2','mmol/L','','','unknown',''],
 ['Plim','6.4','mg/dL','1.0 - 5.5','H','outside','high']
]);
equal(layout.ignored,['SYNTHETIC DEMO ONLY','FICTIONAL HAEMATOLOGY PANEL  21 May 2024','Male : 4.0 - 6.0','Female : 3.5 - 5.5','FICTIONAL LIPID PANEL  May 21, 2024','Illustrative arbitrary values for software testing only.']);
// A unit under the reference heading moves to Unit. The range stays empty and unclassified.
for (const text of ['Test,Value,Range\nZorbium,14.1,g/dL','Test\tResult\tReference\nZorbium\t14.1\tg/dL','Test  Result  Reference Interval\nZorbium  14.1  g/dL\n12.0 - 16.0']) {
  const r=parse(text).rows;
  equal(r.map(x=>[x.name,x.value,x.unit,x.range,classify(x).status]),[['Zorbium','14.1','g/dL','','unknown']],text);
}
equal(parse('Test  Result  Reference Interval\nZorbium  14.1  g/dL\n12.0 - 16.0').ignored,['12.0 - 16.0']);
// Unit and reference printed in the opposite order to their headings are put back, never invented.
equal(parse('Investigation  Result  Reference Value  Unit\nZorbium  14.1  g/dL  12.0 - 16.0\nPlim  6.4  1.0 - 5.5  mg/dL').rows.map(r=>[r.unit,r.range]),[['g/dL','12.0 - 16.0'],['mg/dL','1.0 - 5.5']]);
equal(parse('Test,Value,Unit,Range\nZorbium,14.1,g/dL,12.0 - 16.0\nUrine tint,Yellow,,Yellow').rows.map(r=>[r.unit,r.range]),[['g/dL','12.0 - 16.0'],['','Yellow']]);
// Headings inside a recognised table, with and without a labelled date column.
equal(parse('Test Name  Result  Unit  Bio. Ref. Interval\nHAEMATOLOGY  21 May 2024\nComplete Blood Count  Collected  21 May  2024\nZorbium  14.1  g/dL  12.0 - 16.0').rows.map(r=>r.name),['Zorbium']);
equal(parse('Test,Value,Range\nPanel issued,21 May 2024,').rows.length,0);
equal(parse('Test,Value,Unit,Range,Date\nZorbium,14.1,g/dL,12.0 - 16.0,21 May 2024').rows.map(r=>[r.value,r.date]),[['14.1','21 May 2024']]);
// Regression: a parenthesised numeric-hyphen qualifier in the test name keeps value, unit and range.
const H3='Test  Result  Reference Interval\n', H4='Test Name  Result  Unit  Bio. Ref. Interval\n';
for (const head of ['',H3,H4]) for (const [line,name,value,unit,range] of [
 ['Marker A (17-XY)  3.2  mg/L  20 - 80','Marker A (17-XY)','3.2','mg/L','20 - 80'],
 ['Marker A (17-XY) 3.2 mg/L 20 - 80','Marker A (17-XY)','3.2','mg/L','20 - 80'],
 ['Marker A  (17-XY)  3.2  mg/L  20 - 80','Marker A (17-XY)','3.2','mg/L','20 - 80'],
 ['Marker B5 110.0 mg/L 90 - 500','Marker B5','110.0','mg/L','90 - 500'],
 ['Marker C (1-84)  7.0  U/L  2 - 9','Marker C (1-84)','7.0','U/L','2 - 9'],
 ['Marker D (9-2) 4.0 U/L 1 - 6','Marker D (9-2)','4.0','U/L','1 - 6'],
 ['Marker E (25-XY), fluid  22.4  ng/mL  20 - 100','Marker E (25-XY), fluid','22.4','ng/mL','20 - 100']
]) equal(parse(head+line).rows,[{name,value,unit,range,flag:'',date:'',previous:''}],JSON.stringify(head+line));
equal(classify(parse('Marker A (17-XY) 3.2 mg/L 20 - 80').rows[0]).direction,'low');
// A long name that runs into the result column must not turn the unit into the reading.
equal(parse(H3+'Marker E with a very long descriptive name (17-XY) 3.2  mg/L  20 - 80').rows.map(r=>[r.name,r.value,r.unit,r.range]),
 [['Marker E with a very long descriptive name (17-XY)','3.2','mg/L','20 - 80']]);
equal(parse('Test,Value,Range\nUrine tint,g,').rows.map(r=>r.value),['g']);
// A reference on its own line is never attached to a neighbouring row.
const lone=parse(H3+'Marker C (9-2)  7.0  U/L\n2 - 9\nMarker D  4.0  U/L  1 - 6\n20 - 80\nMarker A (17-XY)  3.2  mg/L');
equal(lone.rows.map(r=>[r.name,r.value,r.unit,r.range,classify(r).status]),[
 ['Marker C (9-2)','7.0','U/L','','unknown'],['Marker D','4.0','U/L','1 - 6','inside'],['Marker A (17-XY)','3.2','mg/L','','unknown']]);
equal(lone.ignored,['2 - 9','20 - 80']);
// Regression: four headings with no unit heading and an unused trailing Trends column.
// The unit sits between result and reference, so widely spaced rows have one cell more.
const trendHeads=[
 'Test Name  Result  Bio. Ref. Interval  Trends (For last three tests)\n',
 'Test Name  Result  Bio. Ref. Interval  Trends  (For last three tests)\n',
 'Test Name  Result  Bio. Ref. Interval  Trends\n(For last three tests)\n'
];
for (const head of trendHeads) for (const [line,name,value,unit,range] of [
 ['Marker A (17-XY)  3.2  mg/L  20 - 80','Marker A (17-XY)','3.2','mg/L','20 - 80'],
 ['Marker B5  110.0 mg/L  90 - 500','Marker B5','110.0','mg/L','90 - 500'],
 ['Marker B5  110.0  mg/L  90 - 500','Marker B5','110.0','mg/L','90 - 500'],
 ['Marker A (17-XY)  3.2  mg/L  (20 - 80)','Marker A (17-XY)','3.2','mg/L','(20 - 80)'],
 // Earlier readings after the reference never replace the current reading.
 ['Marker E (25-XY)  3.2  mg/L  20 - 80  3.0','Marker E (25-XY)','3.2','mg/L','20 - 80'],
 ['Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9  3.1','Marker E (25-XY)','3.2','mg/L','20 - 80'],
 ['Marker H  3.2 mg/L  20 - 80  3.0','Marker H','3.2','mg/L','20 - 80'],
 // No certain reference on the row: a lone number, an inequality or an interval reading.
 ['Marker C  7.0  U/L  6.5','Marker C','7.0','U/L',''],
 ['Marker D  4.0  U/L  < 9','Marker D','4.0','U/L',''],
 ['Marker F  0-2  /HPF  0-5','Marker F','0-2','/HPF',''],
 ['Marker G  3.2  mg/L','Marker G','3.2','mg/L','']
]) {
  const out=parse(head+line).rows;
  equal(out,[{name,value,unit,range,flag:'',date:'',previous:''}],JSON.stringify(head+line));
  // A reference in one pair of brackets keeps its printed wording and is compared (revision 2).
  equal(classify(out[0]).status,!range?'unknown':value==='110.0'?'inside':'outside',line);
}
equal(parse(trendHeads[0]+'FICTIONAL ENDOCRINE PANEL  21 May 2024\nFICTIONAL VITAMIN PANEL  Reported 21/05/2024\nFictional Lab  Example Street  Sampletown').rows.length,0);
// Without a recognised table, a reading, unit and interval followed only by plain numbers keeps the
// interval as the reference. The later numbers stay unused and the row carries a warning (revision 3).
const trail=parse('Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9  3.1');
equal(trail,{rows:[{name:'Marker E (25-XY)',value:'3.2',unit:'mg/L',range:'20 - 80',flag:'',date:'',previous:''}],ignored:[]});
equal(trail.rows[0].source,'Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9  3.1');
assert.match(trail.rows[0].check,/after the reference/i);checks++;
// An unfamiliar unit warns and stays unclassified, in free text and under a labelled column (Local edition).
for (const text of ['Drax 12 zorps 0 - 15','Test,Value,Unit,Range\nDrax,12,zorps,0 - 15']) {
  const r=parse(text).rows[0];
  equal([r.name,r.value,r.unit,r.range],['Drax','12','zorps','0 - 15'],text);
  assert.match(r.check,/unrecognized unit/i);checks++;
  equal(classify({value:r.value,unit:r.unit,range:r.range,flag:r.flag}).status,'unknown',text);
}
console.log('PASS · '+checks+' synthetic import and comparison checks');
