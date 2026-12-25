/* Files are downloaded at build time and served from our own address, visitors do not touch Google.
   Spectral is the text, Pinyon Script only the "Vienna Ball" wordmark, as on the ball pages */
import { Pinyon_Script, Spectral } from 'next/font/google';
const f = Spectral({ weight: ['300', '400', '600'], subsets: ['latin', 'cyrillic', 'cyrillic-ext'], display: 'swap', variable: '--font' });
const s = Pinyon_Script({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--script' });
export const fonts = f.variable + ' ' + s.variable;
