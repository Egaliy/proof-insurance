// Where each kind of business can really work. A bakery with a shop does not trade from a home, and a plumber goes to customers.
import { TRADES, tradeOf } from './trades'

export type Premises = 'leased' | 'owned' | 'several' | 'home' | 'clients' | 'market'
type Kind = 'shop' | 'venue' | 'visits' | 'office' | 'online' | 'maker' | 'stall' | 'land' | 'any'

const FITS: Record<Kind, Premises[]> = {
  shop: ['leased', 'owned', 'several', 'market'],
  venue: ['leased', 'owned', 'several'],
  visits: ['clients', 'home', 'leased', 'owned', 'several'],
  office: ['home', 'leased', 'owned', 'several', 'clients'],
  online: ['home', 'leased', 'owned', 'several'],
  maker: ['home', 'leased', 'owned', 'several', 'market'],
  stall: ['market', 'home', 'leased'],
  land: ['owned', 'leased', 'several'],
  any: ['leased', 'owned', 'several', 'home', 'clients', 'market'],
}

const GROUPS: Record<string, Kind> = {
  'Food makers': 'maker', 'Food and drink': 'venue', 'Shops': 'shop', 'Online shops': 'online', 'Flowers and plants': 'visits', 'Hair and beauty': 'venue',
  'Health and care': 'office', 'Fitness and sport': 'venue', 'Building trades': 'visits', 'Cleaning': 'visits', 'Cars and vehicles': 'venue', 'Transport and delivery': 'visits',
  'Animals': 'venue', 'Farming and nature': 'land', 'Creative': 'office', 'Handmade': 'maker', 'Photo, film and music': 'office', 'Events and fun': 'venue',
  'Travel and stays': 'venue', 'Education': 'office', 'Money and law': 'office', 'Office and advice': 'office', 'Tech': 'office', 'Property and engineering': 'office',
  'Making and supply': 'venue', 'Once in a while': 'office',
}

/** Businesses that differ from the rest of their group. */
const OTHERS: Partial<Record<Kind, string>> = {
  shop: 'Retail bakery;Butcher;Fishmonger;Florist;Ice cream parlour;Sandwich shop;Bubble tea shop;Doughnut shop;Bagel shop;Juice bar;Aquarium shop;Reptile shop;Motorcycle shop;Bike repair shop',
  stall: 'Food truck;Market food stall;Market stall;Christmas tree seller',
  venue: 'Brewery;Winery;Distillery;Cider maker;Wholesale bakery;Department store;Pharmacy;Optician;Pop-up shop;Plant nursery;Garden centre;Dentist;Care home;Private clinic;Self storage;Freight forwarder;Fulfilment warehouse;Dry cleaner;Laundry service;Art gallery;Photo studio;Recording studio;Podcast studio;Cinema;Radio station;Rehearsal studio;Nursery;Language school;Exam centre;Cooking school;Art school;Drama school;Auction house;Pawnbroker;Bureau de change;Call centre;Coworking space;Print shop;Community centre;Web hosting company;Funeral director;Bell founder',
  visits: 'Caterer;Private chef;Supper club;Mobile hairdresser;Make-up artist;Lash technician;Midwife;Doula;Home care provider;First aid trainer;Personal trainer;Yoga studio;Swimming teacher;Football coach;Tennis coach;Golf coach;Running coach;Cycling coach;Ski instructor;Mobile mechanic;Car valeter;Driving instructor;Breakdown recovery;Windscreen repair;Dog walker;Dog trainer;Pet sitter;Farrier;Pet photographer;Animal behaviourist;Agricultural contractor;Forager;Truffle hunter;Muralist;Signwriter;Piano tuner;Drone pilot;DJ;Musician;Singer;Photo booth hire;Magician;Children\'s entertainer;Face painter;Balloon artist;Ice sculptor;Wedding celebrant;Mermaid performer;Medieval re-enactor;Bouncy castle hire;Marquee hire;Party equipment hire;Fireworks company;Murder mystery company;Ghost tour;Tour guide;Mountain guide;Security company;Queue-standing service;Professional organiser;Bee removal;Chicken hire;Goat yoga;Vending machine operator;House sitter;Inventory clerk;Beach metal detecting club',
  office: 'Dog groomer;Dog breeder;Event planner;Wedding planner;Theatre company;Tour operator;Travel agent;Importer;Wig maker;Dressmaker;Tailor',
  online: 'Dropshipping business;Bed and breakfast;Childminder;Cattery;Lighthouse keeper;Pet crematorium',
}
const BY_LABEL = new Map(Object.entries(OTHERS).flatMap(([kind, labels]) => labels!.split(';').map(l => [l, kind as Kind] as const)))
/** Names in the lists above that no business has. A test keeps this empty. */
export const strays = () => [...BY_LABEL.keys()].filter(l => !TRADES.some(t => t.label === l))

export function kindOf(trade: string): Kind {
  const t = tradeOf(trade)
  return !t || trade.startsWith('own:') ? 'any' : BY_LABEL.get(t.label) ?? GROUPS[t.group] ?? 'any'
}
export const placesFor = (trade: string) => FITS[kindOf(trade)]
/** Shops say shop. A workshop, a clinic or an office is simply a place. */
export const leasedLabel = (trade: string) => ['shop', 'any'].includes(kindOf(trade)) ? 'One leased shop' : 'One leased place'
