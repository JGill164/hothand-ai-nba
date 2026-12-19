import type { Box } from '../../shared/types.ts';
export function Momentum({ box }: { box: Box }) {
  const { runs, game, players } = box;
  if (!runs) return null;
  const { margins, run, best, streaks } = runs;
  const limit = Math.max(1, ...margins.map(Math.abs));
  const scale = (x: number) => 34 - (31 * x) / limit;
  const points = margins
    .map((m, i) => [(i * 500) / (margins.length - 1), scale(m)].join(','))
    .join(' ');
  const label = (id: string) => (id === game.home.id ? game.home.code : game.away.code);
  const streak = streaks.find(([id]) => players.some((p) => p.id === id));
  const name = players.find((p) => p.id === streak?.[0])?.name;
  return (
    <div className="momentum">
      <div>
        <b>Scoring runs</b>
        <small>
          Last {label(run.teamId)} {run.points}–0 · Longest {label(best.teamId)} {best.points}–0
        </small>
      </div>
      <div className="margin-chart">
        <small>
          {game.home.code}
          <br />
          {game.away.code}
        </small>
        <svg
          viewBox="0 0 500 68"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            'Lead by scoring play. ' +
            game.home.code +
            ' above the line, ' +
            game.away.code +
            ' below.'
          }
        >
          <path d="M0 34H500" stroke="#676770" strokeDasharray="4 4" />
          <polyline
            points={points}
            fill="none"
            stroke="var(--orange)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <small>
        Margin by scoring play
        {streak && name
          ? ' · ' + name + ' made ' + streak[1] + ' consecutive field goals on his latest attempts.'
          : ''}
      </small>
    </div>
  );
}
