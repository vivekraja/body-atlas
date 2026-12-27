// Runs inside the opened app. Fictional inputs only. Returns a JSON report.
(async () => {
  const results = [], notes = [];
  const ok = (cond, name, info = '') => results.push({name, ok: !!cond, info: cond ? '' : String(info)});
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, label) => { for (let i = 0; i < 160; i++) { if (fn()) return; await wait(50); } throw Error('timed out: ' + label); };
  const section = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' (section stopped)', e.message); try { await reset(); } catch {} } };
  const click = s => { const el = typeof s === 'string' ? $(s) : s; if (!el || el.disabled) throw Error('cannot click ' + s); el.click(); };
  const act = a => click('[data-act="' + a + '"]');
  const type = (el, v) => { if (typeof el === 'string') el = $(el); el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); };
  const file = n => new File([Uint8Array.from(atob(__fixtures[n]), c => c.charCodeAt(0))], n, {type: n.endsWith('png') ? 'image/png' : 'application/pdf'});
  const drop = async name => {
    const dt = new DataTransfer(); dt.items.add(file(name));
    document.dispatchEvent(new DragEvent('drop', {dataTransfer: dt, cancelable: true}));
    await until(() => $('#confirm') || $('#dialogTitle')?.textContent === 'Check the file', 'open ' + name);
    if (!$('#confirm')) throw Error('could not open ' + name);
  };
  const cell = f => $$('.editrow').map(r => r.querySelector('[data-field="' + f + '"]').value);
  const hints = () => $$('.linehint').map(e => e.textContent);
  const approve = () => { click('#confirm'); click('[data-draft="approve"]'); };
  const reset = async () => {
    if ($('#modal').open) { const x = $('#modal [data-act="close"]'); if (x) x.click(); else $('#modal').close(); await wait(60); }
    if (AtlasReader.hasCase()) { act('case'); click('#modal [data-act="clear"]'); act('erase'); await wait(120); }
  };
  const paste = async text => { act('paste'); type('#pastebox', text); click('[data-draft="read"]'); await until(() => $('#confirm'), 'paste review'); };
  const P = AtlasParser;
  const rows = t => P.parse(t).rows.map(r => [r.name, r.value, r.unit, r.range, r.flag]);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const expectRows = (name, text, want) => { const got = rows(text); ok(same(got, want), name, JSON.stringify(got)); };

  await wait(200);

  // ---- Parser: behaviour that must hold ----
  await section('parser', async () => {
    expectRows('plain row', 'Zorbium  14.1  g/dL  12.0 - 16.0', [['Zorbium', '14.1', 'g/dL', '12.0 - 16.0', '']]);
    expectRows('row with flag', 'Quillate count  110  10^3/uL  150 - 450  L', [['Quillate count', '110', '10^3/uL', '150 - 450', 'L']]);
    expectRows('csv table', 'Test,Value,Unit,Range,Flag\nPlim,6.4,mg/dL,1.0 - 5.5,H', [['Plim', '6.4', 'mg/dL', '1.0 - 5.5', 'H']]);
    for (const line of ['HAEMATOLOGY 21 May 2024', 'LIPID PROFILE  May 21, 2024', 'Thyroid Panel 21/05/2024', 'Male : 4.0 - 6.0', 'Female : 3.5 - 5.5'])
      ok(same(P.parse(line), {rows: [], ignored: [line]}), 'not a result: ' + line, JSON.stringify(P.parse(line)));
    const T = 'Test Name  Result  Bio. Ref. Interval  Trends (For last three tests)\n';
    expectRows('trends layout keeps same-line range', T + 'Marker A (17-XY)  3.2  mg/L  20 - 80', [['Marker A (17-XY)', '3.2', 'mg/L', '20 - 80', '']]);
    expectRows('trends layout, reading and unit as one cell', T + 'Marker B5  110.0 mg/L  90 - 500', [['Marker B5', '110.0', 'mg/L', '90 - 500', '']]);
    expectRows('earlier reading is not a range', T + 'Marker C  7.0  U/L  6.5', [['Marker C', '7.0', 'U/L', '', '']]);
    expectRows('inequality left for the reviewer', T + 'Marker D  4.0  U/L  < 9', [['Marker D', '4.0', 'U/L', '', '']]);
    expectRows('earlier readings do not replace the reading', T + 'Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9  3.1', [['Marker E (25-XY)', '3.2', 'mg/L', '20 - 80', '']]);
    expectRows('name starting with a number', '25 OH Marker D 22.4 ng/mL 20 - 100', [['25 OH Marker D', '22.4', 'ng/mL', '20 - 100', '']]);
    expectRows('timed test name stays a result', 'Marker sugar 2 h  140  mg/dL  < 140', [['Marker sugar 2 h', '140', 'mg/dL', '< 140', '']]);
    const c = (value, range, flag = '', unit = '') => { const r = P.classify({value, range, flag, unit}); return r.status + (r.direction ? ':' + r.direction : ''); };
    for (const [v, r, want, f] of [['5', '0-5', 'inside'], ['6', '0 to 5', 'outside:high'], ['<5', '5-10', 'outside:low'], ['4-8', '0-5', 'unknown'], ['3.4', 'M 1-5 F 1-4', 'unknown'],
      ['Negative', 'negative', 'inside'], ['Positive', 'Negative', 'outside'], ['0', '1-6', 'unknown', 'H'], ['3', '', 'unknown'], ['3,4', '1-5', 'unknown']])
      ok(c(v, r, f) === want, 'classify ' + v + ' against ' + (r || 'no range') + (f ? ' flag ' + f : ''), c(v, r, f));
    ok(P.classify({value: '70', range: '', flag: 'HH'}).critical === true, 'critical flag kept without a range');
  });

  // ---- Parser: improvements in this pass ----
  await section('parser improvements', async () => {
    const c = (value, range, unit = '') => { const r = P.classify({value, range, unit, flag: ''}); return r.status + (r.direction ? ':' + r.direction : ''); };
    ok(c('3.2', '(20 - 80)', 'mg/L') === 'outside:low', '[new] bracketed range (20 - 80) is compared', c('3.2', '(20 - 80)', 'mg/L'));
    ok(c('45', '[20 - 80]', 'mg/L') === 'inside', '[new] bracketed range [20 - 80] is compared', c('45', '[20 - 80]', 'mg/L'));
    ok(c('45', '(20 - 80) or see note') === 'unknown', '[new] bracket with extra wording stays unclassified', c('45', '(20 - 80) or see note'));
    ok(c('45', '(M 1-5 F 1-4)') === 'unknown', '[new] bracketed conditional range stays unclassified', c('45', '(M 1-5 F 1-4)'));
    const tight = P.parse('Test Name  Result  Bio. Ref. Interval Trends (For last three tests)\nMarker C  7.0  U/L  6.5').rows;
    ok(!tight.some(r => r.value === '6.5'), '[new] merged headings: earlier reading is not taken as the reading', JSON.stringify(tight));
    const bare = P.parse('Marker C 7.0 U/L  6.5').rows;
    ok(!bare.some(r => r.value === '6.5'), '[new] no table: trailing earlier reading is not taken as the reading', JSON.stringify(bare));
    const year = P.parse('Annual Screening 2024').rows;
    ok(!year.length || !!year[0].check, '[new] heading with a bare year is flagged or set aside', JSON.stringify(year));
    const unit = P.parse('Drax 12 zorps 0 - 15').rows;
    ok(!unit.length || !!unit[0].check, '[new] number inside the name is flagged or set aside', JSON.stringify(unit));
    ok(!P.parse('Zorbium  14.1  g/dL  12.0 - 16.0').rows[0].check, '[new] ordinary row carries no warning');
    ok(!P.parse('25 OH Marker D 22.4 ng/mL 20 - 100').rows[0].check, '[new] leading number in a name carries no warning');
  });

  // ---- Parser corpus: varied fictional layouts ----
  await section('corpus', async () => {
    for (const c of globalThis.__corpus || []) {
      const out = P.parse(c.text), got = out.rows.map(r => [r.name, r.value, r.unit, r.range, r.flag]);
      if (c.rows) ok(same(got, c.rows), 'corpus: ' + c.name, JSON.stringify(got));
      else ok(c.check(out.rows, out.ignored), 'corpus: ' + c.name, 'wanted ' + c.why + '; got ' + JSON.stringify(out.rows.map(r => [r.name, r.value, r.unit, r.range, r.flag, r.check ? 'warning' : 'no warning'])));
    }
  });

  // ---- Launch and sample ----
  await section('launch and sample', async () => {
    ok(!!$('#drop') && !AtlasReader.hasCase(), 'opens on an empty case');
    ok(document.documentElement.scrollWidth <= innerWidth + 2, 'no sideways page scroll at launch');
    act('sample');
    const r = AtlasReader.prior(), n = s => r.filter(x => x.status === s).length;
    ok(r.length === 9 && n('inside') === 6 && n('outside') === 2 && n('unknown') === 1, 'sample: 9 results, 6 inside, 2 outside, 1 unclassified', r.length + '/' + n('inside') + '/' + n('outside') + '/' + n('unknown'));
    click('[data-tab="results"]');
    ok($$('.tr').length === 9, 'results table lists the sample');
    ok(document.documentElement.scrollWidth <= innerWidth + 2, 'no sideways page scroll on results');
    click('.tr'); ok(!!$('.valuebox'), 'result detail opens'); act('close');
    await reset();
    ok(!AtlasReader.hasCase() && !$('.tr'), 'sample cleared');
  });

  // ---- Positional PDFs through the review fields ----
  await section('trends pdf', async () => {
    await drop('trends.pdf');
    ok(same(cell('name'), ['Marker A (17-XY)', 'Marker B5', 'Marker C', 'Marker D', 'Marker E (25-XY)']), 'trends pdf: names, no dated headings', cell('name').join('|'));
    ok(same(cell('value'), ['3.2', '110.0', '7.0', '4.0', '3.2']) && same(cell('unit'), ['mg/L', 'mg/L', 'U/L', 'U/L', 'mg/L']), 'trends pdf: readings and units', cell('value').join('|') + ' / ' + cell('unit').join('|'));
    ok(same(cell('range'), ['20 - 80', '90 - 500', '', '', '20 - 80']), 'trends pdf: same-line ranges kept, uncertain ones empty', cell('range').join('|'));
    ok($('[data-draft="approve"]').disabled, 'trends pdf: cannot continue before confirming');
    ok(/no range/i.test(hints()[2]) && /no range/i.test(hints()[3]), '[new] rows without a range say so in plain words', hints().join(' || '));
    const summary = $('#reviewSummary')?.textContent || '';
    ok(/5 results/.test(summary) && /2 .*no (usable )?range/i.test(summary), '[new] review shows a summary of what needs attention', summary);
    ok($('#modal').scrollWidth <= $('#modal').clientWidth + 2, 'review dialog has no sideways scroll');
    approve(); await wait(150);
    ok(same(AtlasReader.prior().map(r => r.status + r.direction), ['outsidelow', 'inside', 'unknown', 'unknown', 'outsidelow']), 'trends pdf: totals with two unclassified rows', AtlasReader.prior().map(r => r.status + r.direction).join('|'));
    await reset();
  });
  await section('layout pdf', async () => {
    await drop('layout.pdf');
    ok(same(cell('name'), ['Zorbium', 'Quillate count', 'Vexin', 'Plim']), 'layout pdf: dated headings and sex labels excluded', cell('name').join('|'));
    ok(same(cell('range'), ['12.0 - 16.0', '150 - 450', '', '1.0 - 5.5']), 'layout pdf: ranges', cell('range').join('|'));
    ok($('.original').textContent.includes('Female : 3.5 - 5.5'), 'layout pdf: set-aside lines stay visible');
    approve(); await wait(150);
    ok(same(AtlasReader.prior().map(r => r.status), ['inside', 'outside', 'unknown', 'outside']), 'layout pdf: totals', AtlasReader.prior().map(r => r.status).join('|'));
    await reset();
  });
  await section('qualifier pdf', async () => {
    await drop('qualifier.pdf');
    ok(same(cell('range'), ['20 - 80', '90 - 500', '', '1 - 6', '20 - 80']), 'qualifier pdf: ranges stay with their own rows', cell('range').join('|'));
    ok(same(cell('value'), ['3.2', '110.0', '7.0', '4.0', '3.2']), 'qualifier pdf: readings', cell('value').join('|'));
    act('close'); await wait(80);
    ok(!AtlasReader.hasCase(), 'closing a review adds nothing');
  });
  await section('brackets pdf', async () => {
    await drop('brackets.pdf');
    ok(same(cell('range'), ['(20 - 80)', '[20 - 80]']), 'brackets pdf: printed wording kept', cell('range').join('|'));
    approve(); await wait(150);
    ok(same(AtlasReader.prior().map(r => r.status + r.direction), ['outsidelow', 'inside']), '[new] brackets pdf: bracketed ranges are compared', AtlasReader.prior().map(r => r.status + r.direction).join('|'));
    await reset();
  });
  await section('multipage pdf and audit trail', async () => {
    const onPage = n => until(() => $('#dialogTitle')?.textContent.includes(n + ' of 3') && $('#confirm'), 'page ' + n);
    await drop('multipage.pdf');
    ok($('#dialogTitle').textContent.includes('1 of 3'), 'multipage: review starts at page 1 of 3', $('#dialogTitle').textContent);
    ok(same(cell('name'), ['Marker A (17-XY)', 'Marker D', 'Marker L']) && same(cell('range'), ['20 - 80', '< 200', 'Up to 40']), 'multipage page 1: rows and ranges as printed', cell('name').join('|') + ' / ' + cell('range').join('|'));
    ok($$('.srcline').length === 3 && $$('.srcline')[0].textContent.includes('Marker A (17-XY)  3.2  mg/L  20 - 80'), '[new] review shows the source line under each row', $$('.srcline').map(e => e.textContent).join(' || '));
    type($$('.editrow')[1].querySelector('[data-field="name"]'), 'Marker D total');
    approve(); await onPage(2);
    ok(same(cell('name'), ['Marker B5', 'Marker E (25-XY)', 'Marker W', 'Urine tint']) && same(cell('value'), ['110.0', '3.2', '6.0', 'Pale yellow']) && same(cell('range'), ['90 - 500', '20 - 80', '', '']),
      'multipage page 2: rows without headings on the page', cell('name').join('|') + ' / ' + cell('value').join('|') + ' / ' + cell('range').join('|'));
    ok(/not used/i.test(hints()[1]) && /no unit or range/i.test(hints()[2]), '[new] page 2: unused later numbers and a bare reading are called out', hints().join(' || '));
    click('[data-draft="back"]'); await onPage(1);
    ok(cell('name')[1] === 'Marker D total', 'multipage: a correction survives going back a page', cell('name')[1]);
    ok($('[data-draft="approve"]').disabled, 'multipage: a revisited page needs confirming again');
    approve(); await onPage(2); approve(); await onPage(3);
    ok(same(cell('name'), ['Marker Y', 'Marker J', 'Marker R']) && same(cell('unit'), ['mmol/L', 'mg/L', '']) && same(cell('range'), ['3.5 - 5.0', '20 - 80', 'Negative']) && same(cell('flag'), ['Critical High', 'L', '']),
      'multipage page 3: flag printed before the unit lands in the flag field', cell('unit').join('|') + ' / ' + cell('range').join('|') + ' / ' + cell('flag').join('|'));
    click('[data-draft="add"]');
    type($$('.editrow')[3].querySelector('[data-field="name"]'), 'Marker hand');
    type($$('.editrow')[3].querySelector('[data-field="value"]'), '5');
    ok(/by hand/i.test($$('.srcline')[3].textContent), '[new] a row added by hand says it has no source line', $$('.srcline')[3]?.textContent);
    approve(); await wait(200);
    const r = AtlasReader.prior();
    ok(r.length === 11 && same(r.map(x => x.page), [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]), 'multipage: 11 results with page numbers 1 to 3', r.map(x => x.page).join(','));
    ok(same(r.map(x => x.status + x.direction), ['outsidelow', 'inside', 'unknown', 'inside', 'outsidelow', 'unknown', 'unknown', 'outsidehigh', 'outsidelow', 'inside', 'unknown']), 'multipage: comparisons, with worded and missing ranges unclassified', r.map(x => x.status + x.direction).join('|'));
    ok(r[7].critical && !!$('.urgent'), 'multipage: the printed critical flag is shown first');
    ok(r.slice(0, 10).every(x => x.source) && r[10].source === '' && r[4].source === 'Marker E (25-XY)  3.2  mg/L  20 - 80  3.0  2.9', '[new] each result keeps the line it was read from', JSON.stringify(r.map(x => x.source)));
    ok(same(r[1].changed, ['Test / specimen']) && r[0].changed.length === 0, '[new] fields changed in review are recorded', JSON.stringify(r.map(x => x.changed)));
    click('[data-tab="results"]');
    ok($$('.tr')[3].lastElementChild.textContent === '2' && $$('.tr')[9].lastElementChild.textContent === '3', 'multipage: results table shows each page number');
    click($$('.tr')[1]);
    const audit = $('.audit')?.textContent || '';
    ok(audit.includes('Marker D  150  mg/dL  < 200') && audit.includes('p. 1') && /Changed during review: Test \/ specimen/.test(audit), '[new] result detail shows the source line, page and what was changed', audit);
    act('close');
    click($$('.tr')[4]);
    ok(($('.audit')?.textContent || '').includes('3.0  2.9') && /as read/.test($('.audit').textContent), '[new] unused numbers stay visible in the source line', $('.audit')?.textContent);
    act('close');
    click($$('.tr')[10]);
    ok(/by hand/i.test($('.audit')?.textContent || ''), '[new] a hand-entered result says so in its detail', $('.audit')?.textContent);
    act('close');
    await reset();
    let stored = 0; try { stored = localStorage.length + sessionStorage.length; } catch { stored = 0; }
    ok(AtlasReader.prior().length === 0 && stored === 0 && !document.body.textContent.includes('Marker D total'), '[new] clearing the case removes results and source lines; nothing in browser storage', 'stored=' + stored);
  });
  await section('image without text', async () => {
    await drop('scan.png');
    ok(!!$('.preview img') && $$('.editrow').length === 1 && !cell('name')[0], 'image: preview and one empty row, nothing inferred');
    click('#confirm');
    ok($('[data-draft="approve"]').disabled, 'image: empty row blocks confirmation');
    act('close'); await wait(80);
  });

  // ---- Uncertainty hints, markup safety, keyboard and focus ----
  await section('pasted text review', async () => {
    await paste('Annual Screening 2024\nZorbium  14.1  g/dL  12.0 - 16.0\nDrax 12 zorps 0 - 15');
    const h = hints();
    const yearRow = cell('name').indexOf('Annual Screening');
    ok(yearRow < 0 || /heading|year/i.test(h[yearRow]), '[new] possible heading is called out on its row', h.join(' || '));
    const odd = cell('name').findIndex(n => n.startsWith('Drax'));
    ok(odd < 0 || /check/i.test(h[odd]) && $$('.linehint')[odd].classList.contains('warning'), '[new] doubtful split is called out on its row', h.join(' || '));
    if (yearRow >= 0) {
      type($$('.editrow')[yearRow].querySelector('[data-field="value"]'), '7');
      ok(!/heading|year/i.test(hints()[yearRow]), '[new] warning clears once the reviewer edits that row', hints()[yearRow]);
    }
    ok(document.activeElement && $('#modal').contains(document.activeElement) && document.activeElement !== document.body, '[new] focus is inside the dialog after it changes', document.activeElement?.tagName + '#' + document.activeElement?.id);
    const before = $$('.editrow').length;
    click($$('[data-draft="remove"]')[0]);
    ok($$('.editrow').length === before - 1, 'remove deletes one row');
    ok($('#modal').contains(document.activeElement) && /^(BUTTON|INPUT)$/.test(document.activeElement.tagName), '[new] focus stays on a control after removing a row', document.activeElement?.tagName + '#' + document.activeElement?.id);
    const cancel = new Event('cancel', {cancelable: true});
    $('#modal').dispatchEvent(cancel);
    ok(cancel.defaultPrevented && $('#modal').open && /escape/i.test($('#interlock').textContent), '[new] first Escape in a review asks before discarding', 'prevented=' + cancel.defaultPrevented + ' text=' + $('#interlock').textContent);
    type($$('.editrow')[0].querySelector('[data-field="name"]'), '<img src=x onerror=1>');
    type($$('.editrow')[0].querySelector('[data-field="value"]'), 'Trace');
    while ($$('.editrow').length > 1) click($$('[data-draft="remove"]')[1]);
    approve(); await wait(150);
    ok(AtlasReader.prior().length === 1 && !$('#panel img') && $('#panel').textContent.includes('<img'), 'markup in a test name is shown as text');
    await reset();
  });
  await section('dialog focus', async () => {
    act('case'); await wait(60);
    click('#modal [data-act="clear"]'); await wait(60);
    ok($('#modal').contains(document.activeElement) && document.activeElement !== document.body, '[new] focus moves into a dialog that replaces another', document.activeElement?.tagName + '#' + document.activeElement?.id);
    act('close'); await wait(60);
  });

  // ---- Accessibility audits ----
  await section('names and roles', async () => {
    const unnamed = el => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent.trim() || el.title);
    const screens = [() => {}, () => act('sample'), () => click('[data-tab="results"]'), () => click('[data-tab="doctor"]'), () => act('settings'), () => { act('close'); act('case'); }, () => act('close')];
    let bad = [];
    for (const go of screens) {
      go(); await wait(80);
      bad.push(...$$('button').filter(b => b.offsetParent && unnamed(b)).map(b => b.outerHTML.slice(0, 70)));
      bad.push(...$$('input:not([type=hidden]),select,textarea').filter(i => i.offsetParent && !(i.labels?.length || i.getAttribute('aria-label'))).map(i => i.outerHTML.slice(0, 70)));
    }
    ok(!bad.length, 'every visible button and field has a name', [...new Set(bad)].slice(0, 4).join(' | '));
    const canvas = $('#anatomy');
    ok(!!canvas.getAttribute('role') && !!canvas.getAttribute('aria-label'), '[new] anatomy canvas exposes a role with its label', 'role=' + canvas.getAttribute('role'));
    ok($('html').lang === 'en' && !!document.title, 'page has a language and title');
    await reset();
  });
  await section('contrast', async () => {
    const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const rgba = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]));
    const background = el => {
      const layers = []; let gradient = false;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') gradient = true;
        const c = rgba(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] === 1) break; }
      }
      let base = [5, 16, 30];
      for (const c of layers.reverse()) base = over(c, base);
      return {base, gradient};
    };
    const low = new Map();
    const scan = label => {
      for (const el of $$('body *')) {
        if (!el.offsetParent || el.closest('[hidden],svg,#labels,#dust,canvas') || el.disabled || el.closest('button:disabled')) continue;
        if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const cs = getComputedStyle(el), fg = rgba(cs.color); if (!fg || +cs.opacity < 1) continue;
        const {base, gradient} = background(el); if (gradient) continue;
        const a = lum(over(fg, base)), b = lum(base), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
        if (ratio < need) { const key = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' ' + cs.color; if (!low.has(key) || low.get(key).ratio > ratio) low.set(key, {ratio, label, size}); }
      }
    };
    scan('welcome');
    act('sample'); await wait(80); scan('overview');
    click('[data-tab="results"]'); await wait(80); scan('results');
    click('.tr'); await wait(80); scan('detail'); act('close');
    click('[data-tab="doctor"]'); await wait(80); scan('notes');
    act('privacy'); await wait(80); scan('privacy'); act('close');
    await reset();
    await paste('Zorbium  14.1  g/dL  12.0 - 16.0\nVexin  5.2  mmol/L'); scan('review'); act('close'); await wait(80);
    const list = [...low.entries()].sort((a, b) => a[1].ratio - b[1].ratio);
    for (const [key, v] of list.slice(0, 12)) notes.push('contrast ' + v.ratio.toFixed(2) + ' (' + v.size + 'px, ' + v.label + '): ' + key);
    ok(!list.length, 'text on flat backgrounds meets 4.5:1 (3:1 for large text)', list.length + ' styles below the threshold; lowest ' + (list[0] ? list[0][1].ratio.toFixed(2) : ''));
  });

  await section('network', async () => {
    ok(!performance.getEntriesByType('resource').some(r => /^https?:/.test(r.name)), 'no remote resources were loaded during these checks');
  });
  if ($('#modal').open) $('#modal').close();
  return JSON.stringify({results, notes});
})()
