import { apiFetchJson } from './api';

const authHeaders = (user, json = false) => {
  const headers = json ? { 'Content-Type': 'application/json' } : {};
  if (user?.id) headers['x-user-id'] = user.id.toString();
  return headers;
};

const withAuth = (user, options = {}) => ({
  ...options,
  headers: {
    ...authHeaders(user, !!options.body),
    ...(options.headers || {}),
  },
});

class CampusApiFacade {
  auth = {
    login: (credentials) => apiFetchJson('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    }),
    signup: (details) => apiFetchJson('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    }),
    updateProfile: (user, profile) => apiFetchJson('/api/auth/profile', withAuth(user, {
      method: 'PATCH',
      body: JSON.stringify(profile),
    })),
  };

  issues = {
    list: (user) => apiFetchJson('/api/issues', { headers: authHeaders(user) }),
    create: (user, issue) => apiFetchJson('/api/issues', withAuth(user, {
      method: 'POST',
      body: JSON.stringify(issue),
    })),
    update: (user, id, issue) => apiFetchJson(`/api/issues/${id}`, withAuth(user, {
      method: 'PATCH',
      body: JSON.stringify(issue),
    })),
    delete: (user, id) => apiFetchJson(`/api/issues/${id}`, withAuth(user, {
      method: 'DELETE',
    })),
    like: (user, id) => apiFetchJson(`/api/issues/${id}/like`, withAuth(user, {
      method: 'POST',
    })),
    dislike: (user, id) => apiFetchJson(`/api/issues/${id}/dislike`, withAuth(user, {
      method: 'POST',
    })),
    comment: (user, id, content) => apiFetchJson(`/api/issues/${id}/comments`, withAuth(user, {
      method: 'POST',
      body: JSON.stringify({ content }),
    })),
  };

  lostFound = {
    list: (user, params) => {
      const query = params instanceof URLSearchParams ? params : new URLSearchParams(params || {});
      return apiFetchJson(`/api/lost-found?${query.toString()}`, { headers: authHeaders(user) });
    },
    create: (user, post) => apiFetchJson('/api/lost-found', withAuth(user, {
      method: 'POST',
      body: JSON.stringify(post),
    })),
    resolve: (user, id, resolution) => apiFetchJson(`/api/lost-found/${id}/resolution`, withAuth(user, {
      method: 'PATCH',
      body: JSON.stringify({ resolution }),
    })),
    claim: (user, id, message) => apiFetchJson(`/api/lost-found/${id}/claims`, withAuth(user, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })),
  };

  notices = {
    list: (params) => {
      const query = params instanceof URLSearchParams ? params : new URLSearchParams(params || {});
      const suffix = query.toString() ? `?${query.toString()}` : '';
      return apiFetchJson(`/api/noticeboard${suffix}`);
    },
  };
}

export const campusApi = new CampusApiFacade();
