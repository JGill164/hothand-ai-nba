import type { IncomingMessage, ServerResponse } from 'node:http';
import { basketballDay, validDay } from '../shared/dates.ts';
import { daily, getBox } from '../server/espn.ts';
import { currentSeason, rosterFeed } from '../server/feeds.ts';

function send(res: ServerResponse, code: number, body: unknown, seconds = 0) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (seconds > 0) {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=' + seconds);
  }
  res.end(JSON.stringify(body));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  const { pathname, searchParams } = new URL(req.url ?? '/', 'http://localhost');
  try {
    switch (pathname) {
      case '/api/health':
        return send(res, 200, { status: 'ok', provider: 'ESPN', day: basketballDay() });
      case '/api/scores': {
        const day = searchParams.get('date') ?? basketballDay();
        if (!validDay(day)) return send(res, 400, { error: 'Expected YYYY-MM-DD' });
        const { board } = await daily(day);
        return send(res, 200, board, 7);
      }
      case '/api/game': {
        const id = searchParams.get('id') ?? '';
        if (!/^\d{8,12}$/.test(id)) return send(res, 400, { error: 'Invalid event ID' });
        const box = await getBox(id);
        return send(res, 200, box, box.game.state === 'final' && box.players.length ? 120 : 7);
      }
      case '/api/rosters':
        return send(res, 200, await rosterFeed('nba'), 900);
      case '/api/season':
        return send(res, 200, await currentSeason(), 45);
      default:
        return send(res, 404, { error: 'Unknown feed' });
    }
  } catch (error) {
    console.error(pathname, error);
    send(res, 503, { error: 'This NBA feed is temporarily unavailable. Try again shortly.' });
  }
}
