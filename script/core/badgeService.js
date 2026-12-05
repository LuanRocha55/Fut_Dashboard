/**
 * badgeService.js
 * Serviço centralizado para busca e cache de escudos de clubes e logos de ligas.
 * Suporta múltiplos provedores com roteamento por região.
 */

import { Storage } from "./appStorage.js";
import { API_KEYS_CONFIG } from "./apiConfig.js";

function getApiFootballKey() {
  try {
    return (
      (typeof localStorage !== "undefined" && localStorage.getItem("FUT_API_KEY")) ||
      API_KEYS_CONFIG.API_FOOTBALL ||
      ""
    );
  } catch {
    return API_KEYS_CONFIG.API_FOOTBALL || "";
  }
}

// Cache em memória e deduplicação de requisições em andamento
const _memoryCache = {};
const _inFlight = new Map();
const _negativeCache = new Set();
let _allLeaguesPromise = null;

/**
 * Busca o escudo de um time baseado no nome e na liga.
 */
export async function getTeamBadge(teamName, leagueName = "") {
  if (!teamName) return null;
  if (_memoryCache[teamName]) return _memoryCache[teamName];
  if (_negativeCache.has(teamName)) return null;
  if (_inFlight.has(teamName)) return _inFlight.get(teamName);

  const promise = (async () => {
    try {
      const cachedBadge = await Storage.getBadgeFromCache(teamName);
      if (cachedBadge) {
        _memoryCache[teamName] = cachedBadge;
        return cachedBadge;
      }

      let badgeUrl = null;
      const apiKey = getApiFootballKey();

      // 1. Tenta API-Football (Provedor Principal)
      if (apiKey) {
        badgeUrl = await fetchFromAPIFootball(teamName, apiKey);
      }

      // 2. Fallback Gratuito (TheSportsDB)
      if (!badgeUrl) {
        badgeUrl = await fetchFromTheSportsDB(teamName);
      }

      if (badgeUrl) {
        _memoryCache[teamName] = badgeUrl;
        await Storage.saveBadgeToCache(teamName, badgeUrl);
      } else {
        _negativeCache.add(teamName);
      }

      return badgeUrl || null;
    } catch (error) {
      console.error(`Erro ao buscar badge para ${teamName}:`, error);
      return null;
    } finally {
      _inFlight.delete(teamName);
    }
  })();

  _inFlight.set(teamName, promise);
  return promise;
}

/**
 * Busca logo da competição
 */
export async function getCompetitionBadge(leagueName) {
  if (!leagueName) return null;
  const cacheKey = `league_${leagueName}`;

  if (_memoryCache[cacheKey]) return _memoryCache[cacheKey];
  if (_negativeCache.has(cacheKey)) return null;
  if (_inFlight.has(cacheKey)) return _inFlight.get(cacheKey);

  const promise = (async () => {
    try {
      const cached = await Storage.getBadgeFromCache(cacheKey);
      if (cached) {
        _memoryCache[cacheKey] = cached;
        return cached;
      }

      const url = await fetchLeagueFromTheSportsDB(leagueName);

      if (url) {
        _memoryCache[cacheKey] = url;
        await Storage.saveBadgeToCache(cacheKey, url);
      } else {
        _negativeCache.add(cacheKey);
      }

      return url || null;
    } finally {
      _inFlight.delete(cacheKey);
    }
  })();

  _inFlight.set(cacheKey, promise);
  return promise;
}

// --- PROVEDORES ---

async function fetchFromAPIFootball(teamName, apiKey) {
  if (!apiKey) return null;
  const cleanName = teamName.replace(/\s*\(Fem\)$/i, "").trim();
  if (cleanName.length < 3) return null;
  try {
    const response = await fetch(
      `https://v3.football.api-sports.io/teams?search=${encodeURIComponent(cleanName)}`,
      {
        headers: {
          "x-apisports-key": apiKey,
        },
      },
    );
    if (!response.ok) return null;
    const data = await response.json();
    if (data?.errors && Object.keys(data.errors).length > 0) return null;
    return data?.response?.[0]?.team?.logo || null;
  } catch (error) {
    console.error("Erro na API-Football:", error);
    return null;
  }
}

async function fetchFromTheSportsDB(teamName) {
  try {
    const cleanName = teamName.replace(/\s*\(Fem\)$/i, "").trim();
    const r = await fetch(
      `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(teamName)}`,
    );
    if (!r.ok) return null;
    const data = await r.json();
    const firstTeam = data?.teams?.[0];
    let badge = firstTeam?.strBadge || firstTeam?.strTeamBadge;

    if (!badge && cleanName !== teamName) {
      const r2 = await fetch(
        `https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(cleanName)}`,
      );
      if (r2.ok) {
        const data2 = await r2.json();
        const secondTeam = data2?.teams?.[0];
        badge = secondTeam?.strBadge || secondTeam?.strTeamBadge;
      }
    }
    return badge || null;
  } catch {
    return null;
  }
}

async function getAllTheSportsDBLeagues() {
  if (_allLeaguesPromise) return _allLeaguesPromise;
  _allLeaguesPromise = fetch(
    "https://www.thesportsdb.com/api/v1/json/3/all_leagues.php",
  )
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => (data?.leagues || []).filter((l) => l.strSport === "Soccer"))
    .catch(() => {
      _allLeaguesPromise = null;
      return [];
    });
  return _allLeaguesPromise;
}

async function fetchLeagueFromTheSportsDB(leagueName) {
  try {
    const leagues = await getAllTheSportsDBLeagues();
    const lower = leagueName.toLowerCase();
    const league = leagues.find(
      (l) =>
        (l.strLeague || "").toLowerCase() === lower ||
        (l.strLeagueAlternate &&
          l.strLeagueAlternate.toLowerCase().includes(lower)),
    );
    return league?.strBadge || null;
  } catch {
    return null;
  }
}
