import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Spellings are the Americanized ones common on 1950s paperwork (no
 * diacritics; South Slavic -ić usually written -ich). Deliberately absent:
 * surnames tied to famous wrestling families or figures (Dusek, Lisowski,
 * Nagurski, Vachon-style cases), and to notorious historical figures.
 */

export const GERMAN: CultureData = {
  id: 'german',
  label: 'German-American',
  description: 'The largest immigrant stock of the Midwest and Plains, plus Texas Hill Country and Pennsylvania; first names mostly Americanized by the 1950s.',
  americanizedFirstChance: 0.3,
  male: tiered(`
    William John George Charles Frank Henry Fred Carl Otto Herman Walter Albert Louis Edward Paul Robert Joseph Ernest
    Arthur Harold Richard Emil August Gus
  |
    Karl Fritz Hans Kurt Rudolph Rudy Gustave Wilhelm Ernst Werner Heinz Konrad Conrad Gerhard Hermann Ludwig Leopold
    Max Oscar Reinhold Theodore Ted Elmer Alvin Arnold Bernard Clarence Edwin Eugene Herbert Herb Julius Martin Willy
    Augie Ernie Walt Lou Hank Al Ed Joe Ray Bill Norbert Roland Hugo Erich Ewald
  |
    Ferdinand Gottfried Lorenz Manfred Oswald Lothar Ulrich Siegfried Helmut Wolfgang Gunther Klaus Dietrich Eberhard
    Engelbert Fridolin Gottlieb Hartwig Ignaz Kaspar Konstantin Matthias Rupert Sebastian Valentin Wendelin
  `),
  female: tiered(`
    Anna Mary Margaret Elizabeth Martha Emma Bertha Frieda Louise Helen Dorothy
  |
    Clara Elsie Gertrude Hilda Ida Irma Katherine Lena Marie Minnie Olga Rose Wilma Erna Hedwig Alma Augusta
  |
    Adelheid Brunhilde Edeltraud Gisela Gretchen Hannelore Ilse Liesl Magda Rosalie Ursula Waltraud
  `),
  surnames: tiered(`
    Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffman Koch Bauer Richter Klein Wolf Schroeder Neumann
    Schwartz Zimmerman Braun Kruger Hartman Lange Werner Krause Lehman Schmitt Schultz Kaiser Fuchs Lang Weiss Hahn
    Vogel Keller Berger Roth Beck Baumann Schuster Kraus Kramer Stein Mueller Brandt Haas Huber Mayer Gruber Bruner
  |
    Moeller Jung Friedrich Winkler Lorenz Franke Albrecht Ludwig Bohm Winter Schumacher Vogt Jaeger Sommer Gross
    Seidel Heinrich Schreiber Graf Schulte Dietrich Ziegler Kuhn Pohl Engel Horn Bergman Voigt Sauer Wolff Pfeiffer
    Ernst Steiner Moser Hofer Baer Eckert Ebert Eberhardt Feldman Fiedler Fleischer Frey Gebhardt Geiger Gerber
    Glaser Goetz Hauser Heller Herrmann Holtz Imhoff Jacobi Kessler Kirchner Kluge Knapp Koenig Kohler Kunkel Kurtz
    Lindemann Lutz Mader Mertz Metzger Nagel Oberle Reinhardt Reiter Ritter Rausch Schaefer Scheffler Schick Schiller
    Schlosser Schott Schuler Schwab Seiler Spengler Stahl Steinbach Stoltz Strauss Trautman Ulrich Unger Vogler Wendt
    Wenzel Wirth Zeller Zimmer Steinmetz Diehl Dressler Faber Gartner Hagen Hummel Kaufmann Kemper Kiefer Lantz Mohr
  |
    Ochs Pfaff Rieger Schenk Schramm Sieber Spiegel Thiel Vetter Volk Walther Wiegand Wolter Zahn Dorn Eisele Frick
    Grimm Messner Rohr Schaller Schilling Ehrlich Hauck Kunz Reuter Ruppert Seitz Stumpf Stutz Weil Ackerman Amsel
    Bachman Bierman Bollinger Brenneman Dettmer Eichelberger Fahrenholz Gaertner Gutknecht Heberling
    Hochstetler Kastner Klingensmith Koehler Kreider Kuester Landis Leibold Mannheim Muhlenberg Neuhaus Oberholtzer
    Pfister Rademacher Riedel Schoenfeld Sprenger Stauffer Stoltzfus Uhlman Weidner Wetzel Yoder Zinn
  `),
};

export const POLISH: CultureData = {
  id: 'polish',
  label: 'Polish-American',
  description: 'Polonia of Chicago, Detroit, Buffalo, Milwaukee, Pittsburgh and the coal towns; heritage first names alongside Americanized ones.',
  americanizedFirstChance: 0.35,
  male: tiered(`
    Stanley Joseph John Walter Frank Edward Chester Henry Stephen Casimir Anthony Peter Michael Stan Ed Walt Joe Ted
  |
    Thaddeus Theodore Leonard Bernard Raymond Eugene Edmund Johnny Eddie Steve Mike Stanislaw Jozef Jan Wladyslaw
    Tadeusz Zygmunt Bronislaw Boleslaw Czeslaw Ignatius Florian Marian Bruno Felix Alexander Adam Andrew Leon Roman
    Sylvester Valentine Vincent Victor Clement Ziggy Chet Teddy Hank Al Ray Len
  |
    Kazimierz Wojciech Zbigniew Mieczyslaw Benedict Jerzy Wiktor Witold Leszek Ludwik Aloysius Dominic Edwin Norbert
    Rudy Bogdan Bronek Dariusz Feliks Henryk Ignacy Janusz Lucjan Maksymilian Pawel Ryszard Stefan Waclaw Zenon
  `),
  female: tiered(`
    Mary Helen Stella Sophie Anna Josephine Frances Jean Irene
  |
    Stephanie Genevieve Bernice Wanda Lottie Cecilia Hedwig Jadwiga Agnes Rose Theresa Dorothy Lucille Florence
  |
    Bronislawa Halina Krystyna Leokadia Marianna Stanislawa Wladyslawa Zofia Celina Danuta Regina
  `),
  surnames: tiered(`
    Nowak Kowalski Wisniewski Wojcik Kowalczyk Kaminski Lewandowski Zielinski Szymanski Wozniak Dabrowski Kozlowski
    Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Nowakowski Pawlowski Michalski Nowicki Adamczyk Dudek
  |
    Zajac Wieczorek Jablonski Krol Majewski Olszewski Jaworski Wrobel Malinowski Pawlak Witkowski Walczak Stepien
    Gorski Rutkowski Michalak Sikora Ostrowski Baran Duda Szewczyk Tomaszewski Pietrzak Marciniak Wroblewski Zalewski
    Jakubowski Jasinski Zawadzki Sadowski Bak Chmielewski Wlodarczyk Borkowski Czarnecki Sawicki Sokolowski Urbanski
    Kubiak Maciejewski Szczepanski Kucharski Wilk Kalinowski Lis Mazurek Wysocki Adamski Kazmierczak Wasilewski
    Sobczak Czerwinski Andrzejewski Cieslak Glowacki Zakrzewski Kolodziej Sikorski Krajewski Gajewski Szymczak Szulc
    Baranowski Laskowski Makowski Ziolkowski Przybylski Bielski Banas Borowski Ciesielski Danowski Dombrowski Gorecki
  |
    Grzelak Janicki Kaczmarek Klimek Kosinski Kowalewski Kozak Kubicki Lipinski Lukasik Pilarski Rybak Stankiewicz
    Sobczyk Szafranski Tokarski Uminski Walentowski Wnuk Zabinski Kulas Gwozdz Wojtowicz Zukowski Bartkowiak Bednarek
    Bogdanski Chojnacki Domanski Filipek Gutowski Jedrzejewski Kowal Lesniak Matuszak Ogorek Rogowski Skowron Slowik
    Szczepaniak Trzaska Wodarski Bajek Chrzanowski Dziedzic Gadomski Jurczak Kopec Kurek Machnik Mrozek
    Niemiec Orlowski Pasternak Piekarski Radomski Rzepka Siwek Sroka Tomczak Wawrzyniak Zielke Zmuda
  `),
};

export const CZECH_SLOVAK: CultureData = {
  id: 'czechSlovak',
  label: 'Czech and Slovak American',
  description: 'Bohemian farm country of Texas, Nebraska and Iowa, Slovak mill towns of Pennsylvania and Ohio, and Chicago and Cleveland neighbourhoods.',
  americanizedFirstChance: 0.35,
  male: tiered(`
    Frank Joseph John Anton Anthony Charles Rudolph Emil Edward Stephen Andrew
  |
    Jaroslav Vaclav Josef Jan Frantisek Karel Ladislav Milan Miroslav Stanislav Vladimir Bohumil Ludvik Vojtech
    Ondrej Stefan Michal Pavel Jozef Milos Lubomir Albin Alois Rudy Steve Andy Joe Eddie Ray Ernest Otto Louis George
    Albert Jerry
  |
    Zdenek Jiri Otakar Lad Wenceslaus Jaro Bedrich Cyril Dalibor Jindrich Kamil Matej Oldrich Radek Svatopluk Tomas
  `),
  female: tiered(`
    Mary Anna Helen Rose Agnes Emily
  |
    Barbara Bozena Frances Julia Ludmila Marie Rosalie Sophie Josephine Milada Vlasta Anezka
  |
    Bohumila Jarmila Libuse Vera Zdenka Zuzana
  `),
  surnames: tiered(`
    Novak Svoboda Novotny Dvorak Cerny Prochazka Kucera Vesely Horak Nemec Pokorny Marek Pospisil Hajek Jelinek Kral
  |
    Ruzicka Fiala Sedlacek Dolezal Zeman Kolar Navratil Urban Vanek Blazek Kriz Kovar Bartos Vlcek Polak Musil Simek
    Kopecky Konecny Maly Holub Bures Kubicek Hruby Hlavacek Sykora Vacek Kadlec Stepanek Janda Machacek Hanak
    Kratochvil Jirasek Mares Kolarik Valenta Vavra Kovac Kovacik Hudak Balaz Mihalik Sokol Gajdos Hornak Krajcik Lukac
    Oravec Petrik Simko Sopko Stefanik Tomko
  |
    Bencik Bobak Danko Fedor Hrncir Kostka Lesko Matusek Pavlik Rusnak Slavik Uhlir Zak Zelenka Vrba Liska Slezak Kubat
    Pech Hajduk Chovanec Skala Benda Cihak Drabek Hlinka Hromadka Kalina Kopriva Mach Nosek Petras Rybar Smetana Tuma
    Vojacek Zitek
  `),
};

export const HUNGARIAN: CultureData = {
  id: 'hungarian',
  label: 'Hungarian-American',
  description: 'Cleveland, Toledo, New Brunswick and the Pennsylvania steel towns.',
  americanizedFirstChance: 0.35,
  male: tiered(`
    Steve Stephen Joseph John Frank Louis Alexander Ernest Charles George Andrew
  |
    Gus Istvan Janos Laszlo Ferenc Jozsef Gyula Sandor Lajos Imre Miklos Tibor Zoltan Geza Dezso Arpad Endre Gabor Pal
    Antal Kalman Karoly Mihaly Gusztav Andy Joe Lou Alex Ernie Paul Al
  |
    Attila Elemer Jeno Erno Andor Barna Csaba Denes Ferko Gyorgy Jozsi Lorinc Szilard Vilmos
  `),
  female: tiered(`
    Mary Elizabeth Julia Helen Margaret Rose
  |
    Erzsebet Ilona Katalin Maria Piroska Rozsa Terez Anna Irene Gizella Margit
  |
    Etelka Ibolya Jolan Magdolna Vilma Zsofia
  `),
  surnames: tiered(`
    Nagy Kovacs Toth Szabo Horvath Varga Kiss Molnar Nemeth Farkas Balogh Papp
  |
    Takacs Juhasz Meszaros Olah Racz Fekete Szilagyi Torok Feher Balazs Gal Kis Szucs Kocsis Pinter Fodor Szalai
    Sipos Magyar Lukacs Gulyas Biro Kiraly Katona Jakab Boros Fazekas Kelemen Somogyi Fulop Vass Hegedus Bodnar
    Pasztor Csonka Deak Halasz Hajdu Illes Kardos Kun Lengyel Matyas Mezei Nemes Rozsa Szekely Szekeres Tamas
  |
    Vadas Vincze Kertesz Ujvari Gergely Bakos Dobos Huszar Kozma Madarasz Ambrus Bartha Bencze Csizmadia Dudas Erdei
    Fabian Gombos Hollo Jenei Kalmar Lakos Marton Orosz Palfi Sarkany Szanto Tarr Vamos
  `),
};

export const SOUTH_SLAVIC: CultureData = {
  id: 'southSlavic',
  label: 'Croatian, Serbian and Slovenian American',
  description: 'Steel and mining towns of Pennsylvania, Ohio and the Mountain West, the Minnesota Iron Range and California fishing ports.',
  americanizedFirstChance: 0.35,
  male: tiered(`
    John Joseph Frank Steve Mike George Nick Peter Anton Tony
  |
    Ante Ivan Josip Marko Mate Nikola Petar Stjepan Tomislav Branko Dragan Dusan Milan Milos Milorad Miroslav Stevan
    Vlado Danilo Jovan Luka Mirko Radovan Slavko Spiro Zdravko Zvonko Andrej Matt Pete Dan Sam Louis Rudy Martin
  |
    Dragutin Mile Rade Vuk Lojze Joze Ludvik Stanko Tone Bogdan Bozidar Ilija Kresimir Lazar Mihajlo Obrad Pavle Savo
  `),
  female: tiered(`
    Mary Ann Helen Katherine Rose
  |
    Ana Anka Danica Dragica Jelena Katarina Marija Milka Mira Nada Ruza Vera Zora
  |
    Desanka Ivanka Jovanka Ljubica Olga Stana Vesna
  `),
  surnames: tiered(`
    Horvat Kovacevich Babich Marich Novak Kovach Petrovich Markovich Tomich Pavlovich
  |
    Knezevich Vukovich Matich Bozich Blazevich Grgich Pavich Radich Perich Lovrich Vidovich Nikolich Jovanovich
    Popovich Simich Lazich Milich Stanich Mikulich Kosich Draskovich Kosanovich Jurkovich Zupancic Kralj Mlakar Kos
    Hribar Golob Zupan Turk Petek Kastelic Vidmar Bizjak Kovacic
  |
    Strukelj Kregar Mrak Plesko Rozman Skerl Smrekar Logar Zakrajsek Bratkovich Cvitkovich Dragovich Gaspar Ivancich
    Lalich Marovich Medich Obradovich Raich Sekulich Stipanovich Trbovich Vranich Zelich Grubich Bakich Budimir Glumac
    Jurich Mihelich Pecharich Sertich Ugrin Vlahovich Yurkovich
  `),
};
