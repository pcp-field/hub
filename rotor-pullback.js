(function () {
  'use strict';
  function mount() {
    const data = window.ROTOR_PULLBACK_DATA;
    const depth = document.getElementById('s-psd');
    const so = document.getElementById('s-so');
    const card = depth && depth.closest('.sxo-card');
    if (!data || !depth || !so || !card || document.getElementById('rotor-pullback')) return;
    const box = document.createElement('div');
    box.id = 'rotor-pullback';
    box.innerHTML = '<h3>Rotor Pull-Back</h3><p>Uses PSD (m) above. Select the pump model and rod size.</p><div class="rp-grid"><div class="rp-maker"><span>Manufacturer</span><div class="rp-maker-buttons" role="group" aria-label="Manufacturer"><button type="button" data-brand="lfkin" aria-pressed="false">LFKIN</button><button type="button" data-brand="slb" aria-pressed="false">SLB</button></div><select id="rp-brand" hidden aria-hidden="true" tabindex="-1"><option value="">Select manufacturer</option><option value="lfkin">LFKIN</option><option value="slb">SLB</option></select></div><label>Pump model<select id="rp-model"><option value="">Select model</option></select></label><label id="rp-size-label" hidden>Rod size<select id="rp-size"><option value="">Select size</option><option value="1 in">1 in</option><option value="1-1/8 in">1-1/8 in</option></select></label><label id="rp-rod-label" hidden>Rod size for selected type<select id="rp-rod"><option value="">Select rod</option><option value="34">Sucker Rod [3/4 in]</option><option value="78">Sucker Rod [7/8 in]</option><option value="1">Sucker Rod [1 in]</option><option value="1.14">Sucker Rod [1-1/4 in]</option><option value="1.18">Sucker Rod [1-1/8 in]</option><option value="0.78">Co_Rod [7/8 in]</option><option value="0.1">Co_Rod [1 in]</option><option value="0.118">Co_Rod [1-1/8 in]</option></select></label></div><p id="rp-result" aria-live="polite">Select a manufacturer and model.</p><button id="rp-apply" type="button" disabled>Use SpaceOut &amp; StringWeight</button><p class="rp-note">The button fills S/O and S/W Chg; both remain editable. Rod type follows the mode above. Check rod size against Well setup.</p>';
    card.appendChild(box);
    const style = document.createElement('style');
    style.textContent = `#rotor-pullback{margin-top:18px;padding-top:16px;border-top:1px solid var(--border);color:var(--text)}
#rotor-pullback h3{font-size:15px;margin:0 0 6px;color:var(--text)}
#rotor-pullback p{font-size:13px;line-height:1.5;margin:0 0 14px;color:var(--text2)}
#rotor-pullback .rp-grid{display:grid;grid-template-columns:1fr;gap:9px}
#rotor-pullback label{display:flex;flex-direction:column;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:.055em;text-transform:uppercase;line-height:1.35;color:var(--text2)}
#rotor-pullback label[hidden]{display:none}
#rotor-pullback select{box-sizing:border-box;width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--border);border-radius:13px;background:var(--bg3);color:var(--text);font-size:16px;letter-spacing:normal;text-transform:none}
#rotor-pullback select:focus{border-color:var(--accent2);outline:0;box-shadow:0 0 0 3px rgba(88,166,255,.10)}
#rotor-pullback #rp-result{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0;padding:12px;border:1px solid var(--border);border-radius:14px;background:var(--bg3);color:var(--text);font-size:13px}
#rotor-pullback #rp-result .rp-metric{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:5px}
#rotor-pullback #rp-result small{font-size:10.5px;font-weight:700;letter-spacing:.055em;text-transform:uppercase;color:var(--text2)}
#rotor-pullback #rp-result strong{font-size:19px;line-height:1.2;color:var(--text)}
#rotor-pullback #rp-result .rp-applied{flex-basis:100%;font-size:11px;color:var(--text2)}
#rotor-pullback button{min-height:48px;padding:10px 16px;border:1px solid var(--accent2);border-radius:12px;background:var(--accent2);color:#fff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer}
#rotor-pullback button:focus-visible{outline:2px solid var(--accent2);outline-offset:2px}
#rotor-pullback button:disabled{opacity:.45;cursor:not-allowed}
#rotor-pullback .rp-note{margin:10px 0 0;color:var(--text2);font-size:11px}`;
    document.head.appendChild(style);
    style.textContent += '#rotor-pullback .rp-maker>span{display:block;font-size:10.5px;font-weight:700;letter-spacing:.055em;text-transform:uppercase;color:var(--text2);margin-bottom:6px}#rotor-pullback .rp-maker-buttons{display:flex;gap:8px}#rotor-pullback .rp-maker-buttons button{flex:1;min-height:44px;margin:0;background:var(--bg3);color:var(--text);border:1px solid var(--border)}#rotor-pullback .rp-maker-buttons button[aria-pressed="true"]{background:var(--accent2);color:#fff;border-color:var(--accent2)}';
    const brand = box.querySelector('#rp-brand'), model = box.querySelector('#rp-model'), rod = box.querySelector('#rp-rod'), size = box.querySelector('#rp-size');
    const result = box.querySelector('#rp-result'), apply = box.querySelector('#rp-apply'), rodLabel = box.querySelector('#rp-rod-label'), sizeLabel = box.querySelector('#rp-size-label');
    let current = null, currentWeight = null;
    const setupType = document.getElementById('s-rod-type');
    const setupSizeField = document.getElementById('s-rod-size');
    const allRodOptions = Array.from(rod.options).slice(1).map(o => ({value:o.value,label:o.textContent}));
    function isPro() { return setupType && setupType.value === 'Pro Rod'; }
    function syncRodOptions() {
      const pro = isPro();
      const allowed = pro ? ['0.78','0.1','0.118'] : ['34','78','1','1.14','1.18'];
      rod.replaceChildren(new Option('Select size', ''));
      allRodOptions.filter(o => allowed.includes(o.value)).forEach(o => rod.add(new Option(o.label.replace(/^.*\[/, '').replace(/\]$/, ''), o.value)));
      const v = setupSizeField ? setupSizeField.value.replace(/\"/g, '') : '';
      const match = v === '1' ? (pro ? '0.1' : '1') : v === '1 1/8' ? (pro ? '0.118' : '1.18') : '';
      rod.value = match;
    }
    function populate() {
      model.replaceChildren(new Option('Select model', ''));
      if (brand.value === 'lfkin') {
        [...new Set(data.lfkin.map(function (item) { return item.label.replace(/ \[.*\]$/, ''); }))].forEach(function (name) { model.add(new Option(name.split('/').pop(), name)); });
      } else {
        (data[brand.value] || []).forEach(function (item) { model.add(new Option(item.label, String(item.id))); });
      }
      rodLabel.hidden = brand.value !== 'slb';
      sizeLabel.hidden = brand.value !== 'lfkin';
      size.value = '';
      syncRodOptions();
      calculate();
    }
    function calculate() {
      current = null;
      currentWeight = null;
      apply.disabled = true;
      const meters = Number(depth.value);
      if (brand.value === 'lfkin' && isPro()) { result.textContent = 'LFKIN reference has no Corod / Pro Rod table.'; return; }
      if (!brand.value || !model.value) { result.textContent = 'Select a manufacturer and model.'; return; }
      if (brand.value === 'lfkin' && !size.value) { result.textContent = 'Select the rod size.'; return; }
      const item = brand.value === 'lfkin' ? data.lfkin.find(function (p) { return p.label === model.value + ' [' + size.value + ']'; }) : (data[brand.value] || []).find(function (p) { return String(p.id) === model.value; });
      if (!item) { result.textContent = 'This model and size are not in the reference data.'; return; }
      if (!depth.value.trim() || !Number.isFinite(meters) || meters <= 0) { result.textContent = 'Enter a positive PSD in metres.'; return; }
      const feet = meters * 3.280839895;
      let spaceout, weight;
      if (brand.value === 'lfkin') {
        const bucket = Math.round(feet / 500) * 500;
        const coefficient = item.coeffs[String(bucket)];
        if (coefficient === undefined) { result.textContent = 'PSD is outside the reference LFKIN table (500–6000 ft buckets).'; return; }
        spaceout = feet * coefficient / bucket;
        weight = feet / 1000 * (item.id <= 29 ? 8 : 9);
        if (coefficient === 0) { result.textContent = 'SpaceOut: 0.0 in  •  StringWeight: ' + weight.toFixed(1) + ' in. Reference table value is zero; verify before use.'; return; }
      } else {
        const rods = {'34':[285.02,11,1], '78':[387.94,10,1], '1':[506.70,9,1], '1.14':[791.73,7,1], '1.18':[641.30,8,1], '0.78':[387.94,10,1.1], '0.1':[506.70,9,1.1], '0.118':[641.30,8,1.1]};
        const r = rods[rod.value];
        if (!r) { result.textContent = 'Select the rod type and size.'; return; }
        const ecc = item.PumpEccentricity / 10, minor = item.RotorMinor / 10 / 2;
        const load = (2 * ecc * ecc + minor * minor) * 3.1416 * item.MaxBar * 9.81;
        const stretch = load * meters * 1000 / (200000 * r[0]);
        const safety = meters / 100 * (item.Nominal_Displacement * 5);
        spaceout = (stretch + 300) * (safety / 100 + 1) * r[2] * 0.0393701;
        weight = feet / 1000 * r[1];
      }
      if (!Number.isFinite(spaceout) || !Number.isFinite(weight)) { result.textContent = 'Unable to calculate for these inputs.'; return; }
      current = spaceout.toFixed(1);
      currentWeight = weight.toFixed(1);
      result.innerHTML = '<span class="rp-metric"><small>SpaceOut</small><strong>' + current + ' in</strong></span><span class="rp-metric"><small>StringWeight</small><strong>' + weight.toFixed(1) + ' in</strong></span>';
      apply.disabled = false;
    }
    box.querySelectorAll('[data-brand]').forEach(button => button.addEventListener('click', function () {
      brand.value = button.dataset.brand;
      box.querySelectorAll('[data-brand]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      brand.dispatchEvent(new Event('change', {bubbles:true}));
    }));
    brand.addEventListener('change', populate);
    if (setupType) setupType.addEventListener('change', function () { syncRodOptions(); calculate(); });
    model.addEventListener('change', calculate);
    rod.addEventListener('change', function () {
      const v = rod.value === '1' || rod.value === '0.1' ? '1' : rod.value === '1.18' || rod.value === '0.118' ? '1 1/8' : '';
      if (v && setupSizeField && setupSizeField.value.replace(/\"/g, '') !== v) {
        const match = Array.from(setupSizeField.options).find(o => o.value.replace(/\"/g, '') === v);
        if (match) { setupSizeField.value = match.value; setupSizeField.dispatchEvent(new Event('change', {bubbles:true})); }
      }
      calculate();
    });
    size.addEventListener('change', function () {
      const setup = document.getElementById('s-rod-size');
      const v = size.value === '1 in' ? '1' : size.value === '1-1/8 in' ? '1 1/8' : '';
      const match = setup && v && Array.from(setup.options).find(function (o) { return o.value.replace(/"/g, '') === v; });
      if (match) {
        setup.value = match.value;
        setup.dispatchEvent(new Event('change', {bubbles:true}));
      }
      calculate();
    });
    const setupSize = document.getElementById('s-rod-size');
    if (setupSize) setupSize.addEventListener('change', function () {
      if (brand.value === 'slb') { syncRodOptions(); calculate(); return; }
      if (brand.value !== 'lfkin' || !size.value) return;
      const v = setupSize.value.replace(/"/g, '');
      size.value = v === '1' ? '1 in' : v === '1 1/8' ? '1-1/8 in' : '';
      calculate();
    });
    depth.addEventListener('input', calculate);
    depth.addEventListener('change', calculate);
    const reset = document.querySelector('#page-sucker .sxo-reset');
    if (reset) reset.addEventListener('click', function () { brand.value = ''; box.querySelectorAll('[data-brand]').forEach(b => b.setAttribute('aria-pressed', 'false')); populate(); });
    const swField = document.getElementById('s-sw-chg');
    so.addEventListener('input', function () { if (current !== null) calculate(); });
    if (swField) swField.addEventListener('input', function () { if (current !== null) calculate(); });
    apply.addEventListener('click', function () {
      if (current === null) return;
      so.value = current;
      so.dispatchEvent(new Event('input', {bubbles:true}));
      so.dispatchEvent(new Event('change', {bubbles:true}));
      if (swField && currentWeight !== null) {
        swField.value = currentWeight;
        swField.dispatchEvent(new Event('input', {bubbles:true}));
        swField.dispatchEvent(new Event('change', {bubbles:true}));
      }
      result.insertAdjacentHTML('beforeend', '<span class="rp-applied">Applied to S/O and S/W Chg</span>');
      apply.disabled = true;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true}); else mount();
}());
