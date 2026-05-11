const palette = {
  infeed: '#2f6f9f', processing: '#4f6474', checkweigher: '#3f7a83',
  'parcel-dimensioner': '#2f6f9f', 'pallet-dimensioner': '#568c5f',
  'barcode-reader': '#d8a928', exit: '#b7493f', sorter: '#b7493f'
};

const typeNames = {
  infeed: 'In-feed conveyor', processing: 'Processing conveyor', checkweigher: 'Weight checker',
  'parcel-dimensioner': 'Parcel dimensioner', 'pallet-dimensioner': 'Pallet dimensioner',
  'barcode-reader': 'Barcode reader', exit: 'Outfeed conveyor', sorter: 'Sorter'
};

let modules = [
  { type: 'infeed', label: 'Entry conveyor', length: 5, width: 3, height: 3, lanes: '' },
  { type: 'checkweigher', label: 'Weight checker', length: 5, width: 3, height: 3, lanes: '' },
  { type: 'parcel-dimensioner', label: 'Dimensioning / scanning gate', length: 2, width: 3, height: 10, lanes: '' },
  { type: 'exit', label: 'Exit conveyor', length: 10, width: 3, height: 3, lanes: '' },
  { type: 'sorter', label: '4x4 sorter', length: 8, width: 4, height: 3, lanes: '4x4' }
];

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
function ft(value) {
  const num = Number(value || 0);
  return `${Number.isInteger(num) ? num : num.toFixed(1)}'-0"`;
}

function defaultLabel(type, lanes) {
  if (type === 'sorter' && lanes) return `${lanes} sorter`;
  return typeNames[type] || 'Module';
}

function addModule() {
  const type = $('moduleType').value;
  modules.push({
    type,
    label: $('moduleLabel').value.trim() || defaultLabel(type, $('moduleLanes').value.trim()),
    length: Number($('moduleLength').value) || 1,
    width: Number($('moduleWidth').value) || 1,
    height: Number($('moduleHeight').value) || 1,
    lanes: $('moduleLanes').value.trim()
  });
  $('moduleLabel').value = '';
  render();
}

function renderList() {
  const list = $('moduleList');
  list.innerHTML = '';
  const template = $('moduleItemTemplate');
  modules.forEach((module, index) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('.item-title').textContent = module.label;
    item.querySelector('.item-meta').textContent = `${typeNames[module.type]} · ${module.length} ft L × ${module.width} ft W × ${module.height} ft H${module.lanes ? ` · ${module.lanes}` : ''}`;
    item.querySelector('.remove').onclick = () => { modules.splice(index, 1); render(); };
    item.querySelector('.up').onclick = () => { if (index > 0) [modules[index - 1], modules[index]] = [modules[index], modules[index - 1]]; render(); };
    item.querySelector('.down').onclick = () => { if (index < modules.length - 1) [modules[index + 1], modules[index]] = [modules[index], modules[index + 1]]; render(); };
    list.appendChild(item);
  });
}

function beltTexture(x, y, w, h, color, kind) {
  const lines = [];
  const pitch = kind === 'sorter' ? 18 : 28;
  for (let i = x + 10; i < x + w; i += pitch) {
    lines.push(`<line x1="${i}" y1="${y + 3}" x2="${i}" y2="${y + h - 3}" stroke="rgba(0,0,0,.22)" stroke-width="1"/>`);
  }
  const rail = kind === 'sorter' || kind === 'exit' ? '#9d302b' : '#8a949d';
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${color}" stroke="#20252b" stroke-width="1.2"/>
    <rect x="${x}" y="${y - 5}" width="${w}" height="5" fill="${rail}" opacity=".95"/>
    <rect x="${x}" y="${y + h}" width="${w}" height="5" fill="${rail}" opacity=".95"/>
    ${lines.join('')}
  `;
}

function supports(x, y, w, h) {
  let out = '';
  const count = Math.max(2, Math.floor(w / 115));
  for (let i = 0; i <= count; i++) {
    const sx = x + (w * i / count);
    out += `<line x1="${sx}" y1="${y + h + 5}" x2="${sx}" y2="${y + h + 44}" stroke="#4a5158" stroke-width="2"/>
            <ellipse cx="${sx}" cy="${y + h + 48}" rx="10" ry="3" fill="#4a5158"/>`;
  }
  return out;
}

function topView(scale) {
  let x = 92, y = 148, out = '';
  const total = modules.reduce((sum, m) => sum + m.length, 0);
  const lineW = Math.max(1, total * scale);
  out += `<text x="${x + lineW / 2 - 58}" y="70" class="sketch-text" font-size="18">PLAN VIEW (TOP)</text>
          <line x1="${x + lineW / 2 - 60}" y1="76" x2="${x + lineW / 2 + 70}" y2="76" stroke="#20252b"/>`;
  out += `<line x1="${x}" y1="108" x2="${x + lineW}" y2="108" class="dimension"/>
          <text x="${x + lineW / 2 - 22}" y="99" class="sketch-text" font-size="16">${ft(total)}</text>`;
  modules.forEach((m) => {
    const w = Math.max(36, m.length * scale);
    const h = Math.max(36, m.width * 24);
    const color = palette[m.type] || '#6a717d';
    out += `<g>`;
    out += beltTexture(x, y - h / 2, w, h, color, m.type);
    out += supports(x, y - h / 2, w, h);
    if (m.type.includes('dimensioner') || m.type === 'barcode-reader') {
      out += gate(x + w / 2, y, h, m.type === 'pallet-dimensioner' ? 110 : 78);
    }
    if (m.type === 'checkweigher') {
      out += `<rect x="${x + w * .35}" y="${y - h / 2 - 10}" width="${w * .3}" height="${h + 20}" rx="4" fill="none" stroke="#20252b" stroke-dasharray="5 4"/>`;
    }
    if (m.type === 'sorter') out += sorterDetails(x, y - h / 2, w, h, m.lanes);
    out += `<text x="${x + 6}" y="${y + h / 2 + 70}" class="sketch-text" font-size="13">${esc(m.label)}</text>
            <text x="${x + w / 2 - 16}" y="${y - h / 2 - 18}" class="sketch-text" font-size="13">${ft(m.length)}</text>`;
    out += `</g>`;
    x += w;
  });
  return out;
}

function gate(cx, cy, h, gateHeight) {
  return `
    <line x1="${cx - 14}" y1="${cy - h / 2 - 18}" x2="${cx - 14}" y2="${cy + h / 2 + 60}" stroke="#3e454c" stroke-width="4"/>
    <line x1="${cx + 14}" y1="${cy - h / 2 - 18}" x2="${cx + 14}" y2="${cy + h / 2 + 60}" stroke="#3e454c" stroke-width="4"/>
    <line x1="${cx - 30}" y1="${cy - h / 2 - 18}" x2="${cx + 30}" y2="${cy - h / 2 - 18}" stroke="#3e454c" stroke-width="5"/>
    <rect x="${cx - 46}" y="${cy - h / 2 - 28}" width="18" height="14" fill="#20252b"/>
    <rect x="${cx + 28}" y="${cy - h / 2 - 28}" width="18" height="14" fill="#20252b"/>
    <text x="${cx + 28}" y="${cy - h / 2 - 42}" class="sketch-text" font-size="12">scanner gate</text>
  `;
}

function sorterDetails(x, y, w, h, lanes) {
  const [a = 4, b = 4] = String(lanes || '4x4').split('x').map(n => Number(n) || 4);
  let out = '';
  for (let i = 1; i < a; i++) out += `<line x1="${x + w * i / a}" y1="${y}" x2="${x + w * i / a}" y2="${y + h}" stroke="#20252b" opacity=".25"/>`;
  for (let i = 0; i < b; i++) {
    const sx = x + w * (i + .55) / b;
    out += `<rect x="${sx - 7}" y="${y - 22}" width="14" height="14" rx="2" fill="#d8a928" stroke="#20252b"/>
            <rect x="${sx - 7}" y="${y + h + 8}" width="14" height="14" rx="2" fill="#d8a928" stroke="#20252b"/>`;
  }
  return out;
}

function sideView(scale) {
  let x = 92, base = 470, out = '';
  const total = modules.reduce((sum, m) => sum + m.length, 0);
  out += `<text x="92" y="330" class="sketch-text" font-size="18">SIDE VIEW</text><line x1="92" y1="336" x2="182" y2="336" stroke="#20252b"/>`;
  out += `<line x1="70" y1="${base - 150}" x2="70" y2="${base}" class="dimension"/><text x="22" y="${base - 82}" class="sketch-text" font-size="13">overall height</text>`;
  modules.forEach(m => {
    const w = Math.max(36, m.length * scale);
    const h = m.type.includes('dimensioner') ? Math.max(80, m.height * 14) : 30;
    const y = base - h;
    out += `<rect x="${x}" y="${y}" width="${w}" height="30" rx="4" fill="${palette[m.type] || '#6a717d'}" stroke="#20252b"/>
            ${supports(x, y, w, 30)}`;
    if (m.type.includes('dimensioner') || m.type === 'barcode-reader') {
      out += `<line x1="${x + w/2 - 18}" y1="${base - h - 80}" x2="${x + w/2 - 18}" y2="${base}" stroke="#3e454c" stroke-width="4"/>
              <line x1="${x + w/2 + 18}" y1="${base - h - 80}" x2="${x + w/2 + 18}" y2="${base}" stroke="#3e454c" stroke-width="4"/>
              <line x1="${x + w/2 - 40}" y1="${base - h - 80}" x2="${x + w/2 + 40}" y2="${base - h - 80}" stroke="#3e454c" stroke-width="5"/>`;
    }
    x += w;
  });
  out += `<line x1="92" y1="${base + 52}" x2="${92 + total * scale}" y2="${base + 52}" class="dimension"/><text x="${92 + total * scale / 2 - 24}" y="${base + 73}" class="sketch-text" font-size="15">${ft(total)}</text>`;
  return out;
}

function frontView() {
  const widest = modules.reduce((max, m) => m.width > max.width ? m : max, modules[0] || { width: 3, height: 3, label: 'Conveyor' });
  const x = 690, y = 438, w = Math.max(120, widest.width * 42), h = 92;
  return `
    <text x="${x - 12}" y="330" class="sketch-text" font-size="18">FRONT VIEW (EXIT END)</text><line x1="${x - 12}" y1="336" x2="${x + 188}" y2="336" stroke="#20252b"/>
    <line x1="${x}" y1="${y - 42}" x2="${x + w}" y2="${y - 42}" class="dimension"/><text x="${x + w/2 - 16}" y="${y - 50}" class="sketch-text" font-size="14">${ft(widest.width)}</text>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#9aa3aa" stroke="#20252b"/>
    <rect x="${x - 12}" y="${y}" width="12" height="${h}" fill="#b7493f" stroke="#20252b"/>
    <rect x="${x + w}" y="${y}" width="12" height="${h}" fill="#b7493f" stroke="#20252b"/>
    ${Array.from({length: 7}, (_, i) => `<line x1="${x + 14 + i * (w - 28) / 6}" y1="${y + 8}" x2="${x + 14 + i * (w - 28) / 6}" y2="${y + h - 8}" stroke="#707980" stroke-width="3"/>`).join('')}
    <line x1="${x + 18}" y1="${y + h}" x2="${x + 18}" y2="${y + h + 52}" stroke="#4a5158" stroke-width="3"/><ellipse cx="${x + 18}" cy="${y + h + 56}" rx="12" ry="3" fill="#4a5158"/>
    <line x1="${x + w - 18}" y1="${y + h}" x2="${x + w - 18}" y2="${y + h + 52}" stroke="#4a5158" stroke-width="3"/><ellipse cx="${x + w - 18}" cy="${y + h + 56}" rx="12" ry="3" fill="#4a5158"/>
    <text x="${x + 20}" y="${y + h + 86}" class="sketch-text" font-size="13">${esc(widest.label)} usable width</text>
  `;
}

function notes() {
  const total = modules.reduce((sum, m) => sum + m.length, 0);
  const hasDimensioner = modules.some(m => m.type.includes('dimensioner'));
  const hasScanner = modules.some(m => m.type === 'barcode-reader' || m.type.includes('dimensioner'));
  const hasSorter = modules.some(m => m.type === 'sorter');
  return `
    <text x="92" y="610" class="sketch-text" font-size="18">NOTES / FEATURES</text><line x1="92" y1="616" x2="228" y2="616" stroke="#20252b"/>
    <text x="98" y="650" class="sketch-text" font-size="14">• Overall conveyor length: ${ft(total)}.</text>
    <text x="98" y="678" class="sketch-text" font-size="14">• Modular layout for custom customer sizing and quoting.</text>
    <text x="98" y="706" class="sketch-text" font-size="14">• ${hasDimensioner ? 'Includes dimensioning station.' : 'Dimensioning station not included.'} ${hasScanner ? 'Scanning / barcode capture shown.' : ''}</text>
    <text x="98" y="734" class="sketch-text" font-size="14">• ${hasSorter ? 'Sorter lanes shown as conceptual divert points.' : 'No sorter module selected.'}</text>
    <text x="98" y="762" class="sketch-text" font-size="14">• Sales concept drawing. Not an engineering drawing.</text>
  `;
}

function renderDrawing() {
  const title = $('layoutTitle').value || 'Layout generator';
  const note = $('layoutNote').value || '';
  const total = Math.max(1, modules.reduce((sum, m) => sum + m.length, 0));
  const scale = Math.min(34, Math.max(16, 900 / total));
  const svg = `
  <svg id="layoutSvg" viewBox="0 0 1200 820" xmlns="http://www.w3.org/2000/svg">
    <style>
      .sketch-text { font-family: Comic Sans MS, Bradley Hand, cursive; fill: #20252b; }
      .dimension { stroke: #20252b; stroke-width: 1.4; marker-start: url(#arrow); marker-end: url(#arrow); }
      .callout { stroke: #20252b; stroke-width: 1.2; fill: none; }
    </style>
    <defs>
      <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M 0 0 L 8 4 L 0 8 z" fill="#20252b"/></marker>
      <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="0.25"/></filter>
    </defs>
    <rect x="18" y="18" width="1164" height="784" rx="8" fill="#fffdf8" stroke="#20252b" stroke-width="1.2"/>
    <text x="34" y="55" class="sketch-text" font-size="25" font-weight="700">${esc(title).toUpperCase()}</text>
    <line x1="32" y1="64" x2="530" y2="64" stroke="#20252b" stroke-width="1.5"/>
    <text x="34" y="88" class="sketch-text" font-size="13">${esc(note)}</text>
    <g filter="url(#rough)">
      ${topView(scale)}
      ${sideView(scale)}
      ${frontView()}
      ${notes()}
    </g>
  </svg>`;
  $('drawingMount').innerHTML = svg;
}

function render() { renderList(); renderDrawing(); }

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}

function exportSvg() {
  const svg = $('layoutSvg').outerHTML;
  download('sizelabs-layout.svg', svg, 'image/svg+xml');
}

function exportPng() {
  const svg = $('layoutSvg').outerHTML;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2400; canvas.height = 1640;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      const pngUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = pngUrl; link.download = 'sizelabs-layout.png'; link.click();
      URL.revokeObjectURL(pngUrl); URL.revokeObjectURL(url);
    });
  };
  img.src = url;
}

function setPreset(kind) {
  if (kind === 'parcel') {
    modules = [
      { type: 'infeed', label: '5 ft in-feed conveyor', length: 5, width: 3, height: 3, lanes: '' },
      { type: 'checkweigher', label: '5 ft weight checker', length: 5, width: 3, height: 3, lanes: '' },
      { type: 'parcel-dimensioner', label: 'Parcel dimensioner + barcode scan', length: 2, width: 3, height: 10, lanes: '' },
      { type: 'exit', label: '10 ft outfeed conveyor', length: 10, width: 3, height: 3, lanes: '' },
      { type: 'sorter', label: '4x4 sorter', length: 8, width: 4, height: 3, lanes: '4x4' }
    ];
  } else {
    modules = [
      { type: 'infeed', label: 'Pallet in-feed conveyor', length: 8, width: 5, height: 2.5, lanes: '' },
      { type: 'pallet-dimensioner', label: 'Pallet dimensioner gate', length: 4, width: 5, height: 12, lanes: '' },
      { type: 'barcode-reader', label: 'Barcode reader', length: 2, width: 5, height: 9, lanes: '' },
      { type: 'processing', label: 'Processing conveyor', length: 12, width: 5, height: 2.5, lanes: '' },
      { type: 'exit', label: 'Pallet outfeed conveyor', length: 8, width: 5, height: 2.5, lanes: '' }
    ];
  }
  render();
}

$('addModuleBtn').onclick = addModule;
$('exportSvgBtn').onclick = exportSvg;
$('exportPngBtn').onclick = exportPng;
$('presetParcelBtn').onclick = () => setPreset('parcel');
$('presetPalletBtn').onclick = () => setPreset('pallet');
$('clearBtn').onclick = () => { modules = []; render(); };
$('layoutTitle').addEventListener('input', renderDrawing);
$('layoutNote').addEventListener('input', renderDrawing);
$('moduleType').addEventListener('change', () => {
  const type = $('moduleType').value;
  $('moduleLength').value = type === 'sorter' ? 8 : type.includes('dimensioner') ? 2 : 5;
  $('moduleWidth').value = type === 'pallet-dimensioner' ? 5 : type === 'sorter' ? 4 : 3;
  $('moduleHeight').value = type.includes('dimensioner') ? 10 : type === 'barcode-reader' ? 8 : 3;
});

render();
