import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Deliberately absent: surnames of famous wrestling figures (Sammartino,
 * Rocca, Carnera, Poffo, Londos, Vachon, Rougeau, Carpentier, Gagne), of
 * organized-crime families (Capone, Gambino, Genovese, Lucchese, Profaci,
 * Bonanno...), and of a few names too famous to read as ordinary (DiMaggio,
 * Sinatra). The Italian first name Benito is left out for its 1940s baggage.
 */

export const ITALIAN: CultureData = {
  id: 'italian',
  label: 'Italian-American',
  description: 'Northeastern and Great Lakes cities, New Orleans, Tampa and California; heritage and Americanized first names side by side.',
  americanizedFirstChance: 0.25,
  male: tiered(`
    Joseph Anthony Frank John Salvatore Dominic Vincent Michael Louis Carmine Angelo Peter Nicholas James Joe Tony Sal
    Sam Vince Mike Lou Nick Pete Jimmy Johnny Frankie
  |
    Charles Carmen Rocco Pasquale Giuseppe Giovanni Antonio Francesco Luigi Mario Bruno Aldo Alfredo Armando Arturo
    Carlo Cesare Dante Domenico Enrico Enzo Ernesto Filippo Gaetano Gennaro Gino Guido Leonardo Lorenzo Marco Nunzio
    Orlando Paolo Pietro Raffaele Renato Riccardo Roberto Romeo Sergio Silvio Umberto Vito Vittorio Al Augie Benny
    Danny Eddie Freddie Gus Jerry Larry Lenny Ralph Ray Richie Rudy Patsy Ernie Phil Leo Mickey Paul Tommy Charlie
  |
    Ettore Fausto Italo Primo Renzo Ugo Sebastian Philip Americo Attilio Biagio Calogero Ciro Donato Emilio Fiore
    Giacomo Ignazio Liborio Lucio Matteo Natale Oreste Rinaldo Santo Saverio Tullio Vincenzo Amedeo Cosimo Egidio
    Fortunato Gerardo Modesto Ottavio Rosario Teodoro
  `),
  female: tiered(`
    Mary Rose Josephine Anna Frances Theresa Angela Carmela Lucy
  |
    Antoinette Concetta Filomena Grace Jennie Maria Philomena Rosalie Santina Sophia Margaret Helen Elena Teresa Ida
    Lena Nancy Viola
  |
    Annunziata Assunta Carmelina Domenica Gaetana Giuseppina Immacolata Nunzia Rosaria Serafina Vincenza
  `),
  surnames: tiered(`
    Russo Romano Esposito Ricci Marino Greco Bruno Gallo Conti DeLuca Mancini Costa Giordano Rizzo Lombardi Moretti
    Barbieri Fontana Santoro Rinaldi Ferrara Martini Longo Gentile Martinelli Vitale Lombardo Serra Marchetti Parisi
  |
    Mariani Galli Leone Coppola D'Angelo Villa Conte Ferraro Ferri Fabbri Bianco Marini Grasso Valentini Messina Sala
    DeSantis D'Amico Monti Pellegrini Palumbo Farina Rossi Colombo Bianchi Benedetti Amato Abate Agostino Aiello Amoroso
    Bellini Benedetto Bertolini Borelli Brancato Calabrese Campagna Cannizzaro Cardinale Carbone Catania Cavallo
    Cerrone Colletti Corsi D'Agostino D'Alessandro DeMarco DiNapoli DiStefano Fabiano Falcone Fazio Ferrante Fiore
    Gagliardi Grillo Iacono LaRosa Licata Maggio Mancuso Manzo Marchese Mazza Mazzola Milano Morelli Napoli Natale
    Nardone Orlando Pagano Palermo Pasquale Perrone Petrillo Piazza Pizzo Puccio Randazzo Ruggiero Sabatino Salerno
    Santangelo Scalise Scarpa Schiavone Sciortino Sorrentino Spina Tedesco Tomasello Trapani Valenti Vecchio Zito
  |
    Tortorici Zuccaro Martino Bertucci Cassano Ciampa Colucci DeFelice Iannone LoBianco LoCascio Lupo Nicastro Pace
    Pisano Romeo Zambelli Quattrone Impellizzeri Albanese Basile Battaglia Caputo Carollo Cusumano DeRosa
    DiGiorgio Ferrigno Giacalone Giambalvo LaPorta Liuzzo Marchione Mastroianni Nuccio Pirrone Russomanno
    Scaturro Spataro Taormina Vaccaro Ventimiglia
  `),
};

export const GREEK: CultureData = {
  id: 'greek',
  label: 'Greek-American',
  description: 'Chicago, Lowell, the New York area, Tarpon Springs, Salt Lake and the mining West; restaurants, candy stores and the wrestling crowd.',
  americanizedFirstChance: 0.3,
  male: tiered(`
    John George Nicholas Peter Gus James Chris Steve Tom Andrew Constantine Nick Pete Mike Jim
  |
    Demetrios Dimitri Georgios Ioannis Konstantinos Nikolaos Panagiotis Vasilios Christos Athanasios Spyros Evangelos
    Angelo Anastasios Theodore Harry Charalambos Stavros Stelios Michael Paul Alex Alexander Leonidas Basil Costas
    Manolis Ted Sam Louie Dino Elias Gregory Lambros Markos Petros Sotirios Apostolos Kyriakos Panos Tasos
  |
    Pericles Socrates Aristotle Achilles Fotis Takis Thanos Vangelis Yannis Xenophon Zacharias Argyris Diamantis
    Efstathios Prokopios Savvas Telemachus Haralambos Miltiades Nestor Themistocles
  `),
  female: tiered(`
    Mary Helen Anna Georgia Katherine Sophia
  |
    Athena Calliope Despina Eleni Evangeline Irene Maria Stella Penelope Angeliki Kiki Olympia
  |
    Antigone Chrysoula Eftychia Panagiota Vasiliki Zoe
  `),
  surnames: tiered(`
    Papadopoulos Pappas Georgiou Dimitriou Ioannou Konstantinou Christopoulos Andreou Athanasiou Vlahos Economou
  |
    Galanis Gianakos Kalogeropoulos Karalis Katsaros Kokinos Kotsis Lambros Liakos Makris Manos Mavros Nikitas Panagos
    Papageorge Papadakis Pappadakis Petrakis Poulos Raptis Sarris Spanos Stavropoulos Theodorou Tsakiris Vasilakis
    Xenakis Zervas Zografos Angelos Apostolou Bakas Chronis Demos Diamantis Doukas Drakos Floros Frangos Gatsos Gekas
    Kanellos Kappas Kontos Koutsoukos Lekkas Logothetis Mallios Marinos Mavrakis Moustakas Nikas Pantelis
  |
    Sakellariou Samaras Sotiropoulos Tsoukalas Zouras Agnos Alexakis Anagnos Boukas Christakis Contos Gianoulis
    Kostopoulos Kyriakos Lambrakis Pappageorge Pavlidis Psaros Rigas Stathakis Tzannetakis Vlachos Yiannakis Zachos
    Antonakos Caras Dimas Foundas Halkias Karagiannis Kouris Lazaris Mitsakos Paleologos Sfikas Stamatakis Varvaris
  `),
};

export const FRENCH: CultureData = {
  id: 'french',
  label: 'French-Canadian and Cajun',
  description: 'French-Canadian mill towns of New England and Michigan, and Cajun and Creole Louisiana.',
  americanizedFirstChance: 0.15,
  male: tiered(`
    Joseph Louis Henry Paul Raymond Roland Leo Rene Armand Albert Ernest Robert Roger Arthur
  |
    Jean Pierre Henri Andre Marcel Lucien Leon Emile Alphonse Adelard Napoleon Hector Eugene Romeo Wilfred Gerard
    Normand Fernand Gaston Adrien Alcide Alexandre Antoine Clovis Edmond Euclide Jacques Jules Laurent Leopold Lionel
    Maurice Michel Noel Omer Philippe Prosper Victor Ray Joe Pete Lou Al Ernie Eddie Willie Johnny Dudley Alton Nolan
  |
    Aime Arsene Donat Elphege Francois Gilles Hippolyte Honore Marc Octave Telesphore Theophile Ulysse Valmore Wilfrid
    Ambrose Ovide Philias Rodrigue Ludger Ozias Achille Anatole Aurele Camille Desire Evariste Onesime
  `),
  female: tiered(`
    Marie Jeanne Rose Alice Yvonne Cecile Lucille Florence Irene
  |
    Antoinette Bernadette Blanche Claire Denise Doris Gertrude Germaine Laura Lorraine Lucienne Madeleine Rita
    Simone Therese Odile
  |
    Aurore Clementine Delphine Eugenie Josette Marguerite Noella Philomene Rosalie Solange
  `),
  surnames: tiered(`
    Gagnon Roy Cote Bouchard Gauthier Morin Lavoie Fortin Ouellette Pelletier Belanger Levesque Bergeron LeBlanc
    Landry Hebert Broussard Thibodeaux Boudreaux Guidry Fontenot
  |
    Paquette Girard Simard Boucher Caron Beaulieu Cloutier Dube Poirier Fournier Lapointe Leclerc Lefebvre Poulin
    Thibault Nadeau Theriault Breaux Arceneaux Babineaux Comeaux Doucet Guillory LaFleur Langlois Melancon Mouton
    Robichaux Richard Savoie Thibodeau Trahan Arsenault Benoit Bisson Blanchette Bourque Champagne Charbonneau
    Chevalier Daigle Desjardins Dion Dufresne Dupuis Gendron Gervais Gosselin Goulet Guerin Labbe Lachance Lacroix
    Lafontaine Lajoie Lambert Laplante Larocque Laurent Lemieux Lessard Marcoux Marchand Mercier Michaud Moreau
    Paradis Perreault Picard Plante Proulx Rioux Rousseau Tremblay Turcotte
  |
    Jolicoeur Patenaude Sauve Vaillancourt Villeneuve Bilodeau Boisvert Brodeur Cormier Couture Demers Deschamps
    Dussault Fecteau Frechette Giroux Hamel Lavallee Leduc Lemay Methot Ouimet Pare Quintal Rancourt Sirois Tessier
    Aucoin Bordelon Chiasson Domingue Duhon Fusilier Gautreaux Judice Leger Naquin Pitre Prejean
    Sonnier Viator St._Germain St._Onge
  `),
};

export const PORTUGUESE: CultureData = {
  id: 'portuguese',
  label: 'Portuguese-American',
  description: 'Azorean and Cape Verdean families of the New England fishing and mill towns, and Azorean dairy and fishing families of California.',
  americanizedFirstChance: 0.35,
  male: tiered(`
    Manuel Joseph Antonio John Frank Jose Francisco
  |
    Joao Alfred Arthur Alvaro Americo Armando Arnaldo Carlos Domingos Eduardo Fernando Gilberto Henrique Jacinto Jaime
    Joaquim Jorge Julio Luis Mario Raul Tony Manny Joe Eddie Al Augustine Lawrence
  |
    Vasco Abilio Adelino Agostinho Albano Amaro Aurelio Belmiro Custodio Ernesto Fausto Horacio Lino Silvino
  `),
  female: tiered(`
    Mary Maria Rose Anna Isabel
  |
    Alice Conceicao Emilia Fatima Filomena Gloria Laura Lucy Natalie Olivia Rosa
  |
    Adelaide Amelia Deolinda Ermelinda Glorinda Idalina Leopoldina
  `),
  surnames: tiered(`
    Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Souza Fernandes Medeiros
  |
    Goncalves Gomes Lopes Marques Alves Almeida Ribeiro Pinto Carvalho Teixeira Moreira Correia Mendes Nunes Soares
    Vieira Monteiro Cardoso Rocha Raposo Furtado Cabral Amaral Andrade Avila Azevedo Bettencourt Botelho Brum Caetano
    Freitas Lima Machado Mello Meneses Pacheco Paiva Pimentel
  |
    Quaresma Resendes Rezendes Sequeira Simas Tavares Valadao Viveiros Arruda Cordeiro Dutra Faria Mattos Pires Serpa
    Frates Silveira Borges Camara Correa Fontes Mota Ponte Sarmento Toste
  `),
};
