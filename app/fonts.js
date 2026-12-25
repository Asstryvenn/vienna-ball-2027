/* Files are downloaded at build time and served from our own address, visitors do not touch Google.
   Kazakh needs cyrillic-ext. Fit for all three languages: Geist, Onest, Golos Text, Manrope, Commissioner, Geologica, Rubik, Unbounded, Literata, Source Serif 4, Lora, Bitter, Piazzolla */
import { Spectral } from 'next/font/google';
const f = Spectral({ weight: ['300', '400', '600'], subsets: ['latin', 'cyrillic', 'cyrillic-ext'], display: 'swap', variable: '--font' });
export const fonts = f.variable;
