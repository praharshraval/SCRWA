(function (global) {
  const Validation = {
    email(value) {
      const v = (value || '').trim();
      if (!v) return 'Email is required.';
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(v)) return 'Enter a valid email address.';
      return '';
    },

    password(value, options = {}) {
      const v = value || '';
      const min = options.min ?? 8;
      if (!v) return 'Password is required.';
      if (v.length < min) return `Password must be at least ${min} characters.`;
      return '';
    },

    fullName(value) {
      const v = (value || '').trim();
      if (!v) return 'Full name is required.';
      if (v.length < 2) return 'Full name is too short.';
      return '';
    },

    courseCode(value) {
      const v = (value || '').trim().toUpperCase();
      if (!v) return 'Course code is required.';
      if (v.length < 2) return 'Course code is too short.';
      return '';
    },

    requiredText(value, label) {
      const v = (value || '').trim();
      if (!v) return `${label} is required.`;
      return '';
    },

    positiveInt(value, label) {
      const n = Number(value);
      if (value === '' || value == null || Number.isNaN(n)) return `${label} is required.`;
      if (!Number.isInteger(n) || n < 1) return `${label} must be a positive whole number.`;
      return '';
    },

    showFieldError(inputEl, message) {
      const wrap = inputEl.closest('.field') || inputEl.parentElement;
      let err = wrap && wrap.querySelector('.field-error');
      if (!err && wrap) {
        err = document.createElement('div');
        err.className = 'field-error';
        wrap.appendChild(err);
      }
      if (message) {
        inputEl.classList.add('input-invalid');
        if (err) {
          err.textContent = message;
          err.classList.add('visible');
        }
      } else {
        inputEl.classList.remove('input-invalid');
        if (err) {
          err.textContent = '';
          err.classList.remove('visible');
        }
      }
    },

    clearFormErrors(form) {
      form.querySelectorAll('.input-invalid').forEach((el) => el.classList.remove('input-invalid'));
      form.querySelectorAll('.field-error.visible').forEach((el) => {
        el.textContent = '';
        el.classList.remove('visible');
      });
    },
  };

  global.Validation = Validation;
})(window);
