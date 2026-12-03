export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export const apiUrl = (path) => {
  if (!path.startsWith('/')) {
    return `${API_BASE_URL}/${path}`;
  }

  return `${API_BASE_URL}${path}`;
};

export async function apiFetchJson(path, options = {}) {
  const response = await fetch(apiUrl(path), options);
  const responseText = await response.text();

  let data = {};
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { raw: responseText };
    }
  }

  if (!response.ok) {
    const message = data.error || data.message || (typeof data.raw === 'string' ? data.raw : '') || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}