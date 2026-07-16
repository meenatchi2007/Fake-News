// ── DOM Refs ───────────────────────────────────────────────────────────────
const textarea       = document.getElementById('newsText');
const charCount      = document.getElementById('charCount');
const charWarning    = document.getElementById('charWarning');
const predictBtn     = document.getElementById('predictBtn');
const loading        = document.getElementById('loading');
const errorBox       = document.getElementById('errorBox');
const errorMsg       = document.getElementById('errorMsg');
const resultCard     = document.getElementById('resultCard');
const resultBadge    = document.getElementById('resultBadge');
const resultLabel    = document.getElementById('resultLabel');
const resultDesc     = document.getElementById('resultDesc');
const confidenceVal  = document.getElementById('confidenceValue');
const progressFill   = document.getElementById('progressFill');
const realProb       = document.getElementById('realProb');
const fakeProb       = document.getElementById('fakeProb');
const circleFill     = document.getElementById('circleFill');
const circleValue    = document.getElementById('circleValue');
const categoryBadge  = document.getElementById('categoryBadge');
const suspSection    = document.getElementById('suspiciousSection');
const suspWords      = document.getElementById('suspiciousWords');
const historyList    = document.getElementById('historyList');
const statTotal      = document.getElementById('statTotal');
const statReal       = document.getElementById('statReal');
const statFake       = document.getElementById('statFake');
const noDataMsg      = document.getElementById('noDataMsg');
const themeToggle    = document.getElementById('themeToggle');
const micBtn         = document.getElementById('micBtn');
const step1          = document.getElementById('step1');
const step2          = document.getElementById('step2');
const step3          = document.getElementById('step3');

// ── State ──────────────────────────────────────────────────────────────────
let pieChart = null;
let barChart = null;
let lastResult = null;
let lastText   = '';

// ── localStorage Helpers ───────────────────────────────────────────────────
function getHistory() {
  try { return JSON.parse(localStorage.getItem('fnd_history') || '[]'); }
  catch { return []; }
}
function saveHistory(arr) {
  localStorage.setItem('fnd_history', JSON.stringify(arr));
}

// ── Theme ──────────────────────────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem('fnd_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  themeToggle.querySelector('.theme-icon').textContent = saved === 'dark' ? '🌙' : '☀️';
}
themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('fnd_theme', next);
  themeToggle.querySelector('.theme-icon').textContent = next === 'dark' ? '🌙' : '☀️';
  rebuildCharts();
});

// ── Language ───────────────────────────────────────────────────────────────
const LANGS = {
  en: {
    appTitle:'Fake News Detector', subtitle:'Powered by Machine Learning · Logistic Regression + TF-IDF',
    inputLabel:'Paste your news article below', btnClear:'Clear', btnAnalyze:'Analyze Article',
    analyzing:'Analyzing article…', confidence:'Confidence', realNews:'Real News', fakeNews:'Fake News',
    share:'Share:', export:'Export:', dashboard:'Analytics Dashboard', distribution:'Distribution',
    history:'History', historyTitle:'Prediction History', clearHistory:'Clear History',
    noHistory:'No predictions yet. Analyze an article to get started.',
    statTotal:'Total Analyses', statReal:'Real News', statFake:'Fake News',
    awarenessTitle:'Fake News Awareness Tips',
    tip1Title:'Check the Source', tip1:"Verify the website's credibility and look for an \"About\" page.",
    tip2Title:'Check the Date',   tip2:'Old news stories are often recirculated as if they are new.',
    tip3Title:'Read Beyond Headlines', tip3:'Headlines can be misleading. Read the full article carefully.',
    tip4Title:'Cross-Check Sources',   tip4:'Verify the story with multiple reputable news organizations.',
    tip5Title:'Watch Your Emotions',   tip5:'Fake news is designed to provoke strong emotional reactions.',
    tip6Title:'Think Critically',      tip6:'Ask yourself: Is this too good (or bad) to be true?'
  },
  ta: {
    appTitle:'போலி செய்தி கண்டறிவி', subtitle:'இயந்திர கற்றல் மூலம் இயக்கப்படுகிறது',
    inputLabel:'உங்கள் செய்தியை இங்கே ஒட்டவும்', btnClear:'அழி', btnAnalyze:'பகுப்பாய்வு செய்',
    analyzing:'பகுப்பாய்வு செய்கிறது…', confidence:'நம்பகத்தன்மை', realNews:'உண்மை செய்தி', fakeNews:'போலி செய்தி',
    share:'பகிர்:', export:'ஏற்றுமதி:', dashboard:'பகுப்பாய்வு டாஷ்போர்டு', distribution:'விநியோகம்',
    history:'வரலாறு', historyTitle:'கணிப்பு வரலாறு', clearHistory:'வரலாற்றை அழி',
    noHistory:'இன்னும் கணிப்புகள் இல்லை.', statTotal:'மொத்த பகுப்பாய்வுகள்',
    statReal:'உண்மை செய்தி', statFake:'போலி செய்தி', awarenessTitle:'போலி செய்தி விழிப்புணர்வு',
    tip1Title:'ஆதாரத்தை சரிபார்க்கவும்', tip1:'வலைத்தளத்தின் நம்பகத்தன்மையை சரிபார்க்கவும்.',
    tip2Title:'தேதியை சரிபார்க்கவும்', tip2:'பழைய செய்திகள் புதியதாக பரப்பப்படுகின்றன.',
    tip3Title:'தலைப்புக்கு அப்பால் படிக்கவும்', tip3:'தலைப்புகள் தவறாக வழிநடத்தலாம்.',
    tip4Title:'பல ஆதாரங்களை சரிபார்க்கவும்', tip4:'பல நம்பகமான செய்தி நிறுவனங்களுடன் சரிபார்க்கவும்.',
    tip5Title:'உணர்ச்சிகளை கவனிக்கவும்', tip5:'போலி செய்திகள் வலுவான உணர்ச்சிகளை தூண்டுகின்றன.',
    tip6Title:'விமர்சன சிந்தனை', tip6:'இது உண்மையாக இருக்க முடியுமா என்று கேளுங்கள்.'
  },
  hi: {
    appTitle:'फेक न्यूज़ डिटेक्टर', subtitle:'मशीन लर्निंग द्वारा संचालित',
    inputLabel:'अपना समाचार लेख यहाँ पेस्ट करें', btnClear:'साफ करें', btnAnalyze:'विश्लेषण करें',
    analyzing:'विश्लेषण हो रहा है…', confidence:'विश्वास', realNews:'असली खबर', fakeNews:'नकली खबर',
    share:'साझा करें:', export:'निर्यात:', dashboard:'एनालिटिक्स डैशबोर्ड', distribution:'वितरण',
    history:'इतिहास', historyTitle:'भविष्यवाणी इतिहास', clearHistory:'इतिहास साफ करें',
    noHistory:'अभी तक कोई भविष्यवाणी नहीं।', statTotal:'कुल विश्लेषण',
    statReal:'असली खबर', statFake:'नकली खबर', awarenessTitle:'फेक न्यूज़ जागरूकता',
    tip1Title:'स्रोत जांचें', tip1:'वेबसाइट की विश्वसनीयता सत्यापित करें।',
    tip2Title:'तारीख जांचें', tip2:'पुरानी खबरें अक्सर नई के रूप में फैलाई जाती हैं।',
    tip3Title:'हेडलाइन से आगे पढ़ें', tip3:'हेडलाइन भ्रामक हो सकती हैं।',
    tip4Title:'स्रोतों की जांच करें', tip4:'कई विश्वसनीय समाचार संगठनों से सत्यापित करें।',
    tip5Title:'भावनाओं पर ध्यान दें', tip5:'फेक न्यूज़ मजबूत भावनात्मक प्रतिक्रियाएं उत्पन्न करती है।',
    tip6Title:'आलोचनात्मक सोचें', tip6:'खुद से पूछें: क्या यह सच हो सकता है?'
  }
};
let currentLang = localStorage.getItem('fnd_lang') || 'en';

function applyLang(lang) {
  currentLang = lang;
  localStorage.setItem('fnd_lang', lang);
  const t = LANGS[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key] !== undefined) el.textContent = t[key];
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-lang') === lang);
  });
}
document.querySelectorAll('.lang-btn').forEach(b => {
  b.addEventListener('click', () => applyLang(b.getAttribute('data-lang')));
});

// ── Suspicious Words ───────────────────────────────────────────────────────
const SUSPICIOUS = [
  'breaking','shocking','secret','miracle','100% true','you won\'t believe',
  'they don\'t want you','wake up','share before deleted','exposed','urgent',
  'exclusive','proof','warning','alert','conspiracy','hoax','fake','fraud',
  'mainstream media','deep state','cover up','cover-up','bombshell'
];

function detectSuspicious(text) {
  const lower = text.toLowerCase();
  return SUSPICIOUS.filter(w => lower.includes(w));
}

// ── Category Detection ─────────────────────────────────────────────────────
const CATEGORIES = {
  Technology:    ['technology','software','ai','robot','cyber','internet','app','digital','computer','hack','data','tech'],
  Politics:      ['government','president','election','senate','congress','democrat','republican','minister','parliament','vote','policy','political'],
  Sports:        ['football','cricket','basketball','tennis','olympic','match','tournament','player','team','score','championship','league'],
  Health:        ['vaccine','virus','covid','cancer','hospital','doctor','medicine','health','disease','treatment','drug','pandemic'],
  Business:      ['stock','market','economy','trade','company','startup','investment','finance','bank','profit','revenue','gdp'],
  Entertainment: ['movie','film','celebrity','music','actor','actress','award','hollywood','bollywood','singer','concert','show']
};

function detectCategory(text) {
  const lower = text.toLowerCase();
  let best = 'General', bestScore = 0;
  for (const [cat, keywords] of Object.entries(CATEGORIES)) {
    const score = keywords.filter(k => lower.includes(k)).length;
    if (score > bestScore) { bestScore = score; best = cat; }
  }
  return best;
}

// ── Character Counter ──────────────────────────────────────────────────────
textarea.addEventListener('input', () => {
  const n = textarea.value.length;
  charCount.textContent = `${n.toLocaleString()} character${n !== 1 ? 's' : ''}`;
  if (charWarning) charWarning.classList.toggle('hidden', n === 0 || n >= 30);
});

// ── Clear Input ────────────────────────────────────────────────────────────
function clearInput() {
  textarea.value = '';
  charCount.textContent = '0 characters';
  if (charWarning) charWarning.classList.add('hidden');
  hide(resultCard);
  hide(errorBox);
  textarea.focus();
}

// ── Loading Steps Animation ────────────────────────────────────────────────
let stepTimer = null;
function startSteps() {
  let s = 0;
  const steps = [step1, step2, step3];
  steps.forEach(st => st && st.classList.remove('active'));
  if (step1) step1.classList.add('active');
  stepTimer = setInterval(() => {
    s++;
    if (s < steps.length) {
      steps.forEach(st => st && st.classList.remove('active'));
      steps[s] && steps[s].classList.add('active');
    }
  }, 600);
}
function stopSteps() {
  clearInterval(stepTimer);
  [step1, step2, step3].forEach(st => st && st.classList.remove('active'));
}

// ── Predict ────────────────────────────────────────────────────────────────
async function predict() {
  const text = textarea.value.trim();
  hide(resultCard);
  hide(errorBox);

  if (!text) { showError('Please paste a news article before analyzing.'); return; }
  if (text.length < 30) { showError('Article is too short. Please provide more text for accurate analysis.'); return; }

  setLoading(true);
  startSteps();

  try {
    const res  = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    if (!res.ok) { showError(data.error || 'Server error. Please try again.'); return; }

    lastResult = data;
    lastText   = text;

    // Save to localStorage
    saveToHistory(text, data);

    showResult(data, text);
  } catch {
    showError('Network error. Make sure the Flask server is running.');
  } finally {
    stopSteps();
    setLoading(false);
  }
}

// ── Save to History ────────────────────────────────────────────────────────
function saveToHistory(text, data) {
  const history = getHistory();
  const entry = {
    text:       text.slice(0, 300),
    result:     data.prediction,
    confidence: data.confidence,
    real_prob:  data.real_prob,
    fake_prob:  data.fake_prob,
    category:   detectCategory(text),
    date:       new Date().toLocaleString()
  };
  history.unshift(entry);           // newest first
  if (history.length > 50) history.pop();  // cap at 50
  saveHistory(history);
  renderHistory();
  updateStats();
  updateCharts();
}

// ── Show Result ────────────────────────────────────────────────────────────
function showResult(data, text) {
  const isReal = data.prediction === 'REAL';

  // Category
  const cat = detectCategory(text);
  categoryBadge.textContent = cat;

  // Badge & label
  resultBadge.textContent = isReal ? '✅' : '❌';
  resultLabel.textContent = isReal ? 'Real News' : 'Fake News';
  resultLabel.className   = `result-label ${isReal ? 'real' : 'fake'}`;
  resultDesc.textContent  = isReal
    ? 'This article appears to be credible and factual based on our analysis.'
    : 'This article shows patterns commonly associated with misinformation.';

  // Linear bar
  confidenceVal.textContent = `${data.confidence}%`;
  progressFill.className    = `progress-fill ${isReal ? 'real' : 'fake'}`;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    progressFill.style.width = `${data.confidence}%`;
  }));

  // Circular meter
  const circumference = 314;
  const offset = circumference - (data.confidence / 100) * circumference;
  circleFill.style.stroke          = isReal ? '#22c55e' : '#ef4444';
  circleFill.style.strokeDashoffset = String(offset);
  circleValue.textContent           = `${data.confidence}%`;

  // Probs
  realProb.textContent = `${data.real_prob}%`;
  fakeProb.textContent = `${data.fake_prob}%`;

  // Suspicious words
  const found = detectSuspicious(text);
  if (found.length > 0) {
    suspWords.innerHTML = found.map(w => `<span class="sus-tag">${w}</span>`).join('');
    show(suspSection);
  } else {
    hide(suspSection);
  }

  show(resultCard);
}

// ── Render History ─────────────────────────────────────────────────────────
function renderHistory() {
  const history = getHistory();
  if (history.length === 0) {
    historyList.innerHTML = `<div class="empty-history">${LANGS[currentLang].noHistory}</div>`;
    return;
  }
  historyList.innerHTML = history.map((item, i) => `
    <div class="history-item ${item.result === 'REAL' ? 'real' : 'fake'}">
      <div class="history-badge">${item.result === 'REAL' ? '✅' : '❌'}</div>
      <div class="history-body">
        <div class="history-preview">${escHtml(item.text.slice(0, 120))}${item.text.length > 120 ? '…' : ''}</div>
        <div class="history-meta">
          <span class="history-result ${item.result === 'REAL' ? 'real' : 'fake'}">${item.result}</span>
          <span class="history-conf">${item.confidence}% confidence</span>
          <span class="history-cat">${item.category || 'General'}</span>
          <span class="history-date">${item.date}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ── Update Stats Cards ─────────────────────────────────────────────────────
function updateStats() {
  const history = getHistory();
  const total   = history.length;
  const real    = history.filter(h => h.result === 'REAL').length;
  const fake    = total - real;
  animateCounter(statTotal, total);
  animateCounter(statReal,  real);
  animateCounter(statFake,  fake);
}

function animateCounter(el, target) {
  if (!el) return;
  const start    = parseInt(el.textContent) || 0;
  const duration = 600;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    el.textContent = Math.round(start + (target - start) * progress);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Charts ─────────────────────────────────────────────────────────────────
function getChartColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text:    isDark ? '#94a3b8' : '#4b5563',
    grid:    isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    real:    '#22c55e',
    fake:    '#ef4444',
    realBg:  'rgba(34,197,94,0.7)',
    fakeBg:  'rgba(239,68,68,0.7)'
  };
}

function updateCharts() {
  const history = getHistory();
  const total   = history.length;
  const real    = history.filter(h => h.result === 'REAL').length;
  const fake    = total - real;

  if (noDataMsg) noDataMsg.style.display = total === 0 ? 'block' : 'none';
  if (total === 0) return;

  const c = getChartColors();

  // ── Pie Chart ──
  if (pieChart) pieChart.destroy();
  const pieCtx = document.getElementById('pieChart').getContext('2d');
  pieChart = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
      labels: ['Real News', 'Fake News'],
      datasets: [{ data: [real, fake], backgroundColor: [c.realBg, c.fakeBg], borderColor: [c.real, c.fake], borderWidth: 2 }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: c.text, font: { size: 12 } } }
      },
      cutout: '60%'
    }
  });

  // ── Bar Chart — last 7 entries ──
  const last7   = history.slice(0, 7).reverse();
  const labels  = last7.map((_, i) => `#${history.length - last7.length + i + 1}`);
  const barData = last7.map(h => h.confidence);
  const barColors = last7.map(h => h.result === 'REAL' ? c.realBg : c.fakeBg);
  const barBorders = last7.map(h => h.result === 'REAL' ? c.real : c.fake);

  if (barChart) barChart.destroy();
  const barCtx = document.getElementById('barChart').getContext('2d');
  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Confidence %',
        data: barData,
        backgroundColor: barColors,
        borderColor: barBorders,
        borderWidth: 2,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { min: 0, max: 100, ticks: { color: c.text }, grid: { color: c.grid } },
        x: { ticks: { color: c.text }, grid: { color: c.grid } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function rebuildCharts() {
  const history = getHistory();
  if (history.length > 0) updateCharts();
}

// ── Clear History ──────────────────────────────────────────────────────────
function clearHistory() {
  localStorage.removeItem('fnd_history');
  renderHistory();
  updateStats();
  if (pieChart) { pieChart.destroy(); pieChart = null; }
  if (barChart) { barChart.destroy(); barChart = null; }
  if (noDataMsg) noDataMsg.style.display = 'block';
}

// ── Speech to Text ─────────────────────────────────────────────────────────
let recognition = null;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.continuous    = false;
  recognition.interimResults = false;
  recognition.lang          = 'en-US';

  recognition.onresult = e => {
    textarea.value += e.results[0][0].transcript + ' ';
    textarea.dispatchEvent(new Event('input'));
  };
  recognition.onend = () => micBtn && micBtn.classList.remove('recording');
  recognition.onerror = () => micBtn && micBtn.classList.remove('recording');
}

if (micBtn) {
  micBtn.addEventListener('click', () => {
    if (!recognition) { alert('Speech recognition not supported in this browser.'); return; }
    if (micBtn.classList.contains('recording')) {
      recognition.stop();
      micBtn.classList.remove('recording');
    } else {
      recognition.start();
      micBtn.classList.add('recording');
    }
  });
}

// ── Share ──────────────────────────────────────────────────────────────────
function shareTwitter() {
  if (!lastResult) return;
  const text = encodeURIComponent(`I just analyzed a news article: it's ${lastResult.prediction} with ${lastResult.confidence}% confidence! #FakeNewsDetector`);
  window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
}
function shareLinkedIn() {
  const url = encodeURIComponent(window.location.href);
  window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank');
}
function copyLink() {
  navigator.clipboard.writeText(window.location.href).then(() => {
    const btn = document.querySelector('.share-btn.copy');
    if (btn) { const orig = btn.textContent; btn.textContent = '✅ Copied!'; setTimeout(() => btn.textContent = orig, 2000); }
  });
}

// ── Export PDF ─────────────────────────────────────────────────────────────
function exportPDF() {
  if (!lastResult) { alert('Please analyze an article first.'); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFontSize(18); doc.text('Fake News Detector - Result', 20, 20);
  doc.setFontSize(12);
  doc.text(`Result     : ${lastResult.prediction}`, 20, 40);
  doc.text(`Confidence : ${lastResult.confidence}%`, 20, 52);
  doc.text(`Real Prob  : ${lastResult.real_prob}%`, 20, 64);
  doc.text(`Fake Prob  : ${lastResult.fake_prob}%`, 20, 76);
  doc.text(`Category   : ${detectCategory(lastText)}`, 20, 88);
  doc.text(`Date       : ${new Date().toLocaleString()}`, 20, 100);
  doc.setFontSize(10);
  const preview = lastText.slice(0, 200);
  const lines = doc.splitTextToSize(`Article: ${preview}...`, 170);
  doc.text(lines, 20, 116);
  doc.save('fake-news-result.pdf');
}

// ── Save Image ─────────────────────────────────────────────────────────────
function saveImage() {
  if (!lastResult) { alert('Please analyze an article first.'); return; }
  html2canvas(resultCard, { backgroundColor: null, scale: 2 }).then(canvas => {
    const a = document.createElement('a');
    a.download = 'fake-news-result.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  });
}

// ── Export CSV ─────────────────────────────────────────────────────────────
function exportCSV() {
  const history = getHistory();
  if (history.length === 0) { alert('No history to export.'); return; }
  const header = 'Date,Result,Confidence,Real%,Fake%,Category,Article Preview\n';
  const rows = history.map(h =>
    `"${h.date}","${h.result}","${h.confidence}","${h.real_prob}","${h.fake_prob}","${h.category || 'General'}","${h.text.replace(/"/g, '""').slice(0, 100)}"`
  ).join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'fake-news-history.csv';
  a.click();
}

// ── Helpers ────────────────────────────────────────────────────────────────
function show(el) { if (el) el.classList.remove('hidden'); }
function hide(el) { if (el) el.classList.add('hidden'); }
function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function showError(msg) { if (errorMsg) errorMsg.textContent = msg; show(errorBox); }
function setLoading(on) {
  if (predictBtn) predictBtn.disabled = on;
  on ? show(loading) : hide(loading);
}

// ── Ctrl+Enter ─────────────────────────────────────────────────────────────
textarea.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) predict();
});

// ── Init on page load ──────────────────────────────────────────────────────
initTheme();
applyLang(currentLang);
renderHistory();
updateStats();
updateCharts();
