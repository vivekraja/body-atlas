// Fictional text layouts for the parser. Every name, number and code is invented.
// Each case gives the text and either the exact rows expected as [name, value, unit, range, flag]
// or a rule that the rows must satisfy. Loaded into the page as globalThis.__corpus.
globalThis.__corpus = (() => {
  const H1 = 'Investigation  Observed Value  Unit  Biological Reference Interval\n';
  const H2 = 'Test Name  Results  Units  Bio. Ref. Interval\n';
  const H3 = 'TEST  RESULT  FLAG  UNITS  REFERENCE RANGE\n';
  const H4 = 'Test  Result  Unit  Reference Range  Method\n';
  const H5 = 'Test  Method  Result  Unit  Reference Range\n';
  const H6 = 'Test  Result  Unit  Reference Range  Flag\n';
  const HT = 'Test Name  Result  Bio. Ref. Interval  Trends (For last three tests)\n';
  const cases = [];
  const exact = (name, text, rows) => cases.push({name, text, rows});
  const rule = (name, text, check, why) => cases.push({name, text, check, why});
  const flagged = rows => rows.every(r => r.check);
  const fields = r => [r.name, r.value, r.unit, r.range, r.flag];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Column headings
  exact('four headings with a unit column', H1 + 'Marker A  3.2  mg/L  20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', '']]);
  exact('plural headings, two rows', H2 + 'Marker B5  110.0  mg/L  90 - 500\nMarker C  7.0  U/L  2 - 9', [['Marker B5', '110.0', 'mg/L', '90 - 500', ''], ['Marker C', '7.0', 'U/L', '2 - 9', '']]);
  exact('flag column between result and unit, flag present and absent', H3 + 'Marker A  3.2  L  mg/L  20 - 80\nMarker B  110  mg/L  90 - 500', [['Marker A', '3.2', 'mg/L', '20 - 80', 'L'], ['Marker B', '110', 'mg/L', '90 - 500', '']]);
  exact('trailing method column, present and absent', H4 + 'Marker A  3.2  mg/L  20 - 80  Photometry\nMarker B  110  mg/L  90 - 500', [['Marker A', '3.2', 'mg/L', '20 - 80', ''], ['Marker B', '110', 'mg/L', '90 - 500', '']]);
  exact('method column in the middle', H5 + 'Marker A  Photometry  3.2  mg/L  20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', '']]);
  exact('method column in the middle, method cell missing', H5 + 'Marker B  110  mg/L  90 - 500', [['Marker B', '110', 'mg/L', '90 - 500', '']]);
  exact('trailing flag column', H6 + 'Marker A  3.2  mg/L  20 - 80  L', [['Marker A', '3.2', 'mg/L', '20 - 80', 'L']]);
  exact('flag printed before the unit under a trailing flag heading', H6 + 'Marker A  3.2  L  mg/L  20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', 'L']]);
  exact('flag attached to the reading cell', H6 + 'Marker A  3.2 L  mg/L  20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', 'L']]);
  exact('flag before the reading', H1 + 'Marker A  H 110  mg/L  20 - 80', [['Marker A', '110', 'mg/L', '20 - 80', 'H']]);
  exact('star attached to the reading', H1 + 'Marker A  3.2*  mg/L  20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', '*']]);
  exact('critical flag words', 'Marker Y  7.8  mmol/L  3.5 - 5.0  Critical High', [['Marker Y', '7.8', 'mmol/L', '3.5 - 5.0', 'Critical High']]);

  // Single-spaced lines where a letter or word could be a name part or a flag
  rule('name ending in the letter L', 'Marker L 35 U/L 20 - 40', rows => rows.length === 1 && eq(fields(rows[0]), ['Marker L', '35', 'U/L', '20 - 40', '']) && !!rows[0].check, 'name kept whole, no invented flag, with a warning');
  rule('name ending in the letter A', 'Marker A 45 ug/dL 20 - 80', rows => rows.length === 1 && eq(fields(rows[0]), ['Marker A', '45', 'ug/dL', '20 - 80', '']) && !rows[0].check, 'plain row without a warning');
  exact('critical words before the reading', 'Marker Z Critical High 7.8 mmol/L 3.5-5.0', [['Marker Z', '7.8', 'mmol/L', '3.5-5.0', 'Critical High']]);
  exact('urgent before the reading', 'Marker URGENT 3.0 mg/dL 1-2', [['Marker', '3.0', 'mg/dL', '1-2', 'URGENT']]);
  exact('flag between unit and range', 'Marker X 12.8 mg/dL H 0.4 - 6.2', [['Marker X', '12.8', 'mg/dL', '0.4 - 6.2', 'H']]);

  // Inequalities and worded limits, kept as printed
  exact('less-than reference with a space', H1 + 'Marker D  150  mg/dL  < 200', [['Marker D', '150', 'mg/dL', '< 200', '']]);
  exact('less-than and greater-than references', H1 + 'Marker D  150  mg/dL  <200\nMarker K  75  mL/min/1.73m2  > 60', [['Marker D', '150', 'mg/dL', '<200', ''], ['Marker K', '75', 'mL/min/1.73m2', '> 60', '']]);
  exact('at-least reference', H1 + 'Marker O  1.2  mmol/L  ≥ 1.0', [['Marker O', '1.2', 'mmol/L', '≥ 1.0', '']]);
  exact('worded limit in a table', H1 + 'Marker L  35  U/L  Up to 40', [['Marker L', '35', 'U/L', 'Up to 40', '']]);
  exact('worded limit without a table', 'Marker L 35 U/L Up to 40', [['Marker L', '35', 'U/L', 'Up to 40', '']]);
  exact('less than in words', H1 + 'Marker M  3  mg/L  Less than 5', [['Marker M', '3', 'mg/L', 'Less than 5', '']]);
  exact('censored reading', H1 + 'Marker N  < 0.5  ng/mL  < 1.0\nMarker N2  <0.5  ng/mL  0.0 - 1.0', [['Marker N', '< 0.5', 'ng/mL', '< 1.0', ''], ['Marker N2', '<0.5', 'ng/mL', '0.0 - 1.0', '']]);

  // Earlier readings in a trends column
  exact('trends table', HT + 'Marker A (17-XY)  3.2  mg/L  20 - 80\nMarker B5  110.0 mg/L  90 - 500\nMarker C  7.0  U/L  6.5\nMarker D  4.0  U/L  < 9\nMarker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9  3.1',
    [['Marker A (17-XY)', '3.2', 'mg/L', '20 - 80', ''], ['Marker B5', '110.0', 'mg/L', '90 - 500', ''], ['Marker C', '7.0', 'U/L', '', ''], ['Marker D', '4.0', 'U/L', '', ''], ['Marker E (25-XY)', '3.2', 'mg/L', '20 - 80', '']]);
  rule('earlier readings after the reference, no headings on the page', 'Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9',
    rows => rows.length === 1 && eq(fields(rows[0]), ['Marker E (25-XY)', '3.2', 'mg/L', '20 - 80', '']) && !!rows[0].check, 'one row reading 3.2 with a warning that later numbers were not used');
  rule('earlier reading with its date', HT + 'Marker E  3.2  mg/L  20 - 80  3.0 (12/01/2024)',
    rows => !rows.length || (rows.length === 1 && rows[0].value === '3.2' && rows[0].range === '20 - 80'), 'set aside, or read as 3.2 against 20 - 80');

  // Ambiguous layouts: nothing may be attached by guesswork
  rule('sex-specific reference on the row', H1 + 'Marker P  14  g/dL  M: 13 - 17 F: 12 - 15',
    rows => !rows.length || (rows.length === 1 && rows[0].name === 'Marker P' && rows[0].value === '14' && ['', 'M: 13 - 17 F: 12 - 15'].includes(rows[0].range)), 'set aside, or 14 with the range empty or as printed');
  exact('sex-specific reference on following lines', H1 + 'Marker P  14  g/dL\nMale : 13 - 17\nFemale : 12 - 15', [['Marker P', '14', 'g/dL', '', '']]);
  exact('reference alone on a line between two rows', H1 + 'Marker C  7.0  U/L\n2 - 9\nMarker D  4.0  U/L  1 - 6', [['Marker C', '7.0', 'U/L', '', ''], ['Marker D', '4.0', 'U/L', '1 - 6', '']]);
  rule('two results side by side on one line', 'Marker A  3.2  mg/L  20 - 80    Marker B  110  mg/L  90 - 500',
    rows => rows.every(r => (r.name === 'Marker A' && r.value === '3.2' && r.range === '20 - 80') || (r.name === 'Marker B' && r.value === '110' && r.range === '90 - 500')), 'set aside, or only correctly paired rows');
  rule('name on one line, numbers on the next', 'Marker Q with a long name\n3.2  mg/L  20 - 80', rows => !rows.length, 'no row');
  rule('reading with no unit or range', 'Marker W  6.0', rows => rows.length === 1 && rows[0].value === '6.0' && !!rows[0].check, 'one row with a warning');

  // Text findings
  exact('colour finding', 'Urine tint  Pale yellow', [['Urine tint', 'Pale yellow', '', '', '']]);
  exact('finding with a finding reference in a unit table', H1 + 'Marker R  Negative  Negative', [['Marker R', 'Negative', '', 'Negative', '']]);
  exact('two-word finding', 'Marker S  Non Reactive  Non Reactive', [['Marker S', 'Non Reactive', '', 'Non Reactive', '']]);
  exact('trace against nil', 'Marker T  Trace  Nil', [['Marker T', 'Trace', '', 'Nil', '']]);

  // Number forms
  exact('thousands separators', 'Marker U  4,500  /cumm  4,000 - 10,000', [['Marker U', '4,500', '/cumm', '4,000 - 10,000', '']]);
  exact('no unit, decimal range', 'Marker V  1.015  1.005 - 1.030', [['Marker V', '1.015', '', '1.005 - 1.030', '']]);
  exact('negative numbers', 'Marker AD  -0.3  -1.0 - -0.4', [['Marker AD', '-0.3', '', '-1.0 - -0.4', '']]);
  exact('range written with to', 'Marker AE  5.1  g/dL  3.4 to 5.3', [['Marker AE', '5.1', 'g/dL', '3.4 to 5.3', '']]);
  exact('unit repeated in the range', 'Marker AF  0.5 mg/dL  0 - 1 mg/dL', [['Marker AF', '0.5', 'mg/dL', '0 - 1 mg/dL', '']]);
  exact('percent attached', 'Marker AB  13.4%  10 - 17%', [['Marker AB', '13.4', '%', '10 - 17%', '']]);
  exact('numbered row', '1. Marker Z  3.2  mg/L  20 - 80', [['Marker Z', '3.2', 'mg/L', '20 - 80', '']]);
  exact('colon after the name, bracketed range', 'Marker AA: 3.2 mg/L (20 - 80)', [['Marker AA', '3.2', 'mg/L', '(20 - 80)', '']]);

  // Units
  for (const unit of ['mm/hr', 'mm/1st hr', 'g%', 'mg%', 'mill/cumm', '10^3/µL', 'x10^3/uL', 'µIU/mL', 'mIU/L', 'fL', 'pg', '%', 'cells/cumm', 'Lakhs/cumm', 'mEq/L', 'IU/L', 'ng/dL', 'mg/24 hrs', 'sec', 'mL/min/1.73m2', 'ratio'])
    exact('unit ' + unit, 'Marker X  12  ' + unit + '  0 - 20', [['Marker X', '12', unit, '0 - 20', '']]);

  // Report furniture: never a silent result
  for (const line of ['Page 1 of 3', 'Reg. No. 12345', 'Tel 040 5550 0100', 'Bill No 5678', 'Client Code 4321', 'Sample ID 998877', 'Lab No  123456', 'Age  45 Years', 'Ref. By  Dr Sample',
    'Floor 3, Tower 2', 'CIN U12345XY2020', 'Sr. No. 12', 'Printed on 21/05/2024 10:30', 'Barcode 12345678', 'Processed at Fictional Lab, 12 Example Road', 'Kindly correlate clinically.',
    '*** End of Report ***', 'Email sample@example.invalid', 'Version 2.1', 'Fictional Lab Pvt Ltd, Unit 4'])
    rule('not a result: ' + line, line, flagged, 'no row, or a row that carries a warning');

  // Delimited tables
  exact('csv with a quoted name and a previous column', 'Test,Value,Unit,Range,Flag,Date,Previous\n"Marker, fluid",Negative,,Negative,,2024-05-21,Trace', [['Marker, fluid', 'Negative', '', 'Negative', '']]);
  exact('tab separated', 'Parameter\tResult\tUnits\tReference Range\nMarker A\t3.2\tmg/L\t20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', '']]);
  exact('semicolon separated', 'Test;Value;Unit;Range\nMarker A;3.2;mg/L;20 - 80', [['Marker A', '3.2', 'mg/L', '20 - 80', '']]);
  return cases;
})();
