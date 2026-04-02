(function () {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  const alertGlobal = document.getElementById('alert-global');

  function showGlobalAlert(message, kind) {
    alertGlobal.textContent = message || '';
    alertGlobal.classList.toggle('visible', !!message);
    alertGlobal.classList.remove('alert-error', 'alert-success');
    alertGlobal.classList.add(kind === 'success' ? 'alert-success' : 'alert-error');
  }

  function setTab(which) {
    const isLogin = which === 'login';
    tabLogin.setAttribute('aria-selected', String(isLogin));
    tabRegister.setAttribute('aria-selected', String(!isLogin));
    panelLogin.classList.toggle('hidden', !isLogin);
    panelRegister.classList.toggle('hidden', isLogin);
    showGlobalAlert('', 'error');
    Validation.clearFormErrors(isLogin ? formRegister : formLogin);
  }

  tabLogin.addEventListener('click', () => setTab('login'));
  tabRegister.addEventListener('click', () => setTab('register'));

  if (api.getToken()) {
    window.location.href = '/dashboard.html';
    return;
  }

  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    showGlobalAlert('', 'error');
    Validation.clearFormErrors(formLogin);

    const emailEl = document.getElementById('login-email');
    const passEl = document.getElementById('login-password');
    const eErr = Validation.email(emailEl.value);
    const pErr = Validation.password(passEl.value, { min: 1 });
    Validation.showFieldError(emailEl, eErr);
    Validation.showFieldError(passEl, pErr);
    if (eErr || pErr) return;

    try {
      const data = await api.login(emailEl.value.trim(), passEl.value);
      api.setToken(data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = '/dashboard.html';
    } catch (err) {
      showGlobalAlert(err.message || 'Login failed', 'error');
    }
  });

  formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    showGlobalAlert('', 'error');
    Validation.clearFormErrors(formRegister);

    const nameEl = document.getElementById('reg-name');
    const emailEl = document.getElementById('reg-email');
    const passEl = document.getElementById('reg-password');

    const nErr = Validation.fullName(nameEl.value);
    const eErr = Validation.email(emailEl.value);
    const pErr = Validation.password(passEl.value, { min: 8 });
    Validation.showFieldError(nameEl, nErr);
    Validation.showFieldError(emailEl, eErr);
    Validation.showFieldError(passEl, pErr);
    if (nErr || eErr || pErr) return;

    try {
      const data = await api.register({
        fullName: nameEl.value.trim(),
        email: emailEl.value.trim(),
        password: passEl.value,
      });
      api.setToken(data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showGlobalAlert('Account created. Redirecting…', 'success');
      setTimeout(() => {
        window.location.href = '/dashboard.html';
      }, 400);
    } catch (err) {
      showGlobalAlert(err.message || 'Registration failed', 'error');
    }
  });
})();
