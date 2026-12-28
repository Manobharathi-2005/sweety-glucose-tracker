const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function parseJsonResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || 'Request failed. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}

function getAuthHeaders(token, includeJson = false) {
  const headers = {
    Authorization: `Bearer ${token}`,
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function getReadingsByDate(token, date) {
  const response = await fetch(
    `${API_BASE_URL}/readings?date=${encodeURIComponent(date)}`,
    {
      method: 'GET',
      headers: getAuthHeaders(token),
    }
  );
  return parseJsonResponse(response);
}

export async function createReading(token, payload) {
  const response = await fetch(`${API_BASE_URL}/readings`, {
    method: 'POST',
    headers: getAuthHeaders(token, true),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response);
}

export async function updateReading(token, id, payload) {
  const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(token, true),
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(response);
}

export async function deleteReading(token, id) {
  const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(token),
  });
  return parseJsonResponse(response);
}
