import { route, json } from '@/lib/http.js';
import { settings } from '@/lib/settings.js';
import { publicBall } from '@/lib/ball.js';

/* the ball pages read the date and the fund from here, nothing private */
export const GET = route(async () => json(publicBall((await settings()).ball)));
