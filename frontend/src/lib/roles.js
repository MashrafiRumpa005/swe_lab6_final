export const getStoredUser = () => {
  try {
    const stored = window.localStorage.getItem('resolveXUser');
    return stored ? JSON.parse(stored) : null;
  } catch {
    window.localStorage.removeItem('resolveXUser');
    return null;
  }
};
