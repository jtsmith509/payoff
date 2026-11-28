import { keyWords, nameKey } from './text';

/**
 * Curated blocklists of real people, organizations, venues and events.
 *
 * Every generator redraws when its output matches one of these, and the
 * tests check samples against them. The aim is the famous wrestling world of
 * roughly the 1930s–1990s (champions, famous gimmicks, promoters, families,
 * managers and announcers), plus very famous non-wrestling figures an
 * ordinary-name generator could plausibly reproduce. Ordinary everyday names
 * cannot be avoided (any "John Smith" is real somewhere); the rule targets
 * famous figures and real organizations. See docs/NAMING.md.
 *
 * Matching is case-insensitive on `nameKey` (accents, punctuation and quotes
 * ignored). Add entries freely; duplicates are harmless.
 */

/** Real names and full ring names of famous wrestling-world people. */
export const REAL_WRESTLING_PEOPLE: readonly string[] = [
  // Champions and stars, 1900s–1950s
  'Frank Gotch', 'George Hackenschmidt', 'Joe Stecher', 'Ed Lewis', 'Strangler Lewis', 'Ed Strangler Lewis', 'Robert Friedrich',
  'Jim Londos', 'Stanislaus Zbyszko', 'Wladek Zbyszko', 'Gus Sonnenberg', 'Danno O\'Mahony', 'Steve Casey', 'Everett Marshall',
  'Bronko Nagurski', 'Orville Brown', 'Bill Longson', 'Wild Bill Longson', 'Whipper Billy Watson', 'Whipper Watson', 'Lou Thesz',
  'Buddy Rogers', 'Nature Boy Buddy Rogers', 'Herman Rohde', 'Gene Kiniski', 'Pat O\'Connor', 'Dick Hutton', 'Verne Gagne',
  'Antonino Rocca', 'Argentina Rocca', 'Bruno Sammartino', 'Killer Kowalski', 'Walter Kowalski', 'Wladek Kowalski', 'Yukon Eric',
  'Gorgeous George', 'George Wagner', 'Baron Michele Leone', 'Michele Leone', 'Primo Carnera', 'Sky Hi Lee', 'Sandor Szabo',
  'Ernie Dusek', 'Rudy Dusek', 'Emil Dusek', 'Joe Dusek', 'Wally Dusek', 'Ray Steele', 'Jim Browning', 'Joe Savoldi',
  'Jumping Joe Savoldi', 'Dick Shikat', 'Man Mountain Dean', 'Ali Baba', 'Henri Deglane', 'Ed Don George', 'Paul Boesch',
  'Frank Sexton', 'Maurice Tillet', 'The French Angel', 'The Swedish Angel', 'Tor Johnson', 'Lord James Blears', 'James Blears',
  'Ricki Starr', 'Johnny Valentine', 'Greg Valentine', 'Wahoo McDaniel', 'Dory Funk', 'Dory Funk Jr', 'Terry Funk', 'Harley Race',
  'Jack Brisco', 'Gerald Brisco', 'Dusty Rhodes', 'Ric Flair', 'Nick Bockwinkel', 'Warren Bockwinkel', 'Ray Stevens',
  'Pat Patterson', 'Fritz Von Erich', 'Jack Adkisson', 'Kerry Von Erich', 'Kevin Von Erich', 'David Von Erich', 'Bill Watts',
  'Cowboy Bill Watts', 'Jerry Lawler', 'Jackie Fargo', 'Roy Welch', 'Sputnik Monroe', 'Tojo Yamamoto', 'Freddie Blassie',
  'Fred Blassie', 'Classy Freddie Blassie', 'Ed Farhat', 'Bobo Brazil', 'Houston Harris', 'Dick the Bruiser', 'Dick Afflis',
  'Crusher Lisowski', 'Reggie Lisowski', 'Mad Dog Vachon', 'Maurice Vachon', 'Paul Vachon', 'Butcher Vachon', 'Stu Hart',
  'Bret Hart', 'Owen Hart', 'Edouard Carpentier', 'Yvon Robert', 'Johnny Rougeau', 'Jacques Rougeau', 'Antonio Inoki',
  'Rikidozan', 'Giant Baba', 'Andre the Giant', 'Haystacks Calhoun', 'William Calhoun', 'Hulk Hogan', 'Terry Bollea',
  'Bob Backlund', 'Pedro Morales', 'Ivan Koloff', 'Nikolai Volkoff', 'Boris Malenko', 'Professor Boris Malenko', 'Dean Malenko',
  'Superstar Billy Graham', 'Eddie Graham', 'Mike Graham', 'Dr Jerry Graham', 'Doctor Jerry Graham', 'Jerry Graham',
  'Dory Dixon', 'Ernie Ladd', 'Thunderbolt Patterson', 'Luther Lindsay', 'Jim Mitchell', 'Seelie Samara', 'Sailor Art Thomas',
  'Art Thomas', 'Sweet Daddy Siki', 'Bearcat Wright', 'Ed Bearcat Wright', 'Edward Wright', 'Tiger Conway', 'Rufus R Jones',
  'Rufus Jones', 'Abdullah the Butcher', 'Ox Baker', 'Baron von Raschke', 'Jim Raschke', 'Hans Schmidt', 'Karl Gotch',
  'Kurt Von Brauner', 'Karl Von Brauner', 'Fritz von Goering', 'Karl Von Hess', 'Waldo Von Erich', 'Kurt von Poppenheim',
  'Gene Anderson', 'Lars Anderson', 'Ole Anderson', 'Arn Anderson', 'Swede Hanson', 'Bull Curry', 'Fred Curry',
  'Leo Nomellini', 'Wilbur Snyder', 'Don Leo Jonathan', 'Ray Gunkel', 'Ann Gunkel', 'Lou Albano', 'Captain Lou Albano',
  'Tony Altomare', 'Bobby Heenan', 'Blackjack Mulligan', 'Blackjack Lanza', 'Mr Moto', 'Great Togo', 'Duke Keomuka',
  'Kinji Shibuya', 'Hard Boiled Haggerty', 'Don Eagle', 'Chief Don Eagle', 'Chief Jay Strongbow', 'Chief Little Wolf',
  'Danny McShain', 'Billy Darnell', 'Joe Pazandak', 'Vic Christy', 'Ted Christy', 'Lord Layton', 'Hans Hermann', 'Bill Miller',
  'Dr Bill Miller', 'Stan Stasiak', 'Angelo Poffo', 'Randy Savage', 'Lanny Poffo', 'Johnny Barend', 'Mark Lewin',
  'Don Curtis', 'Joe Blanchard', 'Tully Blanchard', 'Cowboy Bob Ellis', 'Bob Ellis', 'Bob Orton', 'Cowboy Bob Orton',
  'Cyclone Anaya', 'Rito Romero', 'Enrique Torres', 'Pepper Gomez', 'Jose Lothario', 'Gory Guerrero', 'Chavo Guerrero',
  'Eddie Guerrero', 'Hector Guerrero', 'Mando Guerrero', 'Ray Mendoza', 'Tarzan Lopez', 'Tarzan Tyler', 'Moose Cholak',
  'Gorilla Monsoon', 'Gino Marella', 'Gorilla Poggi', 'Brute Bernard', 'Ripper Collins', 'Grizzly Smith', 'Bulldog Brower',
  'Dick Murdoch', 'Killer Karl Kox', 'Karl Kox', 'Killer Tim Brooks', 'Bruiser Brody', 'Frank Goodish', 'Plowboy Frazier',
  'Stan Frazier', 'Haystack Muldoon', 'Tuffy Truesdale', 'Ivan Kalmikoff', 'Ivan Rasputin', 'Mighty Atlas', 'Tony Atlas',
  'Ernie Roth', 'Gene Kelly', 'The Sheik', 'Iron Sheik', 'Pat Barrett', 'Rocky Johnson', 'Bob Armstrong', 'Bullet Bob Armstrong',
  'Ron Garvin', 'Jimmy Garvin', 'Wild Bull Curry', 'Dick Steinborn', 'Doug Gilbert', 'Tommy Gilbert', 'Eddie Gilbert',
  'Len Rossi', 'Tex McKenzie', 'Pampero Firpo', 'Ivan the Terrible', 'Baron Scicluna', 'Mario Milano', 'Dominic DeNucci',
  'Spiros Arion', 'Tony Marino', 'Battman', 'Bill Dromo', 'Al Costello', 'Roy Heffernan', 'Lord Littlebrook', 'Sky Low Low',
  'Little Beaver', 'Fuzzy Cupid', 'Jim Neidhart', 'Jim Duggan', 'Hacksaw Jim Duggan', 'Bill Eadie', 'Buddy Rose',
  'Playboy Buddy Rose', 'Roddy Piper', 'Rowdy Roddy Piper', 'Don Muraco', 'Paul Orndorff', 'Ricky Steamboat', 'Ray Candy',
  'Jimmy Snuka', 'Superfly Jimmy Snuka', 'Bob Geigel', 'Harley Race', 'Pat O\'Connor', 'Ronnie Etchison', 'Sonny Myers',
  'Tom Packs', 'Jim McMillen', 'Joe Malcewicz', 'Paul Jones', 'Ivan Putski', 'Josip Peruzovic', 'Ken Patera', 'Nick Kozak',
  'Vince Lombardi', 'Tor Kamata', 'Kamala', 'Abe Coleman', 'Hans Steinke', 'John Pesek', 'Joe Malcewicz', 'Ray Shire',
  'Roy Shire', 'Professor Roy Shire', 'Ray Stern', 'Leo Garibaldi', 'Gino Garibaldi', 'Ilio DiPaolo', 'Pat Flanagan',
  'Jerry Brisco', 'Chief White Owl', 'Billy Robinson', 'Harold Sakata', 'Tosh Togo', 'Masa Saito', 'Hiro Matsuda',
  'Bill Robinson', 'Toru Tanaka', 'Professor Toru Tanaka', 'Mr Fuji', 'Mitsu Arakawa', 'Kenji Shibuya', 'Mr Saito',
  // Women and the women's circuit
  'Mildred Burke', 'June Byers', 'Mae Young', 'Johnnie Mae Young', 'Fabulous Moolah', 'The Fabulous Moolah', 'Lillian Ellison',
  'Nell Stewart', 'Ida Mae Martinez', 'Penny Banner', 'Cora Combs', 'Gladys Gillem', 'Elvira Snodgrass', 'Ella Waldek',
  'Theresa Theis', 'Betty Nicoli', 'Rose Evans', 'Mary Jane Mull', 'Billy Wolfe', 'Clara Mortensen', 'Cora Livingston',
  'Wendi Richter', 'Judy Grable', 'Vivian Vachon', 'Kay Noble', 'Lorraine Johnson', 'Mars Bennett',
  // Promoters, bookers, managers and announcers
  'Jack Curley', 'Paul Bowser', 'Toots Mondt', 'Joseph Mondt', 'Jess McMahon', 'Vincent McMahon', 'Vincent J McMahon',
  'Vince McMahon', 'Linda McMahon', 'Shane McMahon', 'Sam Muchnick', 'Fred Kohler', 'Al Haft', 'Morris Sigel', 'Morris Siegel',
  'Ed McLemore', 'Cowboy Luttrall', 'Clarence Luttrall', 'Jim Crockett', 'Jim Crockett Sr', 'Jim Crockett Jr', 'David Crockett',
  'Leroy McGuirk', 'Nick Gulas', 'Don Owen', 'Herb Owen', 'Tony Stecher', 'Wally Karbo', 'Frank Tunney', 'Eddie Quinn',
  'Ray Fabiani', 'Jack Pfefer', 'Lou Daro', 'Cal Eaton', 'Aileen Eaton', 'Mike LeBell', 'Gene LeBell', 'Johnny Doyle',
  'Karl Sarpolis', 'Doc Sarpolis', 'Pinkie George', 'Gust Karras', 'Buddy Fuller', 'Jimmy Golden', 'Max Clayton',
  'Jerry Jarrett', 'Ted Turner', 'Gordon Solie', 'Lance Russell', 'Joe Higuchi', 'Jim Barnett', 'Sandor Kovacs',
  'Rod Fenton', 'Ed Contos', 'Harry Light', 'Jack Ganson', 'Bert Ruby', 'Ernie Roth', 'Grand Wizard', 'J J Dillon',
  'Jim Cornette', 'Paul Heyman', 'Eric Bischoff', 'Bill Apter', 'Dick Lane', 'Dennis James', 'Jack Brickhouse',
  'Russ Davis', 'Wayne Griffin', 'Bill Mercer', 'Gene Okerlund', 'Mean Gene Okerlund', 'Jim Ross', 'Bob Caudle',
  'Gary Hart', 'Skandor Akbar', 'Percy Pringle', 'Jimmy Hart', 'Jim Herd', 'Dutch Mantel', 'Bill Dundee', 'Eddie Marlin',
  'Angelo Savoldi', 'Mike Mazurki', 'Wee Willie Davis', 'Joe Louis', 'Jack Dempsey', 'Primo Carnera',
];

/** Very famous non-wrestling people of roughly the 1920s–1970s an ordinary-name generator could hit. */
export const REAL_FAMOUS_PEOPLE: readonly string[] = [
  // Boxing
  'Joe Louis', 'Jack Dempsey', 'Gene Tunney', 'Rocky Marciano', 'Sugar Ray Robinson', 'Ray Robinson', 'Archie Moore',
  'Jake LaMotta', 'Rocky Graziano', 'Willie Pep', 'Ezzard Charles', 'Jersey Joe Walcott', 'Max Schmeling', 'Max Baer',
  'Jack Johnson', 'Sonny Liston', 'Floyd Patterson', 'Joe Frazier', 'George Foreman', 'Cassius Clay', 'Muhammad Ali',
  'Tony Galento', 'James Braddock', 'Jim Braddock', 'Henry Armstrong', 'Barney Ross', 'Tony Zale', 'Billy Conn', 'Mike Tyson',
  // Baseball, football, other sport
  'Babe Ruth', 'Lou Gehrig', 'Joe DiMaggio', 'Ted Williams', 'Stan Musial', 'Stanley Musial', 'Mickey Mantle', 'Yogi Berra',
  'Jackie Robinson', 'Willie Mays', 'Satchel Paige', 'Hank Aaron', 'Henry Aaron', 'Larry Doby', 'Roy Campanella',
  'Don Newcombe', 'Bob Feller', 'Warren Spahn', 'Whitey Ford', 'Duke Snider', 'Pee Wee Reese', 'Gil Hodges', 'Phil Rizzuto',
  'Ralph Kiner', 'Hank Greenberg', 'Joe Pepitone', 'Roger Maris', 'Ty Cobb', 'Cy Young', 'Walter Johnson', 'Honus Wagner',
  'Jim Thorpe', 'Red Grange', 'Knute Rockne', 'George Halas', 'Vince Lombardi', 'Otto Graham', 'Johnny Unitas', 'Jim Brown',
  'Joe Namath', 'Bill Russell', 'Bob Cousy', 'George Mikan', 'Wilt Chamberlain', 'Jesse Owens', 'Ben Hogan', 'Sam Snead',
  'Arnold Palmer', 'Bobby Jones', 'Walter Hagen', 'Jack Nicklaus', 'Lee Trevino', 'Mario Andretti', 'Enzo Ferrari',
  'Abe Saperstein', 'Alex Karras', 'Bobby Thomson', 'Bill Tilden', 'Jack Kramer', 'Gordie Howe', 'Maurice Richard',
  // Politics and public life
  'Harry Truman', 'Dwight Eisenhower', 'John Kennedy', 'Robert Kennedy', 'Ted Kennedy', 'Joe Kennedy', 'Joseph Kennedy',
  'Richard Nixon', 'Lyndon Johnson', 'Franklin Roosevelt', 'Eleanor Roosevelt', 'Herbert Hoover', 'Calvin Coolidge',
  'George Bush', 'Joe McCarthy', 'Joseph McCarthy', 'Huey Long', 'George Wallace', 'Strom Thurmond', 'Jim Hogg',
  'Earl Warren', 'Adlai Stevenson', 'Thomas Dewey', 'Douglas MacArthur', 'George Patton', 'Omar Bradley', 'John Glenn',
  'Neil Armstrong', 'Charles Lindbergh', 'Howard Hughes', 'Henry Ford', 'Martin Luther King', 'Medgar Evers', 'Emmett Till',
  'Rosa Parks', 'Ralph Abernathy', 'Malcolm X', 'Thurgood Marshall', 'Jimmy Hoffa', 'John Lewis', 'Fiorello LaGuardia',
  'Mario Cuomo', 'Rudy Giuliani', 'Anton Cermak', 'Anthony Cermak', 'Edvard Benes', 'Vaclav Havel', 'Zbigniew Brzezinski',
  'Daniel Inouye', 'Fred Korematsu', 'Gordon Hirabayashi', 'Minoru Yasui', 'Julius Rosenberg', 'Ethel Rosenberg',
  'Rudolf Hess', 'Rudolph Hess', 'Nikola Tesla', 'Albert Einstein', 'Jonas Salk',
  // Organized crime
  'Al Capone', 'Lucky Luciano', 'Charles Luciano', 'Frank Costello', 'Vito Genovese', 'Carlo Gambino', 'John Gotti',
  'Joe Valachi', 'Joseph Valachi', 'Meyer Lansky', 'Bugsy Siegel', 'Benjamin Siegel', 'Sam Giancana', 'Joe Bonanno',
  'Joseph Bonanno', 'Paul Castellano', 'Arnold Rothstein', 'Dutch Schultz', 'Albert Anastasia', 'Mickey Cohen',
  'Frank Nitti', 'Carlos Marcello', 'Santo Trafficante', 'Pretty Boy Floyd', 'Baby Face Nelson', 'John Dillinger',
  'Machine Gun Kelly', 'Bonnie Parker', 'Clyde Barrow',
  // Entertainment
  'Frank Sinatra', 'Dean Martin', 'Perry Como', 'Bing Crosby', 'Bob Hope', 'John Wayne', 'Gene Autry', 'Roy Rogers',
  'Hank Williams', 'Elvis Presley', 'Johnny Cash', 'James Dean', 'Jerry Lewis', 'Lou Costello', 'Bud Abbott', 'Paul Newman',
  'Marlon Brando', 'Cary Grant', 'Gary Cooper', 'James Stewart', 'Jimmy Stewart', 'Henry Fonda', 'John Ford', 'Kirk Douglas',
  'Burt Lancaster', 'Gregory Peck', 'Clark Gable', 'Spencer Tracy', 'Humphrey Bogart', 'Robert Mitchum', 'Glenn Ford',
  'Jack Webb', 'Ed Sullivan', 'Milton Berle', 'Sid Caesar', 'Jackie Gleason', 'Art Carney', 'Lucille Ball', 'Desi Arnaz',
  'Marilyn Monroe', 'Doris Day', 'Grace Kelly', 'Betty Grable', 'Judy Garland', 'Bette Davis', 'Joan Crawford',
  'Patsy Cline', 'Kitty Wells', 'Ernest Tubb', 'Hank Snow', 'Roy Acuff', 'Bill Monroe', 'Chuck Berry', 'Fats Domino',
  'Little Richard', 'Buddy Holly', 'Jerry Lee Lewis', 'Carl Perkins', 'Ray Charles', 'Sam Cooke', 'Nat King Cole',
  'Louis Armstrong', 'Duke Ellington', 'Count Basie', 'Benny Goodman', 'Glenn Miller', 'Tommy Dorsey', 'Jimmy Dorsey',
  'Billie Holiday', 'Ella Fitzgerald', 'Steve McQueen', 'Bela Lugosi', 'Boris Karloff', 'Lon Chaney', 'Enrico Caruso',
  'Frank Capra', 'Francis Coppola', 'Frank Zappa', 'Gene Krupa', 'Leonard Bernstein', 'Allen Ginsberg', 'Charles Bukowski',
  'Bela Bartok', 'Bruce Lee', 'Ken Watanabe', 'Steve Buscemi', 'Charlie Chaplin', 'Buster Keaton', 'Harold Lloyd',
  'Walt Disney', 'Orson Welles', 'Woody Guthrie', 'Pete Seeger', 'Mickey Rooney', 'Tony Bennett', 'Dinah Shore',
  'Sammy Davis', 'Harry Belafonte', 'Sidney Poitier', 'Paul Robeson', 'Lena Horne', 'Ethel Waters', 'Josephine Baker',
  'Ernest Hemingway', 'William Faulkner', 'John Steinbeck', 'Arthur Miller', 'Tennessee Williams',
  // Presidents, founders and historical figures reachable from the name pools
  'George Washington', 'Martha Washington', 'Booker Washington', 'George Carver', 'Thomas Jefferson', 'John Adams',
  'Samuel Adams', 'Andrew Jackson', 'Andrew Johnson', 'Ulysses Grant', 'Benjamin Franklin', 'Woodrow Wilson', 'Robert Lee',
  'Jesse James', 'Frank James', 'John Brown', 'Nathan Hale', 'Billy Graham', 'Jimmy Carter', 'Jack Kennedy', 'Bobby Kennedy',
  'Teddy Kennedy', 'Eugene McCarthy', 'Fidel Castro', 'Raul Castro', 'Cesar Chavez', 'Marcus Garvey', 'Richard Wright',
  'Helen Keller', 'Margaret Mitchell', 'Dorothy Parker', 'Mary Martin', 'Betty Ford', 'June Carter', 'Hattie McDaniel',
  'Bessie Smith', 'Jesse Jackson', 'Michael Jackson', 'Joe Jackson', 'Shoeless Joe Jackson', 'Louis Mayer', 'Charles Schulz',
  'Robert Wagner', 'Richard Wagner', 'George Papadopoulos', 'Henry Miller', 'Roger Miller', 'Mitch Miller', 'Howard Johnson',
  'Harry James', 'George Burns', 'Fred Allen', 'Steve Allen', 'Charlie Brown', 'Sam Walton', 'Willie Nelson', 'Hank Thompson',
  'Eddy Arnold', 'Eddie Arnold', 'James Brown', 'Charlie Parker', 'Otis Redding', 'Albert King', 'Freddie King', 'Joe Turner',
  'Ike Turner', 'Frank Robinson', 'Eddie Robinson', 'Ernie Banks', 'Major Taylor', 'Pat O\'Brien', 'Bill Murray', 'Al Martino',
  'Frank Rizzo', 'Joe Colombo', 'Joseph Colombo', 'Phil Esposito', 'Tony Esposito', 'Gino Marchetti', 'Jane Russell',
  'Lois Lane', 'Betty Crocker', 'Alice Cooper', 'Martha Stewart', 'Pedro Martinez', 'Mean Joe Greene', 'Joe Greene',
  'Abraham Lincoln', 'Theodore Roosevelt', 'Daniel Boone', 'Davy Crockett', 'Sam Houston', 'Paul Revere', 'Henry Clay',
  'Frederick Douglass', 'Harriet Tubman', 'Clara Barton', 'Annie Oakley', 'Wyatt Earp', 'Kit Carson', 'Buffalo Bill',
];

/**
 * Distinctive ring names (single names, "The X" names, masked identities and
 * famous gimmicks) that must never be generated, even as part of a longer
 * name's core. Compared with and without a leading "The".
 */
export const REAL_RING_NAMES: readonly string[] = [
  'The Sheik', 'The Original Sheik', 'The Destroyer', 'Doctor X', 'Dr X', 'Mr X', 'The Spoiler', 'The Crusher', 'The Bruiser',
  'The Mummy', 'The Assassin', 'The Assassins', 'The Butcher', 'The Masked Marvel', 'The Great Kabuki', 'The Great Muta',
  'The Great Bolo', 'The Great Togo', 'The Great Scott', 'The Angel', 'The Zebra Kid', 'The Golden Terror', 'The Black Panther',
  'The Russian Bear', 'The Polish Hammer', 'The Executioner', 'The Executioners', 'The Missing Link', 'The Barbarian',
  'The Warlord', 'The Berzerker', 'The Mongolian Stomper', 'The Iron Sheik', 'The Hangman', 'The Grappler',
  'The Super Destroyer', 'The Patriot', 'The Black Scorpion', 'The Scorpion', 'The Avenger', 'The Viking', 'The Vikings',
  'The Undertaker', 'Undertaker', 'Mankind', 'Kane', 'Sting', 'Sabu', 'Kamala', 'Edge', 'Vader', 'Haku', 'Tatanka',
  'Hercules', 'Earthquake', 'Typhoon', 'Tugboat', 'Yokozuna', 'Rikishi', 'Goldust', 'Goldberg', 'Bam Bam', 'Andre', 'Hulk',
  'The Hulk', 'The Rock', 'The Anvil', 'The Hammer', 'The Animal', 'Animal', 'Hawk', 'Road Warrior Hawk',
  'Road Warrior Animal', 'The Road Warriors', 'The Legion of Doom', 'The Ultimate Warrior', 'Ultimate Warrior', 'The Warrior',
  'The Sandman', 'The Hurricane', 'The Mountie', 'The Genius', 'The Brain', 'The Butcher', 'The Interns', 'The Medics',
  'The Green Hornet', 'The Black Knight', 'The Grim Reaper', 'The Red Shadow', 'The Shadow', 'The Phantom', 'The Lone Ranger',
  'The Masked Superstar', 'The Masked Strangler', 'The Mighty Atlas', 'The Fabulous Kangaroos', 'The Kangaroos',
  'The Sheepherders', 'The Mongols', 'The Wild Samoans', 'The Funks', 'The Freebirds', 'The Fabulous Freebirds',
  'The Midnight Express', 'The Rock n Roll Express', 'The Four Horsemen', 'The Blackjacks', 'The Valiant Brothers',
  'The Graham Brothers', 'The Scufflin Hillbillies', 'The Flying Dutchman', 'The Golden Greek', 'The Golden Boy',
  'The Gorgeous One', 'Gorgeous George', 'Nature Boy', 'The Nature Boy', 'The Sheik of Araby', 'The Swedish Angel',
  'The French Angel', 'The Lithuanian Angel', 'The Super Swedish Angel', 'The Polish Angel', 'The Ape Man', 'Mr America',
  'Mr Wrestling', 'Mr Wrestling II', 'Mr Perfect', 'Mr Fuji', 'Mr Moto', 'Mr Saito', 'Mr Hito', 'Mr Pogo', 'Mr M',
  'Mr Ito', 'Dr Death', 'Doctor Death', 'Dr Big', 'Sgt Slaughter', 'Sergeant Slaughter', 'Captain Lou', 'Mil Mascaras',
  'El Santo', 'Santo', 'Blue Demon', 'Black Shadow', 'El Hijo del Santo', 'The Great Antonio', 'The Great Goliath',
  'Goliath', 'The Golden Superman', 'Gorgeous Gary', 'Precious Paul', 'Killer Khan', 'The Mongolian Stomper',
  'The Missouri Mauler', 'The Masked Executioner', 'The Masked Avenger', 'The Purple Haze', 'The Convict', 'The Hood',
  'The Hoodlum', 'The Brute', 'The Bulldog', 'British Bulldog', 'The British Bulldogs', 'The Dynamite Kid', 'Dynamite Kid',
  'The Cuban Assassin', 'The Mighty Igor', 'Igor', 'The Great Mephisto', 'The Professional', 'The Missing Link',
  'Bad News Allen', 'Bad News Brown', 'Macho Man', 'The Macho Man', 'The American Dream', 'The Million Dollar Man',
  'The Hitman', 'The Heartbreak Kid', 'Stone Cold', 'Ravishing Rick Rude', 'Rick Rude', 'Superstar', 'Hacksaw',
  'Big John Studd', 'King Kong Bundy', 'Haystacks', 'Man Mountain', 'Man Mountain Dean', 'Yukon Eric', 'Sputnik',
  'Bearcat', 'Sweet Daddy', 'Bobo', 'Wahoo', 'The Texas Tornado', 'Texas Tornado', 'Chief Wahoo', 'The Iron Claw',
  'Iron Claw', 'The Claw', 'Tiger Man', 'The Tiger', 'Tiger Mask', 'The Professor', 'The Great Malenko', 'The Russian Nightmare',
  'The Sheik of Baghdad', 'The Terrible Turk', 'Terrible Turk', 'Ali Baba', 'The Mad Russian', 'The Mad Russian Ivan',
  'The Crimson Ghost', 'The Golden Hawk', 'Leatherface', 'Freddie', 'Jason the Terrible', 'Abdullah', 'The Mauler',
  'The Mad Dog', 'Bulldog', 'The Thing', 'The Mighty Ursus', 'Count Basie', 'Red Baron', 'The Red Baron',
  'Professor Tanaka', 'Baron Leone', 'Lord Blears', 'Doctor Graham', 'Dr Graham', 'Professor Malenko', 'Baron Scicluna',
  'Killer Brooks', 'Mean Joe Greene', 'Joe Greene', 'Lord Littlebrook', 'Sailor White', 'Cowboy Lang',
];

/**
 * Nickname phrases so tied to one famous wrestler that they are not used as
 * decorations at all (the nickname pools are checked against this list).
 */
export const BLOCKED_NICKNAMES: readonly string[] = [
  'Nature Boy', 'Gorgeous', 'Classy', 'Macho Man', 'American Dream', 'Hacksaw', 'Superstar', 'Whipper', 'Yukon', 'Sputnik',
  'Haystacks', 'Man Mountain', 'Wahoo', 'Golden Greek', 'Polish Hammer', 'Russian Bear', 'Ravishing', 'Million Dollar',
  'Hitman', 'Heartbreak Kid', 'Stone Cold', 'Texas Tornado', 'Rowdy', 'Playboy', 'Bobo', 'Bearcat', 'Sweet Daddy',
  'Bad News', 'Mean Gene', 'Hard Boiled', 'Jumping Joe', 'Wild Bull', 'Bullet', 'Superfly', 'Plowboy', 'Two Ton',
  'Gorilla', 'Crusher', 'Bruiser', 'Tarzan', 'Bronko', 'Strangler', 'Steamboat', 'Precious', 'Iron Claw', 'Hulk', 'Macho',
];

/** Real promotions, offices and governing bodies (full names). */
export const REAL_PROMOTIONS: readonly string[] = [
  'National Wrestling Alliance', 'National Wrestling Association', 'World Wide Wrestling Federation',
  'World Wrestling Federation', 'World Wrestling Entertainment', 'American Wrestling Association',
  'World Championship Wrestling', 'Extreme Championship Wrestling', 'Eastern Championship Wrestling',
  'Mid-South Wrestling', 'Mid-South Wrestling Association', 'Mid-South Sports', 'Georgia Championship Wrestling',
  'Championship Wrestling from Georgia', 'Georgia All-Star Wrestling', 'Stampede Wrestling', 'Klondike Wrestling',
  'Continental Wrestling Association', 'Continental Championship Wrestling', 'Memphis Wrestling', 'World Class Championship Wrestling',
  'World Class Wrestling Association', 'Championship Wrestling from Florida', 'Florida Championship Wrestling',
  'Mid-Atlantic Championship Wrestling', 'Jim Crockett Promotions', 'Pacific Northwest Wrestling', 'Portland Wrestling',
  'Big Time Wrestling', 'Maple Leaf Wrestling', 'Gulf Coast Championship Wrestling', 'Gulf Coast Wrestling',
  'Tri-State Wrestling', 'Tri-State Wrestling Alliance', 'NWA Tri-State', 'Southwest Championship Wrestling',
  'Southwest Sports', 'Western States Sports', 'Western States Wrestling', 'Central States Wrestling',
  'Heart of America Sports Attractions', 'St. Louis Wrestling Club', 'Capitol Wrestling Corporation', 'Capitol Sports Promotions',
  'Mid-America Wrestling', 'NWA Mid-America', 'Universal Wrestling Federation', 'United States Wrestling Association',
  'World Wrestling Association', 'Worldwide Wrestling Associates', 'International Wrestling Association',
  'International Championship Wrestling', 'International Wrestling Alliance', 'Southeastern Championship Wrestling',
  'Southern Championship Wrestling', 'Deep South Wrestling', 'Smoky Mountain Wrestling', 'Global Wrestling Federation',
  'Ohio Valley Wrestling', 'Heartland Wrestling Association', 'All Star Wrestling', 'All-Star Wrestling',
  'NWA All-Star Wrestling', 'Hollywood Wrestling', 'NWA Hollywood Wrestling', 'Texas All-Star Wrestling',
  'Houston Wrestling', 'Lutte Internationale', 'Grand Prix Wrestling', 'Atlantic Grand Prix Wrestling',
  '50th State Big Time Wrestling', 'Polynesian Pro Wrestling', 'Hawaii Championship Wrestling', 'Power Pro Wrestling',
  'Southern States Wrestling', 'Total Nonstop Action Wrestling', 'Ring of Honor', 'All Elite Wrestling',
  'Impact Wrestling', 'New Japan Pro Wrestling', 'All Japan Pro Wrestling', 'Japan Pro Wrestling Alliance',
  'Consejo Mundial de Lucha Libre', 'Empresa Mexicana de Lucha Libre', 'Lucha Libre AAA', 'World Wrestling Council',
  'Pro Wrestling Guerrilla', 'Combat Zone Wrestling', 'Chikara', 'Lone Star Championship Wrestling',
  'Championship Wrestling from Hollywood', 'Big Time Wrestling from Detroit', 'Montreal Athletic Commission',
  'Los Angeles Athletic Club', 'New York Athletic Club', 'Detroit Athletic Club', 'Chicago Athletic Association',
  'Olympic Club', 'Missouri Valley Conference', 'Atlantic Coast Conference', 'Pacific Coast League',
  'Amateur Athletic Union', 'National Collegiate Athletic Association', 'National Boxing Association',
];

/**
 * Distinctive real brand words and phrases: a promotion, show or event name
 * containing any of these (as whole words) is rejected.
 */
export const BLOCKED_ORG_PHRASES: readonly string[] = [
  'NWA', 'WWWF', 'WWF', 'WWE', 'AWA', 'WCW', 'ECW', 'WCCW', 'CWA', 'USWA', 'UWF', 'GCW', 'CWF', 'TNA', 'AEW', 'ROH', 'NJPW',
  'AJPW', 'CMLL', 'AAA', 'WWC', 'OVW', 'SMW', 'GWF', 'Stampede', 'Maple Leaf', 'Mid-South', 'Mid-Atlantic', 'Mid-America',
  'World Class', 'Crockett', 'Big Time Wrestling', 'Capitol Wrestling', 'Capitol Sports', 'Smoky Mountain', 'Heart of America',
  'Central States', 'St. Louis Wrestling', 'Western States', 'Southwest Sports', 'Southwest Championship', 'All-Star Wrestling',
  'All Star Wrestling', 'Continental', 'Extreme', 'Elite', 'Ring of Honor', 'Gulf Coast', 'Tri-State', 'Ohio Valley',
  'Pacific Northwest', 'Georgia Championship', 'Florida Championship', 'Deep South', 'Universal Wrestling', 'Global Wrestling',
  'Lucha Libre', 'Grand Prix', 'National Wrestling', 'American Wrestling', 'World Wrestling', 'International Wrestling',
  'World Championship Wrestling', 'Southeastern Championship', 'Lone Star Championship', 'Athletic Commission',
  'WrestleMania', 'Starrcade', 'Great American Bash', 'Clash of the Champions',
];

/** Real promotions' initials, not to be shared by a generated promotion's abbreviation. */
export const BLOCKED_ACRONYMS: readonly string[] = [
  'NWA', 'WWWF', 'WWF', 'WWE', 'AWA', 'WCW', 'ECW', 'WCCW', 'CWA', 'USWA', 'UWF', 'GCW', 'CWF', 'TNA', 'AEW', 'ROH', 'NJPW',
  'AJPW', 'CMLL', 'AAA', 'WWC', 'OVW', 'SMW', 'GWF', 'IWA', 'ICW', 'WWA', 'TWA', 'MSWA', 'PNW', 'CWFH', 'SCW', 'WCWA', 'NCAA',
  'AAU', 'NBA', 'NFL', 'NHL', 'CIA', 'FBI', 'KKK', 'USA', 'UFC', 'IBM', 'BBC', 'CBS', 'NBC', 'ABC', 'DOA', 'POW', 'VFW', 'YMCA',
];

/** Real arenas and venues tied to wrestling history (and a few too famous to echo). */
export const REAL_VENUES: readonly string[] = [
  'Madison Square Garden', 'Boston Garden', 'Olympic Auditorium', 'Grand Olympic Auditorium', 'Dallas Sportatorium',
  'Sportatorium', 'Kiel Auditorium', 'Chase Park Plaza', 'Cow Palace', 'Marigold Arena', 'Marigold Gardens', 'Rainbo Arena',
  'International Amphitheatre', 'Chicago Stadium', 'Cobo Arena', 'Cobo Hall', 'Olympia Stadium', 'Maple Leaf Gardens',
  'Hollywood Legion Stadium', 'Legion Stadium', 'Ellis Auditorium', 'Mid-South Coliseum', 'Memphis Coliseum', 'Houston Coliseum',
  'Sam Houston Coliseum', 'City Auditorium', 'Dorton Arena', 'Greensboro Coliseum', 'Charlotte Coliseum', 'Richmond Coliseum',
  'Richmond Arena', 'Hampton Coliseum', 'The Omni', 'Omni', 'Fort Homer Hesterly Armory', 'Tampa Armory', 'Miami Beach Auditorium',
  'Jacksonville Coliseum', 'Municipal Auditorium', 'Memorial Hall', 'Memorial Coliseum', 'Memorial Auditorium',
  'Sunnyside Garden', 'Sunnyside Gardens', 'Ridgewood Grove', 'St. Nicholas Arena', 'Turner\'s Arena', 'Uline Arena',
  'Philadelphia Arena', 'The Arena', 'Convention Hall', 'Baltimore Coliseum', 'Laurel Garden', 'Laurel Gardens',
  'Meadowbrook Bowl', 'Rhode Island Auditorium', 'Boston Arena', 'Hippodrome', 'St. Paul Auditorium', 'Minneapolis Auditorium',
  'Denver Coliseum', 'Portland Sports Arena', 'Portland Armory', 'Seattle Civic Auditorium', 'Eagles Auditorium',
  'Ocean Park Arena', 'Wrigley Field', 'Winterland', 'Civic Auditorium', 'Coliseum', 'Fair Park', 'Fair Park Coliseum',
  'Will Rogers Coliseum', 'Will Rogers Memorial Coliseum', 'Hirsch Memorial Coliseum', 'Boutwell Auditorium',
  'Ryman Auditorium', 'Freeman Coliseum', 'Municipal Auditorium Arena', 'Sportatorium Arena', 'Spectrum', 'The Spectrum',
  'Nassau Coliseum', 'Capital Centre', 'Cobo', 'Joe Louis Arena', 'Reunion Arena', 'Superdome', 'Louisiana Superdome',
  'Astrodome', 'Silverdome', 'Pontiac Silverdome', 'Shea Stadium', 'Yankee Stadium', 'Ebbets Field', 'Polo Grounds',
  'Comiskey Park', 'Soldier Field', 'Briggs Stadium', 'Tiger Stadium', 'Fenway Park', 'Forbes Field', 'Crosley Field',
  'Sportsman\'s Park', 'Busch Stadium', 'Griffith Stadium', 'Gilmore Field', 'Gilmore Stadium', 'Grand Olympic',
  'Mosque Theater', 'The Mosque', 'Scope', 'Norfolk Scope', 'Hirsch Coliseum', 'Kiel Opera House', 'Cincinnati Gardens',
  'Rochester War Memorial', 'War Memorial Auditorium', 'Veterans Memorial Auditorium', 'Veterans Memorial Coliseum',
  'Mid-Hudson Civic Center', 'Agricultural Hall', 'Lagoon Ballroom', 'Paramount Theater', 'Palladium', 'Hollywood Palladium',
  'Ocean Park Pier', 'Steel Pier', 'Million Dollar Pier', 'Sunnyside Arena', 'Coliseum Arena', 'Sports Arena', 'Armory',
  'National Guard Armory', 'Fairgrounds Arena', 'American Legion Hall', 'Athletic Club', 'Garden', 'Arena', 'Auditorium',
  'Texas State Fair Coliseum', 'Fort Worth Stockyards Coliseum', 'Cowtown Coliseum', 'Nashville Fairgrounds Arena',
  'Louisville Gardens', 'Jefferson County Armory', 'Columbia Township Auditorium', 'Township Auditorium', 'Dorton',
  'Charlotte Park Center', 'Park Center', 'Greenville Memorial Auditorium', 'Asheville Civic Center', 'Atlanta City Auditorium',
  'Macon Coliseum', 'Columbus Municipal Auditorium', 'Augusta Bell Auditorium', 'Bell Auditorium', 'Savannah Civic Center',
  'Peabody Hotel', 'Lake Charles Civic Center', 'Grand Ole Opry', 'Northside Coliseum', 'Stockyards Coliseum',
];

/** Distinctive words of real venue names; a generated venue containing one is rejected. */
export const BLOCKED_VENUE_WORDS: readonly string[] = [
  'Madison', 'Kiel', 'Cobo', 'Uline', 'Ellis', 'Hirsch', 'Boutwell', 'Dorton', 'Hesterly', 'Freeman', 'Ryman', 'Rogers',
  'Marigold', 'Rainbo', 'Olympic', 'Olympia', 'Hollywood', 'Sunnyside', 'Ridgewood', 'Laurel', 'Meadowbrook', 'Winterland',
  'Hippodrome', 'Omni', 'Spectrum', 'Scope', 'Mosque', 'Peabody', 'Cowtown', 'Palladium', 'Wrigley', 'Comiskey', 'Fenway',
  'Ebbets', 'Polo', 'Shea', 'Yankee', 'Busch', 'Gilmore', 'Crosley', 'Forbes', 'Griffith', 'Briggs', 'Sportsman\'s',
  'Nicholas', 'Turner\'s', 'Cow Palace', 'Fair Park', 'Maple Leaf', 'Legion Stadium', 'Chase', 'Superdome', 'Astrodome',
  'Opry', 'Paramount', 'Steel Pier', 'Million Dollar', 'Joe Louis', 'Reunion', 'Nassau', 'Capital Centre', 'Bell Auditorium',
];

/** Real wrestling shows and events (supercards, TV shows, annual tentpoles). */
export const REAL_EVENTS: readonly string[] = [
  'WrestleMania', 'Wrestlemania', 'Starrcade', 'SummerSlam', 'Summer Slam', 'Royal Rumble', 'Survivor Series',
  'Halloween Havoc', 'Clash of the Champions', 'Bash at the Beach', 'WrestleWar', 'Wrestle War', 'SuperBrawl',
  'Super Brawl', 'Uncensored', 'Slamboree', 'Fall Brawl', 'Battlebowl', 'Chi-Town Rumble', 'Great American Bash',
  'Wrestlerock', 'SuperClash', 'Super Clash', 'Star Wars', 'Christmas Star Wars', 'Thanksgiving Star Wars',
  'Parade of Champions', 'Last Battle of Atlanta', 'Night of Champions', 'Battle of the Belts', 'Super Bowl of Wrestling',
  'Showdown at Shea', 'The Wrestling Classic', 'Wrestling Classic', 'King of the Ring', 'War Games', 'WarGames',
  'November to Remember', 'Heat Wave', 'Heatwave', 'Hardcore Heaven', 'Barely Legal', 'Guilty as Charged', 'CyberSlam',
  'Living Dangerously', 'Anarchy Rulz', 'Wrestlepalooza', 'Massacre on 34th Street', 'Holiday Hell', 'UltraClash',
  'Ultra Clash', 'Bound for Glory', 'Final Battle', 'Death Before Dishonor', 'Glory by Honor', 'Double or Nothing',
  'All In', 'All Out', 'Full Gear', 'Revolution', 'Wrestle Kingdom', 'Battle Royal at the Cow Palace',
  'Saturday Night\'s Main Event', 'Saturday Nite\'s Main Event', 'Monday Night Raw', 'Raw', 'Nitro', 'Monday Nitro',
  'Thunder', 'SmackDown', 'Prime Time Wrestling', 'Championship Wrestling', 'Georgia Championship Wrestling',
  'World Championship Wrestling', 'Mid-Atlantic Championship Wrestling', 'Wrestling at the Chase', 'All-Star Wrestling',
  'Big Time Wrestling', 'Saturday Night Wrestling', 'Wednesday Night Wrestling', 'Tuesday Night Titans',
  'Championship Wrestling from Florida', 'Portland Wrestling', 'Memphis Wrestling', 'World Class Championship Wrestling',
  'Superstars of Wrestling', 'Wrestling Challenge', 'Maple Leaf Wrestling', 'Stampede Wrestling', 'Battle of the Champions',
  'Thanksgiving Thunder', 'Christmas Chaos', 'Brawl in St. Louis', 'Rage in the Cage', 'Wrestling Spectacular',
];

/** Surnames of famous real promoters: never used in "<Surname> Promotions"-style names. */
export const REAL_PROMOTER_SURNAMES: readonly string[] = [
  'McMahon', 'Mondt', 'Muchnick', 'Gagne', 'Crockett', 'Jarrett', 'Tunney', 'Hart', 'Von Erich', 'Adkisson', 'Watts',
  'Barnett', 'Graham', 'Luttrall', 'Owen', 'Sarpolis', 'Sigel', 'Siegel', 'Fabiani', 'Curley', 'Pfefer', 'Bowser', 'Daro',
  'Quinn', 'Karbo', 'Kohler', 'Haft', 'McLemore', 'Boesch', 'McGuirk', 'Gulas', 'Welch', 'Fuller', 'Golden', 'Funk',
  'Shire', 'LeBell', 'Eaton', 'Doyle', 'Karras', 'Geigel', 'Packs', 'Stecher', 'Lewis', 'Thesz', 'Kovacs', 'Fenton',
  'Contos', 'Ganson', 'Light', 'Clayton', 'Garibaldi', 'Heyman', 'Bischoff', 'Lawler', 'Blanchard', 'Paul', 'Jones', 'Rogers',
  'Turner', 'Herd', 'Dusek', 'Malcewicz', 'Wolfe', 'Burke', 'Moolah', 'Ellison', 'Gunkel', 'Mantel', 'Marlin', 'Brown',
];

/** Words never to appear in a ring name or persona: notorious historical figures and slurs-adjacent terms. */
export const FORBIDDEN_PERSONA_WORDS: readonly string[] = [
  // Notorious historical figures and regimes: era heel personas may be "foreign menace" aristocrats, never these.
  'Hitler', 'Adolf', 'Adolph', 'Goering', 'Hess', 'Himmler', 'Goebbels', 'Rommel', 'Bormann', 'Heydrich', 'Eichmann', 'Mengele',
  'Speer', 'Keitel', 'Jodl', 'Ribbentrop', 'Nazi', 'Reich', 'Fuhrer', 'Gestapo', 'Panzer', 'Luftwaffe', 'Stalin', 'Lenin',
  'Trotsky', 'Molotov', 'Beria', 'Khrushchev', 'Kalinin', 'Zhukov', 'Rasputin', 'Romanov', 'Tojo', 'Hirohito', 'Mussolini',
  'Benito', 'Bismarck', 'Richthofen', 'Hindenburg', 'Kremlin', 'Commie', 'Red Menace',
  // Ethnic stage-persona words this generator never uses (see docs/NAMING.md, sensitive content).
  'Sheik', 'Chief', 'Injun', 'Savage', 'Gypsy', 'Hillbilly', 'Coolie', 'Samurai', 'Geisha', 'Mandarin', 'Sultan', 'Pasha',
];

// ---- matching ------------------------------------------------------------

const keySet = (xs: readonly string[]): ReadonlySet<string> => new Set(xs.map(nameKey));

const PEOPLE_KEYS = keySet([...REAL_WRESTLING_PEOPLE, ...REAL_FAMOUS_PEOPLE]);
const RING_KEYS = keySet(REAL_RING_NAMES);
const NICKNAME_KEYS = [...keySet(BLOCKED_NICKNAMES)];
const PROMOTION_KEYS = keySet(REAL_PROMOTIONS);
const ORG_PHRASE_KEYS = [...keySet(BLOCKED_ORG_PHRASES)];
const ACRONYMS: ReadonlySet<string> = new Set(BLOCKED_ACRONYMS);
const VENUE_KEYS = keySet(REAL_VENUES);
const VENUE_WORD_KEYS = [...keySet(BLOCKED_VENUE_WORDS)];
const EVENT_KEYS = keySet(REAL_EVENTS);
const PROMOTER_SURNAME_KEYS = keySet(REAL_PROMOTER_SURNAMES);
const PERSONA_WORD_KEYS = [...keySet(FORBIDDEN_PERSONA_WORDS)];

/** True when `phrase` (a key) occurs in `key` as whole words. */
export function containsPhrase(key: string, phrase: string): boolean {
  return ` ${key} `.includes(` ${phrase} `);
}

const stripThe = (k: string): string => (k.startsWith('the ') ? k.slice(4) : k);

/** A real famous person's name (case-insensitive, punctuation-insensitive). */
export function isBlockedPersonName(fullName: string): boolean {
  return PEOPLE_KEYS.has(nameKey(fullName));
}

/**
 * A ring name that reproduces a real wrestler, a famous ring name or gimmick,
 * or a famous non-wrestling figure. Checks the whole name, the name without
 * its quoted nickname, the nickname plus surname ("Killer Kowalski" from
 * `"Killer" Walter Kowalski`), the name without a leading title, and any
 * blocked nickname phrase or forbidden persona word inside it.
 */
export function isBlockedRingName(display: string): boolean {
  const full = nameKey(display);
  const candidates = new Set<string>([full, stripThe(full)]);
  const quoted = /"([^"]+)"/.exec(display);
  const words = keyWords(display);
  if (quoted) {
    const rest = nameKey(display.replace(/"[^"]+"/, ''));
    candidates.add(rest);
    const last = words[words.length - 1];
    if (last) candidates.add(`${nameKey(quoted[1]!)} ${last}`);
  }
  if (words.length >= 3 && words[0] !== 'the') {
    candidates.add(words.slice(1).join(' ')); // without a leading title or moniker word
    candidates.add(`${words[0]} ${words[words.length - 1]}`); // title/moniker + surname
  }
  for (const c of candidates) {
    if (PEOPLE_KEYS.has(c) || RING_KEYS.has(c) || RING_KEYS.has(`the ${c}`)) return true;
  }
  if (NICKNAME_KEYS.some((p) => containsPhrase(full, p))) return true;
  return PERSONA_WORD_KEYS.some((p) => containsPhrase(full, p));
}

/** True when a persona or ring name contains a forbidden historical figure or slur-adjacent word. */
export function containsForbiddenPersonaWord(display: string): boolean {
  const full = nameKey(display);
  return PERSONA_WORD_KEYS.some((p) => containsPhrase(full, p));
}

/** A real promotion, or a name carrying a distinctive real brand phrase or a real promotion's initials. */
export function isBlockedPromotionName(name: string, abbreviation?: string): boolean {
  const key = nameKey(name);
  if (PROMOTION_KEYS.has(key)) return true;
  if (ORG_PHRASE_KEYS.some((p) => containsPhrase(key, p))) return true;
  return abbreviation !== undefined && ACRONYMS.has(abbreviation.toUpperCase());
}

/** A real named venue, or a name containing a distinctive word of one. */
export function isBlockedVenueName(name: string): boolean {
  const key = nameKey(name);
  if (VENUE_KEYS.has(key)) return true;
  return VENUE_WORD_KEYS.some((w) => containsPhrase(key, w));
}

/** A real wrestling event or show, or a name with a real brand phrase. */
export function isBlockedEventName(name: string): boolean {
  const key = nameKey(name);
  if (EVENT_KEYS.has(key) || EVENT_KEYS.has(stripThe(key))) return true;
  return ORG_PHRASE_KEYS.some((p) => containsPhrase(key, p));
}

/** A surname of a famous real promoter. */
export function isRealPromoterSurname(surname: string): boolean {
  return PROMOTER_SURNAME_KEYS.has(nameKey(surname));
}
