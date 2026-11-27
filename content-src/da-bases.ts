/**
 * DA bases and values per apparatus (tables #5.8-5.11 and Rope, annex #7.3).
 * Names are French paraphrases; values are read from the extracted tables (script output checked by hand
 * against the text). The criteria allowed for each base (v / N/A columns) are symbols in the Code: the app
 * shows the official table from the user's PDF instead of re-transcribing them.
 */
export interface DaBase { apparatus: 'cerceau' | 'ballon' | 'massues' | 'ruban' | 'corde'; name: string; en: string; value: number; page: number; pid: string }

const H = (name: string, en: string, value: number): DaBase => ({ apparatus: 'cerceau', name, en, value, page: 65, pid: 'I.B.5.8' });
const B = (name: string, en: string, value: number): DaBase => ({ apparatus: 'ballon', name, en, value, page: 66, pid: 'I.B.5.9' });
const M = (name: string, en: string, value: number): DaBase => ({ apparatus: 'massues', name, en, value, page: 67, pid: 'I.B.5.10' });
const Rb = (name: string, en: string, value: number): DaBase => ({ apparatus: 'ruban', name, en, value, page: 69, pid: 'I.B.5.11' });
const Co = (name: string, en: string, value: number): DaBase => ({ apparatus: 'corde', name, en, value, page: 131, pid: 'I.E.7.3' });

export const daBases: DaBase[] = [
  H('Grand roulé du cerceau sur au moins 2 grands segments du corps', 'Large roll', 0.3),
  H('Rotation libre du cerceau autour de son axe, autour ou sur une partie du corps (pas sur la paume ouverte)', 'Free rotation around its axis', 0.3),
  H('Rotation (au moins 1) du cerceau autour d’une partie du corps (pas les mains, pas sur le bras tendu)', 'Rotation around part of the body', 0.2),
  H('Passage à travers le cerceau, corps entier ou partie du corps (2 grands segments)', 'Passing through the Hoop', 0.2),
  H('Roulé du cerceau au sol', 'Roll on the floor', 0.2),
  H('Rotation (au moins 1) au sol autour de l’axe', 'Rotation on the floor around the axis', 0.2),
  H('Transmission sans les mains entre au moins 2 parties du corps (pas les mains)', 'Transmission without hands', 0.2),
  H('Glissé du cerceau sur au moins 2 grands segments du corps', 'Sliding', 0.2),
  H('Petit lancer et reprise (chute libre comprise)', 'Small throw/catch', 0.2),
  H('Poussée, impulsion, rebond avec une partie du corps autre que mains et bras', 'Thrust, push, rebound', 0.2),
  H('Grand lancer', 'High throw', 0.2),
  H('Grand lancer avec rotation autour de l’axe', 'High throw with rotation around the axis', 0.3),
  H('Reprise du cerceau en vol après un grand lancer', 'Catch from a high throw', 0.3),

  B('Grand roulé du ballon sur au moins 2 grands segments du corps', 'Large roll', 0.3),
  B('Reprise du ballon à 1 main après un grand lancer', 'Catch with 1 hand from high throw', 0.3),
  B('1 grand rebond du sol (hauteur du genou ou plus)', '1 high bounce', 0.2),
  B('Série (au moins 3) de petits rebonds au sol', 'Series of small bounces', 0.2),
  B('Rotations libres du ballon sur une partie du corps', 'Free rotations on a part of the body', 0.2),
  B('Transmission sans les mains entre au moins 2 parties du corps (pas les mains)', 'Transmission without hands', 0.2),
  B('Petit lancer et reprise (chute libre comprise)', 'Small throw/catch', 0.2),
  B('Poussée, impulsion, rebond avec une partie du corps autre que mains et bras', 'Thrust, push, rebound', 0.2),
  B('Grand lancer', 'High throw', 0.2),
  B('Reprise du ballon en vol après un grand lancer', 'Catch from a high throw', 0.3),
  B('Rebond au sol après un grand lancer et reprise directe (toute hauteur, pas avec mains ou bras)', 'Rebound on the floor after a high throw and direct retrieval', 0.3),

  M('Moulinets (au moins 4 ou 6 cercles)', 'Mills', 0.3),
  M('Petit lancer de 2 massues non liées et reprise', 'Small throw of 2 unlocked Clubs/catch', 0.3),
  M('Petits cercles avec 2 massues', 'Small circles with 2 Clubs', 0.2),
  M('Grand roulé sur au moins 2 grands segments du corps', 'Large roll', 0.3),
  M('Rotations libres d’1 ou 2 massues sur ou autour d’une partie du corps ou autour de l’autre massue', 'Free rotations', 0.2),
  M('Transmission sans les mains entre au moins 2 parties du corps (pas les mains)', 'Transmission without hands', 0.2),
  M('Glissé d’une massue sur au moins 2 grands segments du corps', 'Sliding', 0.2),
  M('Petit lancer de 2 massues liées et reprise', 'Small throw of 2 locked Clubs/catch', 0.2),
  M('Petit lancer et reprise (chute libre comprise), ou rebond du sol', 'Small throw/catch, rebound from the floor', 0.2),
  M('Poussée, impulsion, rebond avec une partie du corps autre que mains et bras', 'Thrust, push, rebound', 0.2),
  M('Grand lancer', 'High throw', 0.2),
  M('Grand lancer de 2 massues non liées', 'High throw of 2 unlocked Clubs', 0.3),
  M('Reprise d’une massue en vol après un grand lancer', 'Catch from a high throw', 0.3),
  M('Reprise d’1 massue en vol dans 1 main qui tient déjà l’autre massue', 'Catch of 1 Club in the hand holding the other Club', 0.3),
  M('Reprise simultanée de 2 massues non liées après un grand lancer', 'Simultaneous catch of 2 unlocked Clubs', 0.3),

  Rb('Spirales (« swordsman » non valide)', 'Spirals', 0.3),
  Rb('Serpentins', 'Snakes', 0.3),
  Rb('Boomerang en l’air', 'Boomerang in the air', 0.4),
  Rb('Boomerang lâché et/ou ramené le long du sol', 'Boomerang along the floor', 0.3),
  Rb('Échappé et reprise', 'Echappé and catch', 0.2),
  Rb('Grand roulé de la baguette sur au moins 2 grands segments du corps', 'Large roll of the stick', 0.3),
  Rb('Passage du corps entier ou d’une partie à travers ou par-dessus le dessin du ruban', 'Passing through or over the pattern', 0.2),
  Rb('Baguette tenue sans les mains (cou, genou, coude…) pendant des mouvements ou Difficultés avec rotation (pas le slow turn), le tissu dessinant un cercle complet autour du corps', 'Stick held without hands', 0.2),
  Rb('Transmission sans les mains entre au moins 2 parties du corps (pas les mains)', 'Transmission without hands', 0.2),
  Rb('Petit lancer et reprise (chute libre comprise)', 'Small throw/catch', 0.2),
  Rb('Poussée, impulsion, rebond avec une partie du corps autre que mains et bras', 'Thrust, push, rebound', 0.2),
  Rb('Grand lancer', 'High throw', 0.2),
  Rb('Grand lancer depuis un glissé au sol', 'High throw from sliding on the floor', 0.3),
  Rb('Reprise du ruban en vol après un grand lancer', 'Catch from a high throw', 0.3),

  Co('Passage à travers la corde, corps entier ou partie du corps (2 grands segments)', 'Passing through the Rope', 0.3),
  Co('Passage à travers la corde avec une série de sautillés (au moins 3)', 'Passing with series of skips/hops', 0.3),
  Co('Reprise de la corde ouverte, 1 extrémité dans chaque main, sans appui sur le corps, après un grand lancer', 'Catch of the open Rope from a high throw', 0.3),
  Co('Échappé et reprise', 'Echappé and catch', 0.3),
  Co('Spirales : rotations de l’extrémité libre, corde tenue par 1 extrémité', 'Spirals', 0.3),
  Co('Rotation libre (au moins 1) autour d’une partie du corps', 'Free rotation around a part of the body', 0.2),
  Co('Rotation (au moins 1) de la corde ouverte tenue par une extrémité ou le milieu', 'Rotation of the open Rope', 0.2),
  Co('Moulinets avec la corde ouverte', 'Mills with the open Rope', 0.2),
  Co('Transmission sans les mains entre au moins 2 parties du corps (pas les mains)', 'Transmission without hands', 0.2),
  Co('Petit lancer et reprise (chute libre comprise)', 'Small throw/catch', 0.2),
  Co('Poussée, impulsion, rebond avec une partie du corps autre que mains et bras', 'Thrust, push, rebound', 0.2),
  Co('Grand lancer', 'High throw', 0.2),
  Co('Grand lancer de la corde ouverte tenue par le milieu', 'High throw held by the middle', 0.2),
  Co('Grand lancer de la corde ouverte tenue par une extrémité', 'High throw held by the end', 0.2),
  Co('Reprise après un grand lancer', 'Catch after high throw', 0.3),
];
