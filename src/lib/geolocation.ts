// src/lib/geolocation.ts
import { WatchHistory, StreamingLocation } from "@/types/tautulli";

export const normalizeIp = (raw: string): string => {
  let ip = raw.split(",")[0].trim();
  if (!ip) return "";
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  ip = ip.split("%")[0];
  if (ip.toLowerCase().startsWith("::ffff:")) ip = ip.slice(7);
  const ipv4PortMatch = ip.match(/^([0-9]{1,3}(?:\.[0-9]{1,3}){3}):\d+$/);
  if (ipv4PortMatch) ip = ipv4PortMatch[1];
  return ip;
};

export const isPublicIp = (ip: string): boolean => {
  const ipv4 = ip.match(/^([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})\.([0-9]{1,3})$/);
  if (ipv4) {
    const [a, b, c, d] = ipv4.slice(1).map(Number);
    if ([a, b, c, d].some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return false;
    if (a === 127 || a === 10 || a === 0) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::" || lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return false;
  return lower.includes(":");
};

export type IpSessionData = Map<string, { count: number; users: Set<string>; dates: string[] }>;

export const extractUniqueIPs = (
  history: WatchHistory[],
  options: { timeZone?: string; includeNames?: boolean } = {}
): IpSessionData => {
  const { timeZone, includeNames = true } = options;
  const ipData: IpSessionData = new Map();
  const formatSessionDate = (timestamp: number): string => {
    const epochSeconds = timestamp > 10_000_000_000 ? Math.floor(timestamp / 1000) : timestamp;
    const date = new Date(epochSeconds * 1000);
    return date.toLocaleDateString("fr-FR", { month: "short", day: "numeric", year: "numeric", timeZone });
  };
  history.forEach((h) => {
    const ip = h.ip_address ? normalizeIp(h.ip_address) : "";
    if (!ip || !isPublicIp(ip)) return;
    const existing = ipData.get(ip);
    const userName = h.friendly_name || h.user || "Inconnu";
    const date = formatSessionDate(h.started || h.date);
    const sessionLabel = includeNames ? `${date} — ${userName}` : date;
    if (existing) {
      existing.count += 1;
      existing.users.add(userName);
      existing.dates.push(sessionLabel);
    } else {
      ipData.set(ip, { count: 1, users: new Set([userName]), dates: [sessionLabel] });
    }
  });
  return ipData;
};

export const calculateMapBounds = (locations: StreamingLocation[]): { centerLat: number; centerLon: number; zoom: number } => {
  if (locations.length === 0) return { centerLat: 20, centerLon: 0, zoom: 1 };
  if (locations.length === 1) return { centerLat: locations[0].lat, centerLon: locations[0].lon, zoom: 4 };
  const lats = locations.map(l => l.lat);
  const lons = locations.map(l => l.lon);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const latSpan = maxLat - minLat, lonSpan = maxLon - minLon;
  const maxSpan = Math.max(latSpan, lonSpan);
  let zoom = 1;
  if (maxSpan < 2) zoom = 6;
  else if (maxSpan < 5) zoom = 5;
  else if (maxSpan < 15) zoom = 4;
  else if (maxSpan < 40) zoom = 3;
  else if (maxSpan < 80) zoom = 2;
  return { centerLat: (minLat + maxLat) / 2, centerLon: (minLon + maxLon) / 2, zoom };
};

export const generateLocationInsight = (locations: Pick<StreamingLocation, "city" | "country" | "sessionCount">[]): string => {
  if (locations.length === 0) return "On dirait que vous regardez depuis une adresse secrète ! 🕵️";
  const countries = [...new Set(locations.map(l => l.country))];
  const cities = [...new Set(locations.map(l => l.city).filter(c => c !== "Unknown"))];
  const totalSessions = locations.reduce((sum, l) => sum + l.sessionCount, 0);
  const sortedByCount = [...locations].sort((a, b) => b.sessionCount - a.sessionCount);
  const topLocation = sortedByCount[0];
  if (countries.length === 1) {
    if (cities.length === 1) return `Chez vous ! Les ${totalSessions} lectures viennent de ${cities[0]}, ${countries[0]}`;
    return `Un vrai explorateur de ${countries[0]} ! Visionnage depuis ${cities.length} villes différentes`;
  }
  if (countries.length === 2) return `Deux fuseaux horaires ! Lectures depuis ${countries.join(" et ")}`;
  if (countries.length >= 5) return `Alerte voyageur ! Visionnage depuis ${countries.length} pays différents`;
  if (countries.length >= 3) return `Spectateur international ! Lectures depuis ${countries.join(", ")}`;
  return `Votre quartier général : ${topLocation.city}, ${topLocation.country}`;
};
