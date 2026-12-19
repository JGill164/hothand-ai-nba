import { Movers } from './Dashboard.tsx';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { League, Ranked } from '../hooks/useLeague.ts';
import { HOME_BONUS, ELO_K, PLAYER_MIN, TEAM_MIN } from '../../shared/model.ts';
import { Change, Empty, Panel, PersonLink, Stat, Notes } from '../components/Common.tsx';
import { fmt, pct, stamp } from '../format.ts';

function List({
  rows,
  metric = 'momentum',
}: {
  rows: Ranked[];
  metric?: 'momentum' | 'pts' | 'sd' | 'ts';
}) {
  if (!rows.length) return <Empty>More games are needed for this ranking.</Empty>;
  return (
    <div className="ranking-list">
      {rows.map((p) => (
        <div className="list-row" key={p.id}>
          <PersonLink p={p} />
          {metric === 'momentum' ? (
            <Change value={p.stats.momentum} />
          ) : (
            <strong>
              {fmt(p.stats[metric])}
              {metric === 'ts' ? '%' : ''}
            </strong>
          )}
        </div>
      ))}
    </div>
  );
}
export function Trends({ league, start }: { league: League; start?: string }) {
  const valid = league.ranked.filter((p) => p.stats.momentum !== null);
  const sorted = valid.sort((a, b) => b.stats.momentum! - a.stats.momentum!);
  const consistent = sorted
    .filter((p) => p.stats.min >= 24)
    .sort((a, b) => a.stats.sd! - b.stats.sd!);
  const efficient = sorted
    .filter((p) => p.stats.ts !== null && p.stats.min >= 24)
    .sort((a, b) => b.stats.ts! - a.stats.ts!);
  return (
    <>
      <Movers league={league} full start={start} />
      <p className="muted">
        Scoring changes compare the most recent five appearances with the previous five. Ten
        appearances are required.
      </p>
      <div className="two-col">
        <Panel
          title={
            <>
              <ArrowUpRight className="green" />
              Biggest risers
            </>
          }
        >
          <List rows={sorted.filter((p) => p.stats.momentum! > 0).slice(0, 6)} />
        </Panel>
        <Panel
          title={
            <>
              <ArrowDownRight className="red" />
              Biggest drops
            </>
          }
        >
          <List
            rows={sorted
              .filter((p) => p.stats.momentum! < 0)
              .reverse()
              .slice(0, 6)}
          />
        </Panel>
        <Panel title="Most consistent scorers">
          <p className="note">Lowest sample standard deviation of points, 24+ minutes per game.</p>
          <List rows={consistent.slice(0, 6)} metric="sd" />
        </Panel>
        <Panel title="True shooting leaders">
          <p className="note">Scoring efficiency including free throws, 24+ minutes per game.</p>
          <List rows={efficient.slice(0, 6)} metric="ts" />
        </Panel>
      </div>
    </>
  );
}

function Method() {
  return (
    <Panel title="How the HotHand Index works" className="index-method">
      <div className="index-scale" aria-label="HotHand Index scale">
        <span>0 · Lower production</span>
        <b>50 · Even</b>
        <span>100 · Higher production</span>
      </div>
      <p className="note">
        Each appearance earns one unit per point, rebound or assist. Compare each of the latest five
        totals with each of the previous 15. Award one for a higher total, half for a tie and zero
        for a lower total. Divide by 75, multiply by 100 and round.
      </p>
      <p className="note">
        50 means an even split. A high number describes stronger recent production relative to the
        same player's past. It can reflect extra minutes or a role change. It cannot predict a hot
        shooting streak.
      </p>
      <p className="note">
        Rankings on the overview require 20 appearances, at least 15 minutes per game in the last
        five and a game within seven days of the latest recorded final. Ties go to higher recent
        production. Mini charts show points plus rebounds plus assists across 15 appearances.
      </p>
      <p className="note">
        The spotlight prioritizes last-five production among players with an index of 70 or more. If
        nobody qualifies, it shows the highest raw production. Watchlist alerts use the active
        rankings.
      </p>
    </Panel>
  );
}
export function Model({ league, method = false }: { league: League; method?: boolean }) {
  const { team, player } = league.season.evaluation;
  return (
    <>
      {method && <Method />}
      <p className="replay-note">
        <b>Season replay</b> Forecasts use results from earlier dates only. Model selection used
        this season, so results are exploratory.
      </p>
      <div className="two-col evaluations">
        <Panel title="Pregame results" action={<small>{team.n} eligible games</small>}>
          <div className="stat-line">
            <Stat label="Elo accuracy" value={pct(team.accuracy)} />
            <Stat label="Brier score" value={fmt(team.brier, 4)} />
          </div>
          <div className="benchmarks">
            <h3>Correct winners</h3>
            <div>
              <span>Elo forecast</span>
              <span className="track">
                <i style={{ width: pct(team.accuracy) }} />
              </span>
              <b>{pct(team.accuracy)}</b>
            </div>
            <div>
              <span>Always home</span>
              <span className="track">
                <i style={{ width: pct(team.homeAccuracy) }} />
              </span>
              <b>{pct(team.homeAccuracy)}</b>
            </div>
          </div>
          <p className="note">
            The Brier score measures the mean squared error of win probabilities. Lower is better. A
            50/50 forecast scores {fmt(team.baseline, 4)}.
          </p>
          <Notes title="Elo settings">
            Each team starts at 1500. The home team receives {HOME_BONUS} points for the matchup
            unless the venue is neutral. The rating changes by {ELO_K} times the difference between
            the outcome and forecast. Both teams need {TEAM_MIN} prior games to enter the test.
          </Notes>
        </Panel>
        <Panel
          title="Player forecast errors"
          action={<small>{player.n.toLocaleString()} appearances</small>}
        >
          <div className="stat-line">
            <Stat label="Points MAE" value={fmt(player.mae, 3)} />
            <Stat label="Points RMSE" value={fmt(player.rmse, 3)} />
            <Stat label="Rebounds MAE" value={fmt(player.rebMae, 3)} />
            <Stat label="Assists MAE" value={fmt(player.astMae, 3)} />
          </div>
          <div className="benchmarks errors">
            <h3>
              Scoring model <span>Points MAE</span>
            </h3>
            <div>
              <span>
                Season average <small>In use</small>
              </span>
              <b>{fmt(player.mae, 4)}</b>
            </div>
            <div>
              <span>Season and recent form</span>
              <b>{fmt(player.blendedMae, 4)}</b>
            </div>
            <div>
              <span>Ridge regression</span>
              <b>{fmt(player.regressionMae, 4)}</b>
            </div>
          </div>
          <p className="note">
            MAE is the average size of a miss. RMSE gives more weight to larger misses. Lower is
            better for both.
          </p>
          <Notes title="Forecasts and scoring ranges">
            <p>
              After {PLAYER_MIN} games, the next-appearance estimate uses the season mean. The blend
              gives that mean 70% weight and the last five games 30%. Ridge regression adjusts for
              shifts in minutes, shot attempts and points.
            </p>
            <p>
              The scoring range adds and subtracts the 80th percentile of earlier absolute errors.
              After 200 warm-up forecasts, coverage was {pct(player.intervalCoverage)} over{' '}
              {player.intervalN.toLocaleString()} player games. Individual coverage can differ.
            </p>
          </Notes>
        </Panel>
      </div>
      {!method && <Method />}
      <Panel title="What the numbers cover" className="model-data">
        <p className="note">
          Forecasts exclude injuries, confirmed lineups, minutes changes, rest and the live score.
          Model results use a chronological replay. Saved picks on the Predictions page track
          separate pregame forecasts captured in this browser.
        </p>
        <p className="note">
          ESPN · {league.teams.length} teams · {league.players.length} rostered players ·{' '}
          {league.season.results.length} regular-season finals. Roster check{' '}
          {stamp(league.rostersAt)}. Season check {stamp(league.season.checkedAt)}.
        </p>
      </Panel>
    </>
  );
}
