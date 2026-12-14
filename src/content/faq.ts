// Textes de la page FAQ : les questions-réponses (FAQ) puis les données des
// infographies « Comment le SNEP compte ». BROUILLON À RELIRE avant publication.
//
// Partie SNEP : texte fourni par Léo (28/11/2026), complété par le brouillon du 25/11
// (validé par Léo), mis en forme en infographie.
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

/** La semaine de comptage, en frise. */
export const WEEK: { day: string; label: string }[] = [
  { day: 'Jeudi 23:59', label: 'Les pronos ferment' },
  { day: 'Vendredi', label: "L'album sort, le comptage commence" },
  { day: 'Jeudi suivant', label: 'Fin de la 1re semaine' },
  { day: 'Vendredi suivant', label: 'Le SNEP publie le classement' },
];
export const WEEK_NOTE = "Si l'album sort en physique et en numérique à des dates différentes, c'est la première des deux dates qui compte.";

/** Les trois canaux qui font les ventes de 1re semaine, dans l'ordre de l'infographie. */
export type SnepChannel = {
  key: 'physical' | 'download' | 'streaming';
  label: string;
  /** La règle en une ligne, affichée en grand. */
  rule: string;
  /** Exemples affichés en pastilles. */
  examples: string[];
  /** Ce qu'il faut savoir, en puces courtes. */
  facts: string[];
};

export const SNEP_CHANNELS: SnepChannel[] = [
  {
    key: 'physical',
    label: 'Physique',
    rule: '1 support vendu =\u00A01\u00A0vente',
    examples: ['CD', 'Vinyle', 'K7', 'Clé USB', 'Autre support physique'],
    facts: [
      "Achats en France (outre-mer compris) : grandes surfaces, enseignes culturelles, disquaires, sites marchands.",
      "Sites de l'artiste ou du label, concerts, pop-up stores : comptés si les ventes sont transmises automatiquement, 3 exemplaires au maximum par commande. Les paiements en espèces ne comptent pas.",
      "Les précommandes comptent. Pour les sites de l'artiste ou du label, c'est la date d'expédition qui fait foi : expédié après le mercredi, ça bascule sur la semaine suivante.",
      "Le SNEP pose d'autres conditions (prix minimum, album disponible chez au moins 3 vendeurs…). Sur Prems, on considère que chaque album qui sort les respecte.",
    ],
  },
  {
    key: 'download',
    label: 'Téléchargement',
    rule: '1 album téléchargé =\u00A01\u00A0vente',
    examples: ['iTunes', 'Qobuz', 'Autres plateformes agréées'],
    facts: [
      'Chaque téléchargement unique de l\'album sur une plateforme agréée compte pour une vente.',
      "Un album vendu moins de 6 € HT en téléchargement ne compte pas.",
      "En pratique, ce canal pèse peu : quelques centaines d'exemplaires, même pour un gros album.",
    ],
  },
  {
    key: 'streaming',
    label: 'Streaming',
    rule: '1\u202F500 streams =\u00A01\u00A0vente',
    examples: ['Amazon Music', 'Apple Music', 'Deezer', 'Spotify', 'Qobuz', 'SoundCloud', 'Tidal', 'Presto Classical'],
    facts: [
      "Une écoute compte à partir de 30 secondes.",
      "Un album disponible sur moins de 3 plateformes de streaming n'est pas classé.",
    ],
  },
];

/** Écoutes gratuites (financées par la publicité) : conversion en écoutes payantes. */
export const FREE_STREAMS = {
  ratio: 7,
  text: "Depuis juillet 2024, les écoutes gratuites comptent aussi, mais 7 écoutes gratuites valent 1 écoute d'abonné payant. Elles doivent venir d'un utilisateur connecté à un compte, porter sur un contenu officiel et ne pas être déclenchées par une publicité.",
};

/** Le calcul du streaming équivalent vente, étape par étape. */
export const STREAMING_STEPS: { title: string; detail: string }[] = [
  { title: "On additionne tous les streams de l'album", detail: 'Les écoutes des comptes payants en France, plus les écoutes gratuites converties (7 gratuites = 1 payante).' },
  { title: 'On divise par 2 les streams du titre le plus écouté', detail: "Pour limiter l'effet des tubes sur le total." },
  { title: 'On divise le total obtenu par 1 500', detail: "Le résultat, c'est le nombre d'albums vendus en streaming équivalent vente." },
];

/** Exemple chiffré (fictif) affiché sous les étapes. */
export const STREAMING_EXAMPLE = {
  total: 3_000_000, // streams de tous les titres
  topTrack: 600_000, // streams du titre le plus écouté
  divisor: 1_500,
};

/** Éditions multiples d'un même album. */
export const EDITIONS = {
  title: 'Deluxe, rééditions, collectors',
  facts: [
    "Les versions d'un même album (standard, deluxe, collector, réédition…) s'additionnent si chacune a au moins la moitié de ses titres en commun avec les autres.",
    "Les titres ajoutés au fil des rééditions comptent jusqu'à deux fois le nombre de titres de la version d'origine, pas au-delà.",
    "Une édition vendue par moins de 3 enseignes ou plateformes est une exclusivité : elle n'est pas classée.",
  ],
};

/** Ce qui ne compte pas. */
export const EXCLUDED: string[] = [
  'Les disques importés',
  "Les albums en « prix budget » : 3,30 € HT ou moins en gros pour un CD ou un vinyle, moins de 6 € HT en téléchargement",
  "Les exclusivités d'une ou deux enseignes ou plateformes",
  'Les disques offerts avec un produit ou un service',
  "Les ventes des sites d'artiste ou de label non transmises automatiquement",
];
export const TOP_ALBUMS_NOTE = "Le Top Albums classe des nouveautés : en général, des albums sortis depuis moins de 3 ans, dont au moins la moitié des titres sont nouveaux ou réenregistrés (les live et les best of y sont admis).";

/**
 * Les questions de la FAQ, par thème. Une réponse est une suite de paragraphes ;
 * `visual` ajoute sous le texte une infographie de la page (voir faq.tsx).
 * Pour ajouter une question : une entrée ici, avec un id unique (il sert de lien :
 * /faq?q=id ouvre directement la question).
 */
export type FaqVisual = 'equation' | 'week' | 'channels' | 'streaming' | 'editions' | 'excluded' | 'points';
export type FaqItem = { id: string; q: string; a: string[]; visual?: FaqVisual };
export type FaqTopic = { title: string; items: FaqItem[] };

export const FAQ: FaqTopic[] = [
  {
    title: 'Le jeu',
    items: [
      {
        id: 'prems',
        q: "C'est quoi, Prems ?",
        a: [
          "Un jeu gratuit entre amis, sans mise : tu pronostiques les ventes de la 1re semaine des albums qui sortent en France, et tu compares ton flair à celui de tes potes dans des ligues.",
        ],
      },
      {
        id: 'prono',
        q: 'Qu\'est-ce que je pronostique exactement ?',
        a: [
          "Pour chaque album, tu estimes ses ventes de 1re semaine telles que le SNEP les compte pour le Top Albums, en trois canaux : le physique, le téléchargement et le streaming converti en « équivalents ventes ». Ton total est la somme des trois.",
        ],
        visual: 'equation',
      },
      {
        id: 'fermeture',
        q: "Jusqu'à quand je peux faire ou modifier mon prono ?",
        a: [
          "Jusqu'à la veille de la sortie, 23:59 (heure de Paris). Tant que c'est ouvert, tu peux modifier ton prono autant que tu veux. Après, il est verrouillé.",
          "Les pronos des autres joueurs restent cachés jusqu'à la fermeture : personne ne peut copier personne.",
        ],
      },
      {
        id: 'resultats',
        q: 'Quand est-ce que je connais mes points ?',
        a: [
          "Le SNEP publie le classement le vendredi qui suit la 1re semaine. Un modérateur saisit alors les chiffres et les points sont calculés tout de suite.",
          "Tu reçois un e-mail avec les chiffres, ton prono, tes points et ta place (désactivable dans Profil).",
        ],
      },
    ],
  },
  {
    title: 'Les points',
    items: [
      {
        id: 'points',
        q: 'Comment sont calculés les points ?',
        a: [
          "Chaque album rapporte jusqu'à 1 000 points. Plus ton total est proche du chiffre réel, plus il rapporte : 10 % trop haut ou 10 % trop bas, c'est pareil. Même un prono très loin garde quelques points.",
          "Quand le détail par canal est publié : 800 points pour le total, 200 points pour la répartition, c'est-à-dire la part du physique, du téléchargement et du streaming dans ton total.",
        ],
        visual: 'points',
      },
      {
        id: 'total-seul',
        q: 'Et si le SNEP ne publie que le total, ou rien du tout ?',
        a: [
          "Si seul le total est connu, les 1 000 points se jouent sur ton total : ta répartition ne compte pas.",
          "Sans chiffre public, l'album ne rapporte de points à personne. Un album dont la sortie est annulée non plus.",
        ],
      },
    ],
  },
  {
    title: 'Comment le SNEP compte',
    items: [
      {
        id: 'semaine',
        q: 'Quelle semaine est comptée ?',
        a: ["Les 7 jours qui suivent la sortie, du vendredi au jeudi."],
        visual: 'week',
      },
      {
        id: 'ventes',
        q: "Qu'est-ce qui compte comme une vente ?",
        a: ["Trois canaux s'additionnent : le physique, le téléchargement et le streaming, converti en équivalents ventes."],
        visual: 'channels',
      },
      {
        id: 'streaming',
        q: 'Comment le streaming est-il converti en ventes ?',
        a: ["En gros, 1 500 streams font 1 vente, avec deux ajustements : le titre le plus écouté ne compte qu'à moitié, et les écoutes gratuites valent moins que celles des abonnés."],
        visual: 'streaming',
      },
      {
        id: 'editions',
        q: 'Les éditions deluxe et les rééditions comptent-elles ?',
        a: [],
        visual: 'editions',
      },
      {
        id: 'exclus',
        q: "Qu'est-ce qui ne compte pas ?",
        a: [],
        visual: 'excluded',
      },
    ],
  },
  {
    title: 'Ligues et compte',
    items: [
      {
        id: 'ligues',
        q: 'Comment créer ou rejoindre une ligue ?',
        a: [
          "Onglet Ligues : « Créer une ligue », puis partage le lien ou le code d'invitation à tes amis. Pour rejoindre une ligue, ouvre le lien reçu ou tape le code avec « J'ai un code ».",
          "Tu peux être dans plusieurs ligues. Chaque ligue a son classement : touche des joueurs pour comparer vos points, album par album.",
        ],
      },
      {
        id: 'emails',
        q: 'Quels e-mails est-ce que je reçois ?',
        a: [
          "Deux sortes, chacune désactivable dans Profil : quand les chiffres d'un album que tu as pronostiqué tombent, et quand un membre de tes ligues fait son prono sur un album que tu n'as pas encore pronostiqué.",
        ],
      },
      {
        id: 'mot-de-passe',
        q: "J'ai oublié mon mot de passe",
        a: [
          "Sur l'écran de connexion, « Mot de passe oublié ? » : tu reçois un lien par e-mail pour en choisir un nouveau. Le lien est valable 1 heure et marche sur n'importe quel appareil.",
        ],
      },
      {
        id: 'supprimer',
        q: 'Comment supprimer mon compte ?',
        a: [
          "Profil → « Supprimer mon compte ». Ton profil, tes pronos, tes points et tes ligues sont effacés définitivement.",
        ],
      },
    ],
  },
];
