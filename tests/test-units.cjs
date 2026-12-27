// Fictional unit and source-line checks. No dependencies.
// node test-units.cjs            checks assets/parser.js
// node test-units.cjs <app.html> checks the parser embedded in a built file
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let code = fs.readFileSync(path.join(__dirname,'../assets/parser.js'),'utf8');
if (process.argv[2]) {
  const html = fs.readFileSync(process.argv[2],'utf8');
  const parser = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].filter(m => m[1].includes('root.AtlasParser ='));
  assert.equal(parser.length,1);
  code = parser[0][1];
}
const context = vm.createContext({});
vm.runInContext(code,context);
const P = context.AtlasParser;
let runs = 0, fails = 0;
function test(name,fn) {
  runs++;
  try { fn(); console.log('PASS',name); }
  catch (e) { fails++; console.error('FAIL',name,e.message); }
}
function single(text,expected) {
  const {rows,ignored} = P.parse(text);
  assert.equal(ignored.length,0);
  assert.equal(rows.length,1);
  const r = rows[0];
  assert.equal(r.source,text.split('\n').at(-1));
  assert.deepEqual([r.name,r.value,r.unit,r.range,r.flag],expected);
  return r;
}
function known(r) {
  assert.ok(!r.check);
  assert.equal(P.classify(r).status,'inside');
}
function unknown(r) {
  assert.match(r.check || '',/unrecognized unit/i);
  // The committed record has no draft warning. It must still stay unclassified.
  const result = P.classify({value:r.value,unit:r.unit,range:r.range,flag:r.flag});
  assert.equal(result.status,'unknown');
  assert.match(result.reason,/unrecognized unit/i);
  return result;
}
test('original single-space mm/1st hr row',()=>{
  known(single('Drax 12 mm/1st hr 0 - 15',['Drax','12','mm/1st hr','0 - 15','']));
});
test('separate invented unit row warns and keeps the candidate fields',()=>{
  unknown(single('Drax 12 zorps 0 - 15',['Drax','12','zorps','0 - 15','']));
});
const header='Test,Value,Unit,Range\n';
test('known CSV unit keeps decimals, inequality and exact range',()=>{
  known(single(header+'Fictional sediment,≤12.00,mm/1st hr,≤ 15.0',
    ['Fictional sediment','≤12.00','mm/1st hr','≤ 15.0','']));
});
test('unknown unit in a labelled CSV column cannot compare silently',()=>{
  unknown(single(header+'Fictional mystery,12.00,zorps,0 - 15',
    ['Fictional mystery','12.00','zorps','0 - 15','']));
});
test('another unfamiliar token, alternate spacing, exact decimal precision',()=>{
  unknown(single('Fictional mystery  12.00  glints  0 - 15',
    ['Fictional mystery','12.00','glints','0 - 15','']));
});
test('unfamiliar unit never hides a critical flag',()=>{
  const r=single('Test,Value,Unit,Range,Flag\nDrax,18,zorps,0 - 15,HH',['Drax','18','zorps','0 - 15','HH']);
  assert.equal(unknown(r).critical,true);
});
test('bracketed interval retained with a multiword unit',()=>{
  known(single('Drax 12 mm/1st hr [0 - 15]',['Drax','12','mm/1st hr','[0 - 15]','']));
  assert.equal(P.classify({value:'12',unit:'mm/1st hr',range:'[0 - 15)'}).status,'unknown');
});
test('lone later number cannot replace the measured value',()=>{
  for(const gap of [' ','  ']) {
    const line='Drax 12 mm/1st hr'+gap+'9.0';
    const {rows,ignored}=P.parse(line);
    assert.equal(rows.length,0);
    assert.deepEqual([...ignored],[line]);
  }
});
test('interval followed by extra reading still warns without moving fields',()=>{
  const r=single('Drax 12 mm/1st hr 0 - 15 9.0',['Drax','12','mm/1st hr','0 - 15','']);
  assert.match(r.check,/after the reference/i);
});
test('conflicting flag preserved on known unit',()=>{
  const r=single('Drax 12 mm/1st hr 0 - 15 H',['Drax','12','mm/1st hr','0 - 15','H']);
  assert.equal(P.classify(r).status,'unknown');
});
test('the separate number-in-name warning still fires',()=>{
  const r=single('Drax 12 marker 8 mg/L 0 - 15',['Drax 12 marker','8','mg/L','0 - 15','']);
  assert.match(r.check,/test name contains a number/i);
});
test('multiword unit followed by a second test cannot swallow the first into the name',()=>{
  const line='Drax 12 mm/1st hr 0 - 15 7.0 g/L 8 - 12';
  const {rows,ignored}=P.parse(line);
  assert.equal(rows.length,0);
  assert.deepEqual([...ignored],[line]);
});
test('no unit added to unitless finding or numeric reading',()=>{
  known(single('Drax Negative Negative',['Drax','Negative','','Negative','']));
  known(single('Drax 12 0 - 15',['Drax','12','','0 - 15','']));
});
console.log((runs-fails)+'/'+runs+' passed');
if(fails)process.exitCode=1;
