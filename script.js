// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {

  // ========== PROGRESS BAR ==========
  window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    const progressBar = document.getElementById('progressBar');
    if (progressBar) progressBar.style.width = scrolled + "%";
  });

  // ========== BACK TO TOP ==========
  const backBtn = document.getElementById('backToTop');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ========== DARK MODE TOGGLE (enhanced to also affect new chart backgrounds) ==========
  const themeToggle = document.getElementById('themeToggle');
  let dark = false;
  function applyTheme(isDark) {
    const root = document.documentElement.style;
    if (isDark) {
      root.setProperty('--background', '#0f172a');
      root.setProperty('--text', '#e2e8f0');
      root.setProperty('--card', '#1e293b');
      root.setProperty('--border-light', '#334155');
      root.setProperty('--sidebar-bg', '#1e293b');
      root.setProperty('--hover-bg', '#2d3a5e');
      root.setProperty('--code-bg', '#0f172a');
      themeToggle.textContent = '☀️';
    } else {
      root.setProperty('--background', '#f8fafc');
      root.setProperty('--text', '#1e293b');
      root.setProperty('--card', '#ffffff');
      root.setProperty('--border-light', '#e2e8f0');
      root.setProperty('--sidebar-bg', '#ffffff');
      root.setProperty('--hover-bg', '#eef2ff');
      root.setProperty('--code-bg', '#f1f5f9');
      themeToggle.textContent = '🌙';
    }
    // Force redraw of charts to update canvas background (they will be recreated on next update anyway)
    if (typeof updateAllCharts === 'function') updateAllCharts();
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      dark = !dark;
      applyTheme(dark);
    });
  }

  // ========== SMOOTH SCROLL WITH OFFSET FOR FIXED HEADER ==========
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === "#" || !targetId) return;
      const targetElem = document.querySelector(targetId);
      if (targetElem) {
        e.preventDefault();
        const offset = 115; // header height + extra padding
        const elementPos = targetElem.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: elementPos - offset, behavior: 'smooth' });
        history.pushState(null, null, targetId);
      }
    });
  });

  // ========== SEARCH FUNCTIONALITY ==========
  const searchBox = document.getElementById('searchBox');
  function removeHighlights() {
    document.querySelectorAll('.search-highlight').forEach(el => {
      const parent = el.parentNode;
      parent.replaceChild(document.createTextNode(el.textContent), el);
      parent.normalize();
    });
  }
  function highlightFirstOccurrence(text) {
    removeHighlights();
    if (!text.trim()) return false;
    const lowerText = text.toLowerCase();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const nodeText = node.textContent;
      const idx = nodeText.toLowerCase().indexOf(lowerText);
      if (idx !== -1 && node.parentElement && !['SCRIPT', 'STYLE', 'CANVAS'].includes(node.parentElement.tagName)) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + text.length);
        const span = document.createElement('span');
        span.className = 'search-highlight';
        range.surroundContents(span);
        span.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return true;
      }
    }
    return false;
  }
  if (searchBox) {
    searchBox.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const query = searchBox.value.trim();
        if (query !== "") {
          const found = highlightFirstOccurrence(query);
          if (!found) alert(`"${query}" not found. Try 'normal', 't-test', 'chi-square', 'Mann-Whitney'.`);
        }
      }
    });
  }

  // ========== INTERACTIVE DISTRIBUTION CHARTS (using jStat + Chart.js) ==========
  // We'll define all chart instances and update functions
  let normalChart, tChart, chiChart, fChart, binChart;

  // Helper: linspace for continuous x values
  function linspace(start, end, points = 300) {
    const step = (end - start) / (points - 1);
    return Array.from({ length: points }, (_, i) => start + i * step);
  }

  // 1. Normal Distribution
  function updateNormalChart() {
    const mu = parseFloat(document.getElementById('normalMu').value);
    const sigma = parseFloat(document.getElementById('normalSigma').value);
    const alpha = parseFloat(document.getElementById('normalAlpha').value);
    document.getElementById('normalMuVal').innerText = mu;
    document.getElementById('normalSigmaVal').innerText = sigma;

    const xMin = mu - 4 * sigma;
    const xMax = mu + 4 * sigma;
    const x = linspace(xMin, xMax, 300);
    const y = x.map(v => jStat.normal.pdf(v, mu, sigma));

    const zCrit = jStat.normal.inv(1 - alpha / 2, 0, 1);
    const critLower = mu - zCrit * sigma;
    const critUpper = mu + zCrit * sigma;

    const ctx = document.getElementById('normalDistChart').getContext('2d');
    if (normalChart) normalChart.destroy();
    normalChart = new Chart(ctx, {
      type: 'line',
      data: { labels: x, datasets: [{ label: 'PDF', data: y, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.1)', borderWidth: 2, fill: true, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: true, plugins: { tooltip: { callbacks: { label: (ctx) => `f(x) = ${ctx.raw.toFixed(4)}` } }, legend: { display: false } }, scales: { x: { title: { display: true, text: 'x' } }, y: { title: { display: true, text: 'Density' } } } }
    });
    document.getElementById('normalStats').innerHTML = `📐 Critical Z: ±${zCrit.toFixed(3)} &nbsp;| μ=${mu}, σ=${sigma} &nbsp;| α=${alpha}<br>🔴 Rejection regions: x < ${critLower.toFixed(2)} or x > ${critUpper.toFixed(2)}`;
  }

  // 2. t Distribution
  function updateTChart() {
    const df = parseInt(document.getElementById('tdf').value);
    const alpha = parseFloat(document.getElementById('tAlpha').value);
    document.getElementById('tdfVal').innerText = df;
    const x = linspace(-5, 5, 300);
    const y = x.map(v => jStat.studentt.pdf(v, df));
    const tCrit = jStat.studentt.inv(1 - alpha / 2, df);
    const ctx = document.getElementById('tDistChart').getContext('2d');
    if (tChart) tChart.destroy();
    tChart = new Chart(ctx, {
      type: 'line', data: { labels: x, datasets: [{ label: 't PDF', data: y, borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,0.1)', fill: true, borderWidth: 2, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } } }
    });
    document.getElementById('tStats').innerHTML = `📐 t-critical: ±${tCrit.toFixed(3)} &nbsp;| df = ${df} &nbsp;| α = ${alpha}<br>📊 As df ↑, t → Normal(0,1)`;
  }

  // 3. Chi-square Distribution
  function updateChiChart() {
    const df = parseInt(document.getElementById('chidf').value);
    const alpha = parseFloat(document.getElementById('chiAlpha').value);
    document.getElementById('chidfVal').innerText = df;
    const xMax = Math.max(30, df + 4 * Math.sqrt(2 * df));
    const x = linspace(0, xMax, 300);
    const y = x.map(v => jStat.chisquare.pdf(v, df));
    const chiCrit = jStat.chisquare.inv(1 - alpha, df);
    const ctx = document.getElementById('chiChart').getContext('2d');
    if (chiChart) chiChart.destroy();
    chiChart = new Chart(ctx, {
      type: 'line', data: { labels: x, datasets: [{ label: 'χ² PDF', data: y, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', fill: true, borderWidth: 2, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: true }
    });
    document.getElementById('chiStats').innerHTML = `📐 χ² critical (right‑tail): ${chiCrit.toFixed(3)} &nbsp;| df = ${df} &nbsp;| α = ${alpha}<br>📈 Reject H₀ if χ² > ${chiCrit.toFixed(3)}`;
  }

  // 4. F Distribution
  function updateFChart() {
    const df1 = parseInt(document.getElementById('fdf1').value);
    const df2 = parseInt(document.getElementById('fdf2').value);
    const alpha = parseFloat(document.getElementById('fAlpha').value);
    document.getElementById('fdf1Val').innerText = df1;
    document.getElementById('fdf2Val').innerText = df2;
    const xMax = Math.min(8, jStat.f.inv(0.99, df1, df2)) * 1.2;
    const x = linspace(0.01, xMax, 300);
    const y = x.map(v => jStat.f.pdf(v, df1, df2));
    const fCrit = jStat.f.inv(1 - alpha, df1, df2);
    const ctx = document.getElementById('fDistChart').getContext('2d');
    if (fChart) fChart.destroy();
    fChart = new Chart(ctx, {
      type: 'line', data: { labels: x, datasets: [{ label: 'F PDF', data: y, borderColor: '#8b5cf6', backgroundColor: 'rgba(139,92,246,0.1)', fill: true, borderWidth: 2, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: true }
    });
    document.getElementById('fStats').innerHTML = `📐 F-critical (right‑tail): ${fCrit.toFixed(3)} &nbsp;| df₁=${df1}, df₂=${df2} &nbsp;| α=${alpha}<br>📊 Used in ANOVA / variance ratio tests.`;
  }

  // 5. Binomial Distribution (bar chart)
  function updateBinomialChart() {
    let n = parseInt(document.getElementById('binN').value);
    let p = parseFloat(document.getElementById('binP').value);
    document.getElementById('binNval').innerText = n;
    document.getElementById('binPval').innerText = p;
    const xVals = Array.from({ length: n + 1 }, (_, i) => i);
    const probs = xVals.map(k => jStat.binomial.pdf(k, n, p));
    const mean = n * p;
    const variance = n * p * (1 - p);
    const ctx = document.getElementById('binomialChart').getContext('2d');
    if (binChart) binChart.destroy();
    binChart = new Chart(ctx, {
      type: 'bar',
      data: { labels: xVals, datasets: [{ label: 'P(X = k)', data: probs, backgroundColor: '#3b82f6', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: true, scales: { y: { title: { display: true, text: 'Probability' } }, x: { title: { display: true, text: 'Number of successes (k)' } } } }
    });
    document.getElementById('binStats').innerHTML = `📊 Binomial(n=${n}, p=${p.toFixed(2)}) &nbsp;| μ = ${mean.toFixed(2)} &nbsp;| σ² = ${variance.toFixed(2)}<br>🔵 As n↑, approximates Normal if np>5 & n(1-p)>5.`;
  }

  // Attach event listeners if the corresponding DOM elements exist
  function bindInteractiveControls() {
    if (document.getElementById('normalMu')) {
      document.getElementById('normalMu').addEventListener('input', updateNormalChart);
      document.getElementById('normalSigma').addEventListener('input', updateNormalChart);
      document.getElementById('normalAlpha').addEventListener('change', updateNormalChart);
    }
    if (document.getElementById('tdf')) {
      document.getElementById('tdf').addEventListener('input', updateTChart);
      document.getElementById('tAlpha').addEventListener('change', updateTChart);
    }
    if (document.getElementById('chidf')) {
      document.getElementById('chidf').addEventListener('input', updateChiChart);
      document.getElementById('chiAlpha').addEventListener('change', updateChiChart);
    }
    if (document.getElementById('fdf1')) {
      document.getElementById('fdf1').addEventListener('input', updateFChart);
      document.getElementById('fdf2').addEventListener('input', updateFChart);
      document.getElementById('fAlpha').addEventListener('change', updateFChart);
    }
    if (document.getElementById('binN')) {
      document.getElementById('binN').addEventListener('input', updateBinomialChart);
      document.getElementById('binP').addEventListener('input', updateBinomialChart);
    }
  }

  // Initial draw of all charts (only if canvases exist)
  function initCharts() {
    if (document.getElementById('normalDistChart')) updateNormalChart();
    if (document.getElementById('tDistChart')) updateTChart();
    if (document.getElementById('chiChart')) updateChiChart();
    if (document.getElementById('fDistChart')) updateFChart();
    if (document.getElementById('binomialChart')) updateBinomialChart();
  }

  // Helper to force redraw on theme change (optional)
  window.updateAllCharts = function() {
    if (typeof updateNormalChart === 'function') {
      if (document.getElementById('normalDistChart')) updateNormalChart();
      if (document.getElementById('tDistChart')) updateTChart();
      if (document.getElementById('chiChart')) updateChiChart();
      if (document.getElementById('fDistChart')) updateFChart();
      if (document.getElementById('binomialChart')) updateBinomialChart();
    }
  };

  bindInteractiveControls();
  initCharts();
});