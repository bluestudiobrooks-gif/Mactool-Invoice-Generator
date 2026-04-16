/* =====================================================
   MACTOOL — Invoice Generator
   script.js  |  Mountain Air Construction
   ===================================================== */

/* ─────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────── */
(function boot() {
  const today = new Date();
  setEl('hdrDate', fmtShort(today));
  $('invDate').value = iso(today);

  const y = today.getFullYear(), m = today.getMonth();
  $('periodStart').value = iso(new Date(y, m, 1));
  $('periodEnd').value   = iso(new Date(y, m + 1, 0));

  genNum();
  loadStored();
  recalc();
})();

/* ─────────────────────────────────────────────────────
   AUTO INVOICE NUMBER
───────────────────────────────────────────────────── */
function genNum() {
  const n = String(Math.floor(Math.random() * 9000) + 1000);
  $('invNum').value = `INV-${new Date().getFullYear()}-${n}`;
}

/* ─────────────────────────────────────────────────────
   LIVE CALCULATION
───────────────────────────────────────────────────── */
function recalc() {
  const h   = num('hours');
  const r   = num('rate');
  const exp = num('expenses');
  const sub   = h * r;
  const total = sub + exp;

  paint('blkH',   'valH',   h   > 0 ? h.toFixed(2)   : '—',  h   > 0, ' h');
  paint('blkR',   'valR',   r   > 0 ? '$'+r.toFixed(2): '—',  r   > 0, '/h');
  paint('blkSub', 'valSub', sub > 0 ? '$'+sub.toFixed(2):'—', sub > 0);
  paint('blkExp', 'valExp', exp > 0 ? '$'+exp.toFixed(2):'—', exp > 0);

  const ta = $('totalAmt'), tb = $('totalBlock'), tsub = $('totalSub');
  if (total > 0) {
    ta.textContent = '$' + total.toFixed(2);
    let s = `${h.toFixed(2)} hrs × $${r.toFixed(2)}/hr`;
    if (exp > 0) s += ` + $${exp.toFixed(2)} expenses`;
    tsub.textContent = s;
  } else {
    ta.textContent = '$—';
    tsub.textContent = 'Enter hours and rate to see total';
  }
  ta.classList.toggle('on', total > 0);
  tb.classList.toggle('on', total > 0);
}

function paint(blockId, valId, text, active, unit) {
  $(blockId).classList.toggle('on', active);
  const el = $(valId);
  el.classList.toggle('on', active);
  el.innerHTML = active && unit
    ? text + `<span class="u">${unit}</span>`
    : text;
}

/* ─────────────────────────────────────────────────────
   LOCAL STORAGE — remember worker info
───────────────────────────────────────────────────── */
function persist() {
  try {
    localStorage.setItem('mac_w', JSON.stringify({
      name:    $('wName').value,
      company: $('wCompany').value,
      addr:    $('wAddr').value,
      city:    $('wCity').value,
      prov:    $('wProv').value,
      postal:  $('wPostal').value,
      sin:     $('wSIN').value,
      rate:    $('rate').value,
    }));
  } catch(e) { /* storage blocked in some browsers */ }
}

function loadStored() {
  try {
    const d = JSON.parse(localStorage.getItem('mac_w') || 'null');
    if (!d) return;
    const m = { name:'wName', company:'wCompany', addr:'wAddr', city:'wCity',
                prov:'wProv', postal:'wPostal', sin:'wSIN', rate:'rate' };
    Object.entries(m).forEach(([k, id]) => { if (d[k]) $(id).value = d[k]; });
  } catch(e) {}
}

/* ─────────────────────────────────────────────────────
   OPEN INVOICE PREVIEW
───────────────────────────────────────────────────── */
function openPreview() {
  const h   = num('hours');
  const r   = num('rate');
  const name = $('wName').value.trim();

  if (!name)    { toast('⚠ Enter your name in Worker Info', true); return; }
  if (h === 0)  { toast('⚠ Enter hours worked', true); return; }
  if (r === 0)  { toast('⚠ Enter your hourly rate', true); return; }

  const exp   = num('expenses');
  const sub   = h * r;
  const total = sub + exp;

  const data = {
    invNum:   $('invNum').value   || genNumStr(),
    invDate:  $('invDate').value  ? fmtLong($('invDate').value)  : fmtShort(new Date()),
    pStart:   $('periodStart').value ? fmtLong($('periodStart').value) : '—',
    pEnd:     $('periodEnd').value   ? fmtLong($('periodEnd').value)   : '—',
    dueDate:  dueDate($('invDate').value),
    name, company: $('wCompany').value.trim(),
    addr:     $('wAddr').value.trim(),
    city:     $('wCity').value.trim(),
    prov:     $('wProv').value,
    postal:   $('wPostal').value.trim(),
    sin:      $('wSIN').value.trim(),
    notes:    $('notes').value.trim(),
    h, r, exp, sub, total,
  };

  // Build and inject invoice HTML
  $('invoiceDoc').innerHTML = buildInvoiceHTML(data);
  $('previewOverlay').classList.add('open');
  window._inv = data;
}

function closePreview() {
  $('previewOverlay').classList.remove('open');
}

/* ─────────────────────────────────────────────────────
   INVOICE HTML TEMPLATE
───────────────────────────────────────────────────── */
function buildInvoiceHTML(d) {
  const cityLine = [d.city, d.prov, d.postal].filter(Boolean).join(d.city && d.prov ? ', ' : ' ');
  return `
<div id="invDoc" style="
  background:#fff; max-width:720px; margin:0 auto;
  padding:52px 48px 60px;
  font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
  color:#111; box-shadow:0 8px 48px rgba(0,0,0,.18);
">

  <!-- ══ HEADER ══ -->
  <div style="display:flex;justify-content:space-between;align-items:flex-start;
    padding-bottom:32px;margin-bottom:38px;border-bottom:6px solid #C8102E;">

    <div style="flex:1;">
      <div style="font-size:9px;font-weight:800;letter-spacing:7px;color:#C8102E;
        text-transform:uppercase;margin-bottom:10px;">MOUNTAIN AIR CONSTRUCTION</div>
      <div style="font-size:32px;font-weight:900;color:#080808;
        letter-spacing:-.5px;line-height:1.1;">${x(d.name)}</div>
      ${d.company ? `<div style="font-size:15px;color:#444;margin-top:4px;font-weight:500;">${x(d.company)}</div>` : ''}
      <div style="font-size:13px;color:#666;margin-top:12px;line-height:1.9;">
        ${d.addr    ? x(d.addr)    + '<br>' : ''}
        ${cityLine  ? x(cityLine)  + '<br>' : ''}
      </div>
      ${d.sin ? `<div style="font-size:11px;color:#AAA;margin-top:6px;letter-spacing:.5px;">SIN: ${x(d.sin)}</div>` : ''}
    </div>

    <div style="text-align:right;flex-shrink:0;margin-left:28px;">
      <div style="font-size:44px;font-weight:900;letter-spacing:4px;
        color:#080808;line-height:1;">INVOICE</div>
      <div style="font-size:18px;color:#C8102E;font-weight:800;
        margin-top:6px;letter-spacing:2px;">${x(d.invNum)}</div>
      <div style="margin-top:22px;">
        <div style="font-size:9px;color:#AAA;letter-spacing:3px;text-transform:uppercase;">Invoice Date</div>
        <div style="font-size:14px;font-weight:700;color:#333;margin-top:3px;">${d.invDate}</div>
      </div>
      <div style="margin-top:11px;">
        <div style="font-size:9px;color:#AAA;letter-spacing:3px;text-transform:uppercase;">Due Date</div>
        <div style="font-size:14px;font-weight:700;color:#333;margin-top:3px;">${d.dueDate}</div>
      </div>
    </div>
  </div>

  <!-- ══ BILLING PERIOD ══ -->
  <div style="background:#F5F5F5;border-left:5px solid #C8102E;
    padding:17px 22px;margin-bottom:34px;border-radius:0 10px 10px 0;">
    <div style="font-size:9px;font-weight:800;letter-spacing:4px;color:#C8102E;
      text-transform:uppercase;margin-bottom:5px;">BILLING PERIOD</div>
    <div style="font-size:22px;font-weight:800;color:#080808;">
      ${d.pStart} &mdash; ${d.pEnd}
    </div>
  </div>

  <!-- ══ LINE ITEMS ══ -->
  <div style="margin-bottom:34px;">
    <div style="font-size:9px;font-weight:800;letter-spacing:4px;color:#C8102E;
      text-transform:uppercase;margin-bottom:13px;">DESCRIPTION</div>

    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="background:#080808;">
          <th style="padding:12px 14px;text-align:left;font-size:10px;letter-spacing:3px;
            font-weight:800;color:#fff;text-transform:uppercase;">Description</th>
          <th style="padding:12px 14px;text-align:center;font-size:10px;letter-spacing:3px;
            font-weight:800;color:#fff;text-transform:uppercase;width:110px;">Qty / Hrs</th>
          <th style="padding:12px 14px;text-align:center;font-size:10px;letter-spacing:3px;
            font-weight:800;color:#fff;text-transform:uppercase;width:130px;">Unit Rate</th>
          <th style="padding:12px 14px;text-align:right;font-size:10px;letter-spacing:3px;
            font-weight:800;color:#fff;text-transform:uppercase;width:130px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding:14px 14px;font-size:14px;color:#1A1A1A;
            border-bottom:1px solid #EBEBEB;">Labour</td>
          <td style="padding:14px 14px;font-size:14px;color:#555;
            text-align:center;border-bottom:1px solid #EBEBEB;">${d.h.toFixed(2)} hrs</td>
          <td style="padding:14px 14px;font-size:14px;color:#555;
            text-align:center;border-bottom:1px solid #EBEBEB;">$${d.r.toFixed(2)}/hr</td>
          <td style="padding:14px 14px;font-size:14px;font-weight:700;
            text-align:right;border-bottom:1px solid #EBEBEB;">$${d.sub.toFixed(2)}</td>
        </tr>
        ${d.exp > 0 ? `
        <tr>
          <td style="padding:14px 14px;font-size:14px;color:#1A1A1A;
            border-bottom:1px solid #EBEBEB;">Expenses / Per Diem</td>
          <td colspan="2" style="padding:14px 14px;border-bottom:1px solid #EBEBEB;"></td>
          <td style="padding:14px 14px;font-size:14px;font-weight:700;
            text-align:right;border-bottom:1px solid #EBEBEB;">$${d.exp.toFixed(2)}</td>
        </tr>` : ''}
      </tbody>
    </table>
  </div>

  <!-- ══ TOTALS ══ -->
  <div style="margin-bottom:${d.notes ? '30px' : '0'};">
    <table style="width:100%;border-collapse:collapse;max-width:380px;margin-left:auto;">
      <tr>
        <td style="padding:10px 0;font-size:14px;color:#666;
          border-bottom:1px solid #EBEBEB;">Subtotal</td>
        <td style="padding:10px 0;text-align:right;font-size:14px;font-weight:700;
          color:#333;border-bottom:1px solid #EBEBEB;">$${d.sub.toFixed(2)}</td>
      </tr>
      ${d.exp > 0 ? `
      <tr>
        <td style="padding:10px 0;font-size:14px;color:#666;
          border-bottom:1px solid #EBEBEB;">Expenses</td>
        <td style="padding:10px 0;text-align:right;font-size:14px;font-weight:700;
          color:#333;border-bottom:1px solid #EBEBEB;">$${d.exp.toFixed(2)}</td>
      </tr>` : ''}
      <tr>
        <td style="padding:20px 0 0;font-size:20px;font-weight:900;color:#080808;
          letter-spacing:.5px;text-transform:uppercase;">Total Due (CAD)</td>
        <td style="padding:20px 0 0;text-align:right;font-size:32px;
          font-weight:900;color:#C8102E;">$${d.total.toFixed(2)}</td>
      </tr>
    </table>
  </div>

  <!-- ══ NOTES ══ -->
  ${d.notes ? `
  <div style="background:#FFFBF0;border:1px solid #EDE0C0;border-radius:9px;
    padding:17px 20px;margin-bottom:26px;">
    <div style="font-size:9px;font-weight:800;letter-spacing:4px;color:#C8102E;
      text-transform:uppercase;margin-bottom:9px;">NOTES</div>
    <div style="font-size:14px;color:#555;line-height:1.75;">
      ${x(d.notes).replace(/\n/g, '<br>')}
    </div>
  </div>` : ''}

  <!-- ══ FOOTER ══ -->
  <div style="margin-top:54px;padding-top:22px;border-top:1px solid #E8E8E8;
    display:flex;justify-content:space-between;align-items:flex-end;gap:16px;">
    <div>
      <div style="font-size:12px;font-weight:800;color:#C8102E;
        letter-spacing:2px;text-transform:uppercase;line-height:1.6;">MACTOOL</div>
      <div style="font-size:11px;color:#B0B0B0;margin-top:2px;letter-spacing:.3px;">
        A tool developed by Mountain Air Construction for its employees
      </div>
    </div>
    <div style="text-align:right;flex-shrink:0;">
      <div style="font-size:11px;color:#C0C0C0;">Thank you for your business</div>
    </div>
  </div>

</div>`;
}

/* ─────────────────────────────────────────────────────
   PRINT TO PDF  (works on ALL devices, no libs needed)
   Opens a clean print window → user does Print → Save as PDF
───────────────────────────────────────────────────── */
function printInvoice() {
  if (!window._inv) return;
  const content = $('invoiceDoc').innerHTML;
  const num = window._inv.invNum || 'invoice';

  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) {
    toast('⚠ Pop-up blocked — allow pop-ups and try again', true);
    return;
  }

  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Invoice — ${x(num)}</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { height:100%; }
    body {
      background: #CCCCCC;
      padding: 24px;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    }
    @media print {
      body { background:#fff; padding:0; margin:0; }
      @page { margin:10mm 12mm; size:letter portrait; }
    }
    .print-bar {
      background:#0E0E10; color:#EEEEF2;
      padding:12px 20px;
      display:flex; align-items:center; justify-content:space-between;
      gap:12px; margin-bottom:20px; border-radius:10px;
      font-family:Arial,sans-serif;
    }
    .print-bar h3 {
      font-size:14px; letter-spacing:2px; text-transform:uppercase;
      color:#EEEEF2; font-weight:700;
    }
    .print-bar p { font-size:11px; color:#808088; margin-top:2px; }
    .print-btn {
      background:#C8102E; color:#fff; border:none; border-radius:7px;
      padding:10px 20px; font-size:14px; font-weight:700;
      letter-spacing:1px; text-transform:uppercase; cursor:pointer;
      white-space:nowrap;
    }
    @media print { .print-bar { display:none !important; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <div>
      <h3>📄 Invoice Ready</h3>
      <p>Click the button → choose "Save as PDF" as destination</p>
    </div>
    <button class="print-btn" onclick="window.print()">🖨 Print / Save PDF</button>
  </div>
  ${content}
  <script>
    // Auto-focus so keyboard shortcut Ctrl+P works immediately
    window.focus();
  <\/script>
</body>
</html>`);
  win.document.close();
}

/* ─────────────────────────────────────────────────────
   DOWNLOAD AS HTML FILE
   User can open it later and print from any device
───────────────────────────────────────────────────── */
function downloadInvoice() {
  if (!window._inv) return;
  const content = $('invoiceDoc').innerHTML;
  const num = window._inv.invNum || 'invoice';

  const full = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Invoice — ${x(num)}</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body {
      background:#C8C8C8; padding:24px;
      font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;
    }
    @media print {
      body { background:#fff; padding:0; }
      @page { margin:10mm 12mm; size:letter portrait; }
    }
  </style>
</head>
<body>
${content}
</body>
</html>`;

  const blob = new Blob([full], { type: 'text/html;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = num + '.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('📥 Saved! Open the file and print to get PDF.');
}

/* ─────────────────────────────────────────────────────
   UTILITIES
───────────────────────────────────────────────────── */
function $(id)     { return document.getElementById(id); }
function setEl(id, t) { $(id).textContent = t; }
function num(id)   { return parseFloat($(id).value) || 0; }

function x(s) {  // HTML-escape
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function iso(d) { return d.toISOString().split('T')[0]; }

function fmtShort(d) {
  if (typeof d === 'string') d = new Date(d + 'T12:00:00');
  return d.toLocaleDateString('en-CA', { month:'short', day:'numeric', year:'numeric' });
}

function fmtLong(iso) {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00')
    .toLocaleDateString('en-CA', { year:'numeric', month:'long', day:'numeric' });
}

function dueDate(iso) {
  const base = iso ? new Date(iso + 'T12:00:00') : new Date();
  return new Date(base.getTime() + 30 * 86400000)
    .toLocaleDateString('en-CA', { year:'numeric', month:'long', day:'numeric' });
}

function genNumStr() {
  return `INV-${new Date().getFullYear()}-${Math.floor(Math.random()*9000)+1000}`;
}

let _tt;
function toast(msg, isErr) {
  const el = $('toast');
  el.textContent = msg;
  el.className   = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(_tt);
  _tt = setTimeout(() => el.className = 'toast', 3600);
}

// ESC closes overlay
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closePreview();
});
