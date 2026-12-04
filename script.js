(function () {
  var $ = function (id) { return document.getElementById(id); };
  var C = 2 * Math.PI * 80; // ring circumference
  var KEY = 'calories-calculator-v1';
  var calculated = false;

  function units() { return document.querySelector('input[name=units]:checked').value; }
  function sex() { return document.querySelector('input[name=sex]:checked').value; }

  function syncUnits() {
    var imp = units() === 'imperial';
    $('h-metric').hidden = imp;
    $('h-imp').hidden = !imp;
    $('wt-unit').textContent = imp ? 'lb' : 'kg';
    $('wt').placeholder = imp ? '141' : '64';
  }

  function read() {
    var imp = units() === 'imperial';
    var age = parseFloat($('age').value), wt = parseFloat($('wt').value), cm;
    if (imp) {
      var ft = parseFloat($('ft').value), inch = parseFloat($('inch').value) || 0;
      cm = (ft * 12 + inch) * 2.54; wt = wt * 0.45359237;
    } else { cm = parseFloat($('cm').value); }
    return { age: age, cm: cm, kg: wt };
  }

  function validate(v) {
    if (!(v.age >= 15 && v.age <= 90)) return 'Enter an age between 15 and 90. For anyone younger, please ask a doctor.';
    if (!(v.cm >= 120 && v.cm <= 230)) return 'Check your height. It should be between about 120 and 230 cm (4 ft to 7 ft 6 in).';
    if (!(v.kg >= 30 && v.kg <= 250)) return 'Check your weight. It should be between about 30 and 250 kg (66 to 550 lb).';
    return '';
  }

  function ring(el, start, len) {
    el.style.strokeDasharray = len + ' ' + (C - len);
    el.style.strokeDashoffset = -start;
  }

  function calc() {
    var v = read(), msg = validate(v);
    $('err').textContent = msg;
    if (msg) return;
    var bmr = 10 * v.kg + 6.25 * v.cm - 5 * v.age + (sex() === 'male' ? 5 : -161);
    var tdee = bmr * parseFloat($('act').value);
    var goal = $('goal').value, floor = sex() === 'male' ? 1500 : 1200, target = tdee, note = '';
    if (goal === 'lose') target = tdee - 500;
    if (goal === 'gain') target = tdee + 400;
    if (target < floor) { target = floor; note = 'Your target was raised to the safe minimum of ' + floor.toLocaleString() + ' kcal. Please speak to a doctor before eating less than this.'; }
    target = Math.round(target / 10) * 10;

    var protein = Math.round(v.kg * (goal === 'lose' ? 1.8 : 1.6));
    var fat = Math.round(target * 0.25 / 9);
    var carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
    var pk = protein * 4, ck = carbs * 4, fk = fat * 9, sum = pk + ck + fk;

    ring($('rp'), 0, C * pk / sum);
    ring($('rc'), C * pk / sum, C * ck / sum);
    ring($('rf'), C * (pk + ck) / sum, C * fk / sum);

    var weekly = (target - tdee) * 7 / 7700;
    $('kcal').textContent = target.toLocaleString();
    $('gp').textContent = protein + ' g';
    $('gc').textContent = carbs + ' g';
    $('gf').textContent = fat + ' g';
    $('bmr').textContent = Math.round(bmr).toLocaleString() + ' kcal';
    $('tdee').textContent = Math.round(tdee).toLocaleString() + ' kcal';
    $('wk').textContent = Math.abs(weekly) < 0.05 ? 'About none' : (weekly < 0 ? 'Lose ' : 'Gain ') + Math.abs(weekly).toFixed(2) + ' kg / week';
    $('note').textContent = note;
    $('empty').hidden = true; $('out').hidden = false; $('facts').hidden = false;
    var lvl = [[1.2, 'Desk job, little exercise'], [1.375, 'Light activity'], [1.55, 'Moderate activity'], [1.725, 'Very active'], [1.9, 'Extra active']], rows = '';
    lvl.forEach(function (x) {
      var t = bmr * x[0]; if (goal === 'lose') t -= 500; if (goal === 'gain') t += 400; if (t < floor) t = floor;
      rows += '<tr><td>' + x[1] + '</td><td>' + (Math.round(t / 10) * 10).toLocaleString() + ' kcal</td></tr>';
    });
    $('lv-body').innerHTML = rows; $('levels').hidden = false;
    calculated = true;
    save();
    if (window.gtag) window.gtag('event', 'calculator_used', { tool: 'calorie' });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        u: units(), s: sex(), age: $('age').value, cm: $('cm').value, ft: $('ft').value,
        inch: $('inch').value, wt: $('wt').value, act: $('act').value, goal: $('goal').value
      }));
    } catch (e) {}
  }

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!d) return;
      document.querySelector('input[name=units][value=' + d.u + ']').checked = true;
      document.querySelector('input[name=sex][value=' + d.s + ']').checked = true;
      ['age', 'cm', 'ft', 'inch', 'wt', 'act', 'goal'].forEach(function (k) { $(k).value = d[k]; });
    } catch (e) {}
  }

  function reset() {
    $('calc').reset(); syncUnits();
    ['rp', 'rc', 'rf'].forEach(function (id) { ring($(id), 0, 0); });
    $('kcal').textContent = '\u2014'; $('err').textContent = ''; $('note').textContent = '';
    $('empty').hidden = false; $('out').hidden = true; $('facts').hidden = true; $('levels').hidden = true;
    calculated = false;
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  $('calc').addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  $('calc').addEventListener('change', function (e) {
    if (e.target.name === 'units') syncUnits();
    if (calculated && e.target.name !== 'units') calc();
  });
  $('reset').addEventListener('click', reset);
  $('yr').textContent = new Date().getFullYear();
  load();
  try { if (!localStorage.getItem(KEY) && /^en-US/i.test(navigator.language || '')) { $('u-imp').checked = true; } } catch (e) {}
  syncUnits();
})();
