// Turns watch time into comparisons people can picture
import { format as formatDate } from "date-fns";
import { fr } from "date-fns/locale";
import type { YearSelection } from "@/components/YearSelector";
import type { WrappedStats } from "@/types/tautulli";
export interface RelatableFact { emoji: string; value: string; label: string }
const HOUR = 3600;
const DAY = 24 * HOUR;
const MAX_FACTS = 4;
const EQUIVALENTS = [
  { emoji: "🧙", seconds: 12 * HOUR, label: "visionnages de la trilogie du Seigneur des anneaux en version longue" },
  { emoji: "✈️", seconds: 22 * HOUR, label: "vols entre Paris et Sydney" },
  { emoji: "💼", seconds: 40 * HOUR, label: "semaines de travail à temps plein" },
  { emoji: "😴", seconds: 8 * HOUR, label: "nuits complètes de sommeil" },
];
const formatCount = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString("fr-FR");
interface RelatableInput { stats: Pick<WrappedStats, "totalWatchTime" | "movieWatchTime" | "topShow">; selection: YearSelection; isGroup: boolean }
export const getRelatableFacts = ({ stats, selection, isGroup }: RelatableInput): RelatableFact[] => {
  const total = stats.totalWatchTime;
  if (total <= 0) return [];
  const facts: RelatableFact[] = [];
  const now = new Date();
  if (selection.type !== "alltime") {
    const year = selection.type === "year" ? selection.year : null;
    const isCurrentYear = year === now.getFullYear();
    const yearStart = year !== null ? new Date(year, 0, 1) : null;
    const periodSeconds = year === null || !yearStart ? 365 * DAY : ((isCurrentYear ? now.getTime() : new Date(year + 1, 0, 1).getTime()) - yearStart.getTime()) / 1000;
    const periodLabel = year === null ? "les 12 derniers mois" : isCurrentYear ? `l'année ${year} à ce jour` : String(year);
    if (total <= periodSeconds) {
      facts.push({ emoji: "⏳", value: `${(Math.round((total / periodSeconds) * 1000) / 10).toLocaleString("fr-FR")} %`, label: `de cette période consacrés au visionnage` });
      if (yearStart) facts.push({ emoji: "🎆", value: formatDate(new Date(yearStart.getTime() + total * 1000), "d MMMM", { locale: fr }), label: "date à laquelle vous auriez terminé si vous aviez tout regardé à la suite depuis le jour de l'An" });
    } else facts.push({ emoji: "⏳", value: `${formatCount(total / (365.25 * DAY))} ans`, label: `de visionnage ininterrompu concentrés sur ${periodLabel}` });
  }
  const topShow = stats.topShow;
  if (topShow && topShow.totalTime > 0) {
    const share = topShow.totalTime / total;
    if (stats.movieWatchTime > 0 && topShow.totalTime > stats.movieWatchTime) facts.push({ emoji: "📺", value: topShow.title, label: isGroup ? "a représenté plus de temps de visionnage que tous les films réunis" : "a pris plus de votre temps que tous vos films réunis" });
    else if (share >= 0.1) facts.push({ emoji: "📺", value: `${Math.round(share * 100)} %`, label: `de ${isGroup ? "l'ensemble du" : "votre"} temps de visionnage consacré à ${topShow.title}` });
  }
  for (const item of EQUIVALENTS) { const count = total / item.seconds; if (count >= 1) facts.push({ emoji: item.emoji, value: formatCount(count), label: item.label }); }
  return facts.slice(0, MAX_FACTS);
};
