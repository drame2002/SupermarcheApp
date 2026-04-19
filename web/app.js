// ── Auth guard ──────────────────────────────────────────────
if (!sessionStorage.getItem('smUser')) {
  window.location.href = 'login.html';
}
const user = sessionStorage.getItem('smUser') || 'admin';
document.getElementById('userName').textContent = user;
document.getElementById('avatarText').textContent = user.slice(0,2).toUpperCase();

// ── Constants ────────────────────────────────────────────────
const API = 'http://localhost:8080/api';
let chartBar, chartDoughnut, chartLine;
let historyData = [];
let prevAttente = 0;
let prevValues = { attente: 0, servis: 0, ouvertes: 0, max: 0 };

// ── Clock ────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent =
    now.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
}
setInterval(updateClock, 1000);
updateClock();

// ── Navigation ───────────────────────────────────────────────
const sections = {
  dashboard: {title:'Dashboard', sub:'Vue d\'ensemble en temps réel'},
  caisses:   {title:'Gestion des caisses', sub:'Ajouter, servir, ouvrir, fermer'},
  clients:   {title:'File d\'attente', sub:'Clients en attente par caisse'},
  stats:     {title:'Statistiques', sub:'Historique et analyses de session'}
};

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  const navEl = document.getElementById('nav-' + id);
  if (navEl) navEl.classList.add('active');
  document.getElementById('pageTitle').textContent = sections[id].title;
  document.getElementById('pageSub').textContent   = sections[id].sub;
  if (id === 'stats') renderStatsResume();
}

function toggleSidebar() {
  const sb   = document.getElementById('sidebar');
  const main = document.querySelector('.main');
  sb.classList.toggle('hidden');
  main.classList.toggle('full');
}

function logout() {
  sessionStorage.removeItem('smUser');
  window.location.href = 'login.html';
}

// ── Animated counter ─────────────────────────────────────────
function animateCounter(el, from, to, duration = 400) {
  if (from === to) return;
  const start = performance.now();
  const diff  = to - from;
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    el.textContent = Math.round(from + diff * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Charts init ──────────────────────────────────────────────
function initCharts() {
  Chart.defaults.color = '#4a6080';
  Chart.defaults.font  = { family: "'DM Sans', sans-serif", size: 12 };

  // Bar chart
  chartBar = new Chart(document.getElementById('chartBar'), {
    type: 'bar',
    data: { labels: [], datasets: [{
      label: 'Clients en attente',
      data: [],
      backgroundColor: ctx => {
        const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 240);
        g.addColorStop(0, 'rgba(59,130,246,.85)');
        g.addColorStop(1, 'rgba(6,182,212,.3)');
        return g;
      },
      borderRadius: 10,
      borderSkipped: false,
      hoverBackgroundColor: 'rgba(59,130,246,.95)',
    }]},
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 400, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111827',
          borderColor: '#1a2840',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 10,
          titleFont: { family: "'Syne', sans-serif", weight: '700' },
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,.03)' }, ticks: { color: '#4a6080' } },
        y: { grid: { color: 'rgba(255,255,255,.03)' }, ticks: { color: '#4a6080', stepSize: 1 }, beginAtZero: true }
      }
    }
  });

  // Doughnut chart
  chartDoughnut = new Chart(document.getElementById('chartDoughnut'), {
    type: 'doughnut',
    data: { labels: [], datasets: [{
      data: [],
      backgroundColor: ['#3b82f6','#06b6d4','#8b5cf6','#f59e0b','#10b981','#ec4899'],
      borderWidth: 2,
      borderColor: '#111827',
      hoverOffset: 10,
      hoverBorderColor: '#1a2840',
    }]},
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '68%',
      animation: { duration: 400 },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { padding: 16, usePointStyle: true, pointStyleWidth: 8, color: '#4a6080' }
        },
        tooltip: {
          backgroundColor: '#111827',
          borderColor: '#1a2840',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 10,
        }
      }
    }
  });

  // Line chart (historique)
  chartLine = new Chart(document.getElementById('chartLine'), {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Clients en attente',
        data: [],
        borderColor: '#3b82f6',
        backgroundColor: ctx => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
          g.addColorStop(0, 'rgba(59,130,246,.15)');
          g.addColorStop(1, 'rgba(59,130,246,0)');
          return g;
        },
        fill: true, tension: 0.4, pointRadius: 4,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#111827',
        pointBorderWidth: 2,
        pointHoverRadius: 6,
      },{
        label: 'Clients servis',
        data: [],
        borderColor: '#10b981',
        backgroundColor: ctx => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
          g.addColorStop(0, 'rgba(16,185,129,.1)');
          g.addColorStop(1, 'rgba(16,185,129,0)');
          return g;
        },
        fill: true, tension: 0.4, pointRadius: 4,
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#111827',
        pointBorderWidth: 2,
        pointHoverRadius: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          labels: { usePointStyle: true, pointStyleWidth: 8, padding: 20, color: '#4a6080' }
        },
        tooltip: {
          backgroundColor: '#111827',
          borderColor: '#1a2840',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,.03)' }, ticks: { color: '#4a6080', maxTicksLimit: 8 } },
        y: { grid: { color: 'rgba(255,255,255,.03)' }, ticks: { color: '#4a6080', stepSize: 1 }, beginAtZero: true }
      }
    }
  });
}

// ── Set server status ────────────────────────────────────────
function setStatus(ok) {
  const el  = document.getElementById('serverStatus');
  const txt = document.getElementById('statusText');
  el.className = 'server-status ' + (ok ? 'ok' : 'err');
  txt.textContent = ok ? 'Serveur connecté' : 'Serveur hors ligne';
}

// ── Flash message ────────────────────────────────────────────
function flash(msg, type = 'success') {
  const el = document.getElementById('flash');
  if (!el) return;
  const icon = type === 'success' ? '✅' : '❌';
  el.innerHTML = `<span>${icon}</span><span>${msg}</span>`;
  el.className = 'flash ' + type;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'flash hidden'; }, 4500);
}

// ── Update KPI trend badge ───────────────────────────────────
function updateTrend(el, current, prev) {
  if (!el) return;
  if (current > prev) {
    el.className = 'kpi-trend up';
    el.textContent = '↑ +' + (current - prev);
  } else if (current < prev) {
    el.className = 'kpi-trend down';
    el.textContent = '↓ -' + (prev - current);
  } else {
    el.className = 'kpi-trend flat';
    el.textContent = '— stable';
  }
}

// ── Render ───────────────────────────────────────────────────
function render(data) {
  const caisses     = data.caisses || [];
  const totalServis = data.totalServis || 0;
  const totalAttente= caisses.reduce((s, c) => s + c.nbClients, 0);
  const ouvertes    = caisses.filter(c => c.ouverte).length;
  const maxAttente  = Math.max(...caisses.map(c => c.tempsAttente), 0);

  // KPIs — animated counters
  const kpiAttente  = document.getElementById('kpi-attente');
  const kpiServis   = document.getElementById('kpi-servis');
  const kpiOuvertes = document.getElementById('kpi-ouvertes');
  const kpiMax      = document.getElementById('kpi-attente-max');

  animateCounter(kpiAttente,  prevValues.attente,  totalAttente);
  animateCounter(kpiServis,   prevValues.servis,   totalServis);
  animateCounter(kpiOuvertes, prevValues.ouvertes, ouvertes);

  // For kpi-max with the "s" suffix, we handle manually
  if (prevValues.max !== maxAttente) {
    const from = prevValues.max;
    const to   = maxAttente;
    const start = performance.now();
    function stepMax(now) {
      const p = Math.min((now - start) / 400, 1);
      const e = 1 - Math.pow(1 - p, 3);
      kpiMax.innerHTML = Math.round(from + (to - from) * e) +
        '<span style="font-size:14px;font-weight:500;color:var(--muted)">s</span>';
      if (p < 1) requestAnimationFrame(stepMax);
    }
    requestAnimationFrame(stepMax);
  }

  // Trend arrow for waiting clients
  const trend = document.getElementById('kpi-attente-trend');
  updateTrend(trend, totalAttente, prevValues.attente);

  // Store previous values
  prevValues = { attente: totalAttente, servis: totalServis, ouvertes, max: maxAttente };

  // Stats hero
  document.getElementById('sh-servis').textContent = totalServis;

  // ── Charts ──
  const labels = caisses.map(c => `Caisse ${c.numero}${c.express ? ' ⚡' : ''}`);
  const vals   = caisses.map(c => c.nbClients);

  chartBar.data.labels = labels;
  chartBar.data.datasets[0].data = vals;
  chartBar.update('none');

  const nonZero = caisses.filter(c => c.nbClients > 0);
  if (nonZero.length > 0) {
    chartDoughnut.data.labels = nonZero.map(c => `Caisse ${c.numero}${c.express ? ' ⚡' : ''}`);
    chartDoughnut.data.datasets[0].data = nonZero.map(c => c.nbClients);
    chartDoughnut.data.datasets[0].backgroundColor =
      ['#3b82f6','#06b6d4','#8b5cf6','#f59e0b','#10b981','#ec4899'].slice(0, nonZero.length);
  } else {
    chartDoughnut.data.labels = ['Aucun client'];
    chartDoughnut.data.datasets[0].data = [1];
    chartDoughnut.data.datasets[0].backgroundColor = ['#1a2840'];
  }
  chartDoughnut.update('none');

  // Line history
  const now = new Date().toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  historyData.push({ time: now, attente: totalAttente, servis: totalServis });
  if (historyData.length > 20) historyData.shift();
  chartLine.data.labels = historyData.map(h => h.time);
  chartLine.data.datasets[0].data = historyData.map(h => h.attente);
  chartLine.data.datasets[1].data = historyData.map(h => h.servis);
  chartLine.update('none');

  // ── Mini caisses (dashboard) ──
  const mini = document.getElementById('mini-caisses');
  if (mini) {
    mini.innerHTML = '';
    if (caisses.length === 0) {
      mini.innerHTML = `<div class="empty-state"><span class="empty-icon">🏪</span><p>Aucune caisse disponible</p></div>`;
    } else {
      caisses.forEach(c => {
        const div = document.createElement('div');
        let cls = 'mini-carte';
        if (c.express) cls += ' express';
        if (!c.ouverte) cls += ' fermee';
        if (c.nbClients > 5) cls += ' alerte';
        div.className = cls;
        const pct = c.nbClients > 0 ? Math.min(Math.round((c.nbClients / 10) * 100), 100) : 0;
        div.innerHTML = `
          <div class="mini-titre">
            <span>Caisse ${c.numero}${c.express ? ' ⚡' : ''}</span>
          </div>
          <div class="mini-stat">👥 <strong style="color:var(--text)">${c.nbClients}</strong> client(s)</div>
          <div class="mini-stat">⏱ ~<strong style="color:var(--text)">${c.tempsAttente}s</strong></div>
          ${c.nbClients > 5 ? '<div class="alerte-txt">⚠ File chargée</div>' : ''}
          <span class="mini-badge ${c.ouverte ? 'open-b' : 'close-b'}">
            ${c.ouverte ? '● Ouverte' : '○ Fermée'}
          </span>
        `;
        mini.appendChild(div);
      });
    }
  }

  // ── Grande grille caisses ──
  const grille = document.getElementById('grille-caisses');
  if (grille) {
    grille.innerHTML = '';
    if (caisses.length === 0) {
      grille.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">🏪</span><p>Aucune caisse configurée</p></div>`;
    } else {
      caisses.forEach(c => {
        const div = document.createElement('div');
        let cls = 'carte-caisse';
        if (c.express) cls += ' express';
        if (!c.ouverte) cls += ' fermee';
        if (c.nbClients > 5) cls += ' alerte';
        div.className = cls;
        div.innerHTML = `
          <h3>
            Caisse ${c.numero}${c.express ? ' ⚡ Express' : ''}
            <span class="mini-badge ${c.ouverte ? 'open-b' : 'close-b'}">
              ${c.ouverte ? '● Ouverte' : '○ Fermée'}
            </span>
          </h3>
          <p>👥 Clients en attente : <strong>${c.nbClients}</strong></p>
          <p>⏱ Temps estimé : <strong>~${c.tempsAttente}s</strong></p>
          ${c.nbClients > 5 ? '<div class="alerte-txt">⚠ File chargée !</div>' : ''}
        `;
        grille.appendChild(div);
      });
    }
  }

  // ── Files d'attente détaillées ──
  const filesDiv = document.getElementById('files-detail');
  if (filesDiv) {
    filesDiv.innerHTML = '';
    if (caisses.length === 0) {
      filesDiv.innerHTML = `<div class="empty-state"><span class="empty-icon">👥</span><p>Aucune caisse active</p></div>`;
    } else {
      caisses.forEach(c => {
        const block = document.createElement('div');
        block.className = 'file-block';
        const titre = `
          <div class="file-titre">
            Caisse ${c.numero}${c.express ? ' ⚡' : ''}
            <span class="mini-badge ${c.ouverte ? 'open-b' : 'close-b'}">
              ${c.ouverte ? '● Ouverte' : '○ Fermée'}
            </span>
          </div>`;
        if (c.nbClients === 0) {
          block.innerHTML = titre + '<div class="file-vide">🟢 Aucun client en attente</div>';
        } else {
          let rows = '';
          for (let i = 1; i <= c.nbClients; i++) {
            const wait = c.tempsAttente > 0 ? '~' + Math.round(c.tempsAttente / c.nbClients) + 's' : '';
            rows += `
              <div class="client-row">
                <div class="client-num">${i}</div>
                <div class="client-name">Client en file</div>
                <div class="client-art">${wait}</div>
              </div>`;
          }
          block.innerHTML = titre + rows;
        }
        filesDiv.appendChild(block);
      });
    }
  }
}

function renderStatsResume() {
  const el = document.getElementById('stats-resume');
  if (!el) return;
  if (historyData.length === 0) {
    el.innerHTML = '<div class="empty-state"><span class="empty-icon">📊</span><p>Aucune donnée collectée</p></div>';
    return;
  }
  const last = historyData[historyData.length - 1];
  const max  = Math.max(...historyData.map(h => h.attente));
  const avg  = Math.round(historyData.reduce((s, h) => s + h.attente, 0) / historyData.length);
  el.innerHTML = `
    <div class="resume-row">
      <span class="resume-label">Clients en attente (maintenant)</span>
      <span class="resume-val">${last.attente}</span>
    </div>
    <div class="resume-row">
      <span class="resume-label">Pic d'attente (session)</span>
      <span class="resume-val">${max}</span>
    </div>
    <div class="resume-row">
      <span class="resume-label">Moyenne d'attente</span>
      <span class="resume-val">${avg}</span>
    </div>
    <div class="resume-row">
      <span class="resume-label">Total clients servis</span>
      <span class="resume-val">${last.servis}</span>
    </div>
    <div class="resume-row">
      <span class="resume-label">Points de données collectés</span>
      <span class="resume-val">${historyData.length} / 20</span>
    </div>
  `;
}

// ── API calls ────────────────────────────────────────────────
async function rafraichir() {
  try {
    const res  = await fetch(`${API}/etat`);
    const data = await res.json();
    setStatus(true);
    render(data);
  } catch {
    setStatus(false);
  }
}

async function postAction(url, body) {
  try {
    const res  = await fetch(`${API}${url}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) { flash(data.erreur || 'Erreur.', 'error'); return; }
    render(data);
    return data;
  } catch {
    flash('Impossible de contacter le serveur.', 'error');
  }
}

async function ajouterClient() {
  const nom = document.getElementById('nomClient').value.trim();
  const nb  = parseInt(document.getElementById('nbArticles').value);
  if (!nom)     { flash('Veuillez saisir un nom de client.', 'error'); return; }
  if (!nb||nb<1){ flash('Nombre d\'articles invalide.', 'error'); return; }
  const data = await postAction('/client/ajouter', { nom, nbArticles: nb });
  if (data) {
    flash(`${nom} (${nb} art.) ajouté${nb <= 10 ? ' → caisse express ⚡' : ''}`, 'success');
    document.getElementById('nomClient').value  = '';
    document.getElementById('nbArticles').value = '';
  }
}

async function servirClient() {
  const num = parseInt(document.getElementById('caisseServir').value);
  if (isNaN(num)) { flash('Numéro de caisse invalide.', 'error'); return; }
  const data = await postAction('/caisse/servir', { numero: num });
  if (data) flash(`Client servi à la caisse ${num}`, 'success');
}

async function ouvrirCaisse() {
  const num = parseInt(document.getElementById('caisseOuvrir').value);
  if (isNaN(num)) { flash('Numéro de caisse invalide.', 'error'); return; }
  const data = await postAction('/caisse/ouvrir', { numero: num });
  if (data) flash(`Caisse ${num} ouverte 🔓`, 'success');
}

async function fermerCaisse() {
  const num = parseInt(document.getElementById('caisseFermer').value);
  if (isNaN(num)) { flash('Numéro de caisse invalide.', 'error'); return; }
  const data = await postAction('/caisse/fermer', { numero: num });
  if (data) flash(`Caisse ${num} fermée 🔒`, 'success');
}

// ── Keyboard shortcuts ───────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const activeSection = document.querySelector('.section.active');
    if (activeSection?.id === 'sec-caisses') ajouterClient();
  }
});

// ── Boot ─────────────────────────────────────────────────────
initCharts();
rafraichir();
setInterval(rafraichir, 3000);

// ══════════════════════════════════════════════════════════════
// ── PRODUITS & PANIER ────────────────────────────────────────
// ══════════════════════════════════════════════════════════════

const IMG = 'https://images.unsplash.com/photo-';
const q80 = '?w=280&h=180&fit=crop&q=80&auto=format';

const CATALOGUE = [
  // ── Consommation : Fruits ─────────────────────────────────
  {id:1,  type:'conso', nom:'Mangues',          cat:'fruits',     prix:500,   stock:48, img:IMG+'1553279768-865429fa0078'+q80, emoji:'🥭'},
  {id:2,  type:'conso', nom:'Bananes',          cat:'fruits',     prix:300,   stock:60, img:IMG+'1571771894821-ce9b6c11b08e'+q80, emoji:'🍌'},
  {id:3,  type:'conso', nom:'Ananas',           cat:'fruits',     prix:800,   stock:15, img:IMG+'1490885578174-acda8905c2c6'+q80, emoji:'🍍'},
  {id:4,  type:'conso', nom:'Oranges (kg)',     cat:'fruits',     prix:600,   stock:0,  img:IMG+'1547514701-42782101795e'+q80, emoji:'🍊'},
  // ── Consommation : Boissons ───────────────────────────
  {id:5,  type:'conso', nom:'Coca-Cola 1.5L',  cat:'boissons',   prix:1200,  stock:30, img:IMG+'1554866585-cd94860890b7'+q80, emoji:'🥤'},
  {id:6,  type:'conso', nom:'Eau minérale',    cat:'boissons',   prix:400,   stock:100,img:IMG+'1548839140-29a749e1cf4d'+q80, emoji:'💧'},
  {id:7,  type:'conso', nom:'Jus de bissap',   cat:'boissons',   prix:700,   stock:8,  img:IMG+'1600271886132-f9a2a4b53e5e'+q80, emoji:'🧃'},
  {id:8,  type:'conso', nom:'Nescafé Instant', cat:'boissons',   prix:850,   stock:22, img:IMG+'1509042239860-f550ce710b93'+q80, emoji:'☕'},
  // ── Consommation : Épicerie ────────────────────────────
  {id:9,  type:'conso', nom:'Riz (5kg)',       cat:'epicerie',   prix:3500,  stock:20, img:IMG+'1536304993881-ff6e9eefa2a6'+q80, emoji:'🌾'},
  {id:10, type:'conso', nom:'Huile de palme',  cat:'epicerie',   prix:2200,  stock:12, img:IMG+'1474979078340-59830df6a0bc'+q80, emoji:'🫙'},
  {id:11, type:'conso', nom:'Lait concentré',  cat:'epicerie',   prix:450,   stock:35, img:IMG+'1550583724-b2692b85b150'+q80, emoji:'🥛'},
  {id:12, type:'conso', nom:'Sucre (1kg)',     cat:'epicerie',   prix:650,   stock:0,  img:IMG+'1560713781-d8f1a2791f7e'+q80, emoji:'🍬'},
  // ── Consommation : Boulangerie ────────────────────────
  {id:13, type:'conso', nom:'Pain baguette',  cat:'boulangerie',prix:200,   stock:40, img:IMG+'1509440159596-0249088772ff'+q80, emoji:'🥖'},
  {id:14, type:'conso', nom:'Croissant',      cat:'boulangerie',prix:350,   stock:5,  img:IMG+'1555507036-ab1f4038808a'+q80, emoji:'🥐'},
  {id:15, type:'conso', nom:'Gâteau moka',   cat:'boulangerie',prix:2500,  stock:8,  img:IMG+'1571115177098-24ec42ed204d'+q80, emoji:'🎂'},
  // ── Consommation : Gâteaux & Bonbons ────────────────────
  {id:16, type:'conso', nom:'Biskrem',        cat:'gateaux',    prix:500,   stock:80, img:IMG+'1558961363-fa8fdf82db35'+q80, emoji:'🍪'},
  {id:17, type:'conso', nom:'Bisko',          cat:'gateaux',    prix:400,   stock:60, img:IMG+'1499636136210-6f4ee915583e'+q80, emoji:'🍪'},
  {id:18, type:'conso', nom:'Mars',           cat:'gateaux',    prix:600,   stock:45, img:IMG+'1621939514649-280e2ee25f60'+q80, emoji:'🍫'},
  {id:19, type:'conso', nom:'Bounty',         cat:'gateaux',    prix:600,   stock:30, img:IMG+'1571854765848-4e75f2028b34'+q80, emoji:'🍫'},
  {id:20, type:'conso', nom:'Kit Kat',        cat:'gateaux',    prix:500,   stock:50, img:IMG+'1583394838336-acd977736f90'+q80, emoji:'🍫'},
  {id:21, type:'conso', nom:'Oreo',           cat:'gateaux',    prix:700,   stock:55, img:IMG+'1582990253496-7e6a50be55d9'+q80, emoji:'🍪'},
  {id:22, type:'conso', nom:'Kinder Bueno',   cat:'gateaux',    prix:800,   stock:0,  img:IMG+'1611080626919-7cf5a9dbab12'+q80, emoji:'🍫'},
  {id:23, type:'conso', nom:'Bonbons assortis',cat:'gateaux',   prix:300,   stock:100,img:IMG+'1582845512747-e42001c95638'+q80, emoji:'🍮'},
  // ── Consommation : Hygiène ─────────────────────────────
  {id:24, type:'conso', nom:'Savon Nino',     cat:'hygiene',    prix:500,   stock:60, img:IMG+'1584305574647-0cc949a2bb9f'+q80, emoji:'🧼'},
  {id:25, type:'conso', nom:'Shampooing',     cat:'hygiene',    prix:1800,  stock:18, img:IMG+'1631729371254-42c2892f0e6e'+q80, emoji:'🧴'},
  // ── Consommation : Surgelés ────────────────────────────
  {id:26, type:'conso', nom:'Poulet surgelé', cat:'surgeles',   prix:4500,  stock:10, img:IMG+'1587593810167-a84920ea0781'+q80, emoji:'🍗'},
  {id:27, type:'conso', nom:'Poisson fumé',   cat:'surgeles',   prix:2800,  stock:0,  img:IMG+'1544551763-46a013bb70d5'+q80, emoji:'🐟'},
  // ── Accessoires : Salon ──────────────────────────────────
  {id:28, type:'accessoire', nom:'Canapé 3 places',   cat:'salon',       prix:85000,  stock:5,  img:IMG+'1555041469-a586c61ea9bc'+q80, emoji:'🛋️'},
  {id:29, type:'accessoire', nom:'Télé LED 55"',      cat:'salon',       prix:120000, stock:8,  img:IMG+'1593305841991-05c297ba4575'+q80, emoji:'📺'},
  {id:30, type:'accessoire', nom:'Table basse',       cat:'salon',       prix:25000,  stock:12, img:IMG+'1583847268964-b28dc8f51f92'+q80, emoji:'🛋️'},
  {id:31, type:'accessoire', nom:'Climatiseur 1.5CV', cat:'salon',       prix:180000, stock:3,  img:IMG+'1580595999172-787970a962d9'+q80, emoji:'❄️'},
  // ── Accessoires : Chambre ──────────────────────────────
  {id:32, type:'accessoire', nom:'Lit 2 places',      cat:'chambre',     prix:65000,  stock:6,  img:IMG+'1540518614369-27d39b9d2d36'+q80, emoji:'🛏️'},
  {id:33, type:'accessoire', nom:'Armoire 3 portes',  cat:'chambre',     prix:55000,  stock:4,  img:IMG+'1594026112284-02bb6f3352fe'+q80, emoji:'🛎️'},
  {id:34, type:'accessoire', nom:'Matelas mousse',    cat:'chambre',     prix:30000,  stock:10, img:IMG+'1631049307264-da0ec9d70304'+q80, emoji:'🧸'},
  // ── Accessoires : Téléphones ────────────────────────────
  {id:35, type:'accessoire', nom:'iPhone 14',          cat:'telephone',   prix:450000, stock:5,  img:IMG+'1632661674596-df8be070a5c5'+q80, emoji:'📱'},
  {id:36, type:'accessoire', nom:'Samsung Galaxy A54', cat:'telephone',   prix:180000, stock:12, img:IMG+'1610945265064-0e34e5519bbf'+q80, emoji:'📲'},
  {id:37, type:'accessoire', nom:'Tecno Camon 20',     cat:'telephone',   prix:95000,  stock:20, img:IMG+'1511707171634-5f897ff02aa9'+q80, emoji:'📵'},
  {id:38, type:'accessoire', nom:'Chargeur rapide',    cat:'telephone',   prix:8000,   stock:0,  img:IMG+'1625831986890-8f2e8a69d2d7'+q80, emoji:'🔋'},
  // ── Accessoires : Informatique ─────────────────────────
  {id:39, type:'accessoire', nom:'Laptop HP 15"',     cat:'informatique',prix:320000, stock:4,  img:IMG+'1496181133206-80ce9b88a853'+q80, emoji:'💻'},
  {id:40, type:'accessoire', nom:'Imprimante Canon',  cat:'informatique',prix:75000,  stock:7,  img:IMG+'1612815292441-3b7c26c7a6e8'+q80, emoji:'🖨️'},
  {id:41, type:'accessoire', nom:'Clé USB 32GB',    cat:'informatique',prix:5000,   stock:35, img:IMG+'1558494949-ef010cbdcc31'+q80, emoji:'💾'},
  // ── Accessoires : Cuisine ───────────────────────────────
  {id:42, type:'accessoire', nom:'Réfrigérateur',     cat:'cuisine',     prix:150000, stock:3,  img:IMG+'1584568694955-f02ed8a5b813'+q80, emoji:'📦'},
  {id:43, type:'accessoire', nom:'Mixeur électrique',  cat:'cuisine',     prix:22000,  stock:15, img:IMG+'1556909114-f6e7ad7d3136'+q80, emoji:'🫧'},
  {id:44, type:'accessoire', nom:'Gazinière 4 feux',  cat:'cuisine',     prix:85000,  stock:6,  img:IMG+'1514190051997-0f6f39ca5cde'+q80, emoji:'🔥'},
  // ── Accessoires : Sacs ───────────────────────────────────
  {id:45, type:'accessoire', nom:'Sac à main cuir',   cat:'sacs',        prix:25000,  stock:14, img:IMG+'1548036328-c9fa89d128fa'+q80, emoji:'👜'},
  {id:46, type:'accessoire', nom:'Sac à dos',         cat:'sacs',        prix:18000,  stock:22, img:IMG+'1553062407-98eeb64c6a62'+q80, emoji:'🎽'},
  {id:47, type:'accessoire', nom:'Sac de voyage',    cat:'sacs',        prix:35000,  stock:8,  img:IMG+'1565026057447-bc90a3dceb87'+q80, emoji:'🧳'},
  {id:48, type:'accessoire', nom:'Sac de sport',     cat:'sacs',        prix:15000,  stock:30, img:IMG+'1587463272361-565033ae0eb8'+q80, emoji:'🎽'},
  {id:49, type:'accessoire', nom:'Porte-monnaie',    cat:'sacs',        prix:8000,   stock:40, img:IMG+'1611403119860-57c4937ef987'+q80, emoji:'👛'},
  {id:50, type:'accessoire', nom:'Sac banane',       cat:'sacs',        prix:10000,  stock:18, img:IMG+'1591348122449-02525d70a559'+q80, emoji:'👜'},
  // ── Accessoires : Sport ─────────────────────────────────
  {id:51, type:'accessoire', nom:'Ballon de foot',   cat:'sport',       prix:12000,  stock:25, img:IMG+'1614632537197-38a17061c2bd'+q80, emoji:'⚽'},
  {id:52, type:'accessoire', nom:'Vélo appartement', cat:'sport',       prix:95000,  stock:2,  img:IMG+'1544191696-15693072e0b3'+q80, emoji:'🚴'},
];

// Génération dynamique d'images qui correspondent parfaitement (via IA Pollinations)
CATALOGUE.forEach(p => {
  const prompt = encodeURIComponent(p.nom + " " + p.cat + " supermarket product aesthetic studio photography top quality");
  p.img = `https://image.pollinations.ai/prompt/${prompt}?width=400&height=400&nologo=true`;
});

let panier = [];
let catActive = 'tous';
let tabActive = 'conso'; // 'conso' | 'accessoire'

// ── Register produits/paiement/contact in sections map ────────────────
sections.produits = {title:'Nos Produits', sub:'Catalogue complet — Dramé Shop'};
sections.paiement = {title:'Paiement', sub:'Finalisez votre commande'};
sections.contact  = {title:'Contact & Livraison', sub:'Informations client et expédition'};

// ── Tab switcher ─────────────────────────────────────────────
function setTab(tab) {
  tabActive = tab;
  catActive = 'tous';

  // Toggle tab buttons
  document.getElementById('tab-conso')?.classList.toggle('active', tab === 'conso');
  document.getElementById('tab-accessoire')?.classList.toggle('active', tab === 'accessoire');

  // Toggle filter bars
  const consoFilters = document.getElementById('catFilters-conso');
  const accFilters   = document.getElementById('catFilters-accessoire');
  if (consoFilters) consoFilters.style.display = tab === 'conso' ? 'flex' : 'none';
  if (accFilters)   accFilters.style.display   = tab === 'accessoire' ? 'flex' : 'none';

  // Reset active cat button in the active filters bar
  const activeBar = document.getElementById(`catFilters-${tab}`);
  if (activeBar) {
    activeBar.querySelectorAll('.cat-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.cat === 'tous')
    );
  }

  // Clear search
  const searchEl = document.getElementById('searchProduit');
  if (searchEl) searchEl.value = '';

  renderProduits();
}

// ── Render produits ───────────────────────────────────────────
function renderProduits() {
  const q   = (document.getElementById('searchProduit')?.value || '').toLowerCase();
  const grid = document.getElementById('produitsGrid');
  if (!grid) return;

  const filtered = CATALOGUE.filter(p => {
    const matchTab    = p.type === tabActive;
    const matchCat    = catActive === 'tous' || p.cat === catActive;
    const matchSearch = p.nom.toLowerCase().includes(q);
    return matchTab && matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">🔍</span><p>Aucun produit trouvé</p></div>`;
    return;
  }

  grid.innerHTML = '';
  filtered.forEach(p => {
    const card = document.createElement('div');
    const stockClass = p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : 'ok';
    const stockLabel = p.stock === 0 ? 'Épuisé' : p.stock < 10 ? `${p.stock} restants` : 'En stock';
    card.className = 'produit-card' + (p.stock === 0 ? ' hors-stock' : '');
    card.innerHTML = `
      <div class="produit-img">
        <img src="${p.img}" alt="${p.nom}" loading="lazy"
             onerror="this.style.display='none';this.parentElement.querySelector('.produit-emoji').style.display='flex'"/>
        <div class="produit-emoji" style="display:none">${p.emoji}</div>
        <span class="produit-stock-badge ${stockClass}">${stockLabel}</span>
      </div>
      <div class="produit-body">
        <div class="produit-cat">${p.cat}</div>
        <div class="produit-nom">${p.nom}</div>
        <div class="produit-prix">${p.prix.toLocaleString('fr-FR')} <span>FCFA</span></div>
      </div>
      <div class="produit-footer">
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="changeQtyCard(${p.id},-1)">−</button>
          <div class="qty-val" id="qty-${p.id}">1</div>
          <button class="qty-btn" onclick="changeQtyCard(${p.id},+1)">+</button>
        </div>
        <button class="btn-add-cart" onclick="ajouterAuPanier(${p.id})" ${p.stock===0?'disabled':''}>
          ${p.stock===0 ? 'Épuisé' : '🛒 Ajouter'}
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function filterProduits() { renderProduits(); }

function setCat(cat) {
  catActive = cat;
  // Update only the active tab's filter bar
  const activeBar = document.getElementById(`catFilters-${tabActive}`);
  if (activeBar) {
    activeBar.querySelectorAll('.cat-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === cat);
    });
  }
  renderProduits();
}

function changeQtyCard(id, delta) {
  const el = document.getElementById(`qty-${id}`);
  if (!el) return;
  let v = parseInt(el.textContent) + delta;
  if (v < 1) v = 1;
  if (v > 99) v = 99;
  el.textContent = v;
}

// ── Panier ───────────────────────────────────────────────────
function ajouterAuPanier(id) {
  const p   = CATALOGUE.find(x => x.id === id);
  if (!p || p.stock === 0) return;
  const qtyEl = document.getElementById(`qty-${id}`);
  const qty   = qtyEl ? parseInt(qtyEl.textContent) : 1;
  const item  = panier.find(x => x.produit.id === id);
  if (item) item.qty += qty;
  else panier.push({produit: p, qty});

  // Feedback animation on button
  const btns = document.querySelectorAll(`.btn-add-cart`);
  btns.forEach(btn => {
    if (btn.onclick?.toString().includes(`(${id})`)) {
      const orig = btn.textContent;
      btn.textContent = '✅ Ajouté !';
      btn.style.background = 'linear-gradient(135deg,#10b981,#059669)';
      setTimeout(() => {
        btn.textContent = '🛒 Ajouter';
        btn.style.background = '';
      }, 1000);
    }
  });

  updateCartUI();
}

function updateCartUI() {
  const total = panier.reduce((s, x) => s + x.produit.prix * x.qty, 0);
  const count = panier.reduce((s, x) => s + x.qty, 0);

  // Cart badge in nav
  const badge = document.getElementById('cartBadge');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }

  // Floating FAB
  const fab = document.getElementById('cartFab');
  if (fab) {
    fab.style.display = count > 0 ? 'block' : 'none';
    const fabCount = document.getElementById('cartFabCount');
    const fabTotal = document.getElementById('cartFabTotal');
    if (fabCount) fabCount.textContent = count;
    if (fabTotal) fabTotal.textContent = total.toLocaleString('fr-FR');
  }

  // Panier section
  renderPanier();
  updateRecap();
}

function renderPanier() {
  const el = document.getElementById('panierItems');
  if (!el) return;
  if (panier.length === 0) {
    el.innerHTML = `<div class="empty-state"><span class="empty-icon">🛒</span><p>Votre panier est vide</p></div>`;
    return;
  }
  el.innerHTML = '';
  panier.forEach((item, i) => {
    const p   = item.produit;
    const row = document.createElement('div');
    row.className = 'panier-item';
    row.innerHTML = `
      <div class="panier-emoji">${p.emoji}</div>
      <div class="panier-info">
        <div class="panier-nom">${p.nom}</div>
        <div class="panier-unit">${p.prix.toLocaleString('fr-FR')} FCFA / unité</div>
      </div>
      <div class="panier-qty-ctrl">
        <button class="qty-btn" onclick="changePanierQty(${i},-1)">−</button>
        <div class="qty-val">${item.qty}</div>
        <button class="qty-btn" onclick="changePanierQty(${i},+1)">+</button>
      </div>
      <div class="panier-sous-total">${(p.prix * item.qty).toLocaleString('fr-FR')} <span style="font-size:10px;font-weight:500;color:var(--muted)">FCFA</span></div>
      <button class="panier-remove" onclick="retirerDuPanier(${i})" title="Retirer">✕</button>
    `;
    el.appendChild(row);
  });
}

function changePanierQty(idx, delta) {
  panier[idx].qty += delta;
  if (panier[idx].qty <= 0) panier.splice(idx, 1);
  updateCartUI();
}

function retirerDuPanier(idx) {
  panier.splice(idx, 1);
  updateCartUI();
}

function viderPanier() {
  if (panier.length === 0) return;
  panier = [];
  updateCartUI();
}

function updateRecap() {
  const sousTotal = panier.reduce((s, x) => s + x.produit.prix * x.qty, 0);
  const tva       = Math.round(sousTotal * 0.18);
  const total     = sousTotal + tva;
  const count     = panier.reduce((s, x) => s + x.qty, 0);

  const fmt = n => n.toLocaleString('fr-FR') + ' FCFA';
  const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
  set('recapSousTotal', fmt(sousTotal));
  set('recapTVA',       fmt(tva));
  set('recapTotal',     fmt(total));
  set('recapNbArticles', count + ' article' + (count > 1 ? 's' : ''));

  calcMonnaie();
}

// ── Paiement ─────────────────────────────────────────────────
let payMethod = 'especes';

function selectPayMethod(m) {
  payMethod = m;
  ['especes','carte','mobile'].forEach(k => {
    document.getElementById(`pm-${k}`)?.classList.toggle('active', k === m);
  });
  const wrap = document.getElementById('monnaieWrap');
  if (wrap) wrap.style.display = m === 'especes' ? 'flex' : 'none';
}

function calcMonnaie() {
  const recu = parseFloat(document.getElementById('montantRecu')?.value || 0);
  const total = panier.reduce((s,x) => s + x.produit.prix * x.qty, 0);
  const tva   = Math.round(total * 0.18);
  const ttc   = total + tva;
  const el    = document.getElementById('monnaieResult');
  if (!el) return;
  if (!recu) { el.className = 'monnaie-result'; return; }
  const monnaie = recu - ttc;
  el.className = 'monnaie-result show' + (monnaie < 0 ? ' neg' : '');
  el.textContent = monnaie >= 0
    ? `Monnaie à rendre : ${monnaie.toLocaleString('fr-FR')} FCFA`
    : `Montant insuffisant : manque ${Math.abs(monnaie).toLocaleString('fr-FR')} FCFA`;
}

function validerPaiement() {
  const btn = document.getElementById('btnPayer');
  const pf  = document.getElementById('payFlash');

  if (panier.length === 0) {
    if (pf) { pf.innerHTML = '<span>❌</span><span>Le panier est vide !</span>'; pf.className='flash error'; }
    return;
  }

  const total = panier.reduce((s,x) => s + x.produit.prix * x.qty, 0);
  const tva   = Math.round(total * 0.18);
  const ttc   = total + tva;

  if (payMethod === 'especes') {
    const recu = parseFloat(document.getElementById('montantRecu')?.value || 0);
    if (recu < ttc) {
      if (pf) { pf.innerHTML = `<span>❌</span><span>Montant reçu insuffisant (manque ${(ttc-recu).toLocaleString('fr-FR')} FCFA)</span>`; pf.className='flash error'; }
      return;
    }
  }

  // Success!
  if (btn) {
    btn.textContent = '✅ Paiement validé !';
    btn.style.background = 'linear-gradient(135deg,#10b981,#059669)';
    btn.disabled = true;
  }
  if (pf) {
    const count = panier.reduce((s,x)=>s+x.qty,0);
    pf.innerHTML = `<span>✅</span><span>${count} article(s) — ${ttc.toLocaleString('fr-FR')} FCFA encaissé en ${payMethod === 'especes' ? 'espèces' : payMethod === 'carte' ? 'carte bancaire' : 'Mobile Money'}</span>`;
    pf.className = 'flash success';
  }

  setTimeout(() => {
    panier = [];
    updateCartUI();
    document.getElementById('montantRecu').value = '';
    document.getElementById('monnaieResult').className = 'monnaie-result';
    if (btn) { btn.textContent = '💳 Valider le paiement'; btn.style.background=''; btn.disabled=false; }
    if (pf) setTimeout(() => { pf.className='flash hidden'; }, 3000);
  }, 2000);
}

// ── Init produits on first load ───────────────────────────────
renderProduits();

