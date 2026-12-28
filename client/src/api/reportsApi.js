const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export async function getReportsByDate(token, date) {
  const response = await fetch(
    `${API_BASE_URL}/reports?date=${encodeURIComponent(date)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || 'Could not load reports. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}
