(function (root) {
  'use strict';
  var KG = 0.45359237;
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function r1(n) { return (Math.round(n * 10) / 10).toString(); }
  var AF = [[1.2, 'Desk job, little exercise'], [1.375, 'Light activity'], [1.55, 'Moderate activity'], [1.725, 'Very active'], [1.9, 'Extra active']];

  var calc = {
    AF: AF,
    mifflin: function (kg, cm, age, sex) { return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161); },
    harris: function (kg, cm, age, sex) {
      return sex === 'male' ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age : 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age;
    },
    katch: function (kg, bf) { return 370 + 21.6 * kg * (1 - bf / 100); },
    bmi: function (kg, cm) { var m = cm / 100; return kg / (m * m); },
    floor: function (sex) { return sex === 'male' ? 1500 : 1200; },
    cut: function (t, d, sex) { return Math.max(t - d, calc.floor(sex)); },
    water: function (kg, exMin, climate) { return kg * 0.033 + exMin / 30 * 0.35 + climate; }
  };
  root.CC = calc;
  if (typeof module !== 'undefined') module.exports = calc;
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'cc-profile-v1';

  function init() {
    var form = $('calc'); if (!form) return;
    var tool = document.body.getAttribute('data-tool'), out = $('res'), errEl = $('err'), done = false, first = out.innerHTML;
    function val(id) { var e = $(id); return e ? parseFloat(e.value) : NaN; }
    function radio(n, d) { var r = document.querySelector('input[name=' + n + ']:checked'); return r ? r.value : d; }
    function imp() { return radio('units', 'metric') === 'imperial'; }
    function readH() { if (imp()) { return (val('ft') * 12 + (val('inch') || 0)) * 2.54; } return val('cm'); }
    function readW(id) { var w = val(id); return imp() ? w * KG : w; }
    function wd(kg) { return imp() ? num(kg / KG) + ' lb' : r1(kg) + ' kg'; }
    function big(n, l) { return '<p class="big"><strong>' + n + '</strong><span>' + l + '</span></p>'; }
    function li(a, b) { return '<li><span>' + a + '</span><b>' + b + '</b></li>'; }
    function ul(items) { return '<ul class="facts">' + items.join('') + '</ul>'; }
    function note(t) { return '<p class="note">' + t + '</p>'; }
    function table(rows) { return '<table class="lv"><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>'; }
    function t10(n) { return num(Math.round(n / 10) * 10); }

    function syncUnits() {
      var i = imp();
      if ($('h-metric')) { $('h-metric').hidden = i; $('h-imp').hidden = !i; }
      Array.prototype.forEach.call(document.querySelectorAll('.wu'), function (e) { e.textContent = i ? 'lb' : 'kg'; });
      if ($('bf-wrap')) $('bf-wrap').hidden = $('fm').value !== 'katch';
    }

    function body() {
      var age = val('age'), cm = readH(), kg = readW('wt');
      if (!(age >= 15 && age <= 90)) return { err: 'Enter an age between 15 and 90. For anyone younger, please ask a doctor.' };
      if (!(cm >= 120 && cm <= 230)) return { err: 'Check your height. It should be between about 120 and 230 cm (4 ft to 7 ft 6 in).' };
      if (!(kg >= 30 && kg <= 250)) return { err: 'Check your weight. It should be between about 30 and 250 kg (66 to 550 lb).' };
      var sx = radio('sex', 'female'), act = parseFloat($('act') ? $('act').value : 1.2);
      var bmr = calc.mifflin(kg, cm, age, sx);
      return { age: age, cm: cm, kg: kg, sex: sx, bmr: bmr, tdee: bmr * act, act: act };
    }

    var tools = {
      bmi: function () {
        var cm = readH(), kg = readW('wt');
        if (!(cm >= 100 && cm <= 230)) return { err: 'Check your height. It should be between about 100 and 230 cm (3 ft 3 in to 7 ft 6 in).' };
        if (!(kg >= 25 && kg <= 300)) return { err: 'Check your weight. It should be between about 25 and 300 kg (55 to 660 lb).' };
        var b = calc.bmi(kg, cm), m = cm / 100, lo = 18.5 * m * m, hi = 24.9 * m * m;
        var cat = b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : 'Obesity';
        var pos = Math.max(0, Math.min(1, (b - 15) / 25)) * 100;
        var diff = b > 24.9 ? 'To reach a BMI of 24.9 you would need to lose about ' + wd(kg - hi) + '.' : b < 18.5 ? 'To reach a BMI of 18.5 you would need to gain about ' + wd(lo - kg) + '.' : 'Your weight sits inside the healthy range for your height.';
        return { html: big(r1(b), 'BMI: ' + cat) +
          '<div class="gwrap"><div class="gauge"><span class="g1"></span><span class="g2"></span><span class="g3"></span><span class="g4"></span></div><i style="left:' + pos + '%"></i></div>' +
          ul([li('Healthy range for your height', wd(lo) + ' to ' + wd(hi)), li('Underweight', 'below 18.5'), li('Healthy weight', '18.5 to 24.9'), li('Overweight', '25 to 29.9'), li('Obesity', '30 and above')]) +
          note(diff + ' Some Asian health guidelines treat a BMI of 23 or more as increased risk. BMI does not measure body fat directly.') };
      },
      tdee: function () {
        var b = body(); if (b.err) return b;
        var rows = AF.map(function (a) { return [a[1], num(b.bmr * a[0]) + ' kcal']; });
        return { html: big(num(b.tdee), 'kcal a day to maintain your weight') +
          ul([li('BMR (at rest)', num(b.bmr) + ' kcal'), li('Mild loss, about 0.25 kg / 0.5 lb a week', t10(calc.cut(b.tdee, 250, b.sex)) + ' kcal'), li('Steady loss, about 0.5 kg / 1 lb a week', t10(calc.cut(b.tdee, 500, b.sex)) + ' kcal'), li('Gain, about 0.4 kg / 1 lb a week', t10(b.tdee + 400) + ' kcal')]) +
          '<p class="lv-title">Your TDEE at each activity level</p>' + table(rows) +
          note('Targets are never set below ' + calc.floor(b.sex).toLocaleString() + ' kcal for your sex. This is an estimate, so adjust after two to three weeks.') };
      },
      bmr: function () {
        var cm = readH(), kg = readW('wt'), age = val('age'), sx = radio('sex', 'female'), f = $('fm').value;
        if (!(age >= 15 && age <= 90)) return { err: 'Enter an age between 15 and 90.' };
        if (!(cm >= 120 && cm <= 230)) return { err: 'Check your height. It should be between about 120 and 230 cm (4 ft to 7 ft 6 in).' };
        if (!(kg >= 30 && kg <= 250)) return { err: 'Check your weight. It should be between about 30 and 250 kg (66 to 550 lb).' };
        var bf = val('bf'), all = { mifflin: calc.mifflin(kg, cm, age, sx), harris: calc.harris(kg, cm, age, sx) };
        if (bf >= 3 && bf <= 60) all.katch = calc.katch(kg, bf);
        if (f === 'katch' && !all.katch) return { err: 'Enter your body fat percentage (between 3 and 60) to use the Katch-McArdle formula.' };
        var names = { mifflin: 'Mifflin-St Jeor', harris: 'Revised Harris-Benedict', katch: 'Katch-McArdle' }, v = all[f];
        var rows = Object.keys(all).map(function (k) { return [names[k], num(all[k]) + ' kcal']; });
        return { html: big(num(v), 'kcal a day at complete rest') +
          ul([li('Formula used', names[f]), li('In kilojoules', num(v * 4.184) + ' kJ'), li('Per hour', num(v / 24) + ' kcal')]) +
          '<p class="lv-title">All formulas compared</p>' + table(rows) +
          note('BMR is what your body burns lying still. To plan your meals use the <a href="tdee-calculator.html">TDEE calculator</a>, which adds your activity.') };
      },
      protein: function () {
        var kg = readW('wt'); if (!(kg >= 30 && kg <= 250)) return { err: 'Check your weight. It should be between about 30 and 250 kg (66 to 550 lb).' };
        var r = $('pg').value.split(','), lo = kg * r[0], hi = kg * r[1], mid = (lo + hi) / 2;
        return { html: big(num(lo) + ' to ' + num(hi) + ' g', 'protein a day') +
          ul([li('Per kilo of body weight', r[0] + ' to ' + r[1] + ' g'), li('Across 3 meals', num(mid / 3) + ' g each'), li('Across 4 meals', num(mid / 4) + ' g each')]) +
          '<p class="lv-title">About 25 g of protein looks like</p>' + table([['Whole eggs', '4'], ['Cooked chicken breast', '80 g'], ['Paneer', '140 g'], ['Cooked thick dal', '2 katori (300 g)'], ['Plain Greek yogurt', '250 g']]) +
          note('If you have kidney disease or another medical condition, ask your doctor before raising protein.') };
      },
      water: function () {
        var kg = readW('wt'), ex = val('ex') || 0, cl = parseFloat($('clim').value);
        if (!(kg >= 30 && kg <= 250)) return { err: 'Check your weight. It should be between about 30 and 250 kg (66 to 550 lb).' };
        if (!(ex >= 0 && ex <= 300)) return { err: 'Enter exercise minutes between 0 and 300.' };
        var L = calc.water(kg, ex, cl);
        return { html: big(r1(L) + ' L', 'total fluids a day, about ' + Math.round(L / 0.25) + ' glasses') +
          ul([li('Sensible range', r1(L * 0.9) + ' to ' + r1(L * 1.1) + ' L'), li('Exactly in fluid ounces', num(L * 33.814) + ' fl oz'), li('From drinks (food gives about 20%)', r1(L * 0.8) + ' L')]) +
          note('Tea, coffee, milk, soup and water-rich fruit all count. Pale yellow urine is a simple sign you are drinking enough. If you have kidney, heart or liver disease, follow your doctor\'s fluid advice.') };
      },
      deficit: function () {
        var b = body(); if (b.err) return b;
        var gw = readW('gw'), pace = parseFloat($('pace').value);
        if (!(gw >= 30 && gw < b.kg)) return { err: 'Your goal weight must be lower than your current weight.' };
        var want = pace * 7700 / 7, target = b.tdee - want, capped = false;
        if (target < calc.floor(b.sex)) { target = calc.floor(b.sex); capped = true; }
        var def = b.tdee - target, rate = def * 7 / 7700;
        if (def < 50) return { err: 'At this activity level your maintenance calories are already close to the safe minimum, so there is little room for a deficit. Try a higher activity level or speak to a dietitian.' };
        var weeks = Math.ceil((b.kg - gw) / rate), when = new Date(Date.now() + weeks * 7 * 864e5).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        var notes = [];
        if (capped) notes.push('Your pace was reduced because the target would fall below ' + calc.floor(b.sex).toLocaleString() + ' kcal.');
        if (want / b.tdee > 0.25) notes.push('A deficit this large is hard to keep up and risks muscle loss. A gentler pace usually works better.');
        if (calc.bmi(gw, b.cm) < 18.5) notes.push('Your goal weight would put your BMI below 18.5, which is underweight. Please check it with a doctor.');
        return { html: big(t10(target), 'kcal a day to reach ' + wd(gw)) +
          ul([li('Maintenance calories', num(b.tdee) + ' kcal'), li('Daily deficit', num(def) + ' kcal'), li('Expected loss', r1(imp() ? rate / KG : rate) + (imp() ? ' lb' : ' kg') + ' a week'), li('Time to goal', weeks + ' weeks (about ' + r1(weeks / 4.345) + ' months)'), li('Estimated date', when)]) +
          note(notes.join(' ') + ' Real progress is rarely a straight line, so treat the date as a guide.') };
      }
    };

    function run() {
      var r = tools[tool]();
      errEl.textContent = r.err || '';
      if (r.err) return;
      out.innerHTML = r.html; done = true; save();
      if (window.gtag) window.gtag('event', 'calculator_used', { tool: tool });
    }

    var ids = ['age', 'cm', 'ft', 'inch', 'wt', 'act', 'gw', 'pace', 'ex', 'clim', 'pg', 'fm', 'bf'];
    function save() {
      try {
        var d = { u: radio('units', 'metric'), s: radio('sex', 'female') };
        ids.forEach(function (k) { if ($(k)) d[k] = $(k).value; });
        localStorage.setItem(KEY, JSON.stringify(d));
      } catch (e) {}
    }
    function load() {
      try {
        var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
        var u = document.querySelector('input[name=units][value=' + d.u + ']'); if (u) u.checked = true;
        var s = document.querySelector('input[name=sex][value=' + d.s + ']'); if (s) s.checked = true;
        ids.forEach(function (k) { if ($(k) && d[k] !== undefined && d[k] !== '') $(k).value = d[k]; });
      } catch (e) {}
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    form.addEventListener('change', function (e) {
      if (e.target.name === 'units' || e.target.id === 'fm') syncUnits();
      if (done) run();
    });
    $('reset').addEventListener('click', function () {
      form.reset(); syncUnits(); out.innerHTML = first; errEl.textContent = ''; done = false;
      try { localStorage.removeItem(KEY); } catch (e) {}
    });
    var y = $('yr'); if (y) y.textContent = new Date().getFullYear();
    load();
    try { if (!localStorage.getItem(KEY) && /^en-US/i.test(navigator.language || '')) { var ui = $('u-imp'); if (ui) ui.checked = true; } } catch (e) {}
    syncUnits();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
