import { tiered, type NamePool } from '../random';
import type { CultureId, Sex } from '../types';
import { ANGLO, IRISH, SCOTTISH } from './british-isles';
import { CZECH_SLOVAK, GERMAN, HUNGARIAN, POLISH, SOUTH_SLAVIC } from './central-european';
import { FRENCH, GREEK, ITALIAN, PORTUGUESE } from './southern-european';
import { JEWISH_AMERICAN, SCANDINAVIAN } from './scandinavian-jewish';
import { BLACK_AMERICAN, MEXICAN_AMERICAN } from './american';
import { CHINESE_AMERICAN, JAPANESE_AMERICAN } from './asian-american';
import type { CultureData } from './types';

export type { CultureData } from './types';

/** Every heritage pool, by id. */
export const CULTURES: Readonly<Record<CultureId, CultureData>> = Object.freeze({
  anglo: ANGLO,
  irish: IRISH,
  scottish: SCOTTISH,
  german: GERMAN,
  scandinavian: SCANDINAVIAN,
  italian: ITALIAN,
  polish: POLISH,
  czechSlovak: CZECH_SLOVAK,
  hungarian: HUNGARIAN,
  southSlavic: SOUTH_SLAVIC,
  greek: GREEK,
  french: FRENCH,
  portuguese: PORTUGUESE,
  jewishAmerican: JEWISH_AMERICAN,
  mexicanAmerican: MEXICAN_AMERICAN,
  blackAmerican: BLACK_AMERICAN,
  japaneseAmerican: JAPANESE_AMERICAN,
  chineseAmerican: CHINESE_AMERICAN,
});

/**
 * Everyday American first names that children of immigrants commonly carried
 * in this era. Used only by the Americanized pattern (see
 * `CultureData.americanizedFirstChance`): an Americanized first name plus a
 * heritage surname of the same person's culture. Deliberately mainstream and
 * culture-neutral; no heritage-specific first names here, so the pattern can
 * never pair two different heritages ("Jose Wong" is impossible).
 */
export const AMERICAN_FIRST_MALE: NamePool = tiered(`
  John Frank George Walter Henry Edward Charles Harry Robert Richard Joseph William James Joe Eddie Ed Bill Jack Jim
  Tom Steve Mike Al Ray
|
  Charlie Raymond Paul Fred Albert Thomas Pete Peter Andy Ralph Roy Ted Don Ken Larry Gene Lou Louis Sam Danny Jerry
  Art Arthur Carl Ernest Ernie Leonard Herbert Howard Harold Stanley Tony Rudy Ben Victor Johnny Tommy Jimmy Bobby
  Benny Freddie Gus Walt Hank Stan
|
  Alfred Bernard Chester Clarence Dick Edwin Eugene Herman Leo Lester Martin Milton Norman Oscar Philip Sidney
`);

export const AMERICAN_FIRST_FEMALE: NamePool = tiered(`
  Mary Helen Dorothy Margaret Betty Ruth Rose Anne Alice Irene Jean
|
  Florence Grace Lillian Evelyn Virginia Frances Marie Josephine Catherine Elizabeth Julia Stella Anna Lucy Edna
  Jennie Theresa Ann Barbara Shirley Doris
|
  Mildred Gladys Agnes Clara Edith Martha Pauline Phyllis
`);

/** The shared Americanized first-name pool for a sex. */
export function americanFirstPool(sex: Sex): NamePool {
  return sex === 'female' ? AMERICAN_FIRST_FEMALE : AMERICAN_FIRST_MALE;
}

/** A culture's heritage first-name pool for a sex. */
export function heritageFirstPool(culture: CultureData, sex: Sex): NamePool {
  return sex === 'female' ? culture.female : culture.male;
}
