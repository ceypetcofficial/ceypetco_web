import axios from "axios";
import { apiBaseUrl } from "./utils/apiBaseUrl.js";

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

const GET_CACHE_TTL_MS = 60 * 1000;
const responseCache = new Map();
const inFlightRequests = new Map();

const buildCacheKey = (url, config = {}) => {
  const params = config.params
    ? Object.keys(config.params)
        .sort()
        .map((k) => `${k}=${encodeURIComponent(String(config.params[k]))}`)
        .join("&")
    : "";
  return params ? `${url}?${params}` : url;
};

const shouldBypassCache = (config = {}) => {
  if (config.noCache) return true;
  if (config.params && "revision" in config.params) return true;
  const cacheHeader = config.headers?.["Cache-Control"] || config.headers?.["cache-control"];
  if (typeof cacheHeader === "string" && /no-cache|no-store/i.test(cacheHeader)) return true;
  return false;
};

const rawGet = api.get.bind(api);

api.get = (url, config = {}) => {
  if (shouldBypassCache(config)) {
    return rawGet(url, config);
  }

  const key = buildCacheKey(url, config);
  const now = Date.now();
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > now) {
    return Promise.resolve(cached.response);
  }

  const pending = inFlightRequests.get(key);
  if (pending) {
    return pending;
  }

  const request = rawGet(url, config)
    .then((response) => {
      if (response.status >= 200 && response.status < 300) {
        responseCache.set(key, {
          response,
          expiresAt: Date.now() + GET_CACHE_TTL_MS,
        });
      }
      return response;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, request);
  return request;
};

export default api;
