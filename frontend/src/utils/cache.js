const cache = {};

export const setCache = (key, data) => {
  cache[key] = {
    data,
    expiry: Date.now() + 60 * 1000,
  };
};

export const getCache = (key) => {
  const item = cache[key];

  if (!item) return null;

  if (Date.now() > item.expiry) {
    delete cache[key];
    return null;
  }

  return item.data;
};

export const clearCache = (key) => {
  delete cache[key];
};
