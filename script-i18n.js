(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var I = JSON.parse($('i18n').textContent);
  var C = 2 * Math.PI * 80, KEY = 'calories-calculator-v1', calculated = false;
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function units() { return document.querySelector('input[name=units]:checked').value; }
  function sex() { return document.querySelector('input[name=sex]:checked').value; }
  function syncUnits() {
    var imp = units() === 'imperial';
    $('h-metric').hidden = imp; $('h-imp').hidden = !imp; $('wt-unit').textContent = imp ? 'lb' : 'kg';
  }
  function read() {
    var age = parseFloat($('age').value), kg = parseFloat($('wt').value), cm;
    if (units() === 'imperial') { cm = (parseFloat($('ft').value) * 12 + (parseFloat($('inch').value) || 0)) * 2.54; kg = kg * 0.45359237; }
    else { cm = parseFloat($('cm').value); }
    return { age: age, cm: cm, kg: kg };
  }
  function validate(v) {
    if (!(v.age >= 15 && v.age <= 90)) return I.err_age;
    if (!(v.cm >= 120 && v.cm <= 230)) return I.err_height;
    if (!(v.kg >= 30 && v.kg <= 250)) return I.err_weight;
    return '';
  }
  function ring(el, start, len) { el.style.strokeDasharray = len + ' ' + (C - len); el.style.strokeDashoffset = -start; }
  function calc() {
    var v = read(), msg = validate(v); $('err').textContent = msg; if (msg) return;
    var bmr = 10 * v.kg + 6.25 * v.cm - 5 * v.age + (sex() === 'male' ? 5 : -161);
    var tdee = bmr * parseFloat($('act').value), goal = $('goal').value, floor = sex() === 'male' ? 1500 : 1200, target = tdee, note = '';
    if (goal === 'lose') target = tdee - 500;
    if (goal === 'gain') target = tdee + 400;
    if (target < floor) { target = floor; note = I.min_note.replace('{n}', floor.toLocaleString('en-US')); }
    target = Math.round(target / 10) * 10;
    var protein = Math.round(v.kg * (goal === 'lose' ? 1.8 : 1.6)), fat = Math.round(target * 0.25 / 9);
    var carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
    var pk = protein * 4, ck = carbs * 4, fk = fat * 9, sum = pk + ck + fk;
    ring($('rp'), 0, C * pk / sum); ring($('rc'), C * pk / sum, C * ck / sum); ring($('rf'), C * (pk + ck) / sum, C * fk / sum);
    var weekly = (target - tdee) * 7 / 7700;
    $('kcal').textContent = num(target); $('kcal-label').textContent = I.kcal_day;
    $('gp').textContent = protein + ' g'; $('gc').textContent = carbs + ' g'; $('gf').textContent = fat + ' g';
    $('bmr').textContent = num(bmr) + ' kcal'; $('tdee').textContent = num(tdee) + ' kcal';
    $('wk').textContent = Math.abs(weekly) < 0.05 ? I.none : (weekly < 0 ? I.lose_tpl : I.gain_tpl).replace('{n}', Math.abs(weekly).toFixed(2) + ' kg');
    $('note').textContent = note;
    var rows = '';
    [1.2, 1.375, 1.55, 1.725, 1.9].forEach(function (f, i) {
      var t = bmr * f; if (goal === 'lose') t -= 500; if (goal === 'gain') t += 400; if (t < floor) t = floor;
      rows += '<tr><td></td><td>' + num(Math.round(t / 10) * 10) + ' kcal</td></tr>';
    });
    $('lv-body').innerHTML = rows;
    Array.prototype.forEach.call($('lv-body').rows, function (r, i) { r.cells[0].textContent = I.levels[i]; });
    $('empty').hidden = true; $('out').hidden = false; $('facts').hidden = false; $('levels').hidden = false;
    calculated = true; save();
    if (window.gtag) window.gtag('event', 'calculator_used', { tool: 'calorie', lang: document.documentElement.lang });
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ u: units(), s: sex(), age: $('age').value, cm: $('cm').value, ft: $('ft').value, inch: $('inch').value, wt: $('wt').value, act: $('act').value, goal: $('goal').value })); } catch (e) {}
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
      document.querySelector('input[name=units][value=' + d.u + ']').checked = true;
      document.querySelector('input[name=sex][value=' + d.s + ']').checked = true;
      ['age', 'cm', 'ft', 'inch', 'wt', 'act', 'goal'].forEach(function (k) { $(k).value = d[k]; });
    } catch (e) {}
  }
  function reset() {
    $('calc').reset(); syncUnits();
    ['rp', 'rc', 'rf'].forEach(function (id) { ring($(id), 0, 0); });
    $('kcal').textContent = '\u2014'; $('kcal-label').textContent = I.kcal_day; $('err').textContent = ''; $('note').textContent = '';
    $('empty').hidden = false; $('out').hidden = true; $('facts').hidden = true; $('levels').hidden = true; calculated = false;
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
  $('calc').addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  $('calc').addEventListener('change', function (e) { if (e.target.name === 'units') syncUnits(); if (calculated && e.target.name !== 'units') calc(); });
  $('reset').addEventListener('click', reset);
  var y = $('yr'); if (y) y.textContent = new Date().getFullYear();
  load(); syncUnits();
})();
