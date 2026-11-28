import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Mexican-American: Spanish first names and surnames as written on 1950s
 * records (accents usually dropped). Deliberately absent: Guerrero (a famous
 * wrestling family).
 *
 * Black American: in this era most Black Americans carried surnames shared
 * with the Anglo pool, so the pool is built from those surnames weighted
 * toward the ones most common among Black families, with era-typical first
 * names (many of them shared with white Southerners too). No invented
 * "ethnic" names and no caricature.
 */

export const MEXICAN_AMERICAN: CultureData = {
  id: 'mexicanAmerican',
  label: 'Mexican-American',
  description: 'Texas, New Mexico, Arizona, Colorado and California, with growing communities in Chicago, Kansas City and Detroit.',
  americanizedFirstChance: 0.15,
  male: tiered(`
    Jose Juan Manuel Jesus Antonio Francisco Pedro Ramon Luis Miguel Rafael Carlos Jorge Alfredo Ricardo Roberto Raul
    Ruben Arturo
  |
    Armando Fernando Ernesto Guadalupe Joaquin Enrique Gilberto Ignacio Salvador Santiago Tomas Vicente Alberto Andres
    Angel Agustin Bernardo Cesar Domingo Eduardo Efrain Eliseo Emilio Esteban Felipe Felix Gabriel Gregorio Gustavo
    Hector Hilario Isidro Javier Julian Leonardo Lorenzo Lucio Marcelino Mariano Mario Martin Nicolas Octavio Pablo
    Ramiro Reynaldo Rodolfo Rogelio Samuel Saul Sergio Teodoro Victor Abel Adolfo Alejandro Alfonso Lupe Rudy Ray
  |
    Eusebio Faustino Herminio Jacinto Leandro Macario Narciso Porfirio Refugio Rosendo Timoteo Ubaldo Wenceslao
    Zeferino Anastacio Aurelio Baltazar Candelario Celestino Cipriano Cruz Delfino Elias Epifanio Erasmo Florencio
    Genaro Heriberto Inocencio Jeronimo Rito Benigno Crispin Doroteo Fidel Leopoldo Matias Pascual Severiano
  `),
  female: tiered(`
    Maria Guadalupe Juana Josefina Carmen Rosa Dolores Margarita Elena
  |
    Alicia Angelina Aurora Beatriz Consuelo Esperanza Estela Gloria Isabel Lucia Luz Manuela Mercedes Ofelia Ramona
    Socorro Teresa Virginia Herlinda Lupe Petra
  |
    Amparo Catalina Concepcion Eufemia Feliciana Inez Natividad Refugia Rosario Trinidad Victoria
  `),
  surnames: tiered(`
    Garcia Martinez Rodriguez Hernandez Lopez Gonzalez Perez Sanchez Ramirez Torres Flores Rivera Gomez Diaz Reyes
    Morales Cruz Ortiz Gutierrez Chavez Ramos Ruiz Alvarez Mendoza Castillo Jimenez Moreno Romero Herrera Medina
  |
    Aguilar Vasquez Castro Vargas Guzman Munoz Salazar Juarez Delgado Contreras Luna Dominguez Soto Rios Sandoval
    Estrada Mejia Valdez Fuentes Acosta Espinoza Cabrera Cervantes Molina Navarro Campos Vega Rojas Silva Salinas
    Zamora Ybarra Villarreal Cortez Pena Lara Ochoa Padilla Maldonado Montoya Robles Galvan Orozco Arellano Barrera
    Benavides Cantu Carrillo Cordova Garza Esquivel Figueroa Gallegos Hinojosa Ibarra Leal Longoria Lozano Macias
    Marquez Mata Montez Nieto Olivares Ornelas Pacheco Quintana Quintero Rangel Rocha Saenz Saldana Segura Serna Solis
  |
    Tapia Tijerina Urbina Urias Valencia Valenzuela Velasquez Arredondo Baca Bustamante Cavazos Chapa Davila Elizondo
    Gallardo Guajardo Lucero Madrid Mares Medrano Melendez Montano Ojeda Olivas Paredes Pantoja Rendon Rubio Tafoya
    Trujillo Ulibarri Vigil Ybanez Zuniga Archuleta Apodaca Chacon Duran Gurule Lujan Maestas Sisneros De_la_Garza
    De_la_Rosa De_Leon De_la_Cruz Anaya Escobedo
  `),
};

export const BLACK_AMERICAN: CultureData = {
  id: 'blackAmerican',
  label: 'Black American',
  description: 'The South and Mid-South, and the Great Migration neighbourhoods of the Northern and Western cities.',
  americanizedFirstChance: 0,
  male: tiered(`
    James Willie John Robert Charles William George Henry Joseph Eddie Thomas Louis Leroy Johnnie Jesse Sam Walter
    Arthur Clarence Earl Ernest Lee Otis Joe Roosevelt Fred Frank
  |
    Booker Herbert Albert Harold Richard Lawrence Curtis Calvin Charlie Leon Theodore Raymond Ray Alfred Floyd Isaiah
    Elijah Moses Nathaniel Benjamin Cleveland Odell Alonzo Ulysses Wilbert Willis Sylvester Cornelius Percy Lucius
    Marcus Ellis Eugene Jimmie Elbert Hosea Augustus Thurman Wendell Grover Clifton Coy Freddie Granville Irvin Jasper
    Lemuel Lonnie Luther Mack Matthew Milton Nathan Ollie Oscar Prince Russell Sherman Simon Solomon Tommie Virgil
    Wesley Woodrow
  |
    Hezekiah Mose Dock Ezell Zack Abraham Amos Archie Bennie Buster Carl Clyde Elmer Emanuel Garfield Horace Ivory
    Jake Lafayette Major McKinley Napoleon Obie Otha Quincy Reuben Rudolph Seth Spencer Theo Toby Vernon Arlester
    Cleophus Elzie Fletcher Hollis Jessie Lucious Ned Royal Shelton Thaddeus Tobias Zeke
  `),
  female: tiered(`
    Mary Annie Ruby Hattie Mattie Lillie Bessie Minnie Louise Dorothy Helen Margaret Ella
  |
    Pearl Lula Gladys Thelma Bernice Ernestine Geneva Inez Odessa Ola Sallie Viola Eva Daisy Essie Fannie Nellie Alberta
    Beatrice Carrie Cora Etta Flora Georgia Irene Josephine Katie Lena Lucille Mabel Martha Maggie Nettie Rebecca Sadie
    Virginia Earline Willie_Mae Ella_Mae
  |
    Lula_Mae Mamie Ophelia Rosetta Savannah Tressie Vera Zora Leola Magnolia Arizona Callie Delores Hester Iola
  `),
  surnames: tiered(`
    Johnson Williams Brown Jones Jackson Davis Smith Harris Robinson Thomas Taylor Moore Walker White Washington
    Jefferson Lewis Green Wilson Thompson Allen Young King Wright Scott Hill Mitchell Carter Turner Coleman Jenkins
  |
    Simmons Butler Bryant Gaines Freeman Hawkins Holmes Hunter Bell Ford Grant Banks Dixon Payne Booker Brooks Byrd
    Cannon Crawford Daniels Dawson Douglas Edwards Ellis Fields Fleming Foster Franklin Gibson Glover Graves Griffin
    Hall Hampton Hardy Harper Hayes Henderson Holloway Howard Ingram Jordan Lawson Little Lyons Mack Mann Marshall
    Mason Mathis McCoy McDaniel McGee Merritt Moss Nelson Norris Parker Patterson Perkins Perry Powell Price Reed
    Reese Richardson Rivers Roberts Ross Russell Sanders Sims Spencer Stewart Stokes Terrell Tillman Townsend Tucker
    Vaughn Wade Ware Warren Watkins Watson Webb Wells Wheeler Whitaker Wiggins Wilkins Williamson Woods
  |
    Woodson Wynn Bolden Battle Blackmon Boykin Branch Burrell Chambers Childs Dukes Dorsey Epps Gaither Gatewood
    Goodwin Gordon Hairston Haynes Hollins Horton Jeter Kimble Lattimore Livingston Manning Mayfield Mims Mobley Nash
    Pinkney Pittman Primus Redding Rhodes Sampson Scruggs Seals Shaw Singleton Tate Toliver Upshaw Whitfield Withers
    Womack Yarbrough Gaskins Beasley Bynum Cheatham Exum Faison Funderburk Gilliam Grimes Hargrove Hightower Leggett
    Lockett McNair Peoples Pruitt Ragland Swann Sturdivant Tolbert Wingate Pettiford Wimberly Bivens Cofield Dunlap
    Easley Gadson Jiles Lucas McCray Oglesby Pegues Rountree Spikes Tisdale Wardlaw
  `),
};
