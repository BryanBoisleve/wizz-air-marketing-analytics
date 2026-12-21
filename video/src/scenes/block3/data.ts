// Generated from ../outputs/positioning/satisfaction_shares.csv (periods pre_covid / post_covid).
// Do not edit by hand.
export type Group = 'focal' | 'low_cost' | 'network';
export type AirlineRow = {airline: string; group: Group; preMean: number; postMean: number; postSatisfied: number; postN: number};
export const AIRLINES: AirlineRow[] = [
  {airline: 'Jet2', group: 'low_cost', preMean: 6.7310, postMean: 5.2727, postSatisfied: 0.4545, postN: 22},
  {airline: 'Norwegian', group: 'low_cost', preMean: 5.2781, postMean: 4.5652, postSatisfied: 0.3478, postN: 23},
  {airline: 'easyJet', group: 'low_cost', preMean: 5.4292, postMean: 2.8978, postSatisfied: 0.1971, postN: 137},
  {airline: 'Lufthansa', group: 'network', preMean: 5.8279, postMean: 2.6068, postSatisfied: 0.1115, postN: 323},
  {airline: 'Volotea', group: 'low_cost', preMean: 4.4934, postMean: 5.9381, postSatisfied: 0.6082, postN: 97},
  {airline: 'Air France', group: 'network', preMean: 4.9371, postMean: 3.8596, postSatisfied: 0.3246, postN: 114},
  {airline: 'Austrian Airlines', group: 'network', preMean: 5.0504, postMean: 2.2841, postSatisfied: 0.0795, postN: 88},
  {airline: 'British Airways', group: 'network', preMean: 4.5640, postMean: 3.4788, postSatisfied: 0.2182, postN: 165},
  {airline: 'Ryanair', group: 'low_cost', preMean: 4.5958, postMean: 3.0000, postSatisfied: 0.1969, postN: 193},
  {airline: 'LOT Polish Airlines', group: 'network', preMean: 4.4159, postMean: 3.1613, postSatisfied: 0.2151, postN: 93},
  {airline: 'Turkish Airlines', group: 'network', preMean: 4.4111, postMean: 2.3149, postSatisfied: 0.1038, postN: 289},
  {airline: 'Wizz Air', group: 'focal', preMean: 3.5418, postMean: 1.9221, postSatisfied: 0.0902, postN: 244},
  {airline: 'Vueling', group: 'low_cost', preMean: 3.1817, postMean: 1.8361, postSatisfied: 0.0656, postN: 61},
];
