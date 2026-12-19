import { MatchOdds } from '../components/MatchOdds.tsx';
import { useState } from 'react';
import { shiftDay } from '../../shared/dates.ts';
import { pregame, type Journal } from '../../shared/picks.ts';
import type { League, Scores } from '../hooks/useLeague.ts';
import { Empty, More, Panel, PersonLink } from '../components/Common.tsx';
import { dateLabel, fmt, pct, stamp } from '../format.ts';

function Tracker({
  journal,
  league,
  open,
}: {
  journal: Journal;
  league: League;
  open: (id: string) => void;
}) {
  const [selection, setSource] = useState<'journal' | 'replay'>();
  const source =
    selection ??
    (Object.keys(journal).length || !Object.keys(league.season.replay).length
      ? 'journal'
      : 'replay');
  const [limit, more] = useState(10);
  const { results, replay } = league.season;
  const rows = results
    .flatMap((g) => {
      const saved = journal[g.id];
      if (
        source === 'journal' &&
        (!saved || saved.home !== g.home || saved.away !== g.away || saved.day !== g.day)
      )
        return [];
      const p = source === 'journal' ? saved.probability : replay[g.id];
      if (p == null) return [];
      const picked = p >= 0.5 ? g.home : g.away;
      return [
        {
          g,
          picked,
          prob: Math.max(p, 1 - p),
          correct: picked === (g.homePts > g.awayPts ? g.home : g.away),
        },
      ];
    })
    .reverse();
  const pending = Object.values(journal).filter(
    (p) => !results.some((g) => g.id === p.gameId && g.day === p.day),
  );
  const correct = rows.filter((row) => row.correct).length;
  const code = (id: string) => league.byTeam.get(id)?.code ?? id;
  return (
    <Panel
      title="Prediction tracker"
      action={
        <div className="segments">
          {(['journal', 'replay'] as const).map((k) => (
            <button
              aria-pressed={source === k}
              className={source === k ? 'selected' : ''}
              key={k}
              onClick={() => {
                setSource(k);
                more(10);
              }}
            >
              {k === 'journal' ? 'Saved picks' : 'Season replay'}
            </button>
          ))}
        </div>
      }
    >
      <p className="note">
        {source === 'journal'
          ? 'This browser saves the first verified same-day forecast it sees before tip-off. Open the current slate to record picks.'
          : 'Historical simulation using only earlier game dates. These forecasts were reconstructed after the games.'}
      </p>
      {source === 'journal' &&
        pending.map((p) => (
          <div className="list-row" key={p.gameId}>
            <b>
              {code(p.away)} @ {code(p.home)}
            </b>
            <small>Saved {stamp(p.recordedAt)}</small>
            <b>
              {code(p.probability >= 0.5 ? p.home : p.away)} ·{' '}
              {pct(Math.max(p.probability, 1 - p.probability))}
            </b>
          </div>
        ))}
      {!rows.length ? (
        <Empty>No scored picks here yet. Results appear when final boxes reconcile.</Empty>
      ) : (
        <>
          <p className="record-summary">
            <span className="results-sequence" aria-label="Last 10 outcomes, most recent last">
              {rows
                .slice(0, 10)
                .reverse()
                .map(({ g, correct }) => (
                  <span
                    key={g.id}
                    className={correct ? 'picked' : 'missed'}
                    title={dateLabel(g.day) + ' · ' + code(g.away) + ' at ' + code(g.home)}
                  >
                    {correct ? 'W' : 'L'}
                  </span>
                ))}
            </span>
            <b>
              {correct} of {rows.length} winners · {pct(correct / rows.length)}
            </b>
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Matchup</th>
                  <th>Pick</th>
                  <th>Win %</th>
                  <th>Final</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, limit).map(({ g, picked, prob, correct }) => (
                  <tr key={g.id}>
                    <td>
                      <button className="text-btn" onClick={() => open(g.id)}>
                        {dateLabel(g.day)}
                      </button>
                    </td>
                    <td>
                      {code(g.away)} @ {code(g.home)}
                    </td>
                    <td>{code(picked)}</td>
                    <td>{pct(prob)}</td>
                    <td>
                      {g.awayPts}–{g.homePts}
                    </td>
                    <td className={correct ? 'green' : 'red'}>{correct ? 'Win' : 'Loss'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > limit && (
            <div className="pager">
              <button className="text-btn" onClick={() => more(limit + 25)}>
                Show more games
              </button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
function DayLink({ scores }: { scores: Scores }) {
  const isToday = scores.day === scores.today;
  const next = isToday ? shiftDay(scores.today, 1) : scores.today;
  return (
    <button className="text-btn" onClick={() => scores.setDay(next)}>
      {isToday ? 'Tomorrow’s slate →' : 'Back to today'}
    </button>
  );
}

interface Props {
  league: League;
  scores: Scores;
  open: (id: string) => void;
  ready: boolean;
  journal?: Journal;
  saved?: boolean;
}
export default function Predictions({
  league,
  scores,
  open,
  ready,
  journal = {},
  saved = true,
}: Props) {
  const { season } = league;
  const incomplete = !ready || !scores.verified || !!season.remainingDays;
  const games = (scores.data?.games ?? []).filter(
    (g) => g.state === 'scheduled' && g.counts && Date.parse(g.start) > Date.now(),
  );
  const [team, select] = useState('');
  const players = league.ranked
    .filter((p) => p.stats.prediction && (!team || p.teamId === team))
    .sort((a, b) => b.stats.pts - a.stats.pts);
  const radius = season.evaluation.player.radius;
  return (
    <>
      {!saved && (
        <p className="warning">
          Forecasts will be lost when this tab closes. Storage is unavailable.
        </p>
      )}
      {games.length > 0 ? (
        <Panel
          className="upcoming"
          title={'Pregame picks · ' + dateLabel(scores.day)}
          action={<DayLink scores={scores} />}
        >
          <div className="pick-grid">
            {games.map((game) => {
              const recorded = journal[game.id];
              const saved =
                recorded?.day === scores.day &&
                recorded.home === game.home.id &&
                recorded.away === game.away.id;
              const p = saved ? recorded.probability : pregame(game, season);
              return (
                <MatchOdds
                  key={game.id}
                  game={game}
                  probability={p}
                  status={saved ? 'Saved' : incomplete ? 'Provisional' : 'Preview'}
                />
              );
            })}
          </div>
          <p className="footnote">
            Estimates use Elo and venue after five games per team. Future dates are previews.
          </p>
        </Panel>
      ) : (
        scores.data && (
          <div className="picks-clear">
            <span>No upcoming games on {dateLabel(scores.day)}.</span>
            <DayLink scores={scores} />
          </div>
        )
      )}
      <Tracker journal={journal} league={league} open={open} />
      <Panel
        title="Next appearance"
        action={
          <select
            aria-label="Projection team"
            value={team}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Top 10 league-wide</option>
            {league.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        }
      >
        <p className="note">
          Player forecasts assume the player takes the court. The 80% range uses historical absolute
          errors across all eligible players and is approximate.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Player</th>
                <th>GP</th>
                <th>PTS</th>
                <th>80% range</th>
                <th>REB</th>
                <th>AST</th>
              </tr>
            </thead>
            <tbody>
              {players.slice(0, team ? undefined : 10).map((p) => {
                const f = p.stats.prediction!;
                return (
                  <tr key={p.id}>
                    <td>
                      <PersonLink
                        p={p}
                        extra={[p.team.code, p.injury].filter(Boolean).join(' · ')}
                      />
                    </td>
                    <td>{p.stats.gp}</td>
                    <td className="orange">{fmt(f.pts)}</td>
                    <td>
                      {radius === null
                        ? '—'
                        : fmt(Math.max(0, f.pts - radius)) + '–' + fmt(f.pts + radius)}
                    </td>
                    <td>{fmt(f.reb)}</td>
                    <td>{fmt(f.ast)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!players.length && <Empty>Waiting for eight player appearances.</Empty>}
        <div className="pager">
          <More to="model" label="View model errors" />
        </div>
      </Panel>
    </>
  );
}
