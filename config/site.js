/* Everything about the project in one place. Empty fields are simply not shown on the site:
   leave them empty rather than inventing a contact, a company or a price */
export const site = {
  name: 'Vienna Ball',
  /* the first language is the main one and lives at /, the others at /ru, /kk. Texts are in config/text.js */
  languages: ['ru', 'kk', 'en'],
  tagline: ['Charity ball of the NIS Astana-Nura student council', 'Благотворительный бал студсовета НИШ ЕМН Астана-Нура', 'НЗМ Астана-Нұра оқушылар кеңесінің қайырымдылық балы'],
  description: ['Registration for the Vienna Ball, the e-ticket and applications from graduates who want to help.', 'Регистрация на Венский бал, электронный билет и заявки выпускников, которые хотят помочь.', 'Вена балына тіркелу, электронды билет және көмектескісі келетін түлектердің өтінімдері.'],
  contacts: { email: '', telegram: '' },
  /* legal name and registration number of the seller, only when it exists. Needed before taking money */
  seller: '',
  minAge: 12,
  legalDate: '2026-12-25',
  hosting: 'Vercel',
  /* the payment service, for example 'Freedom Pay'. While empty, the refund page and payment texts are hidden */
  payments: '',
  refundDays: 14,
  /* the analytics service, for example 'Google Analytics'. While empty, there is a short cookie notice and nothing to agree to.
     With a name here the banner asks first, and components/consent.js tells whether it may start */
  analytics: '',
  afterLogin: '/account',
  /* colours for emails and the icon. Same as in app/globals.css, but plain hex */
  mail: { accent: '#d3ac63', soft: '#0b1029', ink: '#ece7dc', bg: '#0b1029', card: '#121937', mute: '#959cba' },
};
/* [English, Russian, Kazakh] or one string for all */
export const pick = (v, l) => (Array.isArray(v) ? v[['en', 'ru', 'kk'].indexOf(l)] || v[0] : v);
