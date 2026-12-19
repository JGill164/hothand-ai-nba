// Deliberately limited to fields we consume. Normalize the different scoreboard
// and summary shapes at the provider boundary before they enter the app.
export interface TeamData {
  id: string;
  abbreviation: string;
  displayName: string;
  logo?: string;
  logoDark?: string;
  logos?: { href: string; rel: string[] }[];
  color?: string;
}
export interface TeamsData {
  sports: { leagues: { teams: { team: TeamData }[] }[] }[];
}
interface Athlete {
  id: string;
  displayName: string;
  headshot?: { href: string };
  age?: number;
  jersey?: string;
  position?: { abbreviation: string };
  injuries?: { status: string }[];
  experience?: { years: number };
}
export interface RosterData {
  season: { year: number };
  team: TeamData;
  athletes: Athlete[];
}
export interface Competition {
  id: string;
  date: string;
  venue?: { fullName: string };
  neutralSite?: boolean;
  type?: { abbreviation?: string };
  notes?: { headline?: string }[];
  status: {
    type: {
      state: string;
      name: string;
      shortDetail?: string;
      detail?: string;
      completed: boolean;
    };
  };
  competitors: {
    team: TeamData;
    homeAway: string;
    score?: string;
    linescores?: { displayValue?: string; value?: number }[];
  }[];
}
export interface EventData {
  id: string;
  season: { year: number; type: number };
  competitions: Competition[];
}
export interface ScoreboardData {
  leagues: { season: { year: number }; calendar?: string[] }[];
  events: EventData[];
}
export interface StatSet {
  keys: string[];
  athletes: {
    athlete: Athlete;
    starter: boolean;
    didNotPlay: boolean;
    stats: string[];
    reason?: string;
  }[];
}
export interface Play {
  id: string;
  team?: { id: string };
  scoreValue: number;
  scoringPlay: boolean;
  shootingPlay?: boolean;
  pointsAttempted?: number;
  participants?: { athlete?: { id: string } }[];
}
export interface SummaryData {
  plays?: Play[];
  header: EventData;
  boxscore?: { players?: { team: TeamData; statistics: StatSet[] }[] };
  gameInfo?: { venue?: { fullName: string } };
}
