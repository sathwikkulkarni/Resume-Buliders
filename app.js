// ══════════════════════════════════════════════════════════
//  app.js — Resume Builder renderer logic
// ══════════════════════════════════════════════════════════

// ── State ──────────────────────────────────────────────────
const state = {
  template: 'classic',
  name: '', title: '', email: '', phone: '',
  location: '', link: '', summary: '',
  education: [],
  experience: [],
  projects: [],
  skills: [],
  achievements: [],
};

let counters = { edu: 0, exp: 0, proj: 0, ach: 0 };

// ── Helpers ────────────────────────────────────────────────
function esc(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

function ph(val, fallback) {
  return val && val.trim()
    ? esc(val)
    : `<span class="r-placeholder">${fallback}</span>`;
}

function showToast(msg = '✓ Done') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

// ── Template switcher ──────────────────────────────────────
document.querySelectorAll('.tpl-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tpl-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.template = tab.dataset.tpl;
    render();
  });
});

// ── Top-level field watchers (no validation needed) ───────────────────────────────
['name', 'title', 'location', 'summary'].forEach(field => {
  const el = document.getElementById('f-' + field);
  if (el) el.addEventListener('input', () => { state[field] = el.value; render(); });
});

// ── Section add buttons ────────────────────────────────────
document.getElementById('add-edu').addEventListener('click', () => {
  state.education.push({ id: ++counters.edu, degree: '', school: '', year: '', grade: '' });
  renderEduForm(); render();
});
document.getElementById('add-exp').addEventListener('click', () => {
  state.experience.push({ id: ++counters.exp, role: '', company: '', period: '', desc: '' });
  renderExpForm(); render();
});
document.getElementById('add-proj').addEventListener('click', () => {
  state.projects.push({ id: ++counters.proj, name: '', tech: '', desc: '' });
  renderProjForm(); render();
});
document.getElementById('add-ach').addEventListener('click', () => {
  state.achievements.push({ id: ++counters.ach, text: '' });
  renderAchForm(); render();
});

// ══════════════════════════════════════════════════════════
//  VALIDATION
// ══════════════════════════════════════════════════════════

function setFieldState(inputEl, hintEl, isInvalid, isEmpty) {
  if (isEmpty) {
    inputEl.classList.remove('field-invalid', 'field-valid');
    hintEl.classList.remove('show', 'error', 'ok');
  } else if (isInvalid) {
    inputEl.classList.add('field-invalid'); inputEl.classList.remove('field-valid');
    hintEl.classList.add('show', 'error'); hintEl.classList.remove('ok');
  } else {
    inputEl.classList.add('field-valid'); inputEl.classList.remove('field-invalid');
    hintEl.classList.remove('show', 'error', 'ok');
  }
}

// ── Email ──
const emailInput = document.getElementById('f-email');
const emailHint  = document.getElementById('email-hint');
emailInput.addEventListener('input', () => {
  const v = emailInput.value.trim();
  const invalid = v.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  setFieldState(emailInput, emailHint, invalid, v.length === 0);
  state.email = invalid ? '' : v;
  render();
});

// ── Phone ──
const phoneInput = document.getElementById('f-phone');
const phoneHint  = document.getElementById('phone-hint');

phoneInput.addEventListener('keydown', e => {
  const nav = ['Backspace','Delete','Tab','Escape','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
  if (nav.includes(e.key)) return;
  if ((e.ctrlKey || e.metaKey) && ['a','c','v','x'].includes(e.key.toLowerCase())) return;
  if (/^[\d\+\s\-\(\)]$/.test(e.key)) return;
  e.preventDefault();
});

phoneInput.addEventListener('input', () => {
  const cleaned = phoneInput.value.replace(/[^\d\+\s\-\(\)]/g, '');
  if (phoneInput.value !== cleaned) phoneInput.value = cleaned;
  const v = cleaned.trim();
  const invalid = v.length > 0 && !/^\+?[\d\s\-\(\)]{7,16}$/.test(v);
  setFieldState(phoneInput, phoneHint, invalid, v.length === 0);
  state.phone = invalid ? '' : cleaned;
  render();
});

// ── LinkedIn / URL ──
const linkInput = document.getElementById('f-link');
const linkHint  = document.getElementById('link-hint');
linkInput.addEventListener('input', () => {
  const v = linkInput.value.trim();
  let invalid = false;
  if (v.length > 0) {
    const liPattern   = /^(https?:\/\/)?(www\.)?linkedin\.com\/in\/[\w\-]+\/?$/i;
    const urlPattern  = /^(https?:\/\/)[\w\-]+(\.[\w\-]+)+(\/\S*)?$/i;
    const barePattern = /^[\w\-]+(\.[\w\-]+)+(\/\S*)?$/i;
    invalid = !liPattern.test(v) && !urlPattern.test(v) && !barePattern.test(v);
    if (invalid && /linkedin/i.test(v)) {
      linkHint.textContent = '⚠ Use format: linkedin.com/in/yourname';
    } else if (invalid) {
      linkHint.textContent = '⚠ Enter a valid URL (e.g. linkedin.com/in/you or https://yoursite.com)';
    }
  }
  setFieldState(linkInput, linkHint, invalid, v.length === 0);
  state.link = invalid ? '' : v;
  render();
});

// ── CGPA validation (delegated on edu-list) ──
document.getElementById('edu-list').addEventListener('keydown', e => {
  const inp = e.target;
  if (inp.dataset.validate !== 'cgpa') return;
  const nav = ['Backspace','Delete','Tab','Escape','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];
  if (nav.includes(e.key)) return;
  if ((e.ctrlKey || e.metaKey) && ['a','c','v','x'].includes(e.key.toLowerCase())) return;
  if (/^[\d\.]$/.test(e.key)) return;
  e.preventDefault();
});

document.getElementById('edu-list').addEventListener('input', e => {
  const inp = e.target;
  if (inp.dataset.validate !== 'cgpa') return;

  let cleaned = inp.value.replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');
  if (inp.value !== cleaned) inp.value = cleaned;

  const hint = document.getElementById('cgpa-hint-' + inp.dataset.id);
  if (!hint) return;

  const v = cleaned.trim();
  if (v === '' || v === '.') {
    inp.classList.remove('field-invalid', 'field-valid');
    hint.classList.remove('show');
    const item = state[inp.dataset.arr].find(x => x.id === +inp.dataset.id);
    if (item) { item[inp.dataset.field] = v; render(); }
    return;
  }

  const num = parseFloat(v);
  const isInvalid = isNaN(num) || num < 0 || num > 10;
  setFieldState(inp, hint, isInvalid, false);

  const item = state[inp.dataset.arr].find(x => x.id === +inp.dataset.id);
  if (item) { item[inp.dataset.field] = isInvalid ? '' : v; render(); }
});
function addSkill() {
  const inp = document.getElementById('skill-input');
  const val = inp.value.trim();
  if (!val) return;
  val.split(',').forEach(s => {
    const t = s.trim();
    if (t && !state.skills.includes(t)) state.skills.push(t);
  });
  inp.value = '';
  renderSkillTags();
  render();
}

document.getElementById('btn-add-skill').addEventListener('click', addSkill);
document.getElementById('skill-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); addSkill(); }
});

function removeSkill(skill) {
  state.skills = state.skills.filter(s => s !== skill);
  renderSkillTags();
  render();
}

function renderSkillTags() {
  document.getElementById('skills-tags').innerHTML = state.skills
    .map(s => `<span class="skill-tag">${esc(s)}<button data-skill="${esc(s)}">×</button></span>`)
    .join('');
  // event delegation
  document.getElementById('skills-tags').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => removeSkill(btn.dataset.skill));
  });
}

// ── Dynamic form renderers ─────────────────────────────────
function renderEduForm() {
  const el = document.getElementById('edu-list');
  el.innerHTML = state.education.map(e => `
    <div class="dynamic-card" data-id="${e.id}" data-type="edu">
      <button class="card-remove" data-id="${e.id}" data-type="edu">×</button>
      <div class="form-row mb8">
        <div><label>Degree / Program</label>
          <input type="text" value="${esc(e.degree)}" placeholder="B.Tech Computer Science" data-field="degree" data-id="${e.id}" data-arr="education"></div>
        <div><label>Year / Period</label>
          <input type="text" value="${esc(e.year)}" placeholder="2021 – 2025" data-field="year" data-id="${e.id}" data-arr="education"></div>
      </div>
      <div class="form-row">
        <div><label>Institution</label>
          <input type="text" value="${esc(e.school)}" placeholder="Anna University" data-field="school" data-id="${e.id}" data-arr="education"></div>
        <div><label>Grade / CGPA</label>
          <input type="text" inputmode="decimal" value="${esc(e.grade)}" placeholder="e.g. 8.7" data-field="grade" data-id="${e.id}" data-arr="education" data-validate="cgpa">
          <div class="field-hint error" id="cgpa-hint-${e.id}">⚠ Enter a number between 0 and 10</div>
        </div>
      </div>
    </div>`).join('');
  attachCardEvents(el);
}

function renderExpForm() {
  const el = document.getElementById('exp-list');
  el.innerHTML = state.experience.map(e => `
    <div class="dynamic-card" data-id="${e.id}">
      <button class="card-remove" data-id="${e.id}" data-type="exp">×</button>
      <div class="form-row mb8">
        <div><label>Role / Position</label>
          <input type="text" value="${esc(e.role)}" placeholder="Software Intern" data-field="role" data-id="${e.id}" data-arr="experience"></div>
        <div><label>Period</label>
          <input type="text" value="${esc(e.period)}" placeholder="Jun – Aug 2024" data-field="period" data-id="${e.id}" data-arr="experience"></div>
      </div>
      <div class="mb8"><label>Company</label>
        <input type="text" value="${esc(e.company)}" placeholder="Tata Consultancy Services" data-field="company" data-id="${e.id}" data-arr="experience"></div>
      <div><label>Description</label>
        <textarea placeholder="Key responsibilities and achievements..." data-field="desc" data-id="${e.id}" data-arr="experience">${esc(e.desc)}</textarea></div>
    </div>`).join('');
  attachCardEvents(el);
}

function renderProjForm() {
  const el = document.getElementById('proj-list');
  el.innerHTML = state.projects.map(p => `
    <div class="dynamic-card" data-id="${p.id}">
      <button class="card-remove" data-id="${p.id}" data-type="proj">×</button>
      <div class="form-row mb8">
        <div><label>Project Name</label>
          <input type="text" value="${esc(p.name)}" placeholder="Smart Attendance System" data-field="name" data-id="${p.id}" data-arr="projects"></div>
        <div><label>Technologies</label>
          <input type="text" value="${esc(p.tech)}" placeholder="Python, OpenCV, Flask" data-field="tech" data-id="${p.id}" data-arr="projects"></div>
      </div>
      <div><label>Description</label>
        <textarea placeholder="What it does, your role, impact..." data-field="desc" data-id="${p.id}" data-arr="projects">${esc(p.desc)}</textarea></div>
    </div>`).join('');
  attachCardEvents(el);
}

function renderAchForm() {
  const el = document.getElementById('ach-list');
  el.innerHTML = state.achievements.map(a => `
    <div class="dynamic-card" data-id="${a.id}">
      <button class="card-remove" data-id="${a.id}" data-type="ach">×</button>
      <label>Achievement</label>
      <input type="text" value="${esc(a.text)}" placeholder="Winner, Smart India Hackathon 2024" data-field="text" data-id="${a.id}" data-arr="achievements">
    </div>`).join('');
  attachCardEvents(el);
}

/** Attach input + remove events via delegation */
function attachCardEvents(container) {
  container.querySelectorAll('input, textarea').forEach(inp => {
    if (inp.dataset.validate === 'cgpa') return; // handled by dedicated delegated listener
    inp.addEventListener('input', () => {
      const arr = state[inp.dataset.arr];
      const item = arr.find(x => x.id === +inp.dataset.id);
      if (item) { item[inp.dataset.field] = inp.value; render(); }
    });
  });
  container.querySelectorAll('.card-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = +btn.dataset.id;
      const typeMap = { edu: 'education', exp: 'experience', proj: 'projects', ach: 'achievements' };
      const arrKey = typeMap[btn.dataset.type];
      state[arrKey] = state[arrKey].filter(x => x.id !== id);
      const renderMap = { edu: renderEduForm, exp: renderExpForm, proj: renderProjForm, ach: renderAchForm };
      renderMap[btn.dataset.type]();
      render();
    });
  });
}

// ── Clear ──────────────────────────────────────────────────
window.clearAll = function () {
  Object.assign(state, {
    name: '', title: '', email: '', phone: '',
    location: '', link: '', summary: '',
    education: [], experience: [], projects: [],
    skills: [], achievements: [],
  });
  counters = { edu: 0, exp: 0, proj: 0, ach: 0 };
  ['name','title','email','phone','location','link','summary'].forEach(f => {
    const el = document.getElementById('f-' + f); if (el) el.value = '';
  });
  ['edu-list','exp-list','proj-list','ach-list','skills-tags'].forEach(id => {
    document.getElementById(id).innerHTML = '';
  });
  render();
  showToast('✓ Cleared');
};

// ── Print / PDF buttons (Electron IPC) ────────────────────
document.getElementById('btn-pdf').addEventListener('click', async () => {
  if (window.electronAPI) {
    const result = await window.electronAPI.savePDF();
    if (result.success) showToast('✓ PDF saved!');
    else if (result.error) showToast('Error: ' + result.error);
  } else {
    window.print(); // fallback for browser
  }
});

document.getElementById('btn-print').addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.printNative();
  else window.print();
});

// Listen for menu-triggered actions
if (window.electronAPI) {
  window.electronAPI.onTriggerPDF(() => document.getElementById('btn-pdf').click());
  window.electronAPI.onTriggerPrint(() => document.getElementById('btn-print').click());
}

// ══════════════════════════════════════════════════════════
//  RESUME RENDERING
// ══════════════════════════════════════════════════════════

function render() {
  const out = document.getElementById('resume-output');
  out.className = 'tpl-' + state.template;
  if (state.template === 'classic') out.innerHTML = renderClassic();
  else if (state.template === 'modern') out.innerHTML = renderModern();
  else out.innerHTML = renderMinimal();
}

// ── Shared partials ────────────────────────────────────────
function contactClassic() {
  return [
    state.email    && `<span>📧 ${esc(state.email)}</span>`,
    state.phone    && `<span>📞 ${esc(state.phone)}</span>`,
    state.location && `<span>📍 ${esc(state.location)}</span>`,
    state.link     && `<span>🔗 ${esc(state.link)}</span>`,
  ].filter(Boolean).join('') || '<span class="r-placeholder">Contact info</span>';
}

function contactMinimal() {
  return [state.email, state.phone, state.location, state.link]
    .filter(Boolean).map(esc).join(' &nbsp;·&nbsp; ')
    || '<span class="r-placeholder">email · phone · location</span>';
}

function eduItems() {
  if (!state.education.length)
    return `<div class="r-item"><span class="r-placeholder">Add your education</span></div>`;
  return state.education.map(e => `
    <div class="r-item">
      <div class="r-item-head">
        <div>
          <div class="r-item-title">${ph(e.degree, 'Degree / Program')}</div>
          <div class="r-item-sub">${ph(e.school, 'Institution')}${e.grade ? ' &nbsp;|&nbsp; ' + esc(e.grade) : ''}</div>
        </div>
        ${e.year ? `<span class="r-item-date">${esc(e.year)}</span>` : ''}
      </div>
    </div>`).join('');
}

function expItems() {
  if (!state.experience.length)
    return `<div class="r-item"><span class="r-placeholder">Add work experience</span></div>`;
  return state.experience.map(e => `
    <div class="r-item">
      <div class="r-item-head">
        <div>
          <div class="r-item-title">${ph(e.role, 'Role')}</div>
          <div class="r-item-sub">${ph(e.company, 'Company')}</div>
        </div>
        ${e.period ? `<span class="r-item-date">${esc(e.period)}</span>` : ''}
      </div>
      ${e.desc ? `<div class="r-item-desc">${esc(e.desc)}</div>` : ''}
    </div>`).join('');
}

function projItems() {
  if (!state.projects.length)
    return `<div class="r-item"><span class="r-placeholder">Add projects</span></div>`;
  return state.projects.map(p => `
    <div class="r-item">
      <div class="r-item-head">
        <div>
          <div class="r-item-title">${ph(p.name, 'Project Name')}</div>
          ${p.tech ? `<div class="r-item-sub">${esc(p.tech)}</div>` : ''}
        </div>
      </div>
      ${p.desc ? `<div class="r-item-desc">${esc(p.desc)}</div>` : ''}
    </div>`).join('');
}

function achItems() {
  return state.achievements.map(a =>
    `<div class="r-item"><div class="r-item-title">🏆 ${ph(a.text, 'Achievement')}</div></div>`
  ).join('');
}

// ──── Classic template ─────────────────────────────────────
function renderClassic() {
  const skills = state.skills.length
    ? state.skills.map(s => `<span class="skill-chip">${esc(s)}</span>`).join('')
    : `<span class="r-placeholder">Add skills</span>`;
  return `<div class="resume">
    <div class="resume-header">
      <div class="r-name">${ph(state.name, 'Your Full Name')}</div>
      <div class="r-title">${ph(state.title, 'Professional Title')}</div>
      <div class="r-contact">${contactClassic()}</div>
    </div>
    <div class="resume-body">
      ${state.summary ? `<div class="r-section"><div class="r-section-title">Summary</div><div class="r-summary">${esc(state.summary)}</div></div>` : ''}
      <div class="r-section"><div class="r-section-title">Education</div>${eduItems()}</div>
      <div class="r-section"><div class="r-section-title">Experience</div>${expItems()}</div>
      <div class="r-section"><div class="r-section-title">Projects</div>${projItems()}</div>
      <div class="r-section"><div class="r-section-title">Skills</div><div class="skills-grid">${skills}</div></div>
      ${state.achievements.length ? `<div class="r-section"><div class="r-section-title">Achievements</div>${achItems()}</div>` : ''}
    </div>
  </div>`;
}

// ──── Modern template ──────────────────────────────────────
function renderModern() {
  const skills = state.skills.length
    ? `<div class="skill-dot-row">${state.skills.map(s => `<span class="skill-dot">${esc(s)}</span>`).join('')}</div>`
    : `<span class="r-placeholder" style="font-size:11px">Add skills →</span>`;
  return `<div class="resume" style="display:grid;grid-template-columns:260px 1fr;min-height:1123px">
    <div class="resume-sidebar">
      <div class="r-name">${ph(state.name, 'Your Name')}</div>
      <div class="r-title">${ph(state.title, 'Title')}</div>
      <div class="sidebar-section">
        <div class="sidebar-section-title">Contact</div>
        ${state.email    ? `<div class="contact-item"><span class="contact-icon">✉</span>${esc(state.email)}</div>` : ''}
        ${state.phone    ? `<div class="contact-item"><span class="contact-icon">☎</span>${esc(state.phone)}</div>` : ''}
        ${state.location ? `<div class="contact-item"><span class="contact-icon">⊙</span>${esc(state.location)}</div>` : ''}
        ${state.link     ? `<div class="contact-item"><span class="contact-icon">⌖</span>${esc(state.link)}</div>` : ''}
        ${!state.email && !state.phone && !state.location && !state.link ? '<div class="contact-item r-placeholder">Fill in contact info</div>' : ''}
      </div>
      <div class="sidebar-section">
        <div class="sidebar-section-title">Skills</div>${skills}
      </div>
      ${state.achievements.length ? `<div class="sidebar-section"><div class="sidebar-section-title">Achievements</div>
        ${state.achievements.map(a => `<div class="contact-item">🏆 ${ph(a.text, 'Achievement')}</div>`).join('')}
      </div>` : ''}
    </div>
    <div class="resume-main">
      ${state.summary ? `<div class="r-section"><div class="r-section-title">About</div><div class="r-summary">${esc(state.summary)}</div></div>` : ''}
      <div class="r-section"><div class="r-section-title">Education</div>${eduItems()}</div>
      <div class="r-section"><div class="r-section-title">Experience</div>${expItems()}</div>
      <div class="r-section"><div class="r-section-title">Projects</div>${projItems()}</div>
    </div>
  </div>`;
}

// ──── Minimal template ─────────────────────────────────────
function renderMinimal() {
  const skills = state.skills.length
    ? state.skills.map(s => `<span class="skill-chip">${esc(s)}</span>`).join('')
    : `<span class="r-placeholder">Add skills</span>`;
  return `<div class="resume" style="padding:64px">
    <div class="r-name">${ph(state.name, 'Your Name')}</div>
    <div class="r-title">${ph(state.title, 'Professional Title')}</div>
    <div class="r-contact">${contactMinimal()}</div>
    ${state.summary ? `<div class="r-section"><div class="r-section-title">Profile</div><div class="r-summary">${esc(state.summary)}</div></div>` : ''}
    <div class="r-section"><div class="r-section-title">Education</div>${eduItems()}</div>
    <div class="r-section"><div class="r-section-title">Experience</div>${expItems()}</div>
    <div class="r-section"><div class="r-section-title">Projects</div>${projItems()}</div>
    <div class="r-section"><div class="r-section-title">Skills</div><div class="skills-grid">${skills}</div></div>
    ${state.achievements.length ? `<div class="r-section"><div class="r-section-title">Achievements</div>${achItems()}</div>` : ''}
  </div>`;
}

// ── Init ───────────────────────────────────────────────────
render();