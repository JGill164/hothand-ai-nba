import { ArrowUpRight } from 'lucide-react';
import type { BoxRow, Game, Line } from '../../shared/types.ts';
import { useGame, type Scores, type League } from '../hooks/useLeague.ts';
import { pregame } from '../../shared/picks.ts';
import { MatchOdds } from '../components/MatchOdds.tsx';
import { dateLabel, localTime } from '../format.ts';
import { Empty, Logo } from '../components/Common.tsx';

interface Played extends BoxRow {
  line: Line;
}

function Leaders({ game, league }: { game: Game; league: League | null }) {
  const { data, error, retry, verified } = useGame(game.id);
  if (!data)
    return error ? (
      <Empty retry={retry}>Player stats delayed.</Empty>
    ) : (
      <div className="loading leader-loading" role="status" aria-label="Loading player stats">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    );
  const played = data.players.filter((row): row is Played => !!row.line);
  const best = played.sort((a, b) => b.line.pts - a.line.pts).slice(0, 5);
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['Scoring leaders', 'MIN', 'PTS', 'REB', 'AST'].map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {best.map(({ line, name }) => (
              <tr key={line.id}>
                <td>
                  {league?.byPlayer.has(line.id) ? <a href={'#player/' + line.id}>{name}</a> : name}{' '}
                  <small>{line.teamId === game.home.id ? game.home.code : game.away.code}</small>
                </td>
                <td>{Math.round(line.min)}</td>
                <td className="orange">
                  <b>{line.pts}</b>
                </td>
                <td>{line.reb}</td>
                <td>{line.ast}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!best.length && <Empty>Waiting for player stats.</Empty>}
      <small className="update-time">
        {error ? 'Update delayed · ' : ''}
        {verified ? 'Updated ' : 'Saved '}
        {localTime(data.checkedAt, true)}
      </small>
    </>
  );
}
function Preview({ league, game }: { league: League | null; game: Game }) {
  if (!league || !game.counts) return null;
  return (
    <MatchOdds
      game={game}
      probability={pregame(game, league.season)}
      status="Pregame Elo"
      compact
    />
  );
}
function Result({ game }: { game: Game }) {
  const totals = [game.away.score, game.home.score];
  const scored = totals.every((score) => score != null);
  return (
    <div className="report-score">
      {[game.away, game.home].map((t, i) => {
        const lost = game.state === 'final' && scored && totals[i]! < totals[1 - i]!;
        return (
          <div key={t.id} className={lost ? 'muted' : ''}>
            <Logo team={t} size={37} />
            <b>{t.code}</b>
            {scored && <strong>{t.score}</strong>}
          </div>
        );
      })}
      <small>{scored ? '–' : 'vs'}</small>
    </div>
  );
}

function GameReport({
  game,
  open,
  league,
}: {
  league: League | null;
  game: Game;
  open: (id: string) => void;
}) {
  const upcoming = game.state === 'scheduled';
  return (
    <section className="panel report" aria-label={game.away.name + ' at ' + game.home.name}>
      <div className="report-info">
        <b className={game.state === 'live' ? 'green' : ''}>
          {upcoming ? localTime(game.start) : game.detail}
        </b>
        <small>{game.venue}</small>
      </div>
      <Result game={game} />
      {upcoming && <Preview game={game} league={league} />}
      <div className="report-body">
        {(game.state === 'live' || game.state === 'final') && (
          <Leaders game={game} league={league} />
        )}
        <button className="more" onClick={() => open(game.id)}>
          {upcoming ? 'Preview' : 'Full box score'}
          <ArrowUpRight size={15} />
        </button>
      </div>
    </section>
  );
}
export default function Games({
  scores,
  open,
  league,
}: {
  league: League | null;
  scores: Scores;
  open: (id: string) => void;
}) {
  const games = scores.data?.games;
  if (!games?.length) return null;
  const ordered = [...games].sort(
    (a, b) => Number(b.state === 'live') - Number(a.state === 'live'),
  );
  return (
    <>
      <div className="section-heading">
        <h2>Game reports</h2>
        <small>{dateLabel(scores.day, true)}</small>
      </div>
      <div className="reports">
        {ordered.map((g) => (
          <GameReport league={league} key={g.id} game={g} open={open} />
        ))}
      </div>
    </>
  );
}
