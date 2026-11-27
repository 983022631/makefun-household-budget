// Charts drawn as inline SVG from the figures themselves — no library,
// no network. Each function returns an SVG string the views drop in place.

import { categoryColor } from './data.js';
import { money } from './calc.js';

export function donutSVG(rows, size) {
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const segments = rows.map((row) => {
    const frac = total > 0 ? row.total / total : 0;
    const dash = Math.max(0, frac * c - 2);
    const seg = '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="' + categoryColor(row.category) +
      '" stroke-width="26" stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) +
      '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 90 90)"><title>' +
      row.category + ': ' + money(row.total) + '</title></circle>';
    offset += frac * c;
    return seg;
  }).join('');
  return '<svg class="donut" viewBox="0 0 180 180" width="' + size + '" height="' + size + '" role="img" aria-label="Spending by category">' +
    '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#eee5d2" stroke-width="26"></circle>' + segments +
    '<text x="90" y="86" text-anchor="middle" class="donut-total">' + money(total) + '</text>' +
    '<text x="90" y="106" text-anchor="middle" class="donut-caption">spent &amp; saved</text></svg>';
}

export function trendSVG(months) {
  const width = 560;
  const height = 190;
  const pad = 34;
  const max = Math.max(1, ...months.map((m) => Math.max(m.income, m.out)));
  const groupW = (width - pad * 2) / months.length;
  const barW = Math.min(26, groupW / 3);
  const base = height - 26;
  const scale = (value) => (value / max) * (base - 18);
  let bars = '';
  months.forEach((m, i) => {
    const cx = pad + groupW * i + groupW / 2;
    const ih = scale(m.income);
    const oh = scale(m.out);
    bars += '<rect x="' + (cx - barW - 2).toFixed(1) + '" y="' + (base - ih).toFixed(1) + '" width="' + barW + '" height="' + ih.toFixed(1) + '" rx="3" fill="#17695c"><title>' + m.month + ' income ' + money(m.income) + '</title></rect>';
    bars += '<rect x="' + (cx + 2).toFixed(1) + '" y="' + (base - oh).toFixed(1) + '" width="' + barW + '" height="' + oh.toFixed(1) + '" rx="3" fill="#e8a13a"><title>' + m.month + ' out ' + money(m.out) + '</title></rect>';
    bars += '<text x="' + cx.toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" class="chart-label">' + m.month.slice(5) + '/' + m.month.slice(2, 4) + '</text>';
  });
  return '<svg class="trend" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Income against money out, last six months">' +
    '<line x1="' + pad + '" y1="' + base + '" x2="' + (width - pad) + '" y2="' + base + '" stroke="#d8cdb2" stroke-width="1"></line>' + bars + '</svg>' +
    '<p class="chart-legend"><span class="swatch swatch-income"></span> Income <span class="swatch swatch-out"></span> Spent &amp; saved</p>';
}

export function shareBar(pct, target, color) {
  const width = Math.min(100, Math.max(0, pct));
  return '<div class="share-bar" role="img" aria-label="' + pct.toFixed(0) + ' percent, target ' + target + ' percent">' +
    '<div class="share-fill" style="width:' + width.toFixed(1) + '%;background:' + color + '"></div>' +
    '<div class="share-target" style="left:' + target + '%"></div></div>';
}

export function progressBar(pct, color) {
  const width = Math.min(100, Math.max(0, pct));
  return '<div class="progress" role="progressbar" aria-valuenow="' + width.toFixed(0) + '" aria-valuemin="0" aria-valuemax="100">' +
    '<div class="progress-fill" style="width:' + width.toFixed(1) + '%;background:' + color + '"></div></div>';
}
