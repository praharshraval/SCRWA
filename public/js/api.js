(function (global) {
  function getToken() {
    return localStorage.getItem('token') || '';
  }

  function setToken(token) {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  }

  function authHeaders() {
    const t = getToken();
    return t ? { Authorization: `Bearer ${t}` } : {};
  }

  async function request(path, options = {}) {
    const url = `${global.APP_CONFIG.apiBase}${path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options.headers || {}),
    };
    const res = await fetch(url, { ...options, headers });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { error: text || 'Invalid response' };
    }
    if (!res.ok) {
      const err = new Error(data && data.error ? data.error : res.statusText);
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  const api = {
    getToken,
    setToken,

    login(email, password) {
      return request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    },

    register(payload) {
      return request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    me() {
      return request('/api/auth/me');
    },

    listCourses() {
      return request('/api/courses');
    },

    getCourse(id) {
      return request(`/api/courses/${id}`);
    },

    createCourse(body) {
      return request('/api/courses', { method: 'POST', body: JSON.stringify(body) });
    },

    updateCourse(id, body) {
      return request(`/api/courses/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    },

    deleteCourse(id) {
      return request(`/api/courses/${id}`, { method: 'DELETE' });
    },

    myEnrollments() {
      return request('/api/enrollments/mine');
    },

    enroll(courseId) {
      return request('/api/enrollments', {
        method: 'POST',
        body: JSON.stringify({ courseId }),
      });
    },

    dropEnrollment(enrollmentId) {
      return request(`/api/enrollments/${enrollmentId}`, { method: 'DELETE' });
    },
  };

  global.api = api;
})(window);
