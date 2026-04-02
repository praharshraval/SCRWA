(function () {
  const alertGlobal = document.getElementById('alert-global');
  const userPill = document.getElementById('user-pill');
  const btnLogout = document.getElementById('btn-logout');
  const tbodyCourses = document.querySelector('#table-courses tbody');
  const tbodyEnroll = document.querySelector('#table-enrollments tbody');
  const enrollmentsEmpty = document.getElementById('enrollments-empty');
  const adminPanel = document.getElementById('admin-panel');
  const formCourse = document.getElementById('form-course');
  const courseEditId = document.getElementById('course-edit-id');
  const courseSubmit = document.getElementById('course-submit');
  const courseCancelEdit = document.getElementById('course-cancel-edit');

  let currentUser = null;
  let enrollmentCourseIds = new Set();
  let coursesCache = [];

  function showGlobalAlert(message, kind) {
    alertGlobal.textContent = message || '';
    alertGlobal.classList.toggle('visible', !!message);
    alertGlobal.classList.remove('alert-error', 'alert-success');
    alertGlobal.classList.add(kind === 'success' ? 'alert-success' : 'alert-error');
  }

  function readUser() {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }

  if (!api.getToken()) {
    window.location.href = '/index.html';
    return;
  }

  currentUser = readUser();

  async function refreshUser() {
    try {
      const { user } = await api.me();
      currentUser = user;
      localStorage.setItem('user', JSON.stringify(user));
    } catch {
      api.setToken('');
      localStorage.removeItem('user');
      window.location.href = '/index.html';
    }
  }

  function renderHeader() {
    if (!currentUser) return;
    const adminBadge =
      currentUser.role === 'admin'
        ? ' <span class="badge badge-admin">Admin</span>'
        : '';
    userPill.innerHTML = `${escapeHtml(currentUser.fullName)}${adminBadge}`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function seatBadge(spotsLeft, capacity) {
    if (spotsLeft <= 0) return `<span class="badge badge-full">Full (${capacity})</span>`;
    return `<span class="badge badge-open">${spotsLeft} / ${capacity}</span>`;
  }

  async function loadEnrollments() {
    const list = await api.myEnrollments();
    enrollmentCourseIds = new Set(
      list.map((e) => String((e.course && e.course._id) || e.course || ''))
    );
    tbodyEnroll.innerHTML = '';
    if (!list.length) {
      enrollmentsEmpty.classList.remove('hidden');
      return;
    }
    enrollmentsEmpty.classList.add('hidden');
    for (const row of list) {
      const c = row.course;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(c.code)}</td>
        <td>${escapeHtml(c.title)}</td>
        <td>${new Date(row.enrolledAt).toLocaleString()}</td>
        <td><button type="button" class="btn btn-danger btn-sm" data-drop="${escapeHtml(row.id)}">Drop</button></td>
      `;
      tbodyEnroll.appendChild(tr);
    }
  }

  async function loadCourses() {
    coursesCache = await api.listCourses();
    tbodyCourses.innerHTML = '';
    for (const c of coursesCache) {
      const id = String(c._id);
      const enrolledHere = enrollmentCourseIds.has(id);
      const full = (c.spotsLeft ?? 0) <= 0;
      const tr = document.createElement('tr');
      tr.dataset.courseId = id;
      const enrollBtn =
        enrolledHere
          ? `<span style="color:var(--muted);font-size:0.85rem">Enrolled</span>`
          : full
            ? `<span style="color:var(--muted)">—</span>`
            : `<button type="button" class="btn btn-primary btn-sm" data-enroll="${escapeHtml(id)}">Enroll</button>`;
      const adminCell =
        currentUser && currentUser.role === 'admin'
          ? `<button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(id)}">Edit</button>
             <button type="button" class="btn btn-danger btn-sm" data-del="${escapeHtml(id)}">Delete</button>`
          : '';

      tr.innerHTML = `
        <td>${escapeHtml(c.code)}</td>
        <td>${escapeHtml(c.title)}</td>
        <td>${escapeHtml(c.instructor)}</td>
        <td>${escapeHtml(c.term || '')}</td>
        <td>${seatBadge(c.spotsLeft, c.capacity)}</td>
        <td><div class="stack">${enrollBtn}${adminCell}</div></td>
      `;
      tbodyCourses.appendChild(tr);
    }
  }

  async function refreshAll() {
    showGlobalAlert('', 'error');
    await refreshUser();
    renderHeader();
    adminPanel.classList.toggle('hidden', !currentUser || currentUser.role !== 'admin');
    await loadEnrollments();
    await loadCourses();
  }

  tbodyCourses.addEventListener('click', async (e) => {
    const enrollId = e.target && e.target.getAttribute('data-enroll');
    const editId = e.target && e.target.getAttribute('data-edit');
    const delId = e.target && e.target.getAttribute('data-del');
    try {
      if (enrollId) {
        await api.enroll(enrollId);
        showGlobalAlert('Enrolled successfully.', 'success');
        await refreshAll();
      }
      if (editId) {
        const c = coursesCache.find((x) => x._id === editId);
        if (!c) return;
        courseEditId.value = editId;
        document.getElementById('course-code').value = c.code;
        document.getElementById('course-title').value = c.title;
        document.getElementById('course-instructor').value = c.instructor;
        document.getElementById('course-capacity').value = c.capacity;
        document.getElementById('course-term').value = c.term || '';
        document.getElementById('course-desc').value = c.description || '';
        courseSubmit.textContent = 'Save changes';
        courseCancelEdit.classList.remove('hidden');
        adminPanel.scrollIntoView({ behavior: 'smooth' });
      }
      if (delId) {
        if (!window.confirm('Delete this course and all enrollments?')) return;
        await api.deleteCourse(delId);
        showGlobalAlert('Course deleted.', 'success');
        await refreshAll();
        resetCourseForm();
      }
    } catch (err) {
      showGlobalAlert(err.message || 'Request failed', 'error');
    }
  });

  tbodyEnroll.addEventListener('click', async (e) => {
    const id = e.target && e.target.getAttribute('data-drop');
    if (!id) return;
    try {
      await api.dropEnrollment(id);
      showGlobalAlert('Dropped course.', 'success');
      await refreshAll();
    } catch (err) {
      showGlobalAlert(err.message || 'Request failed', 'error');
    }
  });

  function resetCourseForm() {
    courseEditId.value = '';
    formCourse.reset();
    courseSubmit.textContent = 'Add course';
    courseCancelEdit.classList.add('hidden');
    Validation.clearFormErrors(formCourse);
  }

  courseCancelEdit.addEventListener('click', resetCourseForm);

  formCourse.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'admin') return;
    Validation.clearFormErrors(formCourse);

    const codeEl = document.getElementById('course-code');
    const titleEl = document.getElementById('course-title');
    const instEl = document.getElementById('course-instructor');
    const capEl = document.getElementById('course-capacity');

    const errs = [
      [codeEl, Validation.courseCode(codeEl.value)],
      [titleEl, Validation.requiredText(titleEl.value, 'Title')],
      [instEl, Validation.requiredText(instEl.value, 'Instructor')],
      [capEl, Validation.positiveInt(capEl.value, 'Capacity')],
    ];
    let bad = false;
    for (const [el, m] of errs) {
      Validation.showFieldError(el, m);
      if (m) bad = true;
    }
    if (bad) return;

    const body = {
      code: codeEl.value.trim().toUpperCase(),
      title: titleEl.value.trim(),
      instructor: instEl.value.trim(),
      capacity: Number(capEl.value),
      term: document.getElementById('course-term').value.trim() || 'Fall 2026',
      description: document.getElementById('course-desc').value.trim(),
    };

    try {
      const editing = courseEditId.value;
      if (editing) {
        await api.updateCourse(editing, body);
        showGlobalAlert('Course updated.', 'success');
      } else {
        await api.createCourse(body);
        showGlobalAlert('Course created.', 'success');
      }
      resetCourseForm();
      await refreshAll();
    } catch (err) {
      showGlobalAlert(err.message || 'Save failed', 'error');
    }
  });

  btnLogout.addEventListener('click', () => {
    api.setToken('');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
  });

  refreshAll().catch((err) => {
    showGlobalAlert(err.message || 'Could not load dashboard', 'error');
  });
})();
