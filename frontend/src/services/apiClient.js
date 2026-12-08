const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

export class ApiError extends Error {
  constructor(message, status, errors = [], { isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.isTimeout = isTimeout;
  }
}

async function apiRequest(path, { method = 'GET', body, token, timeoutMs = 15000 } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      signal: controller.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (err) {
    clearTimeout(timerId);
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out.', 0, [], { isTimeout: true });
    }
    throw new ApiError('Network error while contacting server.', 0, [], { isTimeout: true });
  } finally {
    clearTimeout(timerId);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data?.errors || []);
  }

  return data;
}

export function loginUser({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function registerPatient({ name, email, password, phone }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: { name, email, password, phone },
  });
}

export function fetchDoctors() {
  return apiRequest('/doctors');
}

export function createDoctorApi({ name, specialization, consultationFee }, token) {
  return apiRequest('/doctors', {
    method: 'POST',
    token,
    body: { name, specialization, consultationFee },
  });
}

export function fetchAdminUsersApi(token) {
  return apiRequest('/auth/users', {
    method: 'GET',
    token,
  });
}

export function toggleDoctorAvailabilityApi(doctorId, token, isAvailable) {
  return apiRequest(`/doctors/${doctorId}`, {
    method: 'PATCH',
    token,
    body: typeof isAvailable === 'boolean' ? { isAvailable } : undefined,
  });
}

export function deleteDoctorApi(doctorId, token) {
  return apiRequest(`/doctors/${doctorId}`, {
    method: 'DELETE',
    token,
  });
}

export function bookAppointmentApi({ doctorId, date, timeSlot, visitType }, token) {
  return apiRequest('/appointments', {
    method: 'POST',
    token,
    body: { doctorId, date, timeSlot, visitType },
  });
}

export function fetchMyAppointmentsApi(token) {
  return apiRequest('/appointments/my', {
    method: 'GET',
    token,
  });
}

export function fetchDoctorAppointmentsApi(token) {
  return apiRequest('/appointments', {
    method: 'GET',
    token,
  });
}

export function cancelAppointmentApi(appointmentId, token) {
  return apiRequest(`/appointments/${appointmentId}/cancel`, {
    method: 'PATCH',
    token,
  });
}

export function advanceAppointmentStatusApi(appointmentId, token, status) {
  return apiRequest(`/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    token,
    body: status ? { status } : undefined,
  });
}
