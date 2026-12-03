import type { RngSource } from '../core/rng';
import { isBlockedPersonName } from './naming/blocklist';

/** Fictional 1950s-style names. Drawn from the `talent` stream; never real people. */
const FIRST = [
  'Abe', 'Al', 'Art', 'Barney', 'Bert', 'Bill', 'Bob', 'Buck', 'Bud', 'Carl', 'Chet', 'Chuck', 'Clem', 'Cliff', 'Curt', 'Dale', 'Dan', 'Dean', 'Del', 'Dewey',
  'Don', 'Doyle', 'Earl', 'Ed', 'Elmer', 'Emil', 'Ernie', 'Floyd', 'Frank', 'Fred', 'Gene', 'Gil', 'Glenn', 'Gus', 'Hal', 'Hank', 'Harv', 'Herb', 'Homer', 'Irv',
  'Jack', 'Jake', 'Jim', 'Joe', 'Johnny', 'Karl', 'Ken', 'Lance', 'Lee', 'Lefty', 'Len', 'Lou', 'Mack', 'Marv', 'Max', 'Mel', 'Merle', 'Mike', 'Milt', 'Nick',
  'Norm', 'Otis', 'Otto', 'Pat', 'Pete', 'Ralph', 'Ray', 'Red', 'Rex', 'Rocco', 'Roy', 'Russ', 'Sal', 'Sam', 'Sid', 'Sonny', 'Stan', 'Ted', 'Tex', 'Tom',
  'Vern', 'Vic', 'Walt', 'Wes', 'Wiley', 'Woody',
] as const;
const LAST = [
  'Abbott', 'Archer', 'Baker', 'Barlow', 'Becker', 'Boyle', 'Brandt', 'Brennan', 'Bruno', 'Burke', 'Calder', 'Carver', 'Cassidy', 'Colter', 'Conley', 'Cordell', 'Crane', 'Cullen', 'Dawes', 'Decker',
  'Dolan', 'Doyle', 'Drummond', 'Dunbar', 'Easton', 'Farrell', 'Fenton', 'Flynn', 'Garrity', 'Graves', 'Hadley', 'Harlan', 'Hale', 'Hollis', 'Hogan', 'Jansen', 'Keller', 'Kincaid', 'Kowalski', 'Kruger',
  'Landry', 'Logan', 'Lusk', 'Maddox', 'Malloy', 'Marsh', 'McCall', 'Mercer', 'Mullins', 'Nolan', 'Novak', 'Oakes', 'Pike', 'Pruitt', 'Quinn', 'Radford', 'Reilly', 'Roarke', 'Rourke', 'Sawyer',
  'Shea', 'Slade', 'Steiger', 'Stroud', 'Sutter', 'Talbot', 'Thorne', 'Tolliver', 'Tully', 'Vance', 'Varga', 'Volkov', 'Vronsky', 'Wade', 'Walsh', 'Webb', 'Wilder', 'Yates', 'Zane', 'Zeller',
] as const;

/** Draw a name not already in `taken` (redraws on a clash; deterministic for a given stream state and `taken`). */
export function drawName(rng: RngSource, taken: ReadonlySet<string>): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const name = `${FIRST[Math.floor(rng.nextFloat() * FIRST.length)]!} ${LAST[Math.floor(rng.nextFloat() * LAST.length)]!}`;
    if (!taken.has(name)) return name;
  }
  throw new Error('drawName: name space exhausted');
}

export const NAME_SPACE_SIZE = FIRST.length * LAST.length;

/** Women's first names of the era (D143), drawn with the same surnames. A separate list, so men's draws never change. */
const WOMEN_FIRST = [
  'Alice', 'Arlene', 'Audrey', 'Barbara', 'Bea', 'Bernice', 'Betty', 'Beverly', 'Billie', 'Bonnie', 'Carol', 'Connie', 'Dolores', 'Donna', 'Doris', 'Dot',
  'Edna', 'Eileen', 'Elaine', 'Eleanor', 'Evelyn', 'Fay', 'Frances', 'Geneva', 'Georgia', 'Gertie', 'Ginger', 'Gwen', 'Hattie', 'Hazel', 'Helen', 'Irene',
  'Jean', 'Joan', 'Joyce', 'Kay', 'Lena', 'Lois', 'Lorraine', 'Mabel', 'Marge', 'Marian', 'Marjorie', 'Maxine', 'Midge', 'Myrtle', 'Nadine',
  'Nora', 'Opal', 'Pearl', 'Peggy', 'Polly', 'Rita', 'Rosalie', 'Ruby', 'Ruth', 'Sadie', 'Shirley', 'Sylvia', 'Thelma', 'Trudy', 'Vera', 'Verna', 'Wanda', 'Wilma',
] as const;

/**
 * Draw a woman's name not already in `taken` (D143): redraws on a clash, and on a real person's name, so no draw
 * reproduces one (the naming blocklist).
 */
export function drawWomanName(rng: RngSource, taken: ReadonlySet<string>): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const name = `${WOMEN_FIRST[Math.floor(rng.nextFloat() * WOMEN_FIRST.length)]!} ${LAST[Math.floor(rng.nextFloat() * LAST.length)]!}`;
    if (!taken.has(name) && !isBlockedPersonName(name)) return name;
  }
  throw new Error('drawWomanName: name space exhausted');
}
