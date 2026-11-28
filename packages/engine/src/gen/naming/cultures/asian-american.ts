import { tiered } from '../random';
import type { CultureData } from './types';

/*
 * Small pools, weighted only in California and the Pacific Northwest. Most
 * American-born (Nisei, second-generation Chinese-American) men and women of
 * the 1950s carried English first names, which the Americanized pattern
 * supplies; the heritage first-name lists cover the immigrant generation.
 *
 * Deliberately absent: surnames tied to famous people of the era (e.g. the
 * plaintiffs of the internment cases) and to famous wrestlers.
 */

export const JAPANESE_AMERICAN: CultureData = {
  id: 'japaneseAmerican',
  label: 'Japanese-American',
  description: 'California, Washington and Oregon farm and city families (and those resettled after 1945 in Chicago and Denver).',
  americanizedFirstChance: 0.55,
  male: tiered(`
    Hiroshi Kenji Minoru Masao Yoshio Tadashi Kiyoshi Shigeru Isamu Takeshi
  |
    Tsutomu Akira Haruo Hideo Ichiro Jiro Kazuo Mitsuo Noboru Osamu Saburo Satoru Tatsuo Tetsuo Toshio Yukio Masaru
    Katsumi Fumio Goro
  |
    Kaoru Makoto Norio Seiji Shinichi Hajime Kunio Shoji Susumu Tomio
  `),
  female: tiered(`
    Yoshiko Fumiko Kazuko Michiko Haruko Toshiko
  |
    Aiko Chiyoko Emiko Hisako Kimiko Masako Mitsuko Sachiko Setsuko Sumiko Tomiko Yuriko
  |
    Ayako Kiyoko Natsuko Shizue Tsuruko
  `),
  surnames: tiered(`
    Tanaka Suzuki Takahashi Watanabe Ito Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inouye
  |
    Kimura Hayashi Shimizu Yamazaki Mori Ikeda Hashimoto Yamashita Ishikawa Nakajima Maeda Fujita Ogawa Okada Goto
    Hasegawa Murakami Kondo Ishii Sakamoto Endo Aoki Fujii Nishimura Fukuda Ota Miura Okamoto Nakagawa Nakano Harada
    Tamura Takeuchi Kaneko Wada Nakayama Ishida Ueda Morita Shibata Sakai Kudo Yokoyama Miyazaki Uchida Takagi Ando
  |
    Taniguchi Ohno Maruyama Imai Takada Fujimoto Takeda Murata Ueno Sugiyama Masuda Sugimoto Hirano Otsuka Kubo Iwasaki
    Kinoshita Noguchi Nomura Kikuchi Sano Onishi Arai Hamada Ozawa Ishihara Kawaguchi Yasuda Higa Kawamoto Nishida
  `),
};

export const CHINESE_AMERICAN: CultureData = {
  id: 'chineseAmerican',
  label: 'Chinese-American',
  description: 'Mostly Cantonese-origin families of San Francisco, Oakland, Sacramento, Los Angeles and Seattle, with Cantonese-era spellings.',
  americanizedFirstChance: 0.75,
  male: tiered(`
    Wing Ming Kam Sing
  |
    Hing Wah Gim Poy Sang Hon Yuen Kwok Wai_Ming Kin Lun
  `),
  female: tiered(`
    Mei Lin Ling
  |
    Lai Mui Sau Yuet Bo_Yee Wai_Ling
  `),
  surnames: tiered(`
    Wong Lee Chan Chin Chew Fong Gee Lau Leong Lim Louie Lum Mah Moy Woo Yee Eng Chung Jung
  |
    Hom Jang Low Ng Quan Soo Toy Yip Choy Dong Fung Hoy Kwan Kwong Lai Lew Poon Seto Tam Tsang Wu Yung Hong Owyang
    Gin Ong Chinn Jow Yuen Hee Kan Szeto
  `),
};
