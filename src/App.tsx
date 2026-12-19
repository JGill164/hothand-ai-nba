import { useJournal } from './hooks/useJournal.ts';
import { lazy, Suspense, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { section, pageTitle, ResearchNav, route, Sidebar } from './components/Sidebar.tsx';
import { useNavigation } from './hooks/useNavigation.ts';
import { Toolbar, PageHeading } from './components/Toolbar.tsx';
import { Watchlist } from './pages/Watchlist.tsx';
import { stamp } from './format.ts';
import { useLeague, useScoreboard, type League } from './hooks/useLeague.ts';
import { Empty, Loading } from './components/Common.tsx';
import { ScoreStrip } from './components/Scores.tsx';
import { GameDialog } from './components/GameDialog.tsx';
import Games from './pages/Games.tsx';
import Dashboard from './pages/Dashboard.tsx';
import Players from './pages/Players.tsx';
import { Rankings, Matchup } from './pages/Teams.tsx';
import { Lab } from './pages/Lab.tsx';
import { Model, Trends } from './pages/Analysis.tsx';

const Player = lazy(() => import('./pages/Player.tsx'));
const Compare = lazy(() => import('./pages/Compare.tsx'));
const DNA = lazy(() => import('./pages/DNA.tsx'));
const Predictions = lazy(() => import('./pages/Predictions.tsx'));
const Age = lazy(() => import('./pages/Age.tsx'));

function Page({
  league,
  page,
  params,
  open,
}: {
  league: League;
  page: string;
  params: string[];
  open: (id: string) => void;
}) {
  switch (page) {
    case 'watchlist':
      return <Watchlist league={league} />;
    case 'compare':
      return <Compare league={league} params={params} />;
    case 'dna':
      return <DNA league={league} id={params[0]} />;
    case 'players':
      return (
        <Players league={league} leadersOnly={params[0] === 'active'} cold={params[1] === 'cold'} />
      );
    case 'team':
      return <Players league={league} initialTeam={params[0]} />;
    case 'player':
      return <Player league={league} id={params[0]} open={open} />;
    case 'teams':
      return <Rankings league={league} />;
    case 'matchup':
      return <Matchup league={league} params={params} open={open} />;
    case 'trends':
      return <Trends league={league} start={params[0]} />;
    case 'lab':
      return <Lab league={league} />;
    case 'age':
      return <Age league={league} />;
    case 'model':
      return <Model league={league} method={params[0] === 'method'} />;
    default:
      return <Dashboard league={league} />;
  }
}

export default function App() {
  const [[page, ...params], navigate] = useState(route);
  const navigation = useNavigation();
  const [game, setGame] = useState('');
  const feed = useLeague();
  const scores = useScoreboard();
  const { league, season, rosters } = feed;
  const active = section(page);
  useEffect(() => {
    document.title = pageTitle(page) + ' · HotHand Analytics';
  }, [page]);
  useEffect(() => {
    function change() {
      navigate(route());

      setGame('');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  const failed = rosters.error || season.error;
  const ready = rosters.verified && season.verified;
  const seasonYear = league?.season.year;
  const syncPending = league?.season.remainingDays ?? 0;
  const freshDay = scores.data?.day === scores.today ? scores.data : null;
  const behind =
    freshDay &&
    league &&
    freshDay.games.some(
      (g) => g.counts && g.state === 'final' && !league.season.results.some((r) => r.id === g.id),
    );
  const yearMismatch =
    seasonYear && ((freshDay && seasonYear !== freshDay.year) || league?.rosterYear !== seasonYear);
  const verified = !!(ready && !failed && !behind && !yearMismatch);
  const journal = useJournal(league?.season, scores, verified);
  let content;
  if (page === 'games') content = <Games league={league} scores={scores} open={setGame} />;
  else if (page === 'predictions' && league) {
    content = (
      <Suspense fallback={<Loading />}>
        <Predictions
          league={league}
          scores={scores}
          open={setGame}
          ready={verified}
          journal={journal?.journal}
          saved={journal?.saved}
        />
      </Suspense>
    );
  } else if (league)
    content = (
      <Suspense fallback={<Loading />}>
        <Page
          key={page + '/' + params.join('/')}
          league={league}
          page={page}
          params={params}
          open={setGame}
        />
      </Suspense>
    );
  else if (failed)
    content = (
      <Empty retry={feed.retry}>League data could not load. Scores refresh separately.</Empty>
    );
  else content = <Loading />;
  return (
    <>
      <Toolbar page={page} league={league} navigation={navigation} />
      <Sidebar active={active} navigation={navigation} league={league} />
      <div className={navigation.docked ? 'workspace pinned' : 'workspace'}>
        <main tabIndex={-1} id="content" className={'screen-' + page}>
          <PageHeading page={page} league={league} />
          {active === 'compare' && <ResearchNav page={page} />}
          {['dashboard', 'games', 'predictions'].includes(page) && (
            <ScoreStrip feed={scores} open={setGame} />
          )}
          {league && failed && (
            <div className="warning">
              <span>
                {rosters.error ? 'Rosters saved ' + stamp(league.rostersAt) + '. ' : ''}
                {season.error ? 'Season data saved ' + stamp(league.season.checkedAt) + '. ' : ''}
                Retrying automatically.
              </span>
              <button className="icon" aria-label="Retry league data" onClick={feed.retry}>
                <RefreshCw />
              </button>
            </div>
          )}
          {league && !failed && !!(syncPending || behind || yearMismatch) && (
            <p className="warning">
              {yearMismatch
                ? 'Season transition. Roster and game feeds cover different seasons. '
                : ''}
              {syncPending
                ? 'Catching up on ' + syncPending + ' game dates. Rankings may be incomplete.'
                : behind
                  ? 'New finals are being added to the rankings.'
                  : ''}
            </p>
          )}
          {content}
          {league && (
            <footer>
              <span>ESPN · {league.season.results.length} regular-season games</span>
              <span>
                {ready ? 'Rosters checked' : 'Saved rosters'} {stamp(league.rostersAt)}
              </span>
              <a href="#method">Data & methodology ↗</a>
            </footer>
          )}
        </main>
      </div>
      {game && <GameDialog id={game} league={league} close={() => setGame('')} />}
    </>
  );
}
