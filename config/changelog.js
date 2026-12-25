import { pick } from './site.js';
/* What changed on the site, newest first. mail: true also emails the entry the next morning to people who left emails on */
export const CHANGES = [
  { date: '2026-12-25', title: ['Accounts for the ball', 'Аккаунты для бала', 'Балға арналған аккаунттар'], text: ['Now you can create an account, register for the ball, get an e-ticket and write to support.', 'Теперь можно создать аккаунт, зарегистрироваться на бал, получить электронный билет и написать в поддержку.', 'Енді аккаунт ашып, балға тіркеліп, электронды билет алып, қолдауға жазуға болады.'] },
];
export const say = (x, l) => [pick(x.title, l), pick(x.text, l)];
