import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { TopMediaReveal } from "./TopMediaReveal";
import { SectionHeader } from "./SectionHeader";
import type { RunnerUp } from "./RunnersUp";
import { getImageUrl } from "@/lib/tautulli";
import type { WrappedStats } from "@/types/tautulli";
import { t } from "@/lib/i18n";
export const TopMedia = ({ topMovie, topShow, topMovies = [], topShows = [], showViewers = false, skipAnimations = false }: TopMediaProps) => {
  const viewers = (count: number) => showViewers ? ` · ${count} ${count === 1 ? t("app.viewer") : t("app.viewers")}` : "";
  const movieRunnersUp: RunnerUp[] = topMovie ? others(topMovies, topMovie).map(movie => ({ title: movie.title, detail: `${movie.year}${viewers(movie.userCount)}`, totalTime: movie.totalTime, plays: movie.watchCount, thumb: movie.thumb })) : [];
  const showRunnersUp: RunnerUp[] = topShow ? others(topShows, topShow).map(show => ({ title: show.title, detail: `${show.episodeCount} ${t("stats.episodes")}${viewers(show.userCount)}`, totalTime: show.totalTime, thumb: show.thumb })) : [];
  return <div className="space-y-8"><SectionHeader icon={Sparkles} title={t("stats.yourTopPicks")} subtitle={t("stats.tapToReveal")} /><div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">{topMovie && <TopMediaReveal type="movie" title={topMovie.title} subtitle={`${topMovie.year}`} watchTime={topMovie.totalTime} playCount={topMovie.watchCount} userCount={topMovie.userCount} imageUrl={topMovie.thumb ? getImageUrl(topMovie.thumb) : undefined} skipAnimations={skipAnimations} runnersUp={movieRunnersUp} maxTime={longest([topMovie.totalTime, ...movieRunnersUp.map(r => r.totalTime)])} />}{topShow && <TopMediaReveal type="show" title={topShow.title} subtitle={`${topShow.episodeCount} ${t("stats.episodes")}`} watchTime={topShow.totalTime} playCount={topShow.watchCount} userCount={topShow.userCount} imageUrl={topShow.thumb ? getImageUrl(topShow.thumb) : undefined} skipAnimations={skipAnimations} runnersUp={showRunnersUp} maxTime={longest([topShow.totalTime, ...showRunnersUp.map(r => r.totalTime)])} />}</div></div>;
};
