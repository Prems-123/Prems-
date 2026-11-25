// Texte de la page « Règles ». BROUILLON À RELIRE avant publication.
//
// Sources (consultées le 25/11/2026) :
//  [R] SNEP, « Règles applicables aux tops », applicables à partir du 26 décembre 2025
//      https://snepmusique.com/wp-content/uploads/2025/12/Regles-du-top.pdf
//  [A] SNEP, page « À propos des tops » — https://snepmusique.com/top-radios/a-propos-des-tops/
//  [FB] Fonctionnement de Face B (pas une règle du SNEP).
//
// Points à vérifier pendant la relecture (ni [R] ni [A] ne les mentionnent) :
//  - la semaine de comptage (vendredi → jeudi) et le jour de publication du Top Albums ;
//  - s'il existe une version des règles plus récente que celle du 26/12/2025 ;
//  - la disposition expérimentale sur le prix de gros minimum (7 € HT, du 1er janvier
//    au 30 juin 2026, [R] p. 3) : volontairement absente du texte, le SNEP devait
//    décider ensuite de la maintenir ou non.
//
// Une fois le texte relu, passer REGLES_RELUES à true pour retirer le bandeau « brouillon ».

export const REGLES_RELUES = false;

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'example'; title: string; lines: [string, string][]; result: [string, string] };

export type Section = { id: string; title: string; source: string; blocks: Block[] };

export const SECTIONS: Section[] = [
  {
    id: 'prono',
    title: 'Ce que tu pronostiques',
    source: 'FB',
    blocks: [
      { kind: 'p', text: "Pour chaque album, tu estimes ses ventes de 1re semaine telles que le SNEP les compte pour le Top Albums, en trois canaux : le physique, le téléchargement et le streaming converti en « équivalents ventes ». Ton total est la somme des trois." },
      { kind: 'p', text: "Les pronos ferment la veille de la sortie à 23:59 (heure de Paris). Une fois les chiffres publiés, un modérateur les saisit et les points sont calculés." },
    ],
  },
  {
    id: 'semaine',
    title: 'La semaine qui compte',
    source: 'FB — à vérifier',
    blocks: [
      { kind: 'p', text: "Les albums sortent le vendredi. La 1re semaine court du vendredi de sortie au jeudi suivant ; le classement correspondant est publié le vendredi d'après." },
      { kind: 'p', text: "Si l'album sort en physique et en numérique à des dates différentes, c'est la première des deux dates qui compte." },
    ],
  },
  {
    id: 'physique',
    title: 'Le physique',
    source: 'R, A',
    blocks: [
      { kind: 'p', text: "CD et vinyles achetés en France (outre-mer compris), quel que soit le circuit :" },
      { kind: 'list', items: [
        'grandes surfaces alimentaires et spécialisées, disquaires indépendants, sites de vente en ligne ;',
        "sites de l'artiste ou du label (« D2C »), à condition que les ventes soient transmises automatiquement au prestataire du classement, avec 3 exemplaires d'un même produit au maximum par commande ;",
        "ventes en concert et en pop-up store, aux mêmes conditions de transmission automatique. Les achats payés en espèces ne comptent pas.",
      ] },
      { kind: 'p', text: "Les précommandes sont prises en compte, à condition qu'une éventuelle exclusivité de précommande n'ait pas duré plus de 72 heures et ait été suivie d'une précommande ouverte ailleurs avant la sortie. Côté D2C, c'est la date d'expédition qui fait foi : un colis expédié après le mercredi bascule sur la semaine suivante." },
    ],
  },
  {
    id: 'telechargement',
    title: 'Le téléchargement',
    source: 'R',
    blocks: [
      { kind: 'p', text: "Les albums achetés en entier en téléchargement. Un album vendu moins de 6 € HT en téléchargement est considéré comme « prix budget » et n'entre pas au classement." },
      { kind: 'p', text: "En pratique, ce canal pèse peu : quelques centaines d'exemplaires, même pour un gros album." },
    ],
  },
  {
    id: 'streaming',
    title: 'Le streaming, converti en ventes',
    source: 'R, A',
    blocks: [
      { kind: 'p', text: "Les écoutes ne comptent pas une à une : le SNEP les convertit en « équivalents ventes » en quatre étapes." },
      { kind: 'list', items: [
        "on additionne les écoutes de tous les titres de l'album ;",
        "on retire la moitié des écoutes du titre le plus écouté (pour qu'un seul tube ne porte pas tout l'album) ;",
        'on divise le résultat par 1 500 ;',
        'on ajoute ce nombre aux ventes physiques et en téléchargement.',
      ] },
      { kind: 'example', title: 'Exemple', lines: [
        ["Écoutes de tous les titres", '3 000 000'],
        ['Moitié du titre le plus écouté (600 000)', '− 300 000'],
        ['Reste', '2 700 000'],
      ], result: ['÷ 1 500 = équivalents ventes', '1 800'] },
      { kind: 'p', text: "Depuis le 1er juillet 2024, les écoutes gratuites (financées par la publicité) comptent aussi, mais 7 écoutes gratuites valent 1 écoute d'abonné payant. Elles doivent venir d'un utilisateur connecté à un compte, porter sur un contenu officiel et ne pas être générées par une publicité." },
      { kind: 'p', text: "Une écoute ne compte qu'à partir de 30 secondes. Les plateformes relevées sont Amazon Music, Apple Music, Deezer, Spotify, Qobuz, SoundCloud, Tidal et Presto Classical. Un album disponible sur moins de 3 plateformes de streaming n'est pas classé." },
    ],
  },
  {
    id: 'editions',
    title: 'Deluxe, rééditions, éditions limitées',
    source: 'R',
    blocks: [
      { kind: 'p', text: "Les différentes versions d'un même album (standard, deluxe, collector, réédition…) sont additionnées si chacune a au moins la moitié de ses titres en commun avec les autres. Les titres ajoutés au fil des rééditions sont comptés jusqu'à deux fois le nombre de titres de la version d'origine, pas au-delà." },
      { kind: 'p', text: "Une édition vendue par moins de 3 enseignes ou plateformes est une exclusivité : elle n'est pas classée." },
    ],
  },
  {
    id: 'exclus',
    title: 'Ce qui ne compte pas',
    source: 'R, A',
    blocks: [
      { kind: 'list', items: [
        "les disques importés ;",
        "les albums vendus en « prix budget » (prix de gros de 3,30 € HT ou moins pour un CD ou un vinyle, moins de 6 € HT en téléchargement) ;",
        "les exclusivités d'une seule ou de deux enseignes ou plateformes ;",
        "les disques offerts avec un produit ou un service (« premiums ») ;",
        "les ventes en D2C qui ne passent pas par une transmission automatique.",
      ] },
      { kind: 'p', text: "Le Top Albums est un classement de nouveautés : en règle générale, des albums sortis depuis moins de 3 ans, dont au moins la moitié des titres sont nouveaux ou réenregistrés (les live et les best of y sont admis). Les autres relèvent du classement des compilations ou du back catalogue." },
    ],
  },
  {
    id: 'points',
    title: 'Et les points ?',
    source: 'FB',
    blocks: [
      { kind: 'p', text: "Chaque album rapporte jusqu'à 1 000 points. Plus ton prono est proche du chiffre réel, plus il rapporte : se tromper du double ou de moitié coûte pareil." },
      { kind: 'p', text: "Quand le détail par canal est publié, chaque canal est noté séparément (physique 35 %, téléchargement 20 %, streaming 45 % des points). Quand seul le total est connu, c'est ton total qui est comparé. Sans chiffre public, l'album ne rapporte rien." },
    ],
  },
];
