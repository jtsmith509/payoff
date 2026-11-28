import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Deliberately absent: Rockne, Nordstrom; Muchnick, Pfefer, Lansky, Koufax,
 * Berle and similar surnames too tied to one famous person.
 */

export const SCANDINAVIAN: CultureData = {
  id: 'scandinavian',
  label: 'Scandinavian-American',
  description: 'Swedish, Norwegian and Danish families of Minnesota, Wisconsin, the Dakotas, the Pacific Northwest and Utah.',
  americanizedFirstChance: 0.25,
  male: tiered(`
    Carl Oscar Arthur Clarence Elmer Harold Walter Ernest Albert Martin Herman Gust Axel Nels John Charles Henry George
  |
    Gus Nils Lars Sven Olaf Ole Erik Eric Thor Gunnar Einar Sigurd Leif Arne Anders Hans Halvor Magnus Alf Arvid Emil
    Gustav Hjalmar Ivar Johan Knut Per Ragnar Rolf Selmer Palmer Melvin Orville Vernon Alvin Floyd Lloyd Russell Dale
    Wayne Norman Kenneth Andy Pete Ed Art Hank Chet
  |
    Bjorn Haakon Ingvald Torvald Birger Conrad Erling Lennart Osvald Reidar Sten Sverre Tor Torsten Viggo Waldemar
    Roald Anton Bernt Eskil Gudmund Helge Jens Kristian Mogens Nikolai Peder Ture
  `),
  female: tiered(`
    Anna Mary Esther Ruth Helen Alice Hilda Clara Elsie
  |
    Agnes Astrid Borghild Dagny Ellen Elna Ingrid Inga Karin Marit Olga Sigrid Signe Thelma Violet Myrtle
  |
    Gudrun Hjordis Ingeborg Kirsten Ragnhild Solveig Torborg
  `),
  surnames: tiered(`
    Johnson Anderson Nelson Peterson Olson Larson Hanson Carlson Swanson Erickson Jensen Christensen Hansen Pedersen
    Nielsen Andersen Larsen Rasmussen Sorensen Lindquist Lindstrom Gustafson Halvorson
  |
    Jorgensen Madsen Kristiansen Mortensen Lindberg Lindgren Bergstrom Bergquist Sandberg Sundberg Sundquist Engstrom
    Holmberg Holmquist Lundquist Lundgren Lund Nordquist Nyberg Nygaard Pearson Isaacson Haugen Iverson Knutson
    Thorson Solberg Strand Dahl Dahlberg Ekstrom Fredrickson Gunderson Hovland Jacobson Lien Moe Myhre Ness Nygren
    Sather Torgerson Berg Brekke Dahlgren Edstrom Hedlund Hoff Moen Nordby Ostby Stenberg Tollefson Skoglund Sjoberg
    Lofgren Forsberg Engberg Blomquist Ahlstrom Hedberg Malmberg Nyquist
  |
    Kvale Opsahl Quist Skaar Vik Westby Ahlgren Aasen Bakke Fjeld Grimsrud Haugland Kjos Loken Olstad Rognstad Ulland
    Vold Wick Rosengren Wennberg Arneson Bjork Dokken Eide Flaten Gilbertson Haugo Hegg Kittleson Lunde Mikkelsen
    Nordahl Ostlund Rustad Sletten Thorstad Vang
  `),
};

export const JEWISH_AMERICAN: CultureData = {
  id: 'jewishAmerican',
  label: 'Jewish-American',
  description: 'Mostly Eastern European Jewish families of New York, Philadelphia, Chicago, Boston, Baltimore, Los Angeles and Miami; first names already largely American.',
  americanizedFirstChance: 0.1,
  male: tiered(`
    Morris Abraham Abe Irving Sam Samuel Max Harry Louis Jacob Ben Benjamin Sol Nathan Milton Sidney Murray Bernard
    Stanley Leonard Herman Jack Joe Lou Al
  |
    Isadore Izzy Jake Solomon Saul Hyman Nat Meyer Milt Sid Seymour Sy Bernie Lenny Arnold Marvin Melvin Mel Sheldon
    Norman Herbert Herb Julius Jules Moe Moses Manny Emanuel Isaac Ike Reuben Rubin Aaron Joel Jerome Jerry Martin
    Marty Philip Phil David Daniel Eli Gerald Howard Harold Hal Barney Benny Eddie Lester Mickey Mitchell Morty Oscar
    Simon Victor Leo Lew Irwin Alvin Allen Edwin Nathaniel Paul Sanford Sherman Theodore
  |
    Hershel Mendel Mortimer Yale Zelig Wolf Chaim Ephraim Feivel Gershon Hirsch Lazar Mordecai Myron Shmuel Velvel
  `),
  female: tiered(`
    Rose Sylvia Ruth Anna Esther Sarah Frances Sadie Ida Fannie Pearl
  |
    Bella Beatrice Bertha Celia Dora Evelyn Florence Gertrude Gladys Goldie Hannah Lillian Miriam Molly Rebecca Rae
    Shirley Sophie Tillie Yetta Blanche Minnie
  |
    Bluma Chana Dvora Faigel Malka Rivka Shayna Zelda
  `),
  surnames: tiered(`
    Cohen Levy Levine Goldberg Goldstein Goldman Friedman Rosen Rosenthal Schwartz Katz Kaplan Shapiro Weiss Klein
    Stein Rubin Horowitz Feldman Silverman Lieberman Abrams Adler Berman Epstein Gold Gross Kahn Kramer Miller Segal
  |
    Applebaum Baum Blum Brodsky Diamond Eisenberg Fein Fineman Fleischman Frankel Gelman Goldfarb Gottlieb Grossman
    Halpern Hirsch Hoffman Jacobs Kantor Kessler Koppel Kurtz Landau Lerner Lipman Lowenstein Margolis Markowitz
    Mendelsohn Meyerson Moskowitz Nadler Novick Perlman Pollack Rabinowitz Resnick Rothman Sachs Salzman Sandler
    Schechter Schulman Shulman Silver Singer Sobel Solomon Spector Sternberg Stern Teitelbaum Wasserman Weinberg
    Weinstein Weisberg Wexler Zimmerman Zuckerman Ackerman Bloom Brenner Chernoff Dubinsky Edelman Feinberg Fishman
  |
    Garfinkel Glick Hecht Hirschfeld Isaacs Jaffe Kaufman Kirsch Lefkowitz Levitt Malamud Mandel Mintz Orlofsky
    Pearlstein Rosenblatt Rubenstein Seidman Slotnick Tannenbaum Wolfson Yablon Zelinsky Abelson Birnbaum Cantor
    Dreyfus Eisner Feuerstein Gutman Kornfeld Lipsky Mandelbaum Plotkin Reznik Schoenberg Shindler Turetsky Waxman
    Zaslow Aronson Bernstein Blumenthal Dworkin Ehrenreich Fogel Ginsburg Greenblatt Hertzberg Itzkowitz Kagan
    Leibowitz Lubin Mandelstam Nussbaum Ostrow Pinsky Rapoport Rosenbaum Schapiro Sklar Tepper Ullman Wachtel Zeitlin
  `),
};
