import type { RngSource } from '../../core/rng';
import { pick, pickWeighted, type Weighted } from './random';
import { REGION_IDS, type RegionId } from './types';

/**
 * Real US cities by region with an APPROXIMATE 1950 population tier, for
 * building territory loops. Tiers come from the broad shape of the 1950
 * census; they are bands, not figures, and a city near a boundary may sit in
 * either neighbouring band.
 *
 *   town   under 50,000
 *   city   50,000–150,000
 *   large  150,000–500,000
 *   metro  over 500,000
 */
export type CityTier = 'town' | 'city' | 'large' | 'metro';

export const CITY_TIERS: readonly CityTier[] = ['town', 'city', 'large', 'metro'];

export interface City {
  readonly name: string;
  /** Two-letter state code. */
  readonly state: string;
  readonly region: RegionId;
  readonly tier: CityTier;
}

/** Compact table: "Name/ST" entries, one string per tier per region. */
type RegionTable = Readonly<Partial<Record<CityTier, string>>>;

const TABLE: Readonly<Record<RegionId, RegionTable>> = {
  northeast: {
    metro: 'Boston/MA; Buffalo/NY',
    large: 'Providence/RI; Rochester/NY; Worcester/MA; Syracuse/NY; Hartford/CT; New Haven/CT; Springfield/MA; Bridgeport/CT',
    city: 'Albany/NY; Fall River/MA; New Bedford/MA; Utica/NY; Waterbury/CT; Lowell/MA; Lynn/MA; Schenectady/NY; Manchester/NH; Lawrence/MA; Binghamton/NY; Portland/ME; Troy/NY; Pawtucket/RI; Niagara Falls/NY; Brockton/MA; Pittsfield/MA; New Britain/CT; Stamford/CT; Holyoke/MA',
    town: 'Burlington/VT; Bangor/ME; Lewiston/ME; Nashua/NH; Concord/NH; Portsmouth/NH; Elmira/NY; Watertown/NY; Rutland/VT; Fitchburg/MA; Augusta/ME; Ithaca/NY; Plattsburgh/NY; Glens Falls/NY',
  },
  midAtlantic: {
    metro: 'New York/NY; Philadelphia/PA; Baltimore/MD; Washington/DC; Pittsburgh/PA',
    large: 'Newark/NJ; Jersey City/NJ; Yonkers/NY',
    city: 'Paterson/NJ; Erie/PA; Trenton/NJ; Scranton/PA; Camden/NJ; Elizabeth/NJ; Wilmington/DE; Reading/PA; Allentown/PA; Harrisburg/PA; Wilkes-Barre/PA; Altoona/PA; Bayonne/NJ; Atlantic City/NJ; Lancaster/PA; Johnstown/PA; Chester/PA; Bethlehem/PA; York/PA; McKeesport/PA',
    town: 'Hagerstown/MD; Cumberland/MD; Williamsport/PA; Hazleton/PA; Easton/PA; Salisbury/MD; Annapolis/MD; Pottsville/PA; New Castle/PA; Asbury Park/NJ; Shamokin/PA; Dover/DE',
  },
  greatLakes: {
    metro: 'Chicago/IL; Detroit/MI; Cleveland/OH; Milwaukee/WI; Minneapolis/MN; Cincinnati/OH',
    large: 'Indianapolis/IN; Columbus/OH; St. Paul/MN; Toledo/OH; Akron/OH; Dayton/OH; Grand Rapids/MI; Youngstown/OH; Flint/MI',
    city: 'Gary/IN; Fort Wayne/IN; Evansville/IN; Canton/OH; South Bend/IN; Peoria/IL; Duluth/MN; Rockford/IL; Saginaw/MI; Lansing/MI; Madison/WI; Springfield/IL; Hammond/IN; Terre Haute/IN; Racine/WI; Springfield/OH; Hamilton/OH; Kalamazoo/MI; Green Bay/WI; Kenosha/WI; Muncie/IN; Lorain/OH; Decatur/IL; Joliet/IL; Bay City/MI; Jackson/MI; Pontiac/MI; Lima/OH',
    town: 'Mansfield/OH; Sheboygan/WI; Oshkosh/WI; La Crosse/WI; Eau Claire/WI; Rochester/MN; Muskegon/MI; Battle Creek/MI; Marion/OH; Zanesville/OH; Kokomo/IN; Anderson/IN; Danville/IL; Champaign/IL; Moline/IL; Hibbing/MN; Marquette/MI; Portsmouth/OH; Steubenville/OH; Wausau/WI',
  },
  plains: {
    metro: 'St. Louis/MO',
    large: 'Kansas City/MO; Omaha/NE; Des Moines/IA; Wichita/KS',
    city: 'Kansas City/KS; Lincoln/NE; Sioux City/IA; Topeka/KS; Davenport/IA; Cedar Rapids/IA; St. Joseph/MO; Springfield/MO; Waterloo/IA; Sioux Falls/SD',
    town: 'Dubuque/IA; Council Bluffs/IA; Joplin/MO; Hutchinson/KS; Salina/KS; Fargo/ND; Grand Forks/ND; Bismarck/ND; Rapid City/SD; Columbia/MO; Jefferson City/MO; Grand Island/NE; Lawrence/KS; Mason City/IA; Ottumwa/IA; Burlington/IA; Hastings/NE; Dodge City/KS; Aberdeen/SD; Minot/ND; North Platte/NE; Sedalia/MO; Emporia/KS',
  },
  south: {
    large: 'Atlanta/GA; Birmingham/AL; Richmond/VA; Norfolk/VA',
    city: 'Charlotte/NC; Savannah/GA; Montgomery/AL; Roanoke/VA; Winston-Salem/NC; Columbus/GA; Portsmouth/VA; Greensboro/NC; Charleston/SC; Charleston/WV; Huntington/WV; Augusta/GA; Durham/NC; Macon/GA; Raleigh/NC; Columbia/SC; Asheville/NC; Wheeling/WV; Greenville/SC; Gadsden/AL',
    town: 'Spartanburg/SC; Lynchburg/VA; Newport News/VA; Anniston/AL; Huntsville/AL; Tuscaloosa/AL; Albany/GA; Athens/GA; Rome/GA; Danville/VA; Petersburg/VA; Fayetteville/NC; Wilmington/NC; High Point/NC; Rocky Mount/NC; Florence/SC; Bluefield/WV; Parkersburg/WV; Clarksburg/WV; Dothan/AL',
  },
  midSouth: {
    large: 'Memphis/TN; Louisville/KY; Oklahoma City/OK; Tulsa/OK; Nashville/TN',
    city: 'Chattanooga/TN; Shreveport/LA; Knoxville/TN; Little Rock/AR; Jackson/MS; Lexington/KY; Covington/KY',
    town: 'Fort Smith/AR; Monroe/LA; Pine Bluff/AR; Hot Springs/AR; Paducah/KY; Owensboro/KY; Jackson/TN; Muskogee/OK; Enid/OK; Lawton/OK; Bowling Green/KY; Tupelo/MS; Meridian/MS; Hattiesburg/MS; Greenville/MS; Vicksburg/MS; Texarkana/AR; Ashland/KY; Johnson City/TN; Kingsport/TN; Bristol/TN; El Dorado/AR; Jonesboro/AR; Shawnee/OK; Ardmore/OK; Alexandria/LA; Columbus/MS',
  },
  texas: {
    metro: 'Houston/TX',
    large: 'Dallas/TX; San Antonio/TX; Fort Worth/TX',
    city: 'Austin/TX; El Paso/TX; Corpus Christi/TX; Phoenix/AZ; Albuquerque/NM; Beaumont/TX; Waco/TX; Amarillo/TX; Lubbock/TX; Wichita Falls/TX; Galveston/TX; Port Arthur/TX; San Angelo/TX; Laredo/TX',
    town: 'Tucson/AZ; Abilene/TX; Tyler/TX; Brownsville/TX; Harlingen/TX; Odessa/TX; Midland/TX; Texarkana/TX; Longview/TX; Sherman/TX; Temple/TX; Bryan/TX; Victoria/TX; Big Spring/TX; McAllen/TX; Santa Fe/NM; Roswell/NM; Las Cruces/NM; Yuma/AZ; Marshall/TX; Paris/TX; Denison/TX; Lufkin/TX',
  },
  florida: {
    metro: 'New Orleans/LA',
    large: 'Miami/FL; Jacksonville/FL',
    city: 'Mobile/AL; Baton Rouge/LA; Tampa/FL; St. Petersburg/FL; Orlando/FL',
    town: 'Miami Beach/FL; West Palm Beach/FL; Pensacola/FL; Lake Charles/LA; Biloxi/MS; Fort Lauderdale/FL; Lafayette/LA; Lakeland/FL; Daytona Beach/FL; Tallahassee/FL; Gainesville/FL; Gulfport/MS; Panama City/FL; Key West/FL; Sarasota/FL; Fort Myers/FL; Ocala/FL; Houma/LA; New Iberia/LA',
  },
  california: {
    metro: 'Los Angeles/CA; San Francisco/CA',
    large: 'Oakland/CA; San Diego/CA; Long Beach/CA',
    city: 'Sacramento/CA; Berkeley/CA; Pasadena/CA; Glendale/CA; San Jose/CA; Fresno/CA; Stockton/CA; San Bernardino/CA; Santa Monica/CA; Alameda/CA; Richmond/CA; Burbank/CA',
    town: 'Bakersfield/CA; Riverside/CA; Santa Barbara/CA; Santa Ana/CA; Modesto/CA; Eureka/CA; Redding/CA; Salinas/CA; Santa Rosa/CA; San Mateo/CA; Vallejo/CA; Pomona/CA; Visalia/CA; Chico/CA; Monterey/CA; El Centro/CA; Ventura/CA; San Luis Obispo/CA; Merced/CA',
  },
  pacificNorthwest: {
    large: 'Seattle/WA; Portland/OR; Spokane/WA',
    city: 'Tacoma/WA',
    town: 'Eugene/OR; Salem/OR; Yakima/WA; Everett/WA; Bellingham/WA; Vancouver/WA; Bremerton/WA; Olympia/WA; Aberdeen/WA; Longview/WA; Walla Walla/WA; Wenatchee/WA; Medford/OR; Klamath Falls/OR; Astoria/OR; Pendleton/OR; Bend/OR; Lewiston/ID; Coeur d\'Alene/ID; Richland/WA; Corvallis/OR',
  },
  mountainWest: {
    large: 'Denver/CO; Salt Lake City/UT',
    city: 'Pueblo/CO; Ogden/UT',
    town: 'Colorado Springs/CO; Boise/ID; Great Falls/MT; Butte/MT; Billings/MT; Missoula/MT; Helena/MT; Cheyenne/WY; Casper/WY; Laramie/WY; Rock Springs/WY; Provo/UT; Logan/UT; Pocatello/ID; Idaho Falls/ID; Twin Falls/ID; Reno/NV; Las Vegas/NV; Grand Junction/CO; Fort Collins/CO; Greeley/CO; Boulder/CO; Trinidad/CO; Sheridan/WY; Bozeman/MT',
  },
};

function build(): readonly City[] {
  const out: City[] = [];
  for (const region of REGION_IDS) {
    for (const tier of CITY_TIERS) {
      const spec = TABLE[region][tier];
      if (!spec) continue;
      for (const entry of spec.split(';')) {
        const [name, state] = entry.trim().split('/');
        if (!name || !state) throw new Error(`cities: bad entry "${entry}"`);
        out.push(Object.freeze({ name, state, region, tier }));
      }
    }
  }
  return Object.freeze(out);
}

/** Every city in the dataset, grouped by region then by tier (largest first within the table order). */
export const CITIES: readonly City[] = build();

/** Cities of one region. */
export function citiesInRegion(region: RegionId): readonly City[] {
  return CITIES.filter((c) => c.region === region);
}

/** Tier weights for the non-anchor towns of a loop: mostly mid-size cities and small towns. */
const LOOP_TIER_WEIGHT: Readonly<Record<CityTier, number>> = { metro: 0.3, large: 1, city: 3, town: 2 };

/**
 * Draw a territory loop of `size` distinct cities from one region: an anchor
 * from the region's two biggest tiers, the rest weighted toward mid-size
 * cities and small towns, always with at least one small town when the region
 * has one. Returned largest tier first.
 */
export function drawCityLoop(rng: RngSource, region: RegionId, size = 5): City[] {
  const pool = citiesInRegion(region);
  if (pool.length < size) throw new Error(`drawCityLoop: ${region} has only ${pool.length} cities`);
  const anchors = pool.filter((c) => c.tier === 'metro' || c.tier === 'large');
  const anchor = pick(rng, anchors.length ? anchors : pool);
  const chosen: City[] = [anchor];
  const remaining = () => pool.filter((c) => !chosen.includes(c));
  const towns = remaining().filter((c) => c.tier === 'town');
  if (towns.length && size > 1) chosen.push(pick(rng, towns));
  while (chosen.length < size) {
    const options: Weighted<City>[] = remaining().map((c) => ({ value: c, weight: LOOP_TIER_WEIGHT[c.tier] }));
    chosen.push(pickWeighted(rng, options));
  }
  const order = (c: City) => CITY_TIERS.indexOf(c.tier);
  return chosen.sort((a, b) => order(b) - order(a));
}
