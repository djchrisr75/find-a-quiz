'use strict';
/* Quiz nights outside the UK that SpeedQuizzing doesn't cover, found online in December 2026. They're aimed at
 * people on holiday or a city break: English-speaking quizzes in Spanish resorts, the Canaries, Madeira, and the
 * big city-break cities. Like the Midlands ones in seed.js they're marked "found online" until the venue claims
 * them, and players are asked to check with the venue first. They're added once (see the migration in server.js),
 * so they can be edited, hidden or deleted on the admin page like any other listing. */

const W = (day, time = '') => ({ repeat: 'weekly', days: [day], time });
const M = (day, week, time = '') => ({ repeat: 'monthly', days: [day], weeks: [week], time });
const FREE = { free: true };
const FEE = (amount, currency, per = 'person') => ({ free: false, amount, currency, per });
const EN = 'An English-language quiz, popular with visitors as well as people who live there.';

const list = [
  // ---- Prague ----
  { title: 'The Globe Quiz Night', venue: 'Globe Bookstore & Café', address: 'Pštrossova 6', town: 'Prague', postcode: '110 00', country: 'CZ', lat: 50.07805, lng: 14.41643, schedule: W(3, '18:30'), description: 'One of Prague’s longest-running English-language quiz nights, held at the city’s well-known English bookshop and café. ' + EN, features: ['food'], src: 'https://www.expats.cz/czech-news/article/30-english-friendly-events-worth-your-time-this-week-in-czechia-4' },
  { title: 'Pub Quiz @ The Down Under', venue: 'The Down Under', address: 'Vinohradská 48', town: 'Prague', postcode: '120 00', country: 'CZ', lat: 50.0769, lng: 14.4417, schedule: W(4, '19:00'), description: 'A weekly pub quiz at Prague’s Australian pub in Vinohrady. ' + EN, src: 'https://www.expats.cz/czech-news/article/30-english-friendly-events-worth-your-time-this-week-in-czechia-8' },
  { title: 'Quiz Night @ Brix Hostel', venue: 'Brix Bar & Hostel', address: 'Roháčova 132/15, Žižkov', town: 'Prague', postcode: '130 00', country: 'CZ', lat: 50.08675, lng: 14.45462, schedule: W(3), fee: FREE, description: 'A free weekly trivia night with prizes in the hostel bar, so there are always travellers looking for a team. ' + EN, src: 'https://www.expats.cz/czech-news/article/30-english-friendly-events-worth-your-time-this-week-in-czechia-6' },

  // ---- Barcelona ----
  { title: 'Pub Quiz @ Wild Rover', venue: 'Wild Rover (BlackLab Brewhouse)', address: 'Carrer de Santa Mònica 2, Ciutat Vella', town: 'Barcelona', postcode: '08001', country: 'ES', lat: 41.37742, lng: 2.17528, schedule: W(1, '20:00'), description: 'A Monday night trivia night in English just off La Rambla, with craft beer from BlackLab Brewhouse. ' + EN, src: 'https://www.eventbrite.com/e/pub-quiz-at-wild-rover-trivia-night-in-english-8-10pm-tickets-721990231217' },
  { title: 'Pub Quiz League @ The Clubhouse', venue: 'The Comedy Clubhouse (The Alcove)', address: 'Via Laietana 6', town: 'Barcelona', postcode: '08003', country: 'ES', lat: 41.38232, lng: 2.18112, schedule: W(3, '20:00'), fee: FREE, types: ['general', 'comedy'], description: 'A game-show-style trivia night where the teams play against a comedian. Free to play, but you’re expected to buy a drink. ' + EN, src: 'https://www.eventbrite.es/e/pub-quiz-league-tickets-1984322642440' },

  // ---- Lisbon ----
  { title: 'Quizknights @ Quimera Brewpub', venue: 'Quimera Brewpub', address: 'Rua Prior do Crato 6', town: 'Lisbon', postcode: '1350-261', country: 'PT', lat: 38.70553, lng: -9.17093, schedule: W(4, '19:00'), fee: FREE, prizes: '€50 to spend at the bar for the winning team', teamMax: 6, description: 'Six rounds of multiple-choice questions with picture and music clips, in a craft-beer bar inside an 18th-century tunnel. Book a table by WhatsApp on 917 070 021. ' + EN, src: 'https://www.meetup.com/lisbon-retired-meetup-group/events/315817237/' },
  { title: 'English Quiz Night @ The Spot Lisboa', venue: 'The Spot Lisboa', address: 'Rua do Norte 86, Bairro Alto', town: 'Lisbon', postcode: '1200-287', country: 'PT', lat: 38.71254, lng: -9.14372, schedule: W(3, '19:00'), fee: FREE, description: 'A free quiz night in the middle of Bairro Alto. Come on your own and they’ll put you in a team. ' + EN, src: 'https://somo.social/es/e/english-quiz-night-513' },

  // ---- Budapest, Berlin and Amsterdam ----
  { title: "Pub Quiz @ Davy Byrne's", venue: "Davy Byrne's Irish Pub", address: 'Sörház utca 4', town: 'Budapest', postcode: '1056', country: 'HU', lat: 47.48933, lng: 19.05481, schedule: W(3, '19:30'), fee: FEE(500, 'HUF'), description: 'A popular midweek quiz at an Irish pub in the city centre. It starts at 7:30 sharp. ' + EN, src: 'https://ultimatebudapest.com/city-guide/tips-and-recommendations/pub-quizzes-in-budapest' },
  { title: 'More Questions Than Answers @ Ratzeputz', venue: 'Ratzeputz', address: 'Weserstraße 182, Neukölln', town: 'Berlin', postcode: '12045', country: 'DE', lat: 52.48529, lng: 13.43727, schedule: W(0), description: 'A Sunday night English-language quiz in a Neukölln cocktail bar, one of Berlin’s best known. ' + EN, src: 'https://dispatcheseurope.com/?p=105892' },
  { title: 'English Pub Quiz @ Gebrouwen door Vrouwen', venue: 'Gebrouwen door Vrouwen BAR', address: 'Jan Pieter Heijestraat, Oud-West', town: 'Amsterdam', postcode: '1054', country: 'NL', lat: 52.36197, lng: 4.86449, schedule: M(1, 3), types: ['general', 'music'], description: 'A monthly quiz in English (third Monday) at a brewery bar, usually with a long music round. ' + EN, src: 'https://www.gebrouwendoorvrouwen.nl/en/the-bar/english-pubquiz-amsterdam' },
  { title: 'English Pub Quiz @ Brouwerij Troost De Pijp', venue: 'Brouwerij Troost De Pijp', address: 'Cornelis Troostplein 21', town: 'Amsterdam', postcode: '1072 JJ', country: 'NL', lat: 52.35053, lng: 4.89105, schedule: M(2, -1), features: ['food'], description: 'The brewpub’s monthly quiz in English, on the last Tuesday of the month. ' + EN, src: 'https://brouwerijtroost.nl/?p=606' },

  // ---- Madeira, the Canaries and the Costa Blanca / Murcia ----
  { title: "Quiz Night @ Moynihan's Bar", venue: "Moynihan's Bar", address: 'Rua Imperatriz Dona Amélia', town: 'Funchal', region: 'Madeira', postcode: '9000-018', country: 'PT', lat: 32.64329, lng: -16.91922, schedule: W(4, '21:30'), prizes: 'Usually the winners’ bar bill for the night', description: 'A long-running Thursday quiz in English at an Irish pub in Funchal’s hotel area. ' + EN, src: 'https://essential-madeira.com/en/index.php/see-and-do/890-are-you-a-natural-at-quizzes' },
  { title: 'Quiz & Bingo Night @ The Inn Place', venue: 'The Inn Place', address: 'Calle Roque Nublo 6, Old Town', town: 'Puerto del Carmen', region: 'Lanzarote', postcode: '35510', country: 'ES', lat: 28.92092, lng: -13.6712, schedule: { repeat: 'weekly', days: [0, 3], time: '' }, ages: 'family', types: ['general', 'bingo'], description: 'A family and sports bar in the Old Town run by Jo and Rob, with a quiz and bingo night on Sundays and Wednesdays. ' + EN, src: 'https://tripaligner.com/countries/spain-39/destinations/arrecife-2114/places/the-inn-place-3670481' },
  { title: 'Quiz Night @ The Ship Inn', venue: 'The Ship Inn', address: 'Apartamentos Marina Internacional, Puerto Deportivo', town: 'Torrevieja', region: 'Costa Blanca', postcode: '03181', country: 'ES', lat: 37.97396, lng: -0.68726, schedule: W(3), features: ['food'], description: 'A nautical-themed pub in Torrevieja marina with a Wednesday quiz night and prizes. ' + EN, src: 'https://www.engelvoelkers.com/es/en/resources/regional/fun-guide-torrevieja-vibrant-unique-nightlife' },
  { title: 'Quiz Night @ The Sunny Corner', venue: 'The Sunny Corner', address: 'Calle Niagara, Playa Flamenca', town: 'Orihuela Costa', region: 'Costa Blanca', postcode: '03189', country: 'ES', lat: 37.93514, lng: -0.72671, schedule: W(4), description: 'A friendly owner-run pub in Playa Flamenca with a quiz every Thursday. ' + EN, src: 'https://www.engelvoelkers.com/es/en/resources/regional/fun-guide-torrevieja-vibrant-unique-nightlife' },
  { title: 'Sunday Quiz @ The Queen Victoria', venue: 'The Queen Victoria', address: 'Calle del Mar, Cabo Roig', town: 'Orihuela Costa', region: 'Costa Blanca', postcode: '03189', country: 'ES', lat: 37.91501, lng: -0.72385, schedule: W(0), features: ['food'], description: 'A British bar in Cabo Roig, known for its breakfasts, with a quiz on Sunday nights. ' + EN, src: 'https://www.engelvoelkers.com/es/en/resources/regional/fun-guide-torrevieja-vibrant-unique-nightlife' },
  { title: 'Quiz & Bingo @ Drivers Bar', venue: 'Drivers Bar', address: 'Calle Tomás Bretón', town: 'Villamartín', region: 'Costa Blanca', postcode: '03189', country: 'ES', lat: 37.93592, lng: -0.74778, schedule: W(5), types: ['general', 'bingo'], features: ['food'], description: 'A family-run bistro bar in Villamartín with a quiz and bingo night on Fridays. ' + EN, src: 'https://www.engelvoelkers.com/es/en/resources/regional/fun-guide-torrevieja-vibrant-unique-nightlife' },
  { title: 'Thursday Quiz @ The Clubhouse Camposol', venue: 'The Clubhouse Bar & Bistro', address: 'Camposol', town: 'Mazarrón', region: 'Murcia', postcode: '30875', country: 'ES', lat: 37.66963, lng: -1.35163, schedule: W(4), features: ['food'], description: 'Camposol’s weekly Thursday quiz night, back after a break in summer 2026, with food served beforehand. ' + EN, src: 'https://euroweeklynews.com/2026/08/23/popular-weekly-quiz-night-returns-to-the-clubhouse-in-camposol/' },

  // ---- Batch 2 (Dec 2026): Benidorm, Costa Adeje and Albufeira ----
  { batch: 2, title: 'Quiz Time @ The Pub', venue: 'The Pub', address: 'Calle de Londres 3, Rincón de Loix', town: 'Benidorm', region: 'Costa Blanca', postcode: '03503', country: 'ES', lat: 38.5365, lng: -0.10588, schedule: { repeat: 'weekly', days: [1, 4], time: '15:00' }, types: ['general', 'comedy'], description: 'An afternoon quiz show on Mondays and Thursdays at 3pm, mixing trivia with comedy and music. ' + EN, src: 'https://onbenidorm.com/whats-on/quiz-time-the-pub-2026-11-16-1400' },
  { batch: 2, title: 'Quiz Night @ The Pub Sports Bar', venue: 'The Pub Sports Bar', address: 'Avenida Ernesto Sarti 14, Oro Verde Complex, Torviscas Bajo', town: 'Costa Adeje', region: 'Tenerife', postcode: '38660', country: 'ES', lat: 28.08619, lng: -16.7311, schedule: { repeat: 'weekly', days: [0, 2, 4], time: '' }, fee: FREE, description: 'A British bar with a free quiz hosted by “Jimmy the Fish” on Sunday, Tuesday and Thursday nights (bingo on the other nights), as of October 2026. It only runs if enough people are in. ' + EN, src: 'https://www.tripadvisor.com/Attraction_Review-g662606-d5954210-Reviews-The_Pub_Sports_Bar-Costa_Adeje_Adeje_Tenerife_Canary_Islands.html' },
  { batch: 2, title: 'Friday Quiz @ The Cottage', venue: 'The Cottage Restaurant', address: 'Avenida Sá Carneiro (The Strip)', town: 'Albufeira', region: 'Algarve', postcode: '8200', country: 'PT', lat: 37.09174, lng: -8.22775, schedule: W(5), features: ['food'], description: 'A long-running British restaurant on The Strip, known for its Sunday roasts and Friday quiz nights. ' + EN, src: 'https://algarvecircle.com/eat-drink/bars/albufeira' },
];

function worldListings(slugify, now = new Date().toISOString()) {
  return list.map((q, i) => ({
    batch: q.batch || 1,
    id: 'world' + String(i + 1).padStart(3, '0'),
    slug: slugify(q.title + ' ' + q.town),
    status: 'active', source: 'seed', verified: false, featured: false,
    createdAt: now, updatedAt: now, paidAt: null, expiresAt: null,
    title: q.title, venue: q.venue, address: q.address || '', town: q.town, region: q.region || '', postcode: q.postcode || '', country: q.country,
    lat: q.lat, lng: q.lng, geo: 'pin', online: false, onlineLink: '',
    schedule: q.schedule,
    fee: q.fee || null, teamMax: q.teamMax || null, ages: q.ages || '',
    types: q.types || ['general'], formats: q.formats || [], prizes: q.prizes || '', prizeTags: [],
    features: q.features || [], booking: q.booking || null,
    host: q.host || '', website: q.website || '', facebook: '', phone: '',
    description: q.description || '',
    photos: [], sourceUrl: q.src || '', lastChecked: '2026-12-02',
    contact: null, manageHash: null,
  }));
}

module.exports = { worldListings };
