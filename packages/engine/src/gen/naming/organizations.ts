import type { RngSource } from '../../core/rng';
import { isBlockedPromotionName, isRealPromoterSurname } from './blocklist';
import { generatePersonName } from './people';
import { drawUnique, pick, pickWeighted, words, type Weighted } from './random';
import { formProblems, initials } from './text';
import type { NamingContext, RegionId } from './types';

/*
 * Promotions and territories are named from invented regional descriptors
 * ("Tidewater", "Big Sky", "Piedmont"), never from a real city: "<Real City>
 * Athletic Club" too often names a real club, and many real promotions were
 * "<City or State> Wrestling". Descriptors that ARE real promotion brands
 * (Mid-South, Mid-Atlantic, Gulf Coast, Tri-State, Smoky Mountain, Central
 * States, Heart of America, Pacific Northwest, World Class, Continental...)
 * are not used at all. Every name is also checked against the blocklist and
 * against real promotions' initials.
 */

/** Regional descriptors: invented-sounding or geographic, never a real promotion's brand. */
export const REGION_DESCRIPTORS: Readonly<Record<RegionId, readonly string[]>> = {
  northeast: words('New_England Yankee Bay_State Granite_State Pine_Tree Green_Mountain Merrimack_Valley Connecticut_Valley Mohawk_Valley Hudson_Valley Seaboard North_Shore Cape_Cod Berkshire Adirondack Finger_Lakes'),
  midAtlantic: words('Keystone Delaware_Valley Chesapeake Susquehanna Lehigh_Valley Allegheny Three_Rivers Garden_State Jersey_Shore Brandywine Potomac Anthracite Golden_Triangle Blue_Mountain Monongahela'),
  greatLakes: words('Great_Lakes Lakeshore Buckeye Hoosier Prairie_State Badger_State North_Woods Iron_Range Wolverine_State North_Coast Maumee_Valley Fox_River Calumet Twin_Ports Upper_Midwest Lake_Country Wabash_Valley Steel_Valley'),
  plains: words('Prairie Great_Plains Big_Muddy Sunflower Platte_Valley Tallgrass Dakota Red_River High_Plains Sandhills Wheat_Belt Corn_Belt Kaw_Valley Ozark_Plateau Missouri_River Golden_Prairie'),
  south: words('Piedmont Tidewater Blue_Ridge Lowcountry Peach_State Cotton_Belt Magnolia Chattahoochee Wiregrass Sand_Mountain Sea_Island Appalachian Sandhill Shenandoah Golden_Isles Coastal_Plain'),
  midSouth: words('Highland_Rim Bluegrass Delta Ozark Arkansas_River Big_River Mississippi_Valley Cotton_Country Red_Clay Tennessee_River Twin_Rivers Sooner Ouachita Piney_Woods Bootheel Riverbend'),
  texas: words('Lone_Star Panhandle Permian_Basin Big_Bend Rio_Grande Hill_Country Brazos_Valley Llano_Estacado Trans-Pecos Border Pecos Staked_Plains Big_Country Sonoran Painted_Desert Cross_Timbers Coastal_Bend'),
  florida: words('Sunshine Suncoast Bayou Everglades Panhandle Palmetto Citrus_Belt Treasure_Coast Big_Bend Magnolia Crescent_City Acadiana Bayou_Country Gulf_Shore Tamiami Emerald_Bay'),
  california: words('Golden_West Sierra Central_Valley San_Joaquin Inland_Empire Southland Redwood High_Desert Golden_State Golden_Gate Mission_Coast Sunset_Coast Feather_River Orange_Belt Bay_Cities Channel_Coast'),
  pacificNorthwest: words('Cascade Evergreen Grand_Coulee Puget_Sound Willamette_Valley Inland_Northwest Timberline Rose_City Big_Timber Snake_River Klamath Rainier Hood_Canal Coast_Range Palouse Skagit_Valley'),
  mountainWest: words('Big_Sky Front_Range High_Country Great_Basin Wasatch Yellowstone Bitterroot Mountain_States Intermountain Sagebrush Silver_State Comstock Four_Corners Treasure_State Gem_State Powder_River'),
};

/** Organization forms after a descriptor. */
export const PROMOTION_FORMS: readonly Weighted<string>[] = [
  { value: 'Championship Wrestling', weight: 3 },
  { value: 'Wrestling Alliance', weight: 2 },
  { value: 'Wrestling Association', weight: 2 },
  { value: 'Wrestling Club', weight: 2 },
  { value: 'Athletic Club', weight: 2 },
  { value: 'Sports Club', weight: 1.5 },
  { value: 'Sporting Club', weight: 1 },
  { value: 'Athletic Association', weight: 1 },
  { value: 'Wrestling Enterprises', weight: 1.5 },
  { value: 'Sports Enterprises', weight: 1 },
  { value: 'Sports Attractions', weight: 1 },
  { value: 'Boxing & Wrestling Club', weight: 1 },
  { value: 'Mat Club', weight: 0.5 },
];

/** Forms after a promoter's surname ("Calloway Promotions"). */
export const PROMOTER_FORMS: readonly string[] = ['Promotions', 'Sports Enterprises', 'Athletic Enterprises', 'Wrestling Enterprises', 'Sports Attractions', 'Athletic Club'];

/** Era-flavoured corporate prefixes ("Consolidated Wrestling Enterprises"). */
export const CORPORATE_PREFIXES: readonly string[] = ['Associated', 'Allied', 'Consolidated', 'Amalgamated', 'Federated', 'Independent', 'Affiliated'];

/** A generated promotion. */
export interface PromotionName {
  readonly name: string;
  /** Initials for TV graphics and newspaper shorthand; never a real promotion's. */
  readonly abbreviation: string;
  readonly form: 'regional' | 'promoter' | 'corporate';
}

const MAX_ATTEMPTS = 64;

/** Generate a fictional promotion name for a region. */
export function generatePromotionName(rng: RngSource, ctx: NamingContext): PromotionName {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const r = rng.nextFloat();
    let name: string;
    let form: PromotionName['form'];
    if (r < 0.72) {
      form = 'regional';
      name = `${pick(rng, REGION_DESCRIPTORS[ctx.region])} ${pickWeighted(rng, PROMOTION_FORMS)}`;
    } else if (r < 0.92) {
      form = 'promoter';
      const a = generatePersonName(rng, ctx).last;
      if (isRealPromoterSurname(a)) continue;
      if (rng.nextFloat() < 0.25) {
        const b = generatePersonName(rng, ctx).last;
        if (isRealPromoterSurname(b) || b === a) continue;
        name = `${a} & ${b} ${pick(rng, PROMOTER_FORMS)}`;
      } else {
        name = `${a} ${pick(rng, PROMOTER_FORMS)}`;
      }
    } else {
      form = 'corporate';
      name = `${pick(rng, CORPORATE_PREFIXES)} ${pickWeighted(rng, PROMOTION_FORMS)}`;
    }
    const abbreviation = initials(name);
    if (formProblems(name).length || isBlockedPromotionName(name, abbreviation)) continue;
    return { name, abbreviation, form };
  }
  throw new Error('generatePromotionName: could not draw an acceptable name');
}

/** `generatePromotionName`, redrawn until the name is not in `taken`. */
export function generateUniquePromotionName(rng: RngSource, ctx: NamingContext, taken: ReadonlySet<string>): PromotionName {
  return drawUnique(rng, taken, (r) => generatePromotionName(r, ctx), (p) => p.name);
}

/** Words for a territory's touring route. */
export const TERRITORY_WORDS: readonly Weighted<string>[] = [
  { value: 'circuit', weight: 3 },
  { value: 'loop', weight: 3 },
  { value: 'territory', weight: 2 },
  { value: 'run', weight: 1.5 },
  { value: 'swing', weight: 1 },
  { value: 'wheel', weight: 0.5 },
];

/** A generated territory (an invented region, not an organization). */
export interface TerritoryName {
  /** Title case for headings: "Tidewater Circuit". */
  readonly name: string;
  /** As used in a sentence: "the Tidewater circuit". */
  readonly inProse: string;
}

/** Generate an invented territory name for a region: "the Panhandle loop". */
export function generateTerritoryName(rng: RngSource, ctx: NamingContext): TerritoryName {
  const descriptor = pick(rng, REGION_DESCRIPTORS[ctx.region]);
  const word = pickWeighted(rng, TERRITORY_WORDS);
  return { name: `${descriptor} ${word.charAt(0).toUpperCase()}${word.slice(1)}`, inProse: `the ${descriptor} ${word}` };
}

/** `generateTerritoryName`, redrawn until the name is not in `taken`. */
export function generateUniqueTerritoryName(rng: RngSource, ctx: NamingContext, taken: ReadonlySet<string>): TerritoryName {
  return drawUnique(rng, taken, (r) => generateTerritoryName(r, ctx), (t) => t.name);
}
