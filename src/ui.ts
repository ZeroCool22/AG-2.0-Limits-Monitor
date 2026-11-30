import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import type { QuotaSnapshot } from './antigravityClient';

type Mode = 'remaining' | 'used';
type Lang = 'en' | 'es';

let currentSnapshot: QuotaSnapshot | null = null;
let currentError: string | null = null;
let displayMode: Mode = 'remaining';
let modelsOpen = false;
const collapsedGroups = new Set<string>();
let currentOpacity = 1;
let lang: Lang = 'en';

const STRINGS = {
  en: {
    title: 'Antigravity Limits',
    subtitle: 'Real-time model quota HUD',
    remaining: 'Remaining',
    used: 'Used',
    refresh: 'Refresh',
    fiveHour: '5-Hour Limit',
    weekly: 'Weekly Limit',
    resetsIn: 'Resets in',
    modelsBreakdown: 'Per-Model Quota',
    live: 'Live',
    errorTitle: 'Could not read Antigravity quota',
    retry: 'Retry',
    now: 'Now',
    opacity: 'Opacity',
  },
  es: {
    title: 'Límites Antigravity',
    subtitle: 'Monitor de cuota en tiempo real',
    remaining: 'Disponible',
    used: 'Usado',
    refresh: 'Actualizar',
    fiveHour: 'Límite 5 Horas',
    weekly: 'Límite Semanal',
    resetsIn: 'Se reinicia en',
    modelsBreakdown: 'Cuota por Modelo',
    live: 'En vivo',
    errorTitle: 'No se pudo leer la cuota de Antigravity',
    retry: 'Reintentar',
    now: 'Ahora',
    opacity: 'Opacidad',
  },
};

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTone(remainingFraction: number) {
  const pct = remainingFraction * 100;
  if (pct <= 15) return { color: '#ef4444', glow: 'rgba(239,68,68,0.45)', numColor: '#f87171' };
  if (pct <= 50) return { color: '#fbbf24', glow: 'rgba(251,191,36,0.42)', numColor: '' };
  return { color: '#ff6b00', glow: 'rgba(255,107,0,0.45)', numColor: '' };
}

function fmtPct(frac: number): number {
  const c = Math.max(0, Math.min(1, frac));
  return Math.round(displayMode === 'remaining' ? c * 100 : (1 - c) * 100);
}

function fmtCountdown(resetIso?: string): string {
  if (!resetIso) return '—';
  const target = Date.parse(resetIso);
  if (Number.isNaN(target)) return '—';
  const diff = target - Date.now();
  if (diff <= 0) return STRINGS[lang].now;
  const minsTotal = Math.floor(diff / 60000);
  const d = Math.floor(minsTotal / 1440);
  const h = Math.floor((minsTotal % 1440) / 60);
  const m = minsTotal % 60;
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return m > 0 ? `${m}m` : '<1m';
}

function fmtLocal(resetIso?: string): string {
  if (!resetIso) return '';
  const d = new Date(resetIso);
  if (Number.isNaN(d.getTime())) return '';
  const loc = lang === 'es' ? 'es-AR' : 'en-US';
  if (d.toDateString() === new Date().toDateString()) {
    return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleString(loc, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function renderRing(frac: number, pct: number): string {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(1, pct / 100)));
  const tone = getTone(frac);
  return `
    <div class="ring-wrap">
      <svg class="ring-svg" viewBox="0 0 80 80">
        <circle class="ring-track" cx="40" cy="40" r="${r}" />
        <circle class="ring-progress" cx="40" cy="40" r="${r}"
          stroke="${tone.color}"
          stroke-dasharray="${circ.toFixed(2)}"
          stroke-dashoffset="${offset.toFixed(2)}"
          style="filter: drop-shadow(0 0 6px ${tone.glow});" />
      </svg>
      <div class="ring-center"><span class="ring-pct"${tone.numColor ? ` style="color:${tone.numColor};"` : ''}>${pct}<small>%</small></span></div>
    </div>
  `;
}

function applyOpacity(): void {
  const container = document.querySelector('.container') as HTMLElement | null;
  if (container) container.style.opacity = String(currentOpacity);
  const pct = Math.round(currentOpacity * 100);
  const btnOpacity = document.getElementById('btn-opacity');
  if (btnOpacity) btnOpacity.textContent = `◐ ${STRINGS[lang].opacity}`;
  const slider = document.getElementById('opacity-slider') as HTMLInputElement | null;
  if (slider) slider.value = String(pct);
  const val = document.getElementById('opacity-val');
  if (val) val.textContent = `${pct}%`;
}

function translateGroupName(name: string): string {
  if (lang !== 'es') return name;
  return name
    .replace(/^Gemini Models$/i, 'Modelos Gemini')
    .replace(/^Claude and GPT models$/i, 'Modelos Claude y GPT');
}

function translateGroupDesc(desc?: string): string {
  if (!desc || lang !== 'es') return desc || '';
  return desc.replace(/^Models within this group:\s*/i, 'Modelos en este grupo: ');
}

function render(): void {
  const t = STRINGS[lang];
  const hdrTitle = document.getElementById('hdr-title');
  const hdrSub = document.getElementById('hdr-sub');
  const btnLang = document.getElementById('btn-lang');
  const btnMode = document.getElementById('btn-mode');
  const btnRefresh = document.getElementById('btn-refresh');
  const root = document.getElementById('hud-root');

  applyOpacity();
  if (hdrTitle) hdrTitle.textContent = t.title;
  if (hdrSub) hdrSub.textContent = t.subtitle;
  if (btnLang) btnLang.textContent = lang.toUpperCase();
  if (btnMode) btnMode.textContent = `${displayMode === 'remaining' ? t.remaining : t.used} %`;
  if (btnRefresh) btnRefresh.textContent = `↻ ${t.refresh}`;
  if (!root) return;

  if (currentError && !currentSnapshot) {
    root.innerHTML = `
      <div class="glass-card error-card">
        <div class="error-icon">!</div>
        <h3>${esc(t.errorTitle)}</h3>
        <p class="muted">${esc(currentError)}</p>
        <button class="btn-primary" id="btn-retry">${esc(t.retry)}</button>
      </div>
    `;
    document.getElementById('btn-retry')?.addEventListener('click', () => void pollQuota());
    return;
  }

  if (!currentSnapshot) return;

  const snap = currentSnapshot;
  const groupsHtml = (snap.groups || [])
    .map((g) => {
      const cls = /gemini/i.test(g.displayName) ? 'accent-gemini' : 'accent-claude';
      const bucketsHtml = (g.buckets || [])
        .map((b) => {
          const pct = fmtPct(b.remainingFraction);
          const tone = getTone(b.remainingFraction);
          const winLabel = b.window === '5h' ? t.fiveHour : b.window === 'weekly' ? t.weekly : b.displayName;
          const cd = fmtCountdown(b.resetTime);
          const lt = fmtLocal(b.resetTime);
          return `
            <div class="bucket-card">
              ${renderRing(b.remainingFraction, pct)}
              <div class="bucket-info">
                <div class="bucket-header"><span class="bucket-title">${esc(winLabel)}</span></div>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${pct}%; background-color:${tone.color}; box-shadow:0 0 12px ${tone.glow};"></div>
                </div>
                <div class="bucket-meta">
                  <span>${esc(t.resetsIn)} <strong>${esc(cd)}</strong></span>
                  ${lt ? `<span class="muted">(${esc(lt)})</span>` : ''}
                </div>
              </div>
            </div>
          `;
        })
        .join('');
      const isOpen = !collapsedGroups.has(g.displayName);
      const groupTitle = translateGroupName(g.displayName);
      const groupDesc = translateGroupDesc(g.description);
      return `
        <details class="glass-card group-details ${cls}" data-group="${esc(g.displayName)}" ${isOpen ? 'open' : ''}>
          <summary class="group-summary group-header">
            <div>
              <h2>${esc(groupTitle)}</h2>
              ${groupDesc ? `<p class="group-desc">${esc(groupDesc)}</p>` : ''}
            </div>
            <span class="group-chevron">▾</span>
          </summary>
          <div class="buckets-grid">${bucketsHtml}</div>
        </details>
      `;
    })
    .join('');

  const modelsHtml =
    snap.models && snap.models.length > 0
      ? `
      <details class="glass-card" id="models-details" ${modelsOpen ? 'open' : ''}>
        <summary class="models-summary">
          <span>${esc(t.modelsBreakdown)} (${snap.models.length})</span>
          <span>▾</span>
        </summary>
        <div class="models-list">
          ${snap.models
            .map((m) => {
              const frac = m.remainingFraction ?? 1;
              const pct = fmtPct(frac);
              const tone = getTone(frac);
              return `
                <div class="model-row">
                  <span class="model-name">${esc(m.label)}</span>
                  <div class="model-right">
                    <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%; background:${tone.color};"></div></div>
                    <span class="model-pct" style="color:${tone.color};">${pct}%</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </details>
    `
      : '';

  const updatedTime = new Date(snap.fetchedAt).toLocaleTimeString(lang === 'es' ? 'es-AR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  root.innerHTML = `
    <div class="meta-strip">
      <div class="plan-wrap">
        ${snap.tierName ? `<span class="plan-badge">✦ ${esc(snap.tierName)}</span>` : ''}
        <span class="live-dot"><i></i>${esc(t.live)}</span>
      </div>
    </div>
    <div class="groups-stack">${groupsHtml}</div>
    ${modelsHtml}
    <footer class="hud-footer">
      <span class="muted">${esc(updatedTime)} · Hub :${snap.hubPort}</span>
      ${currentError ? `<span class="warn-inline">${esc(currentError)}</span>` : ''}
    </footer>
  `;

  const det = document.getElementById('models-details') as HTMLDetailsElement | null;
  det?.addEventListener('toggle', () => {
    modelsOpen = det.open;
  });

  document.querySelectorAll<HTMLDetailsElement>('details.group-details').forEach((el) => {
    el.addEventListener('toggle', () => {
      const name = el.dataset.group;
      if (!name) return;
      if (el.open) collapsedGroups.delete(name);
      else collapsedGroups.add(name);
    });
  });
}

const app = new App({ name: 'Antigravity Limits', version: '1.0.0' }, {});

function applyPayload(sc: unknown): void {
  if (!sc || typeof sc !== 'object') return;
  const data = sc as QuotaSnapshot & { error?: string; opacity?: number; lang?: Lang };
  if (typeof data.opacity === 'number' && data.opacity >= 0.3 && data.opacity <= 1) {
    currentOpacity = data.opacity;
  }
  if (data.lang === 'en' || data.lang === 'es') {
    lang = data.lang;
  }
  if (data.error && !data.groups) {
    currentError = data.error;
  } else {
    currentSnapshot = data;
    currentError = null;
  }
  render();
}

async function pollQuota(): Promise<void> {
  try {
    const res = await app.callServerTool({ name: 'get_quota', arguments: {} });
    if (res?.structuredContent) applyPayload(res.structuredContent);
  } catch {
    // Ignore transient abort on close/reload
  }
}

app.ontoolresult = (result) => {
  if (result?.structuredContent) applyPayload(result.structuredContent);
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  render();
};

document.getElementById('btn-lang')?.addEventListener('click', () => {
  lang = lang === 'es' ? 'en' : 'es';
  render();
  void app.callServerTool({ name: 'set_prefs', arguments: { lang } }).catch(() => {});
});

const opacityPopover = document.getElementById('opacity-popover');
const opacityWrap = document.getElementById('opacity-wrap');
const opacitySlider = document.getElementById('opacity-slider') as HTMLInputElement | null;

function positionOpacityPopover(): void {
  if (!opacityPopover) return;
  opacityPopover.style.left = '0px';
  const rect = opacityPopover.getBoundingClientRect();
  const margin = 10;
  let shift = 0;
  if (rect.right > window.innerWidth - margin) {
    shift -= rect.right - (window.innerWidth - margin);
  }
  if (rect.left + shift < margin) {
    shift += margin - (rect.left + shift);
  }
  if (shift !== 0) {
    opacityPopover.style.left = `${shift}px`;
  }
}

document.getElementById('btn-opacity')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = opacityPopover?.classList.toggle('open');
  if (isOpen) positionOpacityPopover();
});

window.addEventListener('resize', () => {
  if (opacityPopover?.classList.contains('open')) positionOpacityPopover();
});

opacityPopover?.addEventListener('click', (e) => e.stopPropagation());

document.addEventListener('click', (e) => {
  if (opacityWrap && !opacityWrap.contains(e.target as Node)) {
    opacityPopover?.classList.remove('open');
  }
});

opacitySlider?.addEventListener('input', () => {
  currentOpacity = Math.max(0.3, Math.min(1, Number(opacitySlider.value) / 100));
  applyOpacity();
});

opacitySlider?.addEventListener('change', () => {
  void app.callServerTool({ name: 'set_prefs', arguments: { opacity: currentOpacity } }).catch(() => {});
});

document.getElementById('btn-mode')?.addEventListener('click', () => {
  displayMode = displayMode === 'remaining' ? 'used' : 'remaining';
  render();
});

document.getElementById('btn-refresh')?.addEventListener('click', () => {
  void pollQuota();
});

async function init(): Promise<void> {
  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  await pollQuota();
  setInterval(() => void pollQuota(), 5000);
}

void init();
