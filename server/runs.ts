import type { Play } from './espn-schema.ts';
import type { Game, RunSummary } from '../shared/types.ts';

// A scoring run is consecutive points by one side. Ignore timeouts,
// substitutions and missed attempts. Suppress stale or incomplete play feeds.
export function summarizeRuns(game: Game, plays: Play[] = []): RunSummary | null {
  if (!plays.length || game.state === 'scheduled') return null;
  const seen = new Set<string>();
  const makes = new Map<string, number>();
  const margins = [0];
  let home = 0,
    away = 0;
  let run = { teamId: '', points: 0 };
  let best = run;
  for (const play of plays) {
    if (seen.has(play.id)) continue;
    seen.add(play.id);
    const id = play.participants?.[0]?.athlete?.id;
    if (id && play.shootingPlay && (play.pointsAttempted === 2 || play.pointsAttempted === 3)) {
      makes.set(id, play.scoringPlay ? (makes.get(id) ?? 0) + 1 : 0);
    }
    if (!play.scoringPlay) continue;
    // Intermediate scoreboard fields can briefly reverse a free throw.
    // Sum credited points and verify both totals before showing the run.
    const { scoreValue: points } = play;
    const teamId = play.team?.id;
    if (!Number.isInteger(points) || points < 1 || points > 4) return null;
    if (teamId === game.home.id) home += points;
    else if (teamId === game.away.id) away += points;
    else return null;
    run = { teamId, points: (run.teamId === teamId ? run.points : 0) + points };
    if (run.points > best.points) best = run;
    margins.push(home - away);
  }
  if (home !== game.home.score || away !== game.away.score || !run.points) return null;
  const streaks = [...makes].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);
  return { run, best, margins, streaks };
}
