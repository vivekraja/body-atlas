/* Body Atlas • offline, review-first lab table parser. No document content is executed. */
(function (root) {
  'use strict';
  const clean = x => String(x ?? '').trim();
  const words = x => clean(x).replace(/\s+/g, ' ').toLowerCase();
  const row = () => ({name:'', value:'', unit:'', range:'', flag:'', date:'', previous:''});
  const num = String.raw`[+\-−]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+\-]?\d{1,3})?`;
  const op = '(?:<=|>=|≤|≥|<|>)';
  const pair = '('+num+')\\s*(?:[-‐‑‒–—−]|\\bto\\b)\\s*('+num+')';
  const intervalRE = new RegExp('^'+pair+'$','i');
  const scalarRE = new RegExp('^('+op+')?\\s*('+num+')$','i');
  const measured = '(?:'+pair.replaceAll('('+num+')',num)+'|'+op+'?\\s*'+num+')';
  // Numeric-looking text with commas can be retained, but its decimal convention needs review.
  const rawMeasure = measured.replaceAll('\\.\\d+', '[.,]\\d+');
  const findings = '(?:not\\s+detected|non[ -]?reactive|none\\s+seen|not\\s+seen|no\\s+growth|negative|positive|detected|reactive|absent|present|nil|trace(?:s)?|none|few|many|rare|occasional|normal|abnormal|clear|cloudy|turbid|slightly\\s+turbid|pale\\s+yellow|light\\s+yellow|straw|yellow|amber|colou?rless|[1-4]\\+|\\+{1,4})';
  const findingRE = new RegExp('^'+findings+'$','i');
  const indicator = '(?:critical(?:\\s+(?:high|low))?|panic(?:\\s+(?:high|low))?|alert|urgent|high|low|abnormal|normal|HH|LL|CH|CL|H|L|A|N|[↑↓⇧⇩]|!{1,3}|\\*{1,3})';
  const flagRE = new RegExp('^[\\[(]?'+indicator+'[\\])]?$', 'i');
  const trailing = new RegExp('(?:\\s+|^)([\\[(]?'+indicator+'[\\])]?)$', 'i');
  const attached = new RegExp('^('+rawMeasure+')([\\[(]?(?:HH|LL|H|L|[↑↓⇧⇩*!])[\\])]?)$', 'i');
  const valRE = new RegExp('^(?:'+rawMeasure+'|'+findings+')$', 'i');
  // A worded limit such as "Up to 40" is recognised as a reference so that it lands in the right
  // field. It is kept as printed and is never turned into a comparison.
  const worded = '(?:up\\s?to|less\\s+than|more\\s+than|greater\\s+than|below|above)\\s*'+num;
  const refRE = new RegExp(('^(?:'+pair+'|'+op+'\\s*'+num+'|'+worded+'|'+findings+')$').replaceAll('\\.\\d+', '[.,]\\d+'), 'i');
  const suffixRE = new RegExp('^('+rawMeasure+')([a-zµμ%‰/].{0,47})$','i');
  function isRef(s) {
    if (refRE.test(s)) return true;
    if (/^(?:\(.*\)|\[.*\])$/.test(s) && refRE.test(s.slice(1,-1).trim())) return true;
    const m=suffixRE.exec(s);
    return !!m && refRE.test(m[1]) && isUnit(m[2]);
  }
  const unitRE = /^(?:%|‰|s|sec(?:onds?)?|min(?:utes?)?|h(?:ours?)?|u|iu|f[lL]|pg|ng|mg|g|µg|mm|ml|(?:×|x)?\s*(?:10(?:\^?[0-9]{1,2}|[⁰¹²³⁴⁵⁶⁷⁸⁹]+)|[a-zµμ%][a-zµμ%.\d^³²⁹]*)?\s*\/\s*[a-zµμ][a-zµμ\d²³.]*|cells?|cumm|hpf|lpf|ratio|index|copies|mm\s*hg|m[²2])$/i;
  const isUnit = s => !!s && s.length <= 48 && (unitRE.test(s) || /^ml\s*\/\s*min\s*\/\s*1\.73\s*m(?:²|\^?2)$/i.test(s)
    || /^(?:m?g|gm)\s?%$/i.test(s) || /^mm\s*\/\s*(?:1st|first)\s*h(?:r|our)?$/i.test(s) || /^[a-zµμ]{1,6}\s*\/\s*24\s*h(?:rs?|ours?)?$/i.test(s));
  const unrecognized='Unrecognized unit. Check the reading, unit and reference against the source.';
  const unitWarning = u => clean(u) && !isUnit(clean(u)) ? unrecognized : '';
  // Re-evaluate unit warnings on edits without discarding unrelated parser doubts.
  function reviewWarning(r) {
    return [r.check===unrecognized?'':r.check,unitWarning(r.unit)].filter(Boolean).join(' ');
  }
  const metaRE = /^(?:(?:patient|sample|specimen|case|lab|request|report|order|visit|accession|registration|invoice|receipt|phone|mobile|contact|address|doctor|referr(?:ed|ing)|collection|received|collected|date|time|dob|sex|age|gender|page|method|notes?|comment|interpretation|reference|range|name|printed|id|barcode|uhid|mrn|hospital|facility|verified|authori[sz]ed|reg|bill|client|customer|sr|serial|tel|telephone|fax|e-?mail|website|www|version|floor|tower|cin|gst|gstin|sin|crm|equipment|instrument|analy[sz]er|plot|processed)\b|(?:total\s+)?(?:cost|amount|price)\b)/i;
  // A printed date marks a heading or report metadata. Such a line is never guessed into a result.
  const month = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const dateRE = new RegExp('(?:^|[^\\p{L}\\d.,/\\-])(?:\\d{1,2}([/.\\-])\\d{1,2}\\1(?:\\d{4}|\\d{2})|\\d{4}([/.\\-])\\d{1,2}\\2\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?[\\s,./\\-]{0,3}'+month+'[\\s,./\\-]{1,3}(?:\\d{4}|\\d{2})|'+month+'[\\s.]{1,2}\\d{1,2}(?:st|nd|rd|th)?[\\s,]{1,3}\\d{4}|'+month+'[\\s,./\\-]{1,3}\\d{4})(?![\\p{L}\\d])','iu');
  // A sex or age label on its own introduces a conditional reference line, not a test.
  const qualifierRE = /^(?:adult\s+)?(?:males?|females?|men|women|adults?|child(?:ren)?|infants?|newborns?|neonates?|boys?|girls?|pregnan(?:t|cy))$/i;
  // A label that names a reference band, such as "Desirable", "Pre-diabetic", "2nd Trimester" or
  // "1 - 5 years", introduces an interpretive reference line, not a test.
  const bandRE = new RegExp('^(?:'+[
    '(?:very\\s+|near\\s+|above\\s+|below\\s+|borderline\\s+|mildly\\s+|moderately\\s+|severely\\s+)?(?:normal|desirable|optimal|optimum|high|low|elevated|abnormal|acceptable|ideal|target|goal)(?:\\s+(?:range|value|level)s?)?',
    'borderline(?:\\s+(?:high|low))?', 'near\\s+optimal|above\\s+optimal',
    '(?:non|pre)?[-\\s]?diabet(?:ic|es)(?:\\s+mellitus)?', 'impaired\\s+(?:fasting\\s+glucose|glucose\\s+tolerance)', 'at\\s+risk',
    '(?:mild|moderate|severe)?\\s*(?:deficien(?:t|cy)|insufficien(?:t|cy)|sufficien(?:t|cy)|toxic(?:ity)?|adequate|inadequate)',
    '(?:good|fair|poor|excellent|satisfactory|unsatisfactory)\\s+control',
    '(?:low|average|moderate|intermediate|high|very\\s+high|increased)\\s+risk',
    '(?:1st|2nd|3rd|first|second|third)\\s+trimester',
    '(?:[<>≤≥]=?\\s*)?\\d{1,3}(?:\\s*(?:-|–|to)\\s*\\d{1,3})?\\s*(?:years?|yrs?|months?|weeks?|days?)(?:\\s*(?:and|&)\\s*above)?',
    '(?:eu|hypo|hyper)thyroid(?:ism)?', '(?:pre|post|peri)[-\\s]?menopaus(?:al|e)', '(?:follicular|luteal|ovulatory|ovulation)(?:\\s+(?:phase|peak))?', 'mid[-\\s]?cycle(?:\\s+peak)?',
    '(?:non[-\\s]?reactive|reactive|positive|negative|equivocal|indeterminate|gr[ae]y\\s+zone)'
  ].join('|')+')$','i');
  const bandName = name => name.replace(/[\s:\-–—]+$/,'').replace(/\s+/g,' ').trim();
  const bandWarning='The name reads like a reference band. Check that this line is a result.';
  // A blood group is a text finding whose first word is a letter, so it is read on its own.
  const groupRE = /^(blood\s*group(?:ing)?(?:\s*(?:&|and|\/)\s*rh(?:\s*(?:typing|type|factor))?)?|abo\s*(?:group|type)(?:\s*(?:&|and|\/)\s*rh(?:\s*(?:typing|type|factor|\(d\)))?)?)\s*[:\-–]?\s+["'“]?((?:AB|A|B|O)["'”]?(?:\s*rh)?(?:\s*\(?d\)?)?\s*(?:positive|negative|pos|neg|\+ve|-ve|\+|-))$/i;
  // A urine pH or reaction reported in words. "Alkaline" also starts test names such as "Alkaline
  // Phosphatase", so these words are accepted as a finding only on a line that is a pH or reaction row.
  const reactionRE = /^((?:urine\s+|urinary\s+)?ph(?:\s*\((?:urine|reaction)\))?|(?:urine\s+|urinary\s+)?reaction(?:\s*\(ph\))?)\s*[:\-–]?\s+(acidic|alkaline|neutral)(?:\s+(acidic|alkaline|neutral|acidic\s+to\s+neutral))?$/i;
  const unitlessName = /^(?:(?:urine|urinary|blood|arterial|venous)\s+)?ph(?:\s*\([^)]{1,20}\))?$|^(?:urine\s+)?specific\s+gravity$|^(?:pt[\s-]*)?inr$|\b(?:ratio|index)$/i;
  // "Ph : 98765 43210" is a telephone line, while "pH  6.0  4.6 - 8.0" is a result. The label alone
  // cannot tell them apart, so the number must be shaped like a telephone number: digits and
  // separators only, no decimal point, at least seven digits, and either a first group of three or
  // more digits, a leading + or bracket, or a run of five digits. A pH reading and its reference
  // never fit that shape, because pH values have at most two digits before any decimal point.
  const phoneLabel = /^(?:ph(?:one)?|mob(?:ile)?|cell|tel|fax|helpline|toll[\s-]*free|whats\s*app|landline)\.?(?:\s*\/\s*(?:fax|mob(?:ile)?|ph(?:one)?))?(?:\s*(?:no|num(?:ber)?|#)\.?)?\s*[:#\-–]?\s*(?=[+(\d])/i;
  const phoneLine = line => {
    const label=phoneLabel.exec(line);
    if (!label) return false;
    const rest=line.slice(label[0].length).trim();
    if (!/^[+(]?\d[\d\s\-()\/,+]*$/.test(rest)) return false;
    const digits=rest.replace(/\D/g,'').length, first=/^[+(]?(\d+)/.exec(rest)[1].length;
    return digits>=7 && (first>=3 || /^[+(]/.test(rest) || /\d{5}/.test(rest));
  };
  // "3.2 mg/L" is a reading and its unit, not a test name.
  const measureOnly = name => {
    const t=name.split(/\s+/);
    if (t.length<2 || !/^[+\-−<>≤≥]?\s*[\d.,]+$/.test(t[0])) return false;
    return isUnit(t.slice(1).join(' ')) || (isUnit(t[1]) && (/[.,]\d/.test(t[0]) || /[\/%]/.test(t[1])));
  };
  const validName = name => name.length >= 1 && name.length <= 160 && /\p{L}/u.test(name) && !metaRE.test(name) && !qualifierRE.test(name) && !/^[=+@<>]/.test(name) && !measureOnly(name);
  function numeric(s) {
    const n = Number(s.replace(/−/g,'-'));
    return Number.isFinite(n) && s.split(/[eE]/)[0].replace(/\D/g,'').replace(/^0+/,'').length <= 15 &&
      !(n === 0 && /[1-9]/.test(s.split(/[eE]/)[0])) ? n : NaN;
  }
  // Interpret inequalities as intervals. An overlapping bound is not a point reading.
  function bounds(s, reference) {
    let m = intervalRE.exec(s);
    if (m) {
      const lo = numeric(m[1]), hi = numeric(m[2]);
      return lo <= hi ? {lo, hi, openLo:false, openHi:false} : null;
    }
    m = scalarRE.exec(s);
    if (!m || (reference && !m[1])) return null;
    const n = numeric(m[2]);
    if (!Number.isFinite(n)) return null;
    if (!m[1]) return {lo:n, hi:n, openLo:false, openHi:false};
    const up = /^[>≥]/.test(m[1]);
    return up ? {lo:n, hi:Infinity, openLo:m[1]==='>', openHi:true}
              : {lo:-Infinity, hi:n, openLo:true, openHi:m[1]==='<'};
  }
  const normUnit = u => clean(u).replace(/\s+/g,'').replace(/µ/g,'μ');
  const trimUnit = (s,u) => {
    if (bounds(s,false) || !u) return s;
    const m = new RegExp('^('+measured+')\\s*(.+)$','i').exec(s);
    return m && normUnit(m[2])===normUnit(u) ? clean(m[1]) : s;
  };
  const before = (a,b) => a.hi < b.lo || (a.hi === b.lo && (a.openHi || b.openLo));
  const contains = (b,a) =>
    (a.lo > b.lo || (a.lo === b.lo && (a.openLo || !b.openLo))) &&
    (a.hi < b.hi || (a.hi === b.hi && (a.openHi || !b.openHi)));
  function classify(r) {
    const flag = words(r.flag).replace(/[()[\]]/g,'').trim();
    const critical = /(?:\b(?:hh|ll|ch|cl|critical|panic|alert|urgent)\b|!!)/i.test(flag)
      || /(?:\b(?:critical|panic|urgent|HH|LL)\b|!!)/i.test(clean(r.value));
    const unknown = reason => ({status:'unknown',reason,critical,direction:''});
    const high = /^(?:h|hh|ch|high|critical high|panic high|↑|⇧)$/.test(flag);
    const low = /^(?:l|ll|cl|low|critical low|panic low|↓|⇩)$/.test(flag);
    const expected = /^(?:n|normal|within range)$/.test(flag);
    const unexpected = high || low || critical || /^(?:a|abnormal|out of range)$/.test(flag);
    const unit = clean(r.unit);
    if (unitWarning(unit)) return unknown(unrecognized);
    let value = clean(r.value), range = clean(r.range);
    if (!value || !range || /^(?:[-–—]|n\/?a|unavailable|not provided|see (?:notes?|report))$/i.test(range))
      return unknown('A result or applicable lab range is missing. Check the original report and any printed flag.');
    if ([value,range,unit].some(s=>s.length>200)) return unknown('Check this entry against the report.');
    if (flag && !expected && !unexpected && !/^(?:-|–|—)$/.test(flag))
      return unknown('Review the printed flag before comparing this result.');
    // A reference printed inside one pair of brackets means the same as the text inside them.
    const inner = /^\(([^()]*)\)$/.exec(range) || /^\[([^\[\]]*)\]$/.exec(range);
    if (inner) range = clean(inner[1]);
    value = trimUnit(value,unit);
    range = trimUnit(range,unit);
    const a = bounds(value,false), b = bounds(range,true);
    let status = 'inside', direction = '', reason = '';
    if (a && b) {
      if (before(a,b)) direction = 'low';
      else if (before(b,a)) direction = 'high';
      else if (!contains(b,a)) return unknown('The reported interval overlaps a lab boundary. An exact comparison is uncertain.');
      if (direction) {
        status = 'outside';
        reason = direction==='high' ? 'Above the printed lab range.' : 'Below the printed lab range.';
      } else reason = 'Within the printed lab range.';
    } else if (findingRE.test(value) && findingRE.test(range)) {
      const v=words(value), ref=words(range);
      if (v===ref) reason = 'Matches the printed reference finding.';
      else if ([['positive','negative'],['detected','not detected'],['present','absent'],['normal','abnormal'],['reactive','nonreactive'],['reactive','non-reactive'],['reactive','non reactive']].some(p=>p.includes(v)&&p.includes(ref))) {
        status='outside';
        reason='Differs from the printed reference finding.';
      } else return unknown('Compare the wording of this finding with the reference in the report.');
    } else return unknown('Check the units, wording and applicable lab range. No reliable automatic comparison.');
    if ((status==='inside' && unexpected) || (status==='outside' && expected) || (high && direction!=='high') || (low && direction!=='low'))
      return unknown('The printed flag and comparison disagree. Verify the result and range.');
    return {status,reason,critical,direction};
  }
  const aliases = {
    name:['name','test','testname','testdescription','analyte','investigation','investigationname','parameter','parametername','component','description','examination','testparameter','labtest'],
    value:['value','result','results','current','currentresult','currentvalue','resultvalue','observedvalue','observation','reading','testresult','finding','findings','testvalue'],
    unit:['units','unit','uom','measurementunit'],
    range:['range','reference','ref','refvalue','refvalues','refrange','refinterval','normal','normalrange','normalvalue','normalvalues','referencerange','referenceranges','referenceinterval','referencevalue','referencevalues','biorefinterval','biorefrange','biologicalrefinterval','biologicalreferenceinterval','biologicalreferencerange','biologicalrefintervals','biologicalreferenceranges','interval','expected','expectedvalue','expectedrange','labreference','labrange'],
    flag:['flag','labflag','flags','status','indicator','hl','abnormalflag','remark','remarks'],
    date:['date','reportdate','dateofreport','collected','collectiondate','dateofcollection','sampledate','collectedon','testdate','resultdate'],
    previous:['previous','prev','previousreading','previousresult','previousvalue','prevresult','prevvalue','prior','priorresult','lastvalue','lastresult']
  };
  function header(fields) {
    const keys = fields.map(f=>{
      const key = words(f).replace(/[\s._:/()\-]/g,'');
      return Object.keys(aliases).find(k=>aliases[k].includes(key)) || '';
    });
    const known=keys.filter(Boolean);
    return keys.includes('name') && keys.includes('value') && new Set(known).size===known.length ? keys : null;
  }
  function cells(line, sep) {
    if (sep==='  ') return line.trim().split(/ {2,}/).map(clean);
    if (!line.includes('"')) return line.split(sep).map(clean);
    const out=[];
    let part='', quoted=false, closed=false;
    for (let i=0;i<line.length;i++) {
      const ch=line[i];
      if (ch==='"') {
        if (quoted && line[i+1]==='"') {part+='"'; i++;}
        else if (quoted) {quoted=false; closed=true;}
        else if (!closed && !part.trim()) quoted=true;
        else return [];
      } else if (ch===sep && !quoted) {out.push(clean(part)); part=''; closed=false;}
      else if (closed && !/\s/.test(ch)) return [];
      else part+=ch;
    }
    if (quoted) return [];
    out.push(clean(part));
    return out;
  }
  function splitFlag(r) {
    if (r.flag || valRE.test(r.value)) return;
    const m=attached.exec(r.value);
    if (m) {r.value=clean(m[1]);r.flag=m[2];return;}
    const tail=trailing.exec(r.value);
    if (tail && valRE.test(clean(r.value.slice(0,tail.index)))) {
      r.value=clean(r.value.slice(0,tail.index));r.flag=tail[1];return;
    }
    const pieces=r.value.trim().split(/\s+/);
    for(const n of [2,1]){
      const prefix=pieces.slice(0,n).join(' '),rest=pieces.slice(n).join(' ');
      if (flagRE.test(prefix) && valRE.test(rest)) {r.value=rest;r.flag=prefix;return;}
    }
  }
  function structured(fields,keys) {
    if (fields.length!==keys.length) return null;
    const r=row();
    for (let i=0;i<keys.length;i++) if (keys[i]) r[keys[i]]=fields[i];
    if (!r.name || !r.value || r.name.length>200 || metaRE.test(r.name) || qualifierRE.test(r.name)) return null;
    // Outside a labelled date or previous column, a date means this line is a heading or metadata.
    if (dateRE.test([r.name,r.value,r.unit,r.range,r.flag].filter(Boolean).join(' '))) return null;
    splitFlag(r);
    // A cell under the reference heading that is only a unit is not a range. Keep it as the unit
    // and leave the range empty so the row stays unclassified until the reviewer supplies it.
    if (r.range && isUnit(r.range) && !isRef(r.range)) {
      if (!r.unit) {r.unit=r.range; r.range='';}
      else if (isRef(r.unit) && !isUnit(r.unit)) {const swap=r.unit; r.unit=r.range; r.range=swap;}
    }
    return r;
  }
  // Space-aligned table with no unit heading, where the reference heading follows the result.
  // The printed unit then sits between them and pushes later cells one column to the right.
  function unitless(fields,keys) {
    const n=keys.indexOf('name'), v=keys.indexOf('value');
    if (keys.includes('unit') || n<0 || v<n || keys[v+1]!=='range' || fields.length<v+2) return null;
    if (fields.length>keys.length+1 && keys[keys.length-1]!=='') return null;
    const unit=fields[v+1];
    if (!valRE.test(fields[v]) || !isUnit(unit) || isRef(unit)) return null;
    const r=row();
    r.name=fields[n]; r.value=fields[v]; r.unit=unit;
    if (!r.name || r.name.length>200 || metaRE.test(r.name) || qualifierRE.test(r.name)) return null;
    // Only a numeric interval beside a single reading is certain to be the printed reference.
    // A lone number or an inequality could be an earlier reading, so the range stays empty.
    const ref=fields[v+2]||'';
    if (scalarRE.test(r.value) && intervalRE.test(ref.replace(/^\((.*)\)$/,'$1').trim())) {
      r.range=ref;
      for (let i=v+2;i<keys.length;i++) if (keys[i] && fields[i+1]) r[keys[i]]=fields[i+1];
    }
    if (dateRE.test([r.name,r.value,r.unit,r.range].join(' '))) return null;
    return r;
  }
  const valueUnitRE = new RegExp('^('+rawMeasure+')\\s+(\\S.{0,47})$','i');
  // A name that already contains a reading, its unit and an interval is a whole result row.
  const embedded = name => {
    const t=name.split(/\s+/);
    for (let j=0;j+2<t.length;j++) if (scalarRE.test(t[j])) {
      for (let end=j+2;end<t.length && end<=j+6;end++) {
        const unit=t.slice(j+1,end).join(' ');
        if (!isUnit(unit) || isRef(unit)) continue;
        for (let k=1;k<=3;k++) if (intervalRE.test(t.slice(end,end+k).join(' '))) return true;
      }
    }
    return false;
  };
  // A name that ends with a decimal reading and a compound unit has swallowed the result itself,
  // so the number after it is something else, such as an earlier reading.
  const swallowed = name => {
    const t=name.split(/\s+/), n=t.length;
    // Match the same one-to-five-token unit span as candidate(), including mm/1st hr.
    for (let j=n-2;j>=1 && j>=n-6;j--) if (scalarRE.test(t[j])) {
      const unit=t.slice(j+1).join(' ');
      if (isUnit(unit) && !isRef(unit) && (/[.,]\d/.test(t[j]) || /[\/%]/.test(unit))) return true;
    }
    return false;
  };
  // Say why a freely read row deserves a second look. The reviewer still decides.
  function doubt(r) {
    if (r.check) return;
    const bare=!r.unit && !r.range && !r.flag;
    if (bare && /^(?:19|20)\d\d$/.test(r.value)) r.check='Reading looks like a year. This line may be a heading.';
    else if (/\s[+\-−]?\d+(?:[.,]\d+)?(?=\s|$)/.test(r.name)) r.check='The test name contains a number. Check which number is the reading.';
    else if (bare && intervalRE.test(r.value)) r.check='The reading is a range and no reference was read. This line may be a reference band, not a result.';
    else if (bare && scalarRE.test(r.value)) r.check='No unit or range was read on this line. Check that it is a result.';
  }
  function candidate(name,parts,first='') {
    // Try all recognizable splits instead of treating the next number as a default range.
    if (!validName(name) || embedded(name) || swallowed(name) || !parts.length || parts.length>18) return null;
    const r=row();
    r.name=name;
    function leadFlag() {
      if (parts.length>=2 && flagRE.test(parts[0]+' '+parts[1])) r.flag=parts.splice(0,2).join(' ');
      else if (parts[0] && flagRE.test(parts[0]) && !findingRE.test(parts[0])) r.flag=parts.shift();
    }
    leadFlag();
    const max=valRE.test(first) ? first.split(/\s+/).length : Math.min(4,parts.length);
    for (let n=max;n>0;n--) {
      const text=parts.slice(0,n).join(' ');
      const attachedMatch = attached.exec(text);
      const suffix = suffixRE.exec(text);
      if (valRE.test(text)) r.value=text;
      else if (!r.flag && attachedMatch) {r.value=attachedMatch[1]; r.flag=attachedMatch[2];}
      else if (suffix && isUnit(suffix[2])) {r.value=suffix[1]; r.unit=suffix[2];}
      else continue;
      parts=parts.slice(n);
      break;
    }
    if (!r.value) return null;
    if (!r.flag) leadFlag();
    if (!r.flag && parts.length) {
      const m=trailing.exec(parts.join(' '));
      if (m && !findingRE.test(m[1])) {r.flag=m[1]; parts.splice(parts.length-m[1].split(/\s+/).length);}
    }
    if (!parts.length) return r;
    const rest=parts.join(' ');
    if (isRef(rest)) {r.range=rest; return r;}
    if (r.unit) {
      for (let k=1;k<parts.length;k++) {
        if (isRef(parts.slice(0,k).join(' ')) && isUnit(parts.slice(k).join(' '))) {
          r.range=rest; return r;
        }
      }
    }
    if (!r.unit) {
      for (let n=Math.min(5,parts.length);n>0;n--) {
        const left=parts.slice(0,n).join(' '), right=parts.slice(n).join(' ');
        if (isUnit(left)) {
          const mid=parts[n];
          if (!r.flag && mid && parts[n+1] && flagRE.test(mid+' '+parts[n+1]) && isRef(parts.slice(n+2).join(' '))) {
            r.unit=left; r.flag=mid+' '+parts[n+1]; r.range=parts.slice(n+2).join(' '); return r;
          }
          if (!r.flag && mid && flagRE.test(mid) && !findingRE.test(mid) && isRef(parts.slice(n+1).join(' '))) {
            r.unit=left; r.flag=mid; r.range=parts.slice(n+1).join(' '); return r;
          }
          if (!right || isRef(right)) {r.unit=left; r.range=right; return r;}
          const after=parts.slice(n);
          for (let k=1;k<after.length;k++) {
            if (isRef(after.slice(0,k).join(' ')) && isUnit(after.slice(k).join(' '))) {
              r.unit=left; r.range=right; return r;
            }
          }
          // A single reading, its unit and a numeric interval, followed only by plain numbers.
          // The interval is the reference. The later numbers are left unused and the row says so.
          for (let k=1;k<after.length;k++) {
            const ref=after.slice(0,k).join(' '), tail=after.slice(k);
            if (scalarRE.test(r.value) && intervalRE.test(ref) && tail.length<=6 && tail.every(t=>/^[+\-−]?[\d.]+$/.test(t) && scalarRE.test(t))) {
              r.unit=left; r.range=ref; r.check='Numbers after the reference were not used. They may be earlier readings.'; return r;
            }
          }
        }
        if (isRef(left) && isUnit(right)) {r.range=left; r.unit=right; return r;}
      }
      // The same shape with no unit: one plain reading, a numeric interval, then only plain numbers.
      // Without a unit to anchor the reading, a name ending in a number, such as "Factor 8", could
      // lose that number to the reading. So this applies only to tests that are printed without a
      // unit (pH, specific gravity, INR, ratios and indexes) and whose name holds no free-standing
      // number. The later numbers stay unused and the row says so.
      if (unitlessName.test(name) && !/(?:^|\s)[+\-−]?\d+(?:[.,]\d+)?(?=\s|$)/.test(name) && /^[+\-−]?[\d.]+$/.test(r.value) && scalarRE.test(r.value)) {
        for (let k=1;k<parts.length;k++) {
          const ref=parts.slice(0,k).join(' '), tail=parts.slice(k);
          if (intervalRE.test(ref) && tail.length<=6 && tail.every(t=>/^[+\-−]?[\d.]+$/.test(t) && scalarRE.test(t))) {
            r.range=ref; r.check='Numbers after the reference were not used. They may be earlier readings.'; return r;
          }
        }
      }
      // Preserve an unfamiliar single word only between an unambiguous scalar and
      // a complete numeric interval. It remains a draft and cannot be compared.
      const token=parts[0], interval=parts.slice(1).join(' ');
      if (!/\d/.test(name) && scalarRE.test(r.value) && intervalRE.test(interval)
          && /^[a-zµμ]{2,32}$/i.test(token) && !isUnit(token) && !flagRE.test(token)
          && !findingRE.test(token) && !/^(to|up|not|no|or|and|from|than|below|above|under|over)$/i.test(token)) {
        r.unit=token; r.range=interval; return r;
      }
    }
    return null;
  }
  function freeform(line) {
    if (line.length>1000 || metaRE.test(line) || dateRE.test(line)) return null;
    const group=groupRE.exec(line.replace(/\s+/g,' ').trim());
    if (group) return {name:clean(group[1]),value:clean(group[2]),unit:'',range:'',flag:'',date:'',previous:''};
    const reaction=reactionRE.exec(line.replace(/\s+/g,' ').trim());
    if (reaction) return {name:clean(reaction[1]),value:clean(reaction[2]),unit:'',range:clean(reaction[3]),flag:'',date:'',previous:''};
    // Strong column gaps are preferred, then allow single-spaced pasted rows.
    let norm=line.replace(/^[\d]{1,3}[.)]\s+/,'').replace(/:\s*/g,'  ').trim();
    // "Male : 13 - 17" style lines qualify a reference. They stay visible outside the table.
    if (qualifierRE.test(norm.match(/^[^\d<>≤≥(]*/)[0].replace(/[\s:\-–—]+$/,'').trim())) return null;
    const columns=norm.split(/\s{2,}|\t/).map(clean).filter(Boolean);
    const strong=columns.length>1 && candidate(columns[0],columns.slice(1).join(' ').split(/\s+/),columns[1]);
    if (strong && strong.range) return strong;
    const parts=norm.split(/\s+/);
    if (parts.length>40) return null;
    let best=strong || null;
    // First try splits where the reading is a number, keeping every word before it in the name.
    // A name such as "Marker L" then stays whole instead of losing its last letter to the flag
    // field. Names ending in a flag word such as "High" or "Critical" are left to the loop below.
    for (let i=1;i<Math.min(parts.length,24);i++) {
      if (!/^[+\-−.\d<>≤≥(]/.test(parts[i])) continue;
      const last=parts[i-1];
      if (flagRE.test(last) && !/^[HLAN]$/i.test(last)) continue;
      const r=candidate(parts.slice(0,i).join(' '),parts.slice(i));
      if (r && r.range) {
        if (i>1 && /^[HL]$/i.test(last) && !r.flag && !r.check) r.check='The name ends with a letter that could be a printed flag. Check the name and the flag.';
        return r;
      }
    }
    for (let i=1;i<Math.min(parts.length,24);i++) {
      if (!/^[+\-−.\d<>≤≥(↑↓]|^(?:HH?|LL?|CH|CL|critical|panic|alert|urgent|high|low|not|none|no|non|pale|light|slightly)$/i.test(parts[i]) && !findingRE.test(parts[i])) continue;
      const r=candidate(parts.slice(0,i).join(' '),parts.slice(i));
      if (r && r.range) return r;
      if (r && !best) best=r;
    }
    return best;
  }
  function parse(text) {
    const rows=[], ignored=[];
    let table=null;
    for (const raw of String(text??'').replace(/^\uFEFF/,'').split(/\r\n?|\n/)) {
      const line=raw.trim();
      if (!line) continue;
      if (line.length>8192) {ignored.push(line); continue;}
      if (phoneLine(line)) {ignored.push(line); continue;}
      let head=null;
      for (const sep of ['\t','|',';',',','  ']) {
        if (!line.includes(sep)) continue;
        const fields=cells(raw,sep);
        const keys=fields.length<=64 && header(fields);
        if (keys) {head={sep,keys}; break;}
      }
      if (head) {table=head; continue;}
      let r=null;
      if (table && raw.includes(table.sep)) {
        let fields=cells(raw,table.sep), padded=false;
        if (table.sep==='  ') {
          r=unitless(fields,table.keys);
          // Empty trailing cells vanish in space-aligned text. Pad only columns the parser does not use.
          if (!r && fields.length<table.keys.length && table.keys.slice(fields.length).every(k=>!k)) {
            fields=fields.concat(Array(table.keys.length-fields.length).fill(''));
            padded=true;
          }
        }
        if (!r) r=structured(fields,table.keys);
        if (r && table.sep==='  ') {
          // A reading and its unit printed close together arrive as one cell.
          const m=!r.unit && valueUnitRE.exec(r.value);
          if (m && isUnit(m[2])) {r.value=clean(m[1]); r.unit=m[2];}
          // A reading that is only a unit means the columns ran together. A padded row must hold
          // a recognisable reading. Read such lines freely instead of trusting column positions.
          // Cells that do not fit their headings mean the row is shifted: a flag or a reference under
          // the unit heading, a bare unit under the reference heading, or a reference or unit
          // under the flag heading. Such a row is also read freely, by what each cell contains.
          const flagOnly=s=>flagRE.test(s) && !isUnit(s);
          const shifted=(r.unit && (flagOnly(r.unit) || (isRef(r.unit) && !isUnit(r.unit)))) || (r.range && isUnit(r.range) && !isRef(r.range))
            || (r.flag && !flagRE.test(r.flag) && (isRef(r.flag) || isUnit(r.flag)));
          if (shifted || (isUnit(r.value) && !valRE.test(r.value)) || (padded && !valRE.test(r.value))) r=null;
          // In a padded row a bare number under the reference heading may be an earlier reading.
          else if (padded && scalarRE.test(r.range) && !/^[<>≤≥]/.test(r.range)) r.range='';
        }
        if (!r && table.sep!=='  ') {ignored.push(line);continue;}
      }
      if (!r) {r=freeform(line); if (r) doubt(r);}
      // In free text and space-aligned tables a reference-band label is never a test. Without a
      // separate reference the line is set aside, where it stays visible. With one it is kept and flagged.
      if (r && (!table || table.sep==='  ' || !raw.includes(table.sep)) && bandRE.test(bandName(r.name))) {
        if (!r.range) {ignored.push(line); continue;}
        if (!r.check) r.check=bandWarning;
      }
      // Keep the line each row was read from, so the reviewer can audit it later in the session.
      if (r) {
        if (!r.check && unitWarning(r.unit)) r.check=unrecognized;
        r.source=line; rows.push(r);
      } else ignored.push(line);
    }
    return {rows,ignored};
  }
  root.AtlasParser = {parse,classify,reviewWarning};
  if (typeof module!=='undefined' && module.exports) module.exports=root.AtlasParser;
})(globalThis);
