import { makeBenchPlayer } from './nbaRosters.js';

// 12 FIBA National Teams (with flag, call-up OVR threshold, base depth strength, and international stars)
export const COUNTRIES = [
  { id: 'BRA', name: 'Brazil', flag: '🇧🇷', callOvr: 72, baseOvr: 79, stars: [
    { n: 'Yago Santos', p: 'PG', o: 80, a: 27 }, { n: 'Bruno Caboclo', p: 'C', o: 82, a: 31 }, { n: 'Gui Santos', p: 'SF', o: 79, a: 24 },
    { n: 'Didi Louzada', p: 'SG', o: 77, a: 27 }, { n: 'Lucas Dias', p: 'PF', o: 78, a: 31 }, { n: 'Georginho de Paula', p: 'PG', o: 78, a: 30 }
  ]},
  { id: 'USA', name: 'USA', flag: '🇺🇸', callOvr: 86, baseOvr: 91, stars: [] },
  { id: 'FRA', name: 'France', flag: '🇫🇷', callOvr: 80, baseOvr: 86, stars: [
    { n: 'Evan Fournier', p: 'SG', o: 80, a: 34 }, { n: 'Guerschon Yabusele', p: 'PF', o: 82, a: 31 }, { n: 'Mathias Lessort', p: 'C', o: 83, a: 31 }
  ]},
  { id: 'SRB', name: 'Serbia', flag: '🇷🇸', callOvr: 79, baseOvr: 86, stars: [
    { n: 'Bogdan Bogdanovic', p: 'SG', o: 83, a: 34 }, { n: 'Vasilije Micic', p: 'PG', o: 82, a: 32 }, { n: 'Nikola Jovic', p: 'PF', o: 81, a: 23 }, { n: 'Nikola Milutinov', p: 'C', o: 81, a: 32 }
  ]},
  { id: 'CAN', name: 'Canada', flag: '🇨🇦', callOvr: 81, baseOvr: 87, stars: [
    { n: 'Luguentz Dort', p: 'SG', o: 82, a: 27 }, { n: 'Kelly Olynyk', p: 'C', o: 78, a: 35 }
  ]},
  { id: 'GER', name: 'Germany', flag: '🇩🇪', callOvr: 78, baseOvr: 84, stars: [
    { n: 'Dennis Schroder', p: 'PG', o: 83, a: 33 }, { n: 'Moritz Wagner', p: 'C', o: 81, a: 29 }, { n: 'Andreas Obst', p: 'SG', o: 80, a: 30 }, { n: 'Daniel Theis', p: 'C', o: 78, a: 34 }
  ]},
  { id: 'ESP', name: 'Spain', flag: '🇪🇸', callOvr: 75, baseOvr: 82, stars: [
    { n: 'Willy Hernangomez', p: 'C', o: 81, a: 32 }, { n: 'Juancho Hernangomez', p: 'PF', o: 79, a: 31 }, { n: 'Lorenzo Brown', p: 'PG', o: 80, a: 36 }, { n: 'Usman Garuba', p: 'C', o: 79, a: 24 }
  ]},
  { id: 'AUS', name: 'Australia', flag: '🇦🇺', callOvr: 77, baseOvr: 83, stars: [
    { n: 'Patty Mills', p: 'PG', o: 78, a: 38 }, { n: 'Jock Landale', p: 'C', o: 79, a: 31 }, { n: 'Josh Green', p: 'SG', o: 79, a: 26 }
  ]},
  { id: 'ITA', name: 'Italy', flag: '🇮🇹', callOvr: 74, baseOvr: 81, stars: [
    { n: 'Simone Fontecchio', p: 'SF', o: 82, a: 31 }, { n: 'Nico Mannion', p: 'PG', o: 79, a: 25 }, { n: 'Nicolo Melli', p: 'PF', o: 79, a: 35 }, { n: 'Gabriele Procida', p: 'SG', o: 79, a: 24 }
  ]},
  { id: 'GRE', name: 'Greece', flag: '🇬🇷', callOvr: 75, baseOvr: 82, stars: [
    { n: 'Kostas Sloukas', p: 'PG', o: 81, a: 36 }, { n: 'Georgios Papagiannis', p: 'C', o: 79, a: 29 }, { n: 'Kostas Papanikolaou', p: 'SF', o: 78, a: 36 }
  ]},
  { id: 'SLO', name: 'Slovenia', flag: '🇸🇮', callOvr: 74, baseOvr: 82, stars: [
    { n: 'Klemen Prepelic', p: 'SG', o: 79, a: 34 }, { n: 'Vlatko Cancar', p: 'PF', o: 78, a: 29 }, { n: 'Mike Tobey', p: 'C', o: 78, a: 32 }
  ]},
  { id: 'ARG', name: 'Argentina', flag: '🇦🇷', callOvr: 73, baseOvr: 80, stars: [
    { n: 'Facundo Campazzo', p: 'PG', o: 83, a: 35 }, { n: 'Gabriel Deck', p: 'SF', o: 82, a: 31 }, { n: 'Nicolas Laprovittola', p: 'SG', o: 81, a: 36 }, { n: 'Luca Vildoza', p: 'PG', o: 79, a: 31 }
  ]}
];

export function getCountry(id) {
  return COUNTRIES.find((c) => c.id === id) || COUNTRIES[0];
}

export function getFibaEventName(year) {
  const mod = year % 4;
  if (mod === 0) return `${year} Olympic Games`;
  if (mod === 3) return `${year} FIBA World Cup`;
  if (mod === 1) return `${year} FIBA Continental Cup`;
  return `${year} FIBA Champions Cup`;
}

export function buildNationalTeam(countryId, league) {
  const c = getCountry(countryId);
  const pool = [];
  const used = new Set();

  league.forEach((team) => {
    team.roster.forEach((p) => {
      if (p.nat === countryId && !used.has(p.name)) {
        used.add(p.name);
        pool.push({ id: p.id, name: p.name, pos: p.pos, ovr: p.ovr, age: p.age, nat: c.id });
      }
    });
  });

  c.stars.forEach((st, idx) => {
    if (!used.has(st.n)) {
      used.add(st.n);
      pool.push({ id: `fiba_${c.id}_${idx}`, name: st.n, pos: st.p, ovr: st.o, age: st.a, nat: c.id });
    }
  });

  pool.sort((a, b) => b.ovr - a.ovr);
  const roster = pool.slice(0, 10);

  while (roster.length < 10) {
    const pos = ['PG', 'SG', 'SF', 'PF', 'C'][roster.length % 5];
    const fill = makeBenchPlayer(c.id, pos, 3, used);
    fill.ovr = Math.max(70, Math.min(82, c.baseOvr - 6 + Math.floor(Math.random() * 5)));
    roster.push(fill);
  }

  roster.sort((a, b) => b.ovr - a.ovr);
  const topOvrs = roster.slice(0, 6).map((x) => x.ovr);
  const avgOvr = Math.round(topOvrs.reduce((a, b) => a + b, 0) / topOvrs.length);

  return {
    id: c.id,
    flag: c.flag,
    name: c.name,
    fullName: `${c.flag} ${c.name}`,
    ovrOverride: avgOvr,
    roster
  };
}
