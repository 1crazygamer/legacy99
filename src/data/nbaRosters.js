export const SALARY_CAP = 155000000;
export const LUXURY_TAX = 188000000;
export const SECOND_APRON = 215000000;
export const MLE_FULL = 12800000;
export const MLE_TAX = 5200000;
export const VET_MIN = 2800000;

export const FIRST_NAMES = [
  'Marcus', 'Jaden', 'Trey', 'Kaleb', 'Darius', 'Isaiah', 'Caleb', 'Nolan', 'Bryce', 'Xavier',
  'Luka', 'Matteo', 'Soren', 'Devon', 'Malik', 'Eli', 'Jalen', 'Cam', 'Roman', 'Tariq',
  'Andre', 'Cole', 'Ty', 'Gabe', 'Kobe', 'Vince', 'Dante', 'Leo', 'Nico', 'Braxton'
];

export const LAST_NAMES = [
  'Vance', 'Sterling', 'Brooks', 'Mercer', 'Hayes', 'Kowalski', 'Silva', 'Diallo', 'Sato', 'Vargas',
  'Knight', 'Cole', 'Cross', 'Bell', 'Grant', 'Moreau', 'Keller', 'Tate', 'Benson', 'Voss',
  'Parker', 'Reed', 'Mendez', 'Carter', 'Foster', 'Walker', 'Price', 'Monroe', 'Pierce', 'Ross'
];

// Full 13-Man Real 2026-27 NBA Rosters for all 30 Teams (390 real NBA players, zero fictional starters/bench on Day 1)
export const NBA_SEED = [
  { id: 'BOS', city: 'Boston', name: 'Celtics', conf: 'East', roster: [
    { n: 'Jayson Tatum', p: 'PF', o: 95, a: 28, nat: 'USA' },
    { n: 'Paul George', p: 'SF', o: 84, a: 36, nat: 'USA' },
    { n: 'Derrick White', p: 'PG', o: 83, a: 32, nat: 'USA' },
    { n: 'Payton Pritchard', p: 'PG', o: 80, a: 28, nat: 'USA' },
    { n: 'Neemias Queta', p: 'C', o: 80, a: 27, nat: 'POR' },
    { n: 'Mitchell Robinson', p: 'C', o: 79, a: 28, nat: 'USA' },
    { n: 'Sam Hauser', p: 'SF', o: 78, a: 29, nat: 'USA' },
    { n: 'Baylor Scheierman', p: 'SG', o: 76, a: 26, nat: 'USA' },
    { n: 'Hugo Gonzalez', p: 'SG', o: 76, a: 20, nat: 'ESP' },
    { n: 'Jordan Walsh', p: 'SF', o: 75, a: 22, nat: 'USA' },
    { n: 'Luka Garza', p: 'C', o: 75, a: 28, nat: 'USA' },
    { n: 'Mike Conley', p: 'PG', o: 75, a: 39, nat: 'USA' },
    { n: 'Chris Cenac', p: 'C', o: 74, a: 20, nat: 'USA' }
  ]},
  { id: 'MIA', city: 'Miami', name: 'Heat', conf: 'East', roster: [
    { n: 'Giannis Antetokounmpo', p: 'PF', o: 97, a: 31, nat: 'GRE' },
    { n: 'Bam Adebayo', p: 'C', o: 88, a: 29, nat: 'USA' },
    { n: 'Davion Mitchell', p: 'PG', o: 83, a: 28, nat: 'USA' },
    { n: 'Klay Thompson', p: 'SG', o: 80, a: 36, nat: 'USA' },
    { n: 'Andrew Wiggins', p: 'SF', o: 78, a: 31, nat: 'CAN' },
    { n: 'Bobby Portis Jr.', p: 'PF', o: 78, a: 31, nat: 'USA' },
    { n: 'Pelle Larsson', p: 'SG', o: 77, a: 25, nat: 'SWE' },
    { n: 'Nikola Jovic', p: 'PF', o: 77, a: 23, nat: 'SRB' },
    { n: 'Tim Hardaway Jr.', p: 'SG', o: 76, a: 34, nat: 'USA' },
    { n: 'Simone Fontecchio', p: 'SF', o: 76, a: 31, nat: 'ITA' },
    { n: 'Ryan Conwell', p: 'PG', o: 75, a: 22, nat: 'USA' },
    { n: 'Dru Smith', p: 'PG', o: 74, a: 28, nat: 'USA' },
    { n: 'Nick Richards', p: 'C', o: 74, a: 29, nat: 'JAM' }
  ]},
  { id: 'NYK', city: 'New York', name: 'Knicks', conf: 'East', roster: [
    { n: 'Karl-Anthony Towns', p: 'C', o: 93, a: 31, nat: 'USA' },
    { n: 'Jalen Brunson', p: 'PG', o: 93, a: 30, nat: 'USA' },
    { n: 'OG Anunoby', p: 'SF', o: 87, a: 29, nat: 'GBR' },
    { n: 'Josh Hart', p: 'SG', o: 80, a: 31, nat: 'USA' },
    { n: 'Mikal Bridges', p: 'SF', o: 79, a: 30, nat: 'USA' },
    { n: 'Landry Shamet', p: 'SG', o: 79, a: 29, nat: 'USA' },
    { n: 'Miles McBride', p: 'PG', o: 78, a: 26, nat: 'USA' },
    { n: 'Jordan Clarkson', p: 'SG', o: 77, a: 34, nat: 'USA' },
    { n: 'Andre Drummond', p: 'C', o: 76, a: 33, nat: 'USA' },
    { n: 'Jose Alvarado', p: 'PG', o: 76, a: 28, nat: 'PUR' },
    { n: 'Tyler Kolek', p: 'PG', o: 75, a: 25, nat: 'USA' },
    { n: 'Dalton Knecht', p: 'SF', o: 75, a: 25, nat: 'USA' },
    { n: 'Mohamed Diawara', p: 'PF', o: 74, a: 21, nat: 'FRA' }
  ]},
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conf: 'East', roster: [
    { n: 'Tyrese Maxey', p: 'PG', o: 92, a: 26, nat: 'USA' },
    { n: 'Jaylen Brown', p: 'SF', o: 91, a: 30, nat: 'USA' },
    { n: 'LeBron James', p: 'PF', o: 90, a: 41, nat: 'USA' },
    { n: 'Joel Embiid', p: 'C', o: 90, a: 32, nat: 'USA' },
    { n: 'V.J. Edgecombe', p: 'SG', o: 83, a: 21, nat: 'BAH' },
    { n: 'Anfernee Simons', p: 'SG', o: 77, a: 27, nat: 'USA' },
    { n: 'Kentavious Caldwell-Pope', p: 'SG', o: 77, a: 33, nat: 'USA' },
    { n: 'Dean Wade', p: 'PF', o: 76, a: 30, nat: 'USA' },
    { n: 'Adem Bona', p: 'C', o: 75, a: 23, nat: 'NGA' },
    { n: 'Dominick Barlow', p: 'PF', o: 75, a: 23, nat: 'USA' },
    { n: 'Jabari Walker', p: 'PF', o: 74, a: 24, nat: 'USA' },
    { n: 'Labaron Philon', p: 'PG', o: 74, a: 21, nat: 'USA' },
    { n: 'Justin Edwards', p: 'SF', o: 73, a: 23, nat: 'USA' }
  ]},
  { id: 'DET', city: 'Detroit', name: 'Pistons', conf: 'East', roster: [
    { n: 'Cade Cunningham', p: 'PG', o: 95, a: 25, nat: 'USA' },
    { n: 'Ausar Thompson', p: 'SF', o: 86, a: 23, nat: 'USA' },
    { n: 'Jalen Duren', p: 'C', o: 85, a: 23, nat: 'USA' },
    { n: 'Daniss Jenkins', p: 'PG', o: 81, a: 25, nat: 'USA' },
    { n: 'Duncan Robinson', p: 'SG', o: 81, a: 32, nat: 'USA' },
    { n: 'John Collins', p: 'PF', o: 80, a: 29, nat: 'USA' },
    { n: 'Kevin Huerter', p: 'SG', o: 78, a: 28, nat: 'USA' },
    { n: 'Isaiah Joe', p: 'SG', o: 78, a: 27, nat: 'USA' },
    { n: 'Ron Holland', p: 'SF', o: 78, a: 21, nat: 'USA' },
    { n: 'Paul Reed', p: 'C', o: 77, a: 27, nat: 'USA' },
    { n: 'Javonte Green', p: 'SF', o: 75, a: 33, nat: 'USA' },
    { n: 'Ebuka Okorie', p: 'PG', o: 75, a: 20, nat: 'USA' },
    { n: 'Chaz Lanier', p: 'SG', o: 74, a: 25, nat: 'USA' }
  ]},
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conf: 'East', roster: [
    { n: 'Donovan Mitchell', p: 'SG', o: 91, a: 30, nat: 'USA' },
    { n: 'Evan Mobley', p: 'PF', o: 86, a: 25, nat: 'USA' },
    { n: 'Jarrett Allen', p: 'C', o: 84, a: 28, nat: 'USA' },
    { n: 'James Harden', p: 'PG', o: 83, a: 37, nat: 'USA' },
    { n: 'Meleek Thomas', p: 'SG', o: 79, a: 20, nat: 'USA' },
    { n: 'Peyton Watson', p: 'SF', o: 77, a: 24, nat: 'USA' },
    { n: 'Sam Merrill', p: 'SF', o: 77, a: 30, nat: 'USA' },
    { n: 'Jaylon Tyson', p: 'SF', o: 77, a: 24, nat: 'USA' },
    { n: 'Tyrese Proctor', p: 'PG', o: 76, a: 22, nat: 'AUS' },
    { n: 'Mario Hezonja', p: 'PF', o: 76, a: 31, nat: 'CRO' },
    { n: 'Thomas Bryant', p: 'C', o: 75, a: 29, nat: 'USA' },
    { n: 'Craig Porter Jr.', p: 'PG', o: 74, a: 26, nat: 'USA' },
    { n: 'Norchad Omier', p: 'PF', o: 73, a: 25, nat: 'NCA' }
  ]},
  { id: 'ORL', city: 'Orlando', name: 'Magic', conf: 'East', roster: [
    { n: 'Franz Wagner', p: 'SF', o: 89, a: 25, nat: 'GER' },
    { n: 'Paolo Banchero', p: 'PF', o: 87, a: 24, nat: 'USA' },
    { n: 'Desmond Bane', p: 'SG', o: 84, a: 28, nat: 'USA' },
    { n: 'Wendell Carter Jr.', p: 'C', o: 81, a: 27, nat: 'USA' },
    { n: 'Jalen Suggs', p: 'PG', o: 80, a: 25, nat: 'USA' },
    { n: 'Anthony Black', p: 'PG', o: 80, a: 22, nat: 'USA' },
    { n: 'Tristan da Silva', p: 'PF', o: 78, a: 25, nat: 'GER' },
    { n: 'Nikola Vucevic', p: 'C', o: 78, a: 36, nat: 'MNE' },
    { n: 'Goga Bitadze', p: 'C', o: 77, a: 27, nat: 'GEO' },
    { n: 'Jonathan Isaac', p: 'PF', o: 77, a: 29, nat: 'USA' },
    { n: 'Kevin Porter Jr.', p: 'SG', o: 76, a: 26, nat: 'USA' },
    { n: 'Jase Richardson', p: 'SG', o: 75, a: 21, nat: 'USA' },
    { n: 'Jevon Carter', p: 'PG', o: 74, a: 31, nat: 'USA' }
  ]},
  { id: 'IND', city: 'Indiana', name: 'Pacers', conf: 'East', roster: [
    { n: 'Tyrese Haliburton', p: 'PG', o: 91, a: 26, nat: 'USA' },
    { n: 'Pascal Siakam', p: 'PF', o: 88, a: 32, nat: 'CMR' },
    { n: 'Ivica Zubac', p: 'C', o: 84, a: 29, nat: 'CRO' },
    { n: 'Andrew Nembhard', p: 'SG', o: 80, a: 26, nat: 'CAN' },
    { n: 'Aaron Nesmith', p: 'SF', o: 80, a: 27, nat: 'USA' },
    { n: 'Obi Toppin', p: 'PF', o: 79, a: 28, nat: 'USA' },
    { n: 'Kelly Oubre Jr.', p: 'SF', o: 79, a: 31, nat: 'USA' },
    { n: 'Jarace Walker', p: 'PF', o: 77, a: 23, nat: 'USA' },
    { n: 'T.J. McConnell', p: 'PG', o: 77, a: 34, nat: 'USA' },
    { n: 'Jay Huff', p: 'C', o: 76, a: 28, nat: 'USA' },
    { n: 'Larry Nance Jr.', p: 'C', o: 75, a: 33, nat: 'USA' },
    { n: 'Ben Sheppard', p: 'SG', o: 75, a: 25, nat: 'USA' },
    { n: 'Johnny Furphy', p: 'SF', o: 74, a: 22, nat: 'AUS' }
  ]},
  { id: 'TOR', city: 'Toronto', name: 'Raptors', conf: 'East', roster: [
    { n: 'Kawhi Leonard', p: 'SF', o: 93, a: 35, nat: 'USA' },
    { n: 'Scottie Barnes', p: 'PF', o: 92, a: 25, nat: 'USA' },
    { n: 'Immanuel Quickley', p: 'PG', o: 82, a: 27, nat: 'USA' },
    { n: 'R.J. Barrett', p: 'SG', o: 82, a: 26, nat: 'CAN' },
    { n: 'Jakob Poeltl', p: 'C', o: 81, a: 31, nat: 'AUT' },
    { n: 'Collin Murray-Boyles', p: 'PF', o: 79, a: 21, nat: 'USA' },
    { n: "Ja'Kobe Walter", p: 'SG', o: 78, a: 22, nat: 'USA' },
    { n: 'Jamal Shead', p: 'PG', o: 77, a: 24, nat: 'USA' },
    { n: 'Allen Graves', p: 'PF', o: 76, a: 20, nat: 'USA' },
    { n: 'Jamison Battle', p: 'SF', o: 75, a: 25, nat: 'USA' },
    { n: 'Trayce Jackson-Davis', p: 'C', o: 75, a: 26, nat: 'USA' },
    { n: 'Kyle Anderson', p: 'PF', o: 74, a: 33, nat: 'USA' },
    { n: 'Alijah Martin', p: 'SG', o: 73, a: 25, nat: 'USA' }
  ]},
  { id: 'WAS', city: 'Washington', name: 'Wizards', conf: 'East', roster: [
    { n: 'Anthony Davis', p: 'C', o: 92, a: 33, nat: 'USA' },
    { n: 'Trae Young', p: 'PG', o: 86, a: 28, nat: 'USA' },
    { n: 'AJ Dybantsa', p: 'SF', o: 82, a: 19, nat: 'USA' },
    { n: 'Kyshawn George', p: 'SG', o: 82, a: 23, nat: 'CAN' },
    { n: 'Alexandre Sarr', p: 'C', o: 79, a: 21, nat: 'FRA' },
    { n: 'Bilal Coulibaly', p: 'SF', o: 79, a: 22, nat: 'FRA' },
    { n: 'Tre Johnson', p: 'SG', o: 78, a: 20, nat: 'USA' },
    { n: 'Bub Carrington', p: 'PG', o: 77, a: 21, nat: 'USA' },
    { n: 'Khris Middleton', p: 'SF', o: 77, a: 35, nat: 'USA' },
    { n: 'Deandre Ayton', p: 'C', o: 76, a: 28, nat: 'BAH' },
    { n: 'Justin Champagnie', p: 'PF', o: 75, a: 25, nat: 'USA' },
    { n: 'Will Riley', p: 'SF', o: 75, a: 20, nat: 'CAN' },
    { n: 'Tristan Vukcevic', p: 'C', o: 74, a: 23, nat: 'SRB' }
  ]},
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conf: 'East', roster: [
    { n: 'Jalen Johnson', p: 'PF', o: 86, a: 24, nat: 'USA' },
    { n: 'Nickeil Alexander-Walker', p: 'SG', o: 84, a: 28, nat: 'CAN' },
    { n: 'Dyson Daniels', p: 'SF', o: 84, a: 23, nat: 'AUS' },
    { n: 'C.J. McCollum', p: 'PG', o: 82, a: 35, nat: 'USA' },
    { n: 'Onyeka Okongwu', p: 'C', o: 81, a: 26, nat: 'USA' },
    { n: 'Luguentz Dort', p: 'SG', o: 81, a: 27, nat: 'CAN' },
    { n: 'Aaron Wiggins', p: 'SF', o: 80, a: 27, nat: 'USA' },
    { n: 'Kingston Flemings', p: 'PG', o: 79, a: 19, nat: 'USA' },
    { n: 'Corey Kispert', p: 'SF', o: 77, a: 27, nat: 'USA' },
    { n: 'Jock Landale', p: 'C', o: 76, a: 31, nat: 'AUS' },
    { n: 'Zuby Ejiofor', p: 'PF', o: 75, a: 22, nat: 'USA' },
    { n: 'Asa Newell', p: 'PF', o: 75, a: 21, nat: 'USA' },
    { n: 'Dorian Finney-Smith', p: 'PF', o: 74, a: 33, nat: 'USA' }
  ]},
  { id: 'CHA', city: 'Charlotte', name: 'Hornets', conf: 'East', roster: [
    { n: 'Kon Knueppel', p: 'SG', o: 84, a: 21, nat: 'USA' },
    { n: 'Coby White', p: 'PG', o: 82, a: 26, nat: 'USA' },
    { n: 'Brandon Miller', p: 'SF', o: 82, a: 24, nat: 'USA' },
    { n: 'Naz Reid', p: 'PF', o: 81, a: 27, nat: 'USA' },
    { n: 'Moussa Diabate', p: 'C', o: 81, a: 24, nat: 'FRA' },
    { n: 'Dennis Schroder', p: 'PG', o: 80, a: 33, nat: 'GER' },
    { n: 'Grayson Allen', p: 'SG', o: 79, a: 31, nat: 'USA' },
    { n: 'Grant Williams', p: 'PF', o: 77, a: 28, nat: 'USA' },
    { n: "Royce O'Neale", p: 'PF', o: 76, a: 33, nat: 'USA' },
    { n: 'Ryan Kalkbrenner', p: 'C', o: 76, a: 24, nat: 'USA' },
    { n: 'Tidjane Salaun', p: 'PF', o: 75, a: 21, nat: 'FRA' },
    { n: 'Hannes Steinbach', p: 'C', o: 75, a: 20, nat: 'GER' },
    { n: 'Christian Anderson', p: 'PG', o: 75, a: 20, nat: 'GER' }
  ]},
  { id: 'BKN', city: 'Brooklyn', name: 'Nets', conf: 'East', roster: [
    { n: 'Julius Randle', p: 'PF', o: 84, a: 32, nat: 'USA' },
    { n: 'Trey Murphy III', p: 'SF', o: 82, a: 26, nat: 'USA' },
    { n: 'Mikel Brown Jr.', p: 'PG', o: 80, a: 20, nat: 'USA' },
    { n: "Day'Ron Sharpe", p: 'C', o: 80, a: 25, nat: 'USA' },
    { n: 'Egor Demin', p: 'SG', o: 79, a: 20, nat: 'RUS' },
    { n: 'Nolan Traore', p: 'PG', o: 78, a: 20, nat: 'FRA' },
    { n: 'Noah Clowney', p: 'PF', o: 78, a: 22, nat: 'USA' },
    { n: 'Keon Ellis', p: 'SG', o: 78, a: 26, nat: 'USA' },
    { n: 'Moritz Wagner', p: 'C', o: 78, a: 29, nat: 'GER' },
    { n: 'Jordan Poole', p: 'SG', o: 76, a: 27, nat: 'USA' },
    { n: 'Danny Wolf', p: 'PF', o: 76, a: 22, nat: 'USA' },
    { n: 'Drake Powell', p: 'SF', o: 75, a: 21, nat: 'USA' },
    { n: 'Ben Saraf', p: 'PG', o: 74, a: 20, nat: 'ISR' }
  ]},
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conf: 'East', roster: [
    { n: 'Tyler Herro', p: 'SG', o: 84, a: 26, nat: 'USA' },
    { n: 'Jaime Jaquez Jr.', p: 'SF', o: 80, a: 25, nat: 'USA' },
    { n: 'Brayden Burries', p: 'PG', o: 80, a: 20, nat: 'USA' },
    { n: "Kel'el Ware", p: 'C', o: 79, a: 22, nat: 'USA' },
    { n: 'Kyle Kuzma', p: 'PF', o: 79, a: 31, nat: 'USA' },
    { n: 'Ryan Rollins', p: 'PG', o: 78, a: 24, nat: 'USA' },
    { n: 'Nate Ament', p: 'SF', o: 78, a: 19, nat: 'USA' },
    { n: 'Myles Turner', p: 'C', o: 77, a: 30, nat: 'USA' },
    { n: 'Kasparas Jakucionis', p: 'PG', o: 77, a: 20, nat: 'LTU' },
    { n: 'Ousmane Dieng', p: 'PF', o: 76, a: 23, nat: 'FRA' },
    { n: 'Gary Trent Jr.', p: 'SG', o: 76, a: 27, nat: 'USA' },
    { n: 'A.J. Green', p: 'SG', o: 75, a: 27, nat: 'USA' },
    { n: 'Caris LeVert', p: 'SG', o: 75, a: 32, nat: 'USA' }
  ]},
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conf: 'East', roster: [
    { n: 'Josh Giddey', p: 'PG', o: 83, a: 24, nat: 'AUS' },
    { n: 'Norman Powell', p: 'SG', o: 83, a: 33, nat: 'USA' },
    { n: 'Caleb Wilson', p: 'PF', o: 82, a: 20, nat: 'USA' },
    { n: 'Matas Buzelis', p: 'SF', o: 81, a: 22, nat: 'LTU' },
    { n: 'Nic Claxton', p: 'C', o: 80, a: 27, nat: 'USA' },
    { n: 'Jalen Smith', p: 'C', o: 79, a: 26, nat: 'USA' },
    { n: 'Buddy Hield', p: 'SG', o: 79, a: 33, nat: 'BAH' },
    { n: 'Isaac Okoro', p: 'SF', o: 78, a: 25, nat: 'USA' },
    { n: 'Patrick Williams', p: 'PF', o: 77, a: 25, nat: 'USA' },
    { n: 'Tre Jones', p: 'PG', o: 77, a: 26, nat: 'USA' },
    { n: 'Jordan Hawkins', p: 'SG', o: 77, a: 24, nat: 'USA' },
    { n: 'Noa Essengue', p: 'SF', o: 76, a: 20, nat: 'FRA' },
    { n: 'Dailyn Swain', p: 'SG', o: 75, a: 21, nat: 'USA' }
  ]},
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conf: 'West', roster: [
    { n: 'Victor Wembanyama', p: 'C', o: 98, a: 22, nat: 'FRA' },
    { n: 'Stephon Castle', p: 'SG', o: 88, a: 22, nat: 'USA' },
    { n: 'Dylan Harper', p: 'PG', o: 87, a: 20, nat: 'USA' },
    { n: 'Devin Vassell', p: 'SF', o: 82, a: 26, nat: 'USA' },
    { n: 'Tobias Harris', p: 'PF', o: 81, a: 34, nat: 'USA' },
    { n: "De'Aaron Fox", p: 'PG', o: 80, a: 28, nat: 'USA' },
    { n: 'Keldon Johnson', p: 'SF', o: 79, a: 27, nat: 'USA' },
    { n: 'Julian Champagnie', p: 'SF', o: 78, a: 25, nat: 'USA' },
    { n: 'Carter Bryant', p: 'SF', o: 77, a: 21, nat: 'USA' },
    { n: 'Luke Kornet', p: 'C', o: 76, a: 31, nat: 'USA' },
    { n: 'Harrison Barnes', p: 'PF', o: 76, a: 34, nat: 'USA' },
    { n: 'Jayden Quaintance', p: 'PF', o: 75, a: 19, nat: 'USA' },
    { n: 'Tarris Reed Jr.', p: 'C', o: 74, a: 23, nat: 'USA' }
  ]},
  { id: 'OKC', city: 'Oklahoma City', name: 'Thunder', conf: 'West', roster: [
    { n: 'Shai Gilgeous-Alexander', p: 'PG', o: 96, a: 28, nat: 'CAN' },
    { n: 'Chet Holmgren', p: 'PF', o: 86, a: 24, nat: 'USA' },
    { n: 'Jalen Williams', p: 'SF', o: 85, a: 25, nat: 'USA' },
    { n: 'Ajay Mitchell', p: 'SG', o: 83, a: 24, nat: 'BEL' },
    { n: 'Isaiah Hartenstein', p: 'C', o: 82, a: 28, nat: 'GER' },
    { n: 'Alex Caruso', p: 'SG', o: 81, a: 32, nat: 'USA' },
    { n: 'Jared McCain', p: 'SG', o: 81, a: 22, nat: 'USA' },
    { n: 'Cason Wallace', p: 'PG', o: 80, a: 23, nat: 'USA' },
    { n: 'Aday Mara', p: 'C', o: 78, a: 21, nat: 'ESP' },
    { n: 'Bennett Stirtz', p: 'PG', o: 77, a: 23, nat: 'USA' },
    { n: 'Jaylin Williams', p: 'C', o: 76, a: 24, nat: 'USA' },
    { n: 'Thomas Sorber', p: 'C', o: 76, a: 21, nat: 'USA' },
    { n: 'Nikola Topic', p: 'PG', o: 76, a: 21, nat: 'SRB' }
  ]},
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conf: 'West', roster: [
    { n: 'Luka Doncic', p: 'PG', o: 97, a: 27, nat: 'SLO' },
    { n: 'Austin Reaves', p: 'SG', o: 89, a: 28, nat: 'USA' },
    { n: 'Walker Kessler', p: 'C', o: 85, a: 25, nat: 'USA' },
    { n: 'Quentin Grimes', p: 'SG', o: 79, a: 26, nat: 'USA' },
    { n: 'Jake LaRavia', p: 'PF', o: 78, a: 25, nat: 'USA' },
    { n: 'Collin Sexton', p: 'PG', o: 77, a: 27, nat: 'USA' },
    { n: 'Matisse Thybulle', p: 'SF', o: 77, a: 29, nat: 'AUS' },
    { n: 'Ziaire Williams', p: 'SF', o: 76, a: 25, nat: 'USA' },
    { n: 'Sandro Mamukelashvili', p: 'C', o: 76, a: 27, nat: 'GEO' },
    { n: 'Jarred Vanderbilt', p: 'PF', o: 76, a: 27, nat: 'USA' },
    { n: 'Kevon Looney', p: 'C', o: 74, a: 30, nat: 'USA' },
    { n: 'Cameron Carr', p: 'SG', o: 74, a: 21, nat: 'USA' },
    { n: 'Bronny James', p: 'SG', o: 72, a: 22, nat: 'USA' }
  ]},
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conf: 'West', roster: [
    { n: 'Stephen Curry', p: 'PG', o: 96, a: 38, nat: 'USA' },
    { n: 'Jimmy Butler', p: 'SF', o: 85, a: 37, nat: 'USA' },
    { n: 'Yaxel Lendeborg', p: 'PF', o: 84, a: 23, nat: 'USA' },
    { n: 'Brandin Podziemski', p: 'SG', o: 82, a: 23, nat: 'USA' },
    { n: 'Kristaps Porzingis', p: 'C', o: 81, a: 31, nat: 'LAT' },
    { n: 'Draymond Green', p: 'PF', o: 79, a: 36, nat: 'USA' },
    { n: "De'Anthony Melton", p: 'SG', o: 78, a: 28, nat: 'USA' },
    { n: 'Moses Moody', p: 'SG', o: 78, a: 24, nat: 'USA' },
    { n: 'Gui Santos', p: 'PF', o: 76, a: 24, nat: 'BRA' },
    { n: 'Al Horford', p: 'C', o: 76, a: 40, nat: 'DOM' },
    { n: 'Georges Niang', p: 'PF', o: 75, a: 33, nat: 'USA' },
    { n: 'Will Richard', p: 'SG', o: 75, a: 24, nat: 'USA' },
    { n: 'Gary Payton II', p: 'PG', o: 74, a: 34, nat: 'USA' }
  ]},
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conf: 'West', roster: [
    { n: 'Nikola Jokic', p: 'C', o: 95, a: 31, nat: 'SRB' },
    { n: 'Jamal Murray', p: 'PG', o: 91, a: 29, nat: 'CAN' },
    { n: 'Cameron Johnson', p: 'SF', o: 79, a: 30, nat: 'USA' },
    { n: 'Christian Braun', p: 'SG', o: 79, a: 25, nat: 'USA' },
    { n: 'Rui Hachimura', p: 'PF', o: 78, a: 28, nat: 'JPN' },
    { n: 'Derrick Jones Jr.', p: 'SF', o: 78, a: 29, nat: 'USA' },
    { n: 'DeMar DeRozan', p: 'SF', o: 77, a: 37, nat: 'USA' },
    { n: 'Kris Dunn', p: 'PG', o: 77, a: 32, nat: 'USA' },
    { n: 'Julian Strawther', p: 'SG', o: 76, a: 24, nat: 'USA' },
    { n: 'Trevon Brazile', p: 'PF', o: 75, a: 23, nat: 'USA' },
    { n: 'Cam Whitmore', p: 'SF', o: 76, a: 22, nat: 'USA' },
    { n: 'Marvin Bagley III', p: 'C', o: 75, a: 27, nat: 'USA' },
    { n: 'Tyus Jones', p: 'PG', o: 75, a: 30, nat: 'USA' }
  ]},
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conf: 'West', roster: [
    { n: 'Anthony Edwards', p: 'SG', o: 95, a: 25, nat: 'USA' },
    { n: 'LaMelo Ball', p: 'PG', o: 86, a: 25, nat: 'USA' },
    { n: 'Jaden McDaniels', p: 'SF', o: 86, a: 26, nat: 'USA' },
    { n: 'Ayo Dosunmu', p: 'SG', o: 85, a: 26, nat: 'USA' },
    { n: 'Rudy Gobert', p: 'C', o: 83, a: 34, nat: 'FRA' },
    { n: 'Jonathan Kuminga', p: 'PF', o: 81, a: 24, nat: 'COD' },
    { n: 'Donte DiVincenzo', p: 'SG', o: 80, a: 29, nat: 'USA' },
    { n: 'Terrence Shannon Jr.', p: 'SF', o: 77, a: 26, nat: 'USA' },
    { n: 'Joan Beringer', p: 'C', o: 76, a: 20, nat: 'FRA' },
    { n: 'Trey Lyles', p: 'PF', o: 76, a: 31, nat: 'CAN' },
    { n: 'Bones Hyland', p: 'PG', o: 75, a: 26, nat: 'USA' },
    { n: 'Jaylen Clark', p: 'SG', o: 74, a: 25, nat: 'USA' },
    { n: 'Cody Williams', p: 'SF', o: 74, a: 22, nat: 'USA' }
  ]},
  { id: 'HOU', city: 'Houston', name: 'Rockets', conf: 'West', roster: [
    { n: 'Kevin Durant', p: 'SF', o: 92, a: 38, nat: 'USA' },
    { n: 'Alperen Sengun', p: 'C', o: 91, a: 24, nat: 'TUR' },
    { n: 'Amen Thompson', p: 'SG', o: 88, a: 23, nat: 'USA' },
    { n: 'Jabari Smith Jr.', p: 'PF', o: 82, a: 23, nat: 'USA' },
    { n: 'Fred VanVleet', p: 'PG', o: 80, a: 32, nat: 'USA' },
    { n: 'Tari Eason', p: 'PF', o: 79, a: 25, nat: 'USA' },
    { n: 'Marcus Smart', p: 'SG', o: 78, a: 32, nat: 'USA' },
    { n: 'Reed Sheppard', p: 'PG', o: 78, a: 22, nat: 'USA' },
    { n: 'Bogdan Bogdanovic', p: 'SG', o: 77, a: 34, nat: 'SRB' },
    { n: 'Steven Adams', p: 'C', o: 76, a: 33, nat: 'NZL' },
    { n: 'Clint Capela', p: 'C', o: 76, a: 32, nat: 'SUI' },
    { n: "Jae'Sean Tate", p: 'SF', o: 74, a: 31, nat: 'USA' },
    { n: 'Bruce Thornton', p: 'PG', o: 73, a: 23, nat: 'USA' }
  ]},
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conf: 'West', roster: [
    { n: 'Cooper Flagg', p: 'SF', o: 92, a: 19, nat: 'USA' },
    { n: 'Kyrie Irving', p: 'PG', o: 86, a: 34, nat: 'USA' },
    { n: 'P.J. Washington', p: 'PF', o: 81, a: 28, nat: 'USA' },
    { n: 'Daniel Gafford', p: 'C', o: 81, a: 28, nat: 'USA' },
    { n: 'Dereck Lively II', p: 'C', o: 79, a: 22, nat: 'USA' },
    { n: 'Zaccharie Risacher', p: 'SF', o: 79, a: 21, nat: 'FRA' },
    { n: 'Santi Aldama', p: 'PF', o: 78, a: 25, nat: 'ESP' },
    { n: 'Morez Johnson Jr.', p: 'PF', o: 78, a: 20, nat: 'USA' },
    { n: 'Naji Marshall', p: 'SF', o: 77, a: 28, nat: 'USA' },
    { n: 'Caleb Martin', p: 'SF', o: 77, a: 31, nat: 'USA' },
    { n: 'Walter Clayton Jr.', p: 'PG', o: 76, a: 23, nat: 'USA' },
    { n: 'Max Christie', p: 'SG', o: 76, a: 23, nat: 'USA' },
    { n: 'Sergio De Larrea', p: 'PG', o: 74, a: 21, nat: 'ESP' }
  ]},
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conf: 'West', roster: [
    { n: 'Devin Booker', p: 'SG', o: 92, a: 30, nat: 'USA' },
    { n: 'Dillon Brooks', p: 'SF', o: 83, a: 30, nat: 'CAN' },
    { n: 'Miles Bridges', p: 'PF', o: 81, a: 28, nat: 'USA' },
    { n: 'Dejounte Murray', p: 'PG', o: 80, a: 30, nat: 'USA' },
    { n: 'Mark Williams', p: 'C', o: 78, a: 25, nat: 'USA' },
    { n: 'Collin Gillespie', p: 'PG', o: 78, a: 27, nat: 'USA' },
    { n: 'Khaman Maluach', p: 'C', o: 77, a: 20, nat: 'SSD' },
    { n: 'Oso Ighodaro', p: 'C', o: 77, a: 24, nat: 'USA' },
    { n: 'Jordan Goodwin', p: 'SG', o: 76, a: 28, nat: 'USA' },
    { n: 'Luke Kennard', p: 'SG', o: 76, a: 30, nat: 'USA' },
    { n: 'Ryan Dunn', p: 'PF', o: 76, a: 23, nat: 'USA' },
    { n: 'Koa Peat', p: 'PF', o: 75, a: 19, nat: 'USA' },
    { n: 'Rasheer Fleming', p: 'PF', o: 74, a: 22, nat: 'USA' }
  ]},
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conf: 'West', roster: [
    { n: 'Deni Avdija', p: 'SF', o: 89, a: 25, nat: 'ISR' },
    { n: 'Damian Lillard', p: 'PG', o: 87, a: 36, nat: 'USA' },
    { n: 'Donovan Clingan', p: 'C', o: 85, a: 22, nat: 'USA' },
    { n: 'Ja Morant', p: 'PG', o: 84, a: 27, nat: 'USA' },
    { n: 'Jrue Holiday', p: 'SG', o: 82, a: 36, nat: 'USA' },
    { n: 'Shaedon Sharpe', p: 'SG', o: 81, a: 23, nat: 'CAN' },
    { n: 'Toumani Camara', p: 'SF', o: 80, a: 26, nat: 'BEL' },
    { n: 'Scoot Henderson', p: 'PG', o: 79, a: 22, nat: 'USA' },
    { n: 'Robert Williams III', p: 'C', o: 77, a: 29, nat: 'USA' },
    { n: 'Sidy Cissoko', p: 'PF', o: 76, a: 22, nat: 'FRA' },
    { n: 'Hansen Yang', p: 'C', o: 75, a: 21, nat: 'CHN' },
    { n: 'Vit Krejci', p: 'SG', o: 75, a: 26, nat: 'CZE' },
    { n: 'Micah Potter', p: 'C', o: 73, a: 28, nat: 'USA' }
  ]},
  { id: 'MEM', city: 'Memphis', name: 'Grizzlies', conf: 'West', roster: [
    { n: 'Cedric Coward', p: 'SG', o: 86, a: 23, nat: 'USA' },
    { n: 'Ty Jerome', p: 'PG', o: 86, a: 29, nat: 'USA' },
    { n: 'Cameron Boozer', p: 'PF', o: 84, a: 19, nat: 'USA' },
    { n: 'Cam Spencer', p: 'SG', o: 83, a: 26, nat: 'USA' },
    { n: 'Zach Edey', p: 'C', o: 80, a: 24, nat: 'CAN' },
    { n: 'Jerami Grant', p: 'PF', o: 79, a: 32, nat: 'USA' },
    { n: 'Jaylen Wells', p: 'SF', o: 79, a: 23, nat: 'USA' },
    { n: 'Isaiah Stewart', p: 'C', o: 78, a: 25, nat: 'USA' },
    { n: 'Taylor Hendricks', p: 'PF', o: 77, a: 23, nat: 'USA' },
    { n: 'GG Jackson II', p: 'PF', o: 77, a: 22, nat: 'USA' },
    { n: 'Scotty Pippen Jr.', p: 'PG', o: 76, a: 26, nat: 'USA' },
    { n: 'Kris Murray', p: 'PF', o: 76, a: 26, nat: 'USA' },
    { n: 'Karim Lopez', p: 'SF', o: 75, a: 19, nat: 'MEX' }
  ]},
  { id: 'NOP', city: 'New Orleans', name: 'Pelicans', conf: 'West', roster: [
    { n: 'Zion Williamson', p: 'PF', o: 88, a: 26, nat: 'USA' },
    { n: 'Michael Porter Jr.', p: 'SF', o: 84, a: 28, nat: 'USA' },
    { n: 'Herbert Jones', p: 'SF', o: 81, a: 28, nat: 'USA' },
    { n: 'Bennedict Mathurin', p: 'SG', o: 80, a: 24, nat: 'CAN' },
    { n: 'Derik Queen', p: 'C', o: 80, a: 21, nat: 'USA' },
    { n: 'Saddiq Bey', p: 'SF', o: 80, a: 27, nat: 'USA' },
    { n: 'Jeremiah Fears', p: 'PG', o: 80, a: 20, nat: 'USA' },
    { n: 'Jalen Green', p: 'SG', o: 79, a: 24, nat: 'USA' },
    { n: 'Yves Missi', p: 'C', o: 78, a: 22, nat: 'CMR' },
    { n: 'Trendon Watford', p: 'PF', o: 76, a: 26, nat: 'USA' },
    { n: 'Karlo Matkovic', p: 'C', o: 76, a: 25, nat: 'CRO' },
    { n: 'Terance Mann', p: 'SG', o: 75, a: 30, nat: 'USA' },
    { n: 'Bryce McGowens', p: 'SG', o: 74, a: 24, nat: 'USA' }
  ]},
  { id: 'SAC', city: 'Sacramento', name: 'Kings', conf: 'West', roster: [
    { n: 'Darius Acuff Jr.', p: 'PG', o: 86, a: 20, nat: 'USA' },
    { n: 'Domantas Sabonis', p: 'C', o: 84, a: 30, nat: 'LTU' },
    { n: 'Zach LaVine', p: 'SG', o: 83, a: 31, nat: 'USA' },
    { n: 'Malik Monk', p: 'SG', o: 80, a: 28, nat: 'USA' },
    { n: 'Maxime Raynaud', p: 'C', o: 79, a: 23, nat: 'FRA' },
    { n: "De'Andre Hunter", p: 'SF', o: 78, a: 29, nat: 'USA' },
    { n: 'Keegan Murray', p: 'PF', o: 77, a: 26, nat: 'USA' },
    { n: 'Precious Achiuwa', p: 'PF', o: 77, a: 27, nat: 'NGA' },
    { n: 'Emanuel Sharp', p: 'SG', o: 75, a: 22, nat: 'USA' },
    { n: 'Gabe Vincent', p: 'PG', o: 75, a: 30, nat: 'USA' },
    { n: 'Leaky Black', p: 'SF', o: 74, a: 27, nat: 'USA' },
    { n: 'Alex Karaban', p: 'PF', o: 74, a: 24, nat: 'USA' },
    { n: 'Dylan Cardwell', p: 'C', o: 73, a: 25, nat: 'USA' }
  ]},
  { id: 'UTA', city: 'Utah', name: 'Jazz', conf: 'West', roster: [
    { n: 'Jaren Jackson Jr.', p: 'PF', o: 86, a: 27, nat: 'USA' },
    { n: 'Keyonte George', p: 'PG', o: 85, a: 23, nat: 'USA' },
    { n: 'Lauri Markkanen', p: 'SF', o: 83, a: 29, nat: 'FIN' },
    { n: 'Jusuf Nurkic', p: 'C', o: 80, a: 32, nat: 'BIH' },
    { n: 'Darryn Peterson', p: 'SG', o: 80, a: 19, nat: 'USA' },
    { n: 'Ace Bailey', p: 'SF', o: 80, a: 20, nat: 'USA' },
    { n: 'Cam Thomas', p: 'SG', o: 80, a: 25, nat: 'USA' },
    { n: 'Brice Sensabaugh', p: 'SG', o: 78, a: 23, nat: 'USA' },
    { n: 'Isaiah Collier', p: 'PG', o: 77, a: 22, nat: 'USA' },
    { n: 'Jaxson Hayes', p: 'C', o: 77, a: 26, nat: 'USA' },
    { n: 'Josh Green', p: 'SG', o: 76, a: 26, nat: 'AUS' },
    { n: 'Kyle Filipowski', p: 'C', o: 76, a: 23, nat: 'USA' },
    { n: 'Svi Mykhailiuk', p: 'SF', o: 75, a: 29, nat: 'UKR' }
  ]},
  { id: 'LAC', city: 'LA', name: 'Clippers', conf: 'West', roster: [
    { n: 'Darius Garland', p: 'PG', o: 84, a: 26, nat: 'USA' },
    { n: 'Brandon Ingram', p: 'SF', o: 84, a: 29, nat: 'USA' },
    { n: 'Brook Lopez', p: 'C', o: 80, a: 38, nat: 'USA' },
    { n: 'Bradley Beal', p: 'SG', o: 80, a: 33, nat: 'USA' },
    { n: 'Aaron Gordon', p: 'PF', o: 79, a: 31, nat: 'USA' },
    { n: 'Max Strus', p: 'SG', o: 78, a: 30, nat: 'USA' },
    { n: 'Isaiah Jackson', p: 'C', o: 78, a: 24, nat: 'USA' },
    { n: 'Keaton Wagler', p: 'PG', o: 77, a: 20, nat: 'USA' },
    { n: 'Gradey Dick', p: 'SG', o: 77, a: 23, nat: 'USA' },
    { n: 'Yanic Konan Niederhauser', p: 'C', o: 76, a: 23, nat: 'SUI' },
    { n: 'Kobe Sanders', p: 'SF', o: 75, a: 24, nat: 'USA' },
    { n: 'Baba Miller', p: 'PF', o: 75, a: 22, nat: 'ESP' },
    { n: 'Jordan Miller', p: 'SF', o: 74, a: 26, nat: 'USA' }
  ]}
];

export function estimateSalary(ovr, age = 26) {
  // NBA Rookie Scale (ages 19-22 stay on rookie deals before max extensions)
  if (age <= 22) {
    if (ovr >= 90) return 13500000;
    if (ovr >= 85) return 10500000;
    if (ovr >= 80) return 7600000;
    if (ovr >= 76) return 4800000;
    return 2500000;
  }
  let base;
  if (ovr >= 94) base = 52000000;
  else if (ovr >= 90) base = 44000000;
  else if (ovr >= 86) base = 34000000;
  else if (ovr >= 82) base = 22000000;
  else if (ovr >= 79) base = 13500000;
  else if (ovr >= 76) base = 8200000;
  else if (ovr >= 73) base = 4600000;
  else base = 2600000;

  // Older veterans (33+) take realistic market/MLE discounts unless still elite 88+ stars
  if (age >= 34 && ovr < 88) {
    base = Math.max(2600000, Math.round((base * 0.72) / 100000) * 100000);
  }
  return base;
}

/**
 * Calibrated NBA 2K-style Potential (POT) calculation.
 * Prevents league-wide 95+ OVR inflation over multi-season careers while preserving
 * generational upside for elite young stars and clear development for prospects.
 */
export function calcPot(ovr, age) {
  if (age <= 20) {
    if (ovr >= 86) return Math.min(98, ovr + 4 + Math.floor(Math.random() * 4)); // 90-98 generational
    if (ovr >= 80) return Math.min(93, ovr + 4 + Math.floor(Math.random() * 5)); // 84-92 future All-Star
    return Math.min(88, Math.max(77, ovr + 4 + Math.floor(Math.random() * 6)));  // 77-88 rotation/starter upside
  }
  if (age <= 22) {
    if (ovr >= 88) return Math.min(98, ovr + 2 + Math.floor(Math.random() * 4));
    if (ovr >= 82) return Math.min(91, ovr + 2 + Math.floor(Math.random() * 4));
    return Math.min(86, Math.max(76, ovr + 2 + Math.floor(Math.random() * 5)));
  }
  if (age <= 24) {
    return Math.min(95, Math.max(76, ovr + 1 + Math.floor(Math.random() * 3)));
  }
  if (age <= 27) {
    return Math.min(97, Math.max(75, ovr + (Math.random() < 0.45 ? 1 : 0)));
  }
  return Math.min(98, Math.max(75, ovr));
}

export function makeDraftPick(origTeamId, year, round) {
  return {
    id: `pick_${origTeamId}_${year}_R${round}`,
    year,
    round,
    origTeamId
  };
}

export function createTeamPicks(teamId, startYear, numYears = 3) {
  const picks = [];
  for (let i = 0; i < numYears; i++) {
    const yr = startYear + i;
    picks.push(makeDraftPick(teamId, yr, 1));
    picks.push(makeDraftPick(teamId, yr, 2));
  }
  return picks;
}

function calcInitialYearsLeft(name, ovr, age, idx = 0) {
  let hash = idx * 17;
  const key = String(name || 'p');
  for (let i = 0; i < key.length; i++) {
    hash = ((hash * 31) + key.charCodeAt(i)) | 0;
  }
  const b = Math.abs(hash) % 100;
  if (age <= 20) return b < 25 ? 3 : 4;
  if (age <= 22) return b < 22 ? 1 : (b < 62 ? 2 : 3);
  if (ovr >= 88) return b < 24 ? 1 : (b < 52 ? 2 : (b < 80 ? 3 : 4));
  if (ovr >= 80) return b < 30 ? 1 : (b < 62 ? 2 : (b < 88 ? 3 : 4));
  if (age >= 33) return b < 58 ? 1 : 2;
  return b < 38 ? 1 : (b < 76 ? 2 : 3);
}

export function makeBenchPlayer(teamId, pos, tierIdx, usedNames) {
  let name = '';
  for (let tries = 0; tries < 25; tries++) {
    const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const ln = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    name = `${fn} ${ln}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      break;
    }
  }
  const age = tierIdx >= 4 ? (19 + Math.floor(Math.random() * 4)) : (22 + Math.floor(Math.random() * 10));
  const ovr = Math.max(69, Math.min(77, 76 - Math.floor(tierIdx * 1.05) + Math.floor(Math.random() * 3 - 1)));
  const pot = calcPot(ovr, age);
  const natPool = ['USA', 'USA', 'USA', 'USA', 'USA', 'CAN', 'FRA', 'AUS', 'GER', 'ESP', 'SRB', 'BRA', 'ITA'];
  return {
    id: `${teamId}_b${tierIdx}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    pos,
    ovr,
    pot,
    age,
    nat: natPool[Math.floor(Math.random() * natPool.length)],
    salary: estimateSalary(ovr, age),
    yearsLeft: calcInitialYearsLeft(name, ovr, age, tierIdx),
    duoDevXp: 0,
    duoWorkouts: 0,
    gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
  };
}

export function hydrateSeedPlayer(teamId, p, idx) {
  return {
    id: `${teamId}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    name: p.n,
    pos: p.p,
    ovr: p.o,
    pot: calcPot(p.o, p.a),
    age: p.a,
    nat: p.nat || 'USA',
    salary: estimateSalary(p.o, p.a),
    yearsLeft: calcInitialYearsLeft(p.n, p.o, p.a, idx),
    duoDevXp: 0,
    duoWorkouts: 0,
    gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
  };
}

/**
 * Hydrates all 30 NBA teams to full 13-man rosters with real 2026-27 players,
 * NBA 2K-style POT caps, and 3 future seasons of tradable 1st & 2nd round picks.
 */
export function cloneFullLeague(startYear = 2027) {
  const usedNames = new Set();
  NBA_SEED.forEach((t) => t.roster.forEach((p) => usedNames.add(p.n)));

  return NBA_SEED.map((t) => {
    const roster = t.roster.map((p, idx) => hydrateSeedPlayer(t.id, p, idx));

    // Only pad if a team seed ever has fewer than 13 players
    const allPos = ['PG', 'SG', 'SF', 'PF', 'C'];
    let benchIdx = 0;
    while (roster.length < 13) {
      const counts = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
      roster.forEach((p) => { counts[p.pos]++; });
      const sortedPos = [...allPos].sort((a, b) => counts[a] - counts[b]);
      roster.push(makeBenchPlayer(t.id, sortedPos[0], benchIdx++, usedNames));
    }

    roster.sort((a, b) => b.ovr - a.ovr);
    return {
      id: t.id,
      city: t.city,
      name: t.name,
      conf: t.conf,
      w: 0,
      l: 0,
      picks: createTeamPicks(t.id, startYear, 3),
      roster
    };
  });
}
