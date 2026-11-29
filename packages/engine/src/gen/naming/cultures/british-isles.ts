import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Pools are written as `tiered('common | regular | rare')`; see random.ts.
 * Names are for people born roughly 1895–1935, i.e. adults in the 1950s.
 * Deliberately absent: surnames too tied to one famous wrestling figure or
 * family (e.g. McMahon), so no ordinary draw evokes them.
 */

export const ANGLO: CultureData = {
  id: 'anglo',
  label: 'Anglo-American',
  description: 'English, Welsh and old-stock Scots-Irish American names; the largest pool everywhere, dominant in the South and West.',
  americanizedFirstChance: 0,
  male: tiered(`
    James John Robert William Charles George Joseph Richard Edward Thomas Frank Harold Paul Raymond Walter Jack Henry
    Kenneth Donald Arthur Albert Clarence Fred Harry Howard Earl Ralph Roy Carl Eugene Lawrence Herbert Ernest
    Bill Bob Jim Joe Tom Ed Gene Ray Al
  |
    Leonard Francis Norman Russell Melvin Lloyd Floyd Leroy Alfred Samuel Wayne Gordon Glenn Dale Vernon Marvin
    Clifford Chester Lester Wilbur Lewis Willard Elmer Hubert Milton Marion Cecil Calvin Everett Wesley Virgil Homer
    Claude Oscar Leon Jesse Benjamin Daniel David Andrew Edwin Philip Allen Warren Gerald Jerry Billy Bobby Jimmy
    Johnny Tommy Eddie Charlie Sam Hank Hal Chuck Bud Buddy Ted Pete Mike Don Ken Dave Dan Larry Stanley Louis Curtis
    Clyde Harvey Luther Otis Roscoe Wallace Willis
  |
    Amos Asa Abner Alvin Archie Arlie Barney Bert Burl Boyd Buck Burt Byron Cal Carroll Chet Clay Clem Cleo Clint
    Dewey Doyle Delbert Elbert Ellis Elwood Emmett Ezra Forrest Garland Grady Harlan Hiram Hollis Horace Hoyt Ira
    Jasper Jed Lamar Lemuel Lonnie Loren Lyle Mack Merle Monroe Murray Newt Noble Ollie Orval Percy Rex Rufus Sherman
    Silas Truman Vance Vern Waldo Ward Wendell Wiley Woodrow Woody Zeb Dwight Irvin Lowell Maynard Merrill Orville
    Talmadge Thurston Wilmer Alton Bascom Carlton Coy Ferrell Hobart Lindsey Odell Ray_Lee Royce Sidney
  `),
  female: tiered(`
    Mary Dorothy Helen Margaret Ruth Betty Virginia Frances Elizabeth Evelyn Alice Jean Lois Doris Shirley Martha
  |
    Marjorie Louise Edna Florence Gladys Thelma Hazel Lillian Ethel Irene Barbara Joan Patricia Nancy Peggy Ruby
    Pauline Wilma Bernice Vivian Eleanor Lucille Geraldine Norma Phyllis June Beatrice Opal Pearl Esther Viola Edith
    Grace Clara
  |
    Faye Bonnie Wanda Maxine Imogene Inez Velma Verna Annie Bessie Nellie Myrtle Mildred Lula Ola Bertha Iris Mabel
    Minnie Nadine Rosalie Sybil Willa Lorene Mavis Hattie Billie Juanita Elsie Leona
  `),
  surnames: tiered(`
    Smith Johnson Williams Jones Brown Davis Miller Wilson Moore Taylor Thomas White Harris Martin Thompson Allen Clark
    Lewis Robinson Walker Young Hall King Wright Hill Scott Green Adams Baker Carter Mitchell Roberts Turner Phillips
    Parker Evans Edwards Collins Morris Cook Morgan Bell Cooper Ward Cox Richardson Wood Watson Brooks Bennett Gray
    Hughes Price Sanders Long Foster Powell Jenkins Perry Butler Barnes Fisher Coleman Simmons Patterson Reynolds
  |
    Hamilton West Cole Hayes Bryant Gibson Ellis Stevens Tucker Porter Hunter Hicks Crawford Henry Mason Warren Dixon
    Shaw Holmes Rice Hunt Black Daniels Palmer Mills Knight Stone Hawkins Dunn Perkins Hudson Spencer Gardner Stephens
    Payne Pierce Berry Matthews Arnold Willis Watkins Carroll Harper Fox Armstrong Carpenter Weaver Greene Lawrence
    Elliott Sims Austin Peters Franklin Lawson Fields Carr Wheeler Chapman Oliver Montgomery Richards Williamson
    Johnston Banks Bishop McCoy Howell Morrison Harrison Gilbert Webb Burton Hopkins Dean Lane Riley Bradley Andrews
    Fowler Barker Chandler Caldwell Dawson Fletcher Garrett Hammond Holt Horton Ingram Lambert Lowe Marsh Nash Norris
    Osborne Randall Sutton Vaughn Wade Walton Whitfield Brewer Burke Cobb Day Douglas Duncan Fuller Glover Goodwin
    Hale Holland Hubbard Hurst Jennings Keller Kirby Lamb Logan Mann Marshall May Newton Owen Pearson Potter Reeves
  |
    Ashworth Barlow Blackwell Bramlett Carver Colby Crane Dalton Dudley Easton Emery Farley Fenton Hadley
    Harlan Hatfield Hollis Hooper Langley Lyle Maddox Mercer Merritt Oakes Pace Parrish Pike Pruitt Quarles Radford
    Ramsey Sawyer Sexton Shelby Slade Stanton Stroud Talbot Thorne Tolliver Tipton Upton Wilder Yates Pruett Puckett
    Blevins Akers Ashby Bledsoe Boggs Cagle Childers Combs Crump Darnell Dillard Eller Gentry Goins Haney Hensley
    Hickman Honeycutt Huckabee Jernigan Lassiter Ledbetter Overton Pettigrew Poteet Rakestraw Satterfield Tackett
    Vickers Whitley Woodard Yancey Atwood Bagwell Beasley Bostick Brantley Cantrell Chisum Crowder Dabney Dowdy Estes
    Fairchild Gaddis Gilliland Grubbs Hargis Hollingsworth Huddleston Kimbrough Kitchens Lackey Langston Lovelace
    Lunsford Mabry Mayberry Moseley Napier Partridge Pendergrass Ragsdale Rutledge Shackelford Spurlock Stallings
    Swafford Thrasher Truitt Vinson Wakefield Whitlock Wofford Abernathy Alderman Ballard Barfield Bingham Bowden
    Braddock Bunch Burkett Cates Clement Crocker Denton Dewitt Doss Dunaway Eubanks Faulkner Gaskill Godwin Haddock
    Hammonds Hinson Inman Kendall Kilgore Lindley Mattox Maynard Nance Ogle Parham Peck Pittman Rowland Sizemore
    Spivey Stokes Tatum Teague Treadway Varner Waddell Whitaker Wyatt
  `),
};

export const IRISH: CultureData = {
  id: 'irish',
  label: 'Irish-American',
  description: 'Irish Catholic families of the big Northeastern and Great Lakes cities, strong in police, unions and the fight game.',
  americanizedFirstChance: 0,
  male: tiered(`
    John James Patrick Michael Thomas Joseph William Francis Edward Daniel Jack Jim Joe Tom Pat Mike Bill Frank Eddie
    Danny Jimmy Johnny Tommy
  |
    Charles Robert George Walter Martin Peter Hugh Dennis Timothy Owen Gerald Leo Raymond Vincent Lawrence Bernard
    Eugene Neil Matthew Terence Terry Kevin Brian Desmond Edmund Cornelius Jerome Gerard Larry Jerry Marty Tim Denny
    Neal Mickey Barney Ray Paul Andrew Kenneth Phil
  |
    Aloysius Ambrose Bart Brendan Emmet Fergus Ignatius Malachy Mortimer Myles Seamus Redmond Rory Connie Dinny
    Augustine Clement Cyril Declan Dominic Felix Finbar Jarlath Kieran Lorcan Ned Oliver Phelim Sylvester Ulick
  `),
  female: tiered(`
    Mary Margaret Catherine Kathleen Anne Bridget Eileen Maureen Nora Helen Rose
  |
    Agnes Ellen Julia Theresa Frances Joan Patricia Peggy Kitty Nellie Sheila Rita Dorothy Alice Elizabeth Jane Marie
    Claire Monica Veronica
  |
    Bernadette Colleen Delia Honora Loretta Geraldine Brigid Deirdre Ita Mona Noreen Rosaleen Siobhan Una Winifred
  `),
  surnames: tiered(`
    Murphy Kelly Sullivan O'Brien Ryan Walsh O'Connor McCarthy Doyle O'Neill Kennedy Lynch Murray Quinn Byrne Brennan
    Burke Collins Connolly Daly Doherty Donnelly Dolan Donovan Dunne Duffy Fitzgerald Flanagan Flynn Foley Gallagher
    Hayes Kane Keane Mahoney Malone Moran Nolan O'Donnell O'Hara O'Malley Reilly Shea Sweeney Brady Callahan Casey
  |
    Egan Fahey Farrell Fitzpatrick Garrity Healy Hennessy Hogan Keegan Kearney Kelleher Kenny Keogh Kirwan Lennon
    Maloney McCann McCormack McDermott McDonough McGrath McGuire McHugh McKenna McLaughlin McNamara Meehan Moriarty
    Mullins Mulvaney O'Keefe O'Leary O'Rourke O'Shea Phelan Power Quigley Regan Riordan Rooney Shanahan Sheehan
    Sheridan Tierney Tobin Toomey Tully Whelan Boyle Cassidy Coughlin Cronin Crowley Cullen Curran Delaney Devlin
    Dillon Dowd Driscoll Duggan Galvin Geraghty Hanlon Harrington Hickey Higgins Horan Hurley Keating Kehoe Lacey
    Lyons Madden Magee McBride McCabe McCaffrey McCall McCloskey McConnell McDonnell McElroy McFadden McGee McGinnis
    McGovern McManus McNally McNulty Monahan Mooney Mullen Noonan O'Grady O'Toole Rafferty Reardon Roche Rourke
    Scanlon Shaughnessy Tracy Corcoran Cosgrove Coyle Coyne Daugherty Devine Dooley Doran Dowling Dwyer Fallon Feeney
    Finnegan Gaffney Gannon Hannigan Kavanagh Flaherty Garvey Grogan Molloy Malloy
  |
    Kilbride Lally Lavin Lenihan Mangan Markey McAllister McCue McKeon Minogue Muldoon Mulcahy Mullaney Murtagh Nagle
    Naughton O'Callaghan O'Day O'Dea O'Hare O'Mara Purcell Redmond Twomey Considine Cusack Hagan Hanrahan Heffernan
    Kiernan Kinsella Lanigan Loughlin Lowry Mahon Nevin O'Dwyer O'Halloran Treacy Concannon Creedon Deegan Finn
    Gormley Brannigan Cahill Carney Clancy Conway Cregan Culhane Dempsey Donahue Dunleavy Fennelly Gilhooly Hartnett
    Hession Keough Lonergan Mulrooney O'Gorman Prendergast Quilty Sheehy Spillane Tuohy
  `),
};

export const SCOTTISH: CultureData = {
  id: 'scottish',
  label: 'Scottish-American',
  description: 'Scottish surnames and favourite Scottish first names; spread thin across the country, strongest in the South and West.',
  americanizedFirstChance: 0,
  male: tiered(`
    James John William Robert David Alexander Andrew George Thomas Donald Douglas
  |
    Malcolm Duncan Angus Hugh Kenneth Alan Neil Gordon Graham Stuart Ross Bruce Archibald Archie Colin Craig Ronald
    Walter Alec Allan Bill Jim Bob Jack Tom Charlie Dave Sandy Wallace
  |
    Alistair Dougal Ewan Fergus Gavin Hamish Lachlan Murdo Roderick Ian Ninian Norman Torquil Gilbert Farquhar Hector
  `),
  female: tiered(`
    Mary Margaret Jean Elizabeth Helen Agnes Janet
  |
    Isabel Christina Catherine Marion Annie Jessie Flora Elspeth Euphemia Grace Alison Ann Effie Moira Morag
  |
    Ailsa Fiona Kirsty Mairi Rhona Sheena
  `),
  surnames: tiered(`
    MacDonald Campbell Stewart Robertson Thomson Murray MacLeod Fraser Ross Cameron Grant Graham Hamilton Henderson
    Johnston Kerr Mackenzie MacKay MacLean Reid Scott Wallace Ferguson Buchanan Douglas Duncan Gordon
  |
    MacGregor MacIntyre MacKinnon MacPherson McAllister McArthur McBain McCallum McDougall McEwan McFarlane McGill
    McIntosh McKinley McLaren McMillan McNab McNeil McPhee McRae Munro Forbes Hay Hunter Innes Kincaid Lindsay
    Moffat Morrison Muir Ogilvie Paterson Rankin Ritchie Sinclair Sutherland Watt Weir Wylie Baird Barclay Blair Boyd
    Brodie Bruce Cairns Calder Carmichael Chisholm Cochrane Crawford Cummings Drummond Dunbar Erskine Galbraith
    Gilchrist Guthrie Inglis Irvine Keith Kirkpatrick Laird Leslie Lockhart Lennox Maxwell Melville Menzies Pollock
    Ramsay Rennie Robb Shaw Strachan Tait Gunn Macaulay Laing Dewar Lamont Lauder
  |
    Dalgleish Haig Mowat Napier Ogilvy Urquhart Wishart Mathieson Fyfe Loudon Leckie Moncrieff Abercrombie Affleck
    Balfour Blackwood Cockburn Colquhoun Crichton Dunlop Elphinstone Fairbairn Fleming Forsyth Gillespie Haldane
    Kilpatrick Lumsden MacAlister MacBride MacFie MacQuarrie Marjoribanks Nairn Pitcairn Rutherford Sempill Tennant
    Torrance Veitch
  `),
};
