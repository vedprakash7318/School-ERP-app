const memoryCache = new Map();
let activeNamespace = '';

const getCurrentNamespace = () => {
  if (typeof window === 'undefined') return 'ssr';
  const token = localStorage.getItem('school_admin_token') || '';
  return token ? token.slice(-16) : 'anon';
};

const syncNamespace = () => {
  const ns = getCurrentNamespace();
  if (ns !== activeNamespace) {
    memoryCache.clear();
    activeNamespace = ns;
  }
  return ns;
};

export const getCached = (key) => {
  const ns = syncNamespace();
  return memoryCache.get(`${ns}:${key}`) ?? null;
};

export const setCached = (key, data) => {
  const ns = syncNamespace();
  memoryCache.set(`${ns}:${key}`, data);
};

export const clearFastCache = () => {
  memoryCache.clear();
};
