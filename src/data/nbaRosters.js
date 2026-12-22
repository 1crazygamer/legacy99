export const SALARY_CAP = 145000000;
export const LUXURY_TAX = 175000000;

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

// NBA 2K27 Core 30-Team Seed (Hydrated to full 13-man rosters + 3-year draft picks on league creation)
export const NBA_SEED = [
  { id: 'BOS', city: 'Boston', name: 'Celtics', conf: 'East', roster: [
    { n: 'Jayson Tatum', p: 'PF', o: 95, a: 28, nat: 'USA' }, { n: 'Paul George', p: 'SF', o: 84, a: 36, nat: 'USA' }, { n: 'Derrick White', p: 'PG', o: 83, a: 32, nat: 'USA' },
    { n: 'Payton Pritchard', p: 'PG', o: 80, a: 28, nat: 'USA' }, { n: 'Neemias Queta', p: 'C', o: 80, a: 27, nat: 'ESP' }, { n: 'Mitchell Robinson', p: 'C', o: 79, a: 28, nat: 'USA' }
  ]},
  { id: 'MIA', city: 'Miami', name: 'Heat', conf: 'East', roster: [
    { n: 'Giannis Antetokounmpo', p: 'PF', o: 97, a: 31, nat: 'GRE' }, { n: 'Bam Adebayo', p: 'C', o: 88, a: 29, nat: 'USA' }, { n: 'Davion Mitchell', p: 'PG', o: 83, a: 28, nat: 'USA' },
    { n: 'Klay Thompson', p: 'SG', o: 80, a: 36, nat: 'USA' }, { n: 'Andrew Wiggins', p: 'SF', o: 78, a: 31, nat: 'CAN' }, { n: 'Bobby Portis Jr.', p: 'PF', o: 78, a: 31, nat: 'USA' }
  ]},
  { id: 'NYK', city: 'New York', name: 'Knicks', conf: 'East', roster: [
    { n: 'Karl-Anthony Towns', p: 'C', o: 93, a: 31, nat: 'USA' }, { n: 'Jalen Brunson', p: 'PG', o: 93, a: 30, nat: 'USA' }, { n: 'OG Anunoby', p: 'SF', o: 87, a: 29, nat: 'CAN' },
    { n: 'Josh Hart', p: 'SG', o: 80, a: 31, nat: 'USA' }, { n: 'Mikal Bridges', p: 'SF', o: 79, a: 30, nat: 'USA' }, { n: 'Landry Shamet', p: 'SG', o: 79, a: 29, nat: 'USA' }
  ]},
  { id: 'PHI', city: 'Philadelphia', name: '76ers', conf: 'East', roster: [
    { n: 'Tyrese Maxey', p: 'PG', o: 92, a: 26, nat: 'USA' }, { n: 'Jaylen Brown', p: 'SF', o: 91, a: 30, nat: 'USA' }, { n: 'LeBron James', p: 'PF', o: 90, a: 41, nat: 'USA' },
    { n: 'Joel Embiid', p: 'C', o: 90, a: 32, nat: 'USA' }, { n: 'V.J. Edgecombe', p: 'SG', o: 83, a: 21, nat: 'USA' }, { n: 'Anfernee Simons', p: 'SG', o: 77, a: 27, nat: 'USA' }
  ]},
  { id: 'DET', city: 'Detroit', name: 'Pistons', conf: 'East', roster: [
    { n: 'Cade Cunningham', p: 'PG', o: 95, a: 25, nat: 'USA' }, { n: 'Ausar Thompson', p: 'SF', o: 86, a: 23, nat: 'USA' }, { n: 'Jalen Duren', p: 'C', o: 85, a: 23, nat: 'USA' },
    { n: 'Daniss Jenkins', p: 'PG', o: 81, a: 25, nat: 'USA' }, { n: 'Duncan Robinson', p: 'SG', o: 81, a: 32, nat: 'USA' }, { n: 'John Collins', p: 'PF', o: 80, a: 29, nat: 'USA' }
  ]},
  { id: 'CLE', city: 'Cleveland', name: 'Cavaliers', conf: 'East', roster: [
    { n: 'Donovan Mitchell', p: 'SG', o: 91, a: 30, nat: 'USA' }, { n: 'Evan Mobley', p: 'PF', o: 86, a: 25, nat: 'USA' }, { n: 'Jarrett Allen', p: 'C', o: 84, a: 28, nat: 'USA' },
    { n: 'James Harden', p: 'PG', o: 83, a: 37, nat: 'USA' }, { n: 'Meleek Thomas', p: 'SF', o: 79, a: 20, nat: 'USA' }, { n: 'Peyton Watson', p: 'SF', o: 77, a: 24, nat: 'USA' }
  ]},
  { id: 'ORL', city: 'Orlando', name: 'Magic', conf: 'East', roster: [
    { n: 'Franz Wagner', p: 'SF', o: 89, a: 25, nat: 'GER' }, { n: 'Paolo Banchero', p: 'PF', o: 87, a: 24, nat: 'USA' }, { n: 'Desmond Bane', p: 'SG', o: 84, a: 28, nat: 'USA' },
    { n: 'Wendell Carter Jr.', p: 'C', o: 81, a: 27, nat: 'USA' }, { n: 'Jalen Suggs', p: 'PG', o: 80, a: 25, nat: 'USA' }, { n: 'Anthony Black', p: 'SG', o: 80, a: 22, nat: 'USA' }
  ]},
  { id: 'IND', city: 'Indiana', name: 'Pacers', conf: 'East', roster: [
    { n: 'Tyrese Haliburton', p: 'PG', o: 91, a: 26, nat: 'USA' }, { n: 'Pascal Siakam', p: 'PF', o: 88, a: 32, nat: 'FRA' }, { n: 'Ivica Zubac', p: 'C', o: 84, a: 29, nat: 'SRB' },
    { n: 'Andrew Nembhard', p: 'SG', o: 80, a: 26, nat: 'CAN' }, { n: 'Obi Toppin', p: 'PF', o: 79, a: 28, nat: 'USA' }, { n: 'Kelly Oubre Jr.', p: 'SF', o: 79, a: 31, nat: 'USA' }
  ]},
  { id: 'TOR', city: 'Toronto', name: 'Raptors', conf: 'East', roster: [
    { n: 'Kawhi Leonard', p: 'SF', o: 93, a: 35, nat: 'USA' }, { n: 'Scottie Barnes', p: 'PF', o: 92, a: 25, nat: 'USA' }, { n: 'Immanuel Quickley', p: 'PG', o: 82, a: 27, nat: 'USA' },
    { n: 'R.J. Barrett', p: 'SG', o: 82, a: 26, nat: 'CAN' }, { n: 'Jakob Poeltl', p: 'C', o: 81, a: 31, nat: 'GER' }, { n: 'Collin Murray-Boyles', p: 'PF', o: 79, a: 21, nat: 'USA' }
  ]},
  { id: 'WAS', city: 'Washington', name: 'Wizards', conf: 'East', roster: [
    { n: 'Anthony Davis', p: 'C', o: 92, a: 33, nat: 'USA' }, { n: 'Trae Young', p: 'PG', o: 86, a: 28, nat: 'USA' }, { n: 'AJ Dybantsa', p: 'SF', o: 82, a: 19, nat: 'USA' },
    { n: 'Kyshawn George', p: 'SG', o: 82, a: 23, nat: 'CAN' }, { n: 'Alexandre Sarr', p: 'C', o: 79, a: 21, nat: 'FRA' }, { n: 'Deandre Ayton', p: 'C', o: 76, a: 28, nat: 'USA' }
  ]},
  { id: 'ATL', city: 'Atlanta', name: 'Hawks', conf: 'East', roster: [
    { n: 'Jalen Johnson', p: 'PF', o: 86, a: 24, nat: 'USA' }, { n: 'Nickeil Alexander-Walker', p: 'SG', o: 84, a: 28, nat: 'CAN' }, { n: 'Dyson Daniels', p: 'SF', o: 84, a: 23, nat: 'AUS' },
    { n: 'C.J. McCollum', p: 'PG', o: 82, a: 35, nat: 'USA' }, { n: 'Onyeka Okongwu', p: 'C', o: 81, a: 26, nat: 'USA' }, { n: 'Aaron Wiggins', p: 'SF', o: 80, a: 27, nat: 'USA' }
  ]},
  { id: 'CHA', city: 'Charlotte', name: 'Hornets', conf: 'East', roster: [
    { n: 'Kon Knueppel', p: 'SG', o: 84, a: 21, nat: 'USA' }, { n: 'Coby White', p: 'PG', o: 82, a: 26, nat: 'USA' }, { n: 'Brandon Miller', p: 'SF', o: 82, a: 24, nat: 'USA' },
    { n: 'Naz Reid', p: 'PF', o: 81, a: 27, nat: 'USA' }, { n: 'Moussa Diabate', p: 'C', o: 81, a: 24, nat: 'FRA' }, { n: 'Grayson Allen', p: 'SG', o: 79, a: 31, nat: 'USA' }
  ]},
  { id: 'BKN', city: 'Brooklyn', name: 'Nets', conf: 'East', roster: [
    { n: 'Julius Randle', p: 'PF', o: 84, a: 32, nat: 'USA' }, { n: 'Trey Murphy III', p: 'SF', o: 82, a: 26, nat: 'USA' }, { n: 'Mikel Brown Jr.', p: 'PG', o: 80, a: 20, nat: 'USA' },
    { n: "Day'Ron Sharpe", p: 'C', o: 80, a: 25, nat: 'USA' }, { n: 'Nolan Traore', p: 'PG', o: 78, a: 20, nat: 'FRA' }, { n: 'Jordan Poole', p: 'SG', o: 76, a: 27, nat: 'USA' }
  ]},
  { id: 'MIL', city: 'Milwaukee', name: 'Bucks', conf: 'East', roster: [
    { n: 'Tyler Herro', p: 'SG', o: 84, a: 26, nat: 'USA' }, { n: 'Jaime Jaquez Jr.', p: 'SF', o: 80, a: 25, nat: 'USA' }, { n: 'Brayden Burries', p: 'PG', o: 80, a: 20, nat: 'USA' },
    { n: "Kel'el Ware", p: 'C', o: 79, a: 22, nat: 'USA' }, { n: 'Kyle Kuzma', p: 'PF', o: 79, a: 31, nat: 'USA' }, { n: 'Myles Turner', p: 'C', o: 77, a: 30, nat: 'USA' }
  ]},
  { id: 'CHI', city: 'Chicago', name: 'Bulls', conf: 'East', roster: [
    { n: 'Josh Giddey', p: 'PG', o: 83, a: 24, nat: 'AUS' }, { n: 'Norman Powell', p: 'SG', o: 83, a: 33, nat: 'USA' }, { n: 'Caleb Wilson', p: 'PF', o: 82, a: 20, nat: 'USA' },
    { n: 'Matas Buzelis', p: 'SF', o: 81, a: 22, nat: 'USA' }, { n: 'Buddy Hield', p: 'SG', o: 79, a: 33, nat: 'USA' }, { n: 'Jordan Hawkins', p: 'SG', o: 77, a: 24, nat: 'USA' }
  ]},
  { id: 'SAS', city: 'San Antonio', name: 'Spurs', conf: 'West', roster: [
    { n: 'Victor Wembanyama', p: 'C', o: 98, a: 22, nat: 'FRA' }, { n: 'Stephon Castle', p: 'SG', o: 88, a: 22, nat: 'USA' }, { n: 'Dylan Harper', p: 'PG', o: 87, a: 20, nat: 'USA' },
    { n: 'Devin Vassell', p: 'SF', o: 82, a: 26, nat: 'USA' }, { n: 'Tobias Harris', p: 'PF', o: 81, a: 34, nat: 'USA' }, { n: "De'Aaron Fox", p: 'PG', o: 80, a: 28, nat: 'USA' }
  ]},
  { id: 'OKC', city: 'Oklahoma City', name: 'Thunder', conf: 'West', roster: [
    { n: 'Shai Gilgeous-Alexander', p: 'PG', o: 96, a: 28, nat: 'CAN' }, { n: 'Chet Holmgren', p: 'PF', o: 86, a: 24, nat: 'USA' }, { n: 'Jalen Williams', p: 'SF', o: 85, a: 25, nat: 'USA' },
    { n: 'Ajay Mitchell', p: 'SG', o: 83, a: 24, nat: 'FRA' }, { n: 'Isaiah Hartenstein', p: 'C', o: 82, a: 28, nat: 'GER' }, { n: 'Alex Caruso', p: 'SG', o: 81, a: 32, nat: 'USA' }
  ]},
  { id: 'LAL', city: 'Los Angeles', name: 'Lakers', conf: 'West', roster: [
    { n: 'Luka Doncic', p: 'PG', o: 97, a: 27, nat: 'SLO' }, { n: 'Austin Reaves', p: 'SG', o: 89, a: 28, nat: 'USA' }, { n: 'Walker Kessler', p: 'C', o: 85, a: 25, nat: 'USA' },
    { n: 'Quentin Grimes', p: 'SF', o: 79, a: 26, nat: 'USA' }, { n: 'Collin Sexton', p: 'PG', o: 77, a: 27, nat: 'USA' }, { n: 'Matisse Thybulle', p: 'SF', o: 77, a: 29, nat: 'AUS' }
  ]},
  { id: 'GSW', city: 'Golden State', name: 'Warriors', conf: 'West', roster: [
    { n: 'Stephen Curry', p: 'PG', o: 96, a: 38, nat: 'USA' }, { n: 'Jimmy Butler', p: 'SF', o: 85, a: 37, nat: 'USA' }, { n: 'Yaxel Lendeborg', p: 'PF', o: 84, a: 23, nat: 'USA' },
    { n: 'Brandin Podziemski', p: 'SG', o: 82, a: 23, nat: 'USA' }, { n: 'Kristaps Porzingis', p: 'C', o: 81, a: 31, nat: 'SRB' }, { n: 'Draymond Green', p: 'PF', o: 79, a: 36, nat: 'USA' }
  ]},
  { id: 'DEN', city: 'Denver', name: 'Nuggets', conf: 'West', roster: [
    { n: 'Nikola Jokic', p: 'C', o: 95, a: 31, nat: 'SRB' }, { n: 'Jamal Murray', p: 'PG', o: 91, a: 29, nat: 'CAN' }, { n: 'Cameron Johnson', p: 'SF', o: 79, a: 30, nat: 'USA' },
    { n: 'Christian Braun', p: 'SG', o: 79, a: 25, nat: 'USA' }, { n: 'Rui Hachimura', p: 'PF', o: 78, a: 28, nat: 'USA' }, { n: 'DeMar DeRozan', p: 'SF', o: 77, a: 37, nat: 'USA' }
  ]},
  { id: 'MIN', city: 'Minnesota', name: 'Timberwolves', conf: 'West', roster: [
    { n: 'Anthony Edwards', p: 'SG', o: 95, a: 25, nat: 'USA' }, { n: 'LaMelo Ball', p: 'PG', o: 86, a: 25, nat: 'USA' }, { n: 'Jaden McDaniels', p: 'SF', o: 86, a: 26, nat: 'USA' },
    { n: 'Ayo Dosunmu', p: 'SG', o: 85, a: 26, nat: 'USA' }, { n: 'Rudy Gobert', p: 'C', o: 83, a: 34, nat: 'FRA' }, { n: 'Jonathan Kuminga', p: 'PF', o: 81, a: 24, nat: 'USA' }
  ]},
  { id: 'HOU', city: 'Houston', name: 'Rockets', conf: 'West', roster: [
    { n: 'Kevin Durant', p: 'SF', o: 92, a: 38, nat: 'USA' }, { n: 'Alperen Sengun', p: 'C', o: 91, a: 24, nat: 'GRE' }, { n: 'Amen Thompson', p: 'SG', o: 88, a: 23, nat: 'USA' },
    { n: 'Jabari Smith Jr.', p: 'PF', o: 82, a: 23, nat: 'USA' }, { n: 'Fred VanVleet', p: 'PG', o: 80, a: 32, nat: 'USA' }, { n: 'Tari Eason', p: 'PF', o: 79, a: 25, nat: 'USA' }
  ]},
  { id: 'DAL', city: 'Dallas', name: 'Mavericks', conf: 'West', roster: [
    { n: 'Cooper Flagg', p: 'SF', o: 92, a: 19, nat: 'USA' }, { n: 'Kyrie Irving', p: 'PG', o: 86, a: 34, nat: 'USA' }, { n: 'P.J. Washington', p: 'PF', o: 81, a: 28, nat: 'USA' },
    { n: 'Daniel Gafford', p: 'C', o: 81, a: 28, nat: 'USA' }, { n: 'Dereck Lively II', p: 'C', o: 79, a: 22, nat: 'USA' }, { n: 'Santi Aldama', p: 'PF', o: 78, a: 25, nat: 'ESP' }
  ]},
  { id: 'PHX', city: 'Phoenix', name: 'Suns', conf: 'West', roster: [
    { n: 'Devin Booker', p: 'SG', o: 92, a: 30, nat: 'USA' }, { n: 'Dillon Brooks', p: 'SF', o: 83, a: 30, nat: 'CAN' }, { n: 'Miles Bridges', p: 'PF', o: 81, a: 28, nat: 'USA' },
    { n: 'Dejounte Murray', p: 'PG', o: 80, a: 30, nat: 'USA' }, { n: 'Mark Williams', p: 'C', o: 78, a: 25, nat: 'USA' }, { n: 'Khaman Maluach', p: 'C', o: 77, a: 20, nat: 'USA' }
  ]},
  { id: 'POR', city: 'Portland', name: 'Trail Blazers', conf: 'West', roster: [
    { n: 'Deni Avdija', p: 'SF', o: 89, a: 25, nat: 'SRB' }, { n: 'Damian Lillard', p: 'PG', o: 87, a: 36, nat: 'USA' }, { n: 'Donovan Clingan', p: 'C', o: 85, a: 22, nat: 'USA' },
    { n: 'Ja Morant', p: 'PG', o: 84, a: 27, nat: 'USA' }, { n: 'Jrue Holiday', p: 'SG', o: 82, a: 36, nat: 'USA' }, { n: 'Shaedon Sharpe', p: 'SG', o: 81, a: 23, nat: 'CAN' }
  ]},
  { id: 'MEM', city: 'Memphis', name: 'Grizzlies', conf: 'West', roster: [
    { n: 'Cedric Coward', p: 'SG', o: 86, a: 23, nat: 'USA' }, { n: 'Ty Jerome', p: 'PG', o: 86, a: 29, nat: 'USA' }, { n: 'Cameron Boozer', p: 'PF', o: 84, a: 19, nat: 'USA' },
    { n: 'Cam Spencer', p: 'SG', o: 83, a: 26, nat: 'USA' }, { n: 'Zach Edey', p: 'C', o: 80, a: 24, nat: 'CAN' }, { n: 'Jerami Grant', p: 'PF', o: 79, a: 32, nat: 'USA' }
  ]},
  { id: 'NOP', city: 'New Orleans', name: 'Pelicans', conf: 'West', roster: [
    { n: 'Zion Williamson', p: 'PF', o: 88, a: 26, nat: 'USA' }, { n: 'Michael Porter Jr.', p: 'SF', o: 84, a: 28, nat: 'USA' }, { n: 'Derik Queen', p: 'C', o: 80, a: 21, nat: 'USA' },
    { n: 'Saddiq Bey', p: 'SF', o: 80, a: 27, nat: 'USA' }, { n: 'Jeremiah Fears', p: 'PG', o: 80, a: 20, nat: 'USA' }, { n: 'Jalen Green', p: 'SG', o: 79, a: 24, nat: 'USA' }
  ]},
  { id: 'SAC', city: 'Sacramento', name: 'Kings', conf: 'West', roster: [
    { n: 'Darius Acuff Jr.', p: 'PG', o: 86, a: 20, nat: 'USA' }, { n: 'Domantas Sabonis', p: 'C', o: 84, a: 30, nat: 'ESP' }, { n: 'Zach LaVine', p: 'SG', o: 83, a: 31, nat: 'USA' },
    { n: 'Maxime Raynaud', p: 'C', o: 79, a: 23, nat: 'FRA' }, { n: "De'Andre Hunter", p: 'SF', o: 78, a: 29, nat: 'USA' }, { n: 'Keegan Murray', p: 'PF', o: 77, a: 26, nat: 'USA' }
  ]},
  { id: 'UTA', city: 'Utah', name: 'Jazz', conf: 'West', roster: [
    { n: 'Jaren Jackson Jr.', p: 'PF', o: 86, a: 27, nat: 'USA' }, { n: 'Keyonte George', p: 'PG', o: 85, a: 23, nat: 'USA' }, { n: 'Lauri Markkanen', p: 'SF', o: 83, a: 29, nat: 'GER' },
    { n: 'Jusuf Nurkic', p: 'C', o: 80, a: 32, nat: 'SRB' }, { n: 'Darryn Peterson', p: 'SG', o: 80, a: 19, nat: 'USA' }, { n: 'Ace Bailey', p: 'SF', o: 80, a: 20, nat: 'USA' }
  ]},
  { id: 'LAC', city: 'LA', name: 'Clippers', conf: 'West', roster: [
    { n: 'Darius Garland', p: 'PG', o: 84, a: 26, nat: 'USA' }, { n: 'Brandon Ingram', p: 'SF', o: 84, a: 29, nat: 'USA' }, { n: 'Brook Lopez', p: 'C', o: 80, a: 38, nat: 'USA' },
    { n: 'Aaron Gordon', p: 'PF', o: 79, a: 31, nat: 'USA' }, { n: 'Isaiah Jackson', p: 'C', o: 78, a: 24, nat: 'USA' }, { n: 'Keaton Wagler', p: 'SG', o: 77, a: 20, nat: 'USA' }
  ]}
];

export function estimateSalary(ovr, age = 26) {
  if (ovr >= 94) return 54000000;
  if (ovr >= 89) return 44000000;
  if (ovr >= 84) return 31000000;
  if (ovr >= 80) return 19500000;
  if (ovr >= 77) return 11500000;
  if (ovr >= 74) return 6200000;
  if (age <= 22) return 2600000;
  return 3200000;
}

/**
 * NBA 2K-style Potential (POT) calculation.
 * Realistic 75-99 caps with clear growth trajectory for young prospects,
 * steady prime plateau (ages 25-30), and veteran cap alignment.
 */
export function calcPot(ovr, age) {
  if (age <= 20) {
    const bonus = ovr >= 86 ? (6 + Math.floor(Math.random() * 5)) : (7 + Math.floor(Math.random() * 7));
    return Math.min(99, Math.max(78, ovr + bonus));
  }
  if (age <= 22) {
    const bonus = ovr >= 88 ? (3 + Math.floor(Math.random() * 5)) : (5 + Math.floor(Math.random() * 6));
    return Math.min(99, Math.max(77, ovr + bonus));
  }
  if (age <= 24) {
    const bonus = 2 + Math.floor(Math.random() * 5);
    return Math.min(98, Math.max(76, ovr + bonus));
  }
  if (age <= 27) {
    const bonus = Math.floor(Math.random() * 3); // 0..2 prime ceiling room
    return Math.min(98, Math.max(75, ovr + bonus));
  }
  if (age <= 30) {
    return Math.min(98, Math.max(75, ovr));
  }
  return Math.max(ovr, Math.min(98, Math.max(75, ovr)));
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
    duoDevXp: 0,
    duoWorkouts: 0,
    gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
  };
}

/**
 * Hydrates all 30 NBA teams to full 13-man rosters with positional depth,
 * NBA 2K-style POT caps, and 3 future seasons of tradable 1st & 2nd round picks.
 */
export function cloneFullLeague(startYear = 2027) {
  const usedNames = new Set();
  NBA_SEED.forEach((t) => t.roster.forEach((p) => usedNames.add(p.n)));

  return NBA_SEED.map((t) => {
    const roster = t.roster.map((p, idx) => ({
      id: `${t.id}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: p.n,
      pos: p.p,
      ovr: p.o,
      pot: calcPot(p.o, p.a),
      age: p.a,
      nat: p.nat || 'USA',
      salary: estimateSalary(p.o, p.a),
      duoDevXp: 0,
      duoWorkouts: 0,
      gp: 0, min: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0
    }));

    const allPos = ['PG', 'SG', 'SF', 'PF', 'C'];
    for (let slot = 0; slot < 7; slot++) {
      const counts = { PG: 0, SG: 0, SF: 0, PF: 0, C: 0 };
      roster.forEach((p) => { counts[p.pos]++; });
      const sortedPos = [...allPos].sort((a, b) => counts[a] - counts[b]);
      roster.push(makeBenchPlayer(t.id, sortedPos[0], slot, usedNames));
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
