/* Simple single-file SPA/Client logic for demo (no backend) */
/* Simulates auth with localStorage and provides multi-step onboarding */

const $ = (sel, parent = document) => parent.querySelector(sel);
const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));

/* Sections */
const sections = $$('main .section');
const showSection = (id) => {
  sections.forEach(s => s.id === id ? s.classList.remove('hidden') : s.classList.add('hidden'));
  // scroll top for visibility
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

/* Hash routing */
function handleRoute() {
  const hash = location.hash.replace('#', '') || 'home';
  const allowed = ['home','features','pricing','signup','login','onboarding','dashboard','settings'];
  if (!allowed.includes(hash)) {
    showSection('home');
    return;
  }

  // auth guard for dashboard & settings
  const user = getCurrentUser();
  if ((hash === 'dashboard' || hash === 'settings') && !user) {
    location.hash = '#login';
    return;
  }

  showSection(hash);
  // dashboard welcome
  if (hash === 'dashboard') renderDashboard();
  if (hash === 'settings') renderSettings();
}
window.addEventListener('hashchange', handleRoute);

/* Initial setup */
document.addEventListener('DOMContentLoaded', () => {
  // set year
  document.getElementById('year').textContent = new Date().getFullYear();

  // nav link clicks
  document.querySelectorAll('[data-link]').forEach(a => {
    a.addEventListener('click', (e) => {
      // let hash handler handle it
      // for anchor default behavior is ok
    });
  });

  // hamburger toggle
  const ham = document.getElementById('hamburger');
  ham.addEventListener('click', () => {
    const nav = document.querySelector('.nav-links');
    nav.style.display = nav.style.display === 'flex' ? '' : 'flex';
    nav.style.flexDirection = 'column';
  });

  // forms
  initAuthForms();
  initOnboarding();
  initSettingsForm();

  // show initial section
  if (!location.hash) location.hash = '#home';
  handleRoute();
});

/* Simple localStorage user management */
function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('saas_user'));
  } catch (e) {
    return null;
  }
}
function setCurrentUser(user) {
  localStorage.setItem('saas_user', JSON.stringify(user));
}
function clearUser() {
  localStorage.removeItem('saas_user');
}

/* Signup */
function initAuthForms() {
  const signup = $('#signupForm');
  const login = $('#loginForm');
  const logoutBtn = $('#logoutBtn');

  if (signup) {
    signup.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = new FormData(signup);
      const user = {
        name: form.get('name'),
        email: form.get('email'),
        createdAt: new Date().toISOString(),
        projects: [],
        settings: { theme: 'light' }
      };
      setCurrentUser(user);
      // go to onboarding
      location.hash = '#onboarding';
    });
  }

  if (login) {
    login.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = new FormData(login);
      // very simple: if any user exists and email matches we allow
      const stored = getCurrentUser();
      if (stored && stored.email === form.get('email')) {
        // proceed
        location.hash = '#dashboard';
      } else {
        alert('No account found with that email. Please sign up first.');
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      // logout: clear localStorage user and go home
      clearUser();
      location.hash = '#home';
      alert('Logged out');
    });
  }
}

/* Onboarding multi-step */
function initOnboarding() {
  const steps = $$('.step', $('#onboarding'));
  let current = 1;

  const progressList = $$('#progressList li');

  function showStep(n) {
    steps.forEach(s => {
      s.classList.toggle('hidden', Number(s.dataset.step) !== n);
    });
    progressList.forEach((li, idx) => {
      li.classList.toggle('active', (idx+1) === n);
    });
    current = n;
  }

  // next handlers
  $('#step1Form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const user = getCurrentUser() || {};
    user.onboard = user.onboard || {};
    user.onboard.team = data.get('team');
    user.onboard.role = data.get('role');
    setCurrentUser(user);
    showStep(2);
  });

  $('#step2Form').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const user = getCurrentUser();
    user.projects = user.projects || [];
    user.projects.push({
      name: data.get('project'),
      visibility: data.get('visibility'),
      createdAt: new Date().toISOString()
    });
    setCurrentUser(user);
    showStep(3);
  });

  $('#step3Form').addEventListener('submit', (e) => e.preventDefault());

  $('#finishOnboard').addEventListener('click', () => {
    // finalize
    const user = getCurrentUser();
    user.onboard = user.onboard || {};
    user.onboard.completedAt = new Date().toISOString();
    setCurrentUser(user);
    showStep(4);
  });

  // back buttons
  $$('.step [data-back]', $('#onboarding')).forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (current > 1) showStep(current - 1);
    });
  });
}

/* Dashboard rendering */
function renderDashboard() {
  const user = getCurrentUser();
  const welcome = $('#dashWelcome');
  welcome.textContent = `Welcome, ${user?.name || user?.email || 'User'}`;

  const list = $('#projectList');
  list.innerHTML = '';
  (user.projects || []).forEach(p => {
    const li = document.createElement('li');
    li.textContent = `${p.name} — ${p.visibility}`;
    list.appendChild(li);
  });

  // upcoming sample
  $('#upcoming').textContent = (user.projects && user.projects.length) ? `${user.projects.length} project(s) active` : 'No active projects';
}

/* Settings form */
function initSettingsForm() {
  const form = $('#settingsForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const user = getCurrentUser() || {};
    user.name = data.get('displayName') || user.name;
    user.email = data.get('email') || user.email;
    user.settings = user.settings || {};
    user.settings.theme = data.get('theme');
    setCurrentUser(user);
    alert('Settings saved');
  });
}

/* Render settings values into form */
function renderSettings() {
  const user = getCurrentUser();
  const form = $('#settingsForm');
  if (!form) return;
  form.displayName.value = user?.name || '';
  form.email.value = user?.email || '';
  form.theme.value = (user?.settings?.theme) || 'light';
}

/* small helper for hiding signup/login duplication */
(function hideDuplicateSectionsOnStart(){
  // ensure only home visible initially (handled by route)
})();
