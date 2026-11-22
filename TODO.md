# À faire — La Veillée

État au 15 novembre 2026. Trois branches sur GitHub : `main` (inchangée), `film` (performances, sources, mise en scène de film), `immersion` (les douze scènes, construite sur `film`). Rien n'a été fusionné dans `main`.

## Texte du récit : formulations à trancher

Aucune date ni aucun chiffre n'a été trouvé franchement faux. Ces sept formulations sont fragiles ; aucune n'a été réécrite.

- [ ] **Mullivaikkal sur la carte** (`data/locations.ts`) : le français et l'anglais disent « des dizaines de milliers de civils y ont perdu la vie », le tamoul dit « des milliers » (ஆயிரக்கணக்கானோர்) et n'a pas la phrase sur le 18 mai. Aligner les trois langues, de préférence sur la formule du reste du site : « jusqu'à 40 000, une estimation » (Panel de l'ONU 2011, § 137).
- [ ] **Élection de 1977** (`data/events.ts`, `data/narrative.ts`) : « majorité écrasante dans les circonscriptions tamoules » est exact pour le Nord (14 circonscriptions sur 14). À l'Est : premier à Trincomalee, Batticaloa et Paddiruppu, battu de peu à Kalkudah, derrière à Mutur, Samanthurai et Kalmunai.
- [ ] **Trincomalee** (`data/locations.ts`) : « capitale historique du Tamil Eelam oriental » n'a aucune source.
- [ ] **18 h 07** (`data/historyChapters.ts`) : c'est ce que dit PEARL, p. 15 ; Tamil Guardian donne 18 h 05. Garder l'attribution à PEARL ou signaler l'écart.
- [ ] **Bibliothèque de Jaffna** : le site dit « environ 97 000 » et « une foule comprenant des policiers » (source AISLS). Le rapport de la Commission internationale de juristes de 1983 dit 95 000 volumes, des policiers seuls, sur deux nuits (31 mai–1er juin et 1er–2 juin).
- [ ] **Symboles** : pas de source institutionnelle pour le léopard et le coucal comme symboles de l'Eelam, ni pour la date « 1977 » du chapitre. Seuls la fleur (reportage) et le caractère endémique du léopard sont sourcés.
- [ ] **Les disparus** : « les Mères du Nord » et les trois villes (Vavuniya, Kilinochchi, Mullaitivu) ne figurent pas dans les textes de l'ONU ou de HRW lus. Le début en 2017, la continuité et les décès, eux, sont sourcés.
- [ ] **Jaffna, « pendant quatre siècles »** : approximatif ; le royaume a été conquis un temps par Kotte au XVᵉ siècle, et aucune source lue ne donne de date de fondation.

## Version « immersion » (branche `immersion`)

- [ ] **Regarder les douze scènes** et dire ce qui doit changer : le seuil, la terre, l'étau, le feu, la promesse, la valise de juillet, les dix plans de Mullivaikkal, les disparus, les lampes de Maaveerar, l'aube, l'épilogue et son générique, les coupes au noir. Liste et principes dans `DESIGN.md`.
- [ ] **Texte ajouté, à relire (surtout le tamoul)** :
  - `components/vigil/ChDisparus.tsx` : « {n} jours ont passé depuis le 18 mai 2009. » / « {n} days have passed since 18 May 2009. » / « 2009 மே 18 முதல் {n} நாட்கள் கடந்துவிட்டன. » (et la version sans nombre, affichée sans JavaScript). Décider aussi si le 18 mai 2009 est le bon point de départ pour ce chapitre.
  - `components/vigil/ChMaaveerar.tsx` : « Aujourd’hui » / « Today » / « இன்று », affiché seulement le 26 novembre, le 27 novembre et le 18 mai.
- [ ] **Troisième passe (Mullivaikkal, la patrie, Prabhakaran, les symboles)**, à regarder et valider :
  - Prabhakaran : l'ordre de lecture a changé. Les quatre dates et les trois textes sont maintenant entrelacés dans l'ordre chronologique (mêmes phrases). À accepter ou refuser.
  - La patrie : la route choisie est Jaffna, Kilinochchi, Mullivaikkal, Mullaitivu, Trincomalee, Batticaloa, Amparai, Vavuniya, Mannar, Puttalam. Le segment Kilinochchi → Mullivaikkal suit la direction des déplacements de 2009 ; c'est un trait fin sans flèche, à juger.
  - Mullivaikkal : les lumières qui s'éteignent pendant le bilan. C'est le moment le plus fort et le plus délicat du site : à valider en le regardant. Sur téléphone, le passage suivant reste très estompé (une valeur d'opacité dans `MullivaikkalScenery.module.css` si c'est trop).
  - Les symboles : le léopard, une fois révélé, continue de défiler avec la page (pas d'arrêt sur image).
  - Ménage possible : `.unfurl`, `.iris`, `flag-sway` (`app/globals.css`) et les prises `.flag`, `.leopard`, `.coucal`, `.flower` (`Camera.module.css`) ne servent plus.
- [ ] **Quatrième passe (15 novembre)** : Mullivaikkal raccourci et épuré (six écrans au lieu de neuf ; plus de barre d'étapes, de sélecteur de scène ni de lien « Poursuivre » ; la mention « Mullivaikkal · 2009 · 18.05 » sur l'image a aussi été retirée). À regarder ; si un repère manque, c'est le premier à remettre.
- [ ] **Téléphone qui chauffe** : corrigé à la source (voir « Le repos » dans `DESIGN.md`), mesuré seulement en émulation. À confirmer en main, sur un vrai téléphone : lire deux ou trois minutes sans son, puis avec. `node scripts/idle-cost.mjs` redonne les chiffres chapitre par chapitre.
- [ ] **Choix faits pendant la passe « appareils », à valider à l'œil** :
  - Prologue : la photographie d'ouverture ne « respire » plus (c'était la seule façon trouvée de supprimer des filets sombres autour de l'image en mode papier) ; sur ordinateur portable et tablette couchée, l'image est à droite de la colonne au lieu d'être sous le titre.
  - Sur écran tactile, pour que le téléphone se repose : le paysage de « La terre » est immobile hormis deux vols d'oiseaux, la fleur de karthigai se balance d'un bloc, le chiffre 97 000 ne tremble plus, pas d'oiseaux dans le ciel de « L'aube », les braises de l'épilogue n'apparaissent qu'au geste. L'ordinateur garde tout.
  - La patrie : le point du lieu atteint bat trois fois puis s'arrête ; les trajets sont plus courts (56 svh au lieu de 64, `--leg` dans `PatrieMap.module.css`) ; sur iPad debout la carte est plus grande.
  - Juillet : sur très grand écran, les bords de la pièce sont fondus ; le balancier de l'horloge passe devant le cadran.
  - Tamoul : titres de chapitre plus petits pour qu'aucun mot ne soit coupé (80 px au plus sur ordinateur, 27 à 29 px sur téléphone) ; même chose pour le titre du prologue, le nom de Prabhakaran et les noms de lieux de la carte. Un seul mot reste coupé, sur téléphone : « வட்டுக்கோட்டையின். ».
  - Très grands écrans (plus de 1 465 px) : le corps de l'étau, de la promesse, des symboles et de l'aube est maintenant centré comme les autres chapitres.
- [ ] **Restes de la passe « appareils »** :
  - La lampe de l'épilogue rougeoie avant d'être allumée (`gl/GlVilakku.tsx` n'a pas d'entrée « allumée ») : à décider.
  - Téléphone couché (moins de 400 px de haut) : la pastille de chapitre en bas d'écran couvre une ligne de texte (`ProgressRail.tsx`).
  - L'air des chapitres (brume, poussière) est dessiné 30 fois par seconde sur téléphone tant qu'on est dans le chapitre : c'est le dernier coût au repos. Le passer à 15 ou 20 images par seconde se règle dans `gl/mount.ts`, mais il faut le regarder sur un vrai appareil.
  - Sur ordinateur, la vignette qui respire, le grain vivant et les 64 animations du paysage de « La terre » tournent toujours : sans effet sur un téléphone, mais ils consomment de la batterie sur un portable.
  - Non regardé : l'anglais sur chaque appareil à l'œil (seulement erreurs et débordements), Firefox à l'œil sur tous les chapitres.
- [ ] **Nouvelle première page (15 novembre) : la terre de lampes.** Plus d'image : la patrie dessinée en lampes, qui partent quand on défile. À regarder et trancher :
  - **Deux phrases du dernier chapitre sont reprises à l'ouverture**, pendant le défilement : « Le pays voyage avec nous. » et « Dans une langue apprise à un enfant. Dans un prénom. Dans une lumière allumée le 18 mai. » (`experience.diaspora`, `diasporaSub`). « L'aube » les redit. À accepter, ou à remplacer par une autre phrase du site.
  - **La forme** est celle des neuf districts que met en évidence la carte du chapitre IX (Jaffna, Kilinochchi, Mannar, Mullaitivu, Vavuniya, Trincomalee, Batticaloa, Ampara, Puttalam), liste recopiée dans `gl/GlDiaspora.tsx` : si la carte change, la changer aussi ici.
  - Près de la moitié des lampes restent sur la terre : la proportion est un choix d'image, pas un chiffre (`stays` dans le shader).
  - Sans WebGL ou en mouvement réduit, il n'y a rien à la place des lampes (le texte seul).
  - L'ancienne image de la pièce n'est plus utilisée (`public/images/prologue/`, 4,7 Mo avec les PNG) : à supprimer si cette version est gardée. Les trois raccourcis 1981 / 1983 / 2009 ont aussi quitté la première page (ils restent dans le menu des chapitres).
- [ ] **Allègement du site (15 novembre)** : de 73 à 51 écrans sur ordinateur, de 82 à 59 sur téléphone ; le récit jusqu'à la lampe fait 35 écrans (39 sur téléphone). Tout est réversible, mais ce sont des choix d'auteur à relire :
  - **Nouvel ordre.** Le récit : la terre, l'étau, le feu, la promesse, juillet noir, Mullivaikkal, les disparus, l'aube, la lampe (chapitres I à VIII). Puis, sous le titre « Repères » : la patrie, les symboles, Maaveerar Naal, Prabhakaran (numérotés i à iv), puis les sources. L'ordre est dans `chapters` (`data/narrative.ts`, champ `annex`) et dans `app/page.tsx`.
  - **Repères dépliés (19 novembre, demande de l'auteur)** : les quatre repères ne sont plus repliés derrière leur titre et un « + ». Sous « Repères », chacun s'affiche en entier, avec son carton de titre, comme un chapitre du récit (`components/vigil/Reperes.tsx` ; les règles `.reperes-card` de `app/globals.css` sont retirées). La page s'allonge d'autant : le compte d'écrans ci-dessus n'est plus à jour.
  - **« Une terre » : colonne de gauche en pleine hauteur (19 novembre, demande de l'auteur)** : sur ordinateur, le titre et la fleur de karthigai occupent toute la hauteur de l'écran sous l'en-tête pendant que les trois périodes défilent ; la fleur grandit avec l'écran, le titre est centré (`components/vigil/LandHistory.module.css`, bloc `min-width: 1024px`). Téléphone inchangé.
  - **Texte ajouté, à relire (surtout le tamoul)** dans `data/research.ts` : « Repères » / « Landmarks » / « குறிப்புகள் » ; « Après le récit : les lieux, les symboles, les jours de mémoire, une figure. » et ses traductions ; « Toutes les sources ».
  - **Mullivaikkal : huit passages au lieu de dix.** « Le refuge » est devenu la première phrase de « Sous les obus » ; « La trace » (la phrase de la rédaction et les empreintes de pas) est retirée ; le paragraphe juridique sous « Nommer » n'y figure plus (il reste au-dessus du générique). Les liens de source sous chaque passage sont retirés : les sept sources sont dans « Sources & repères » en fin de chapitre.
  - **Les symboles : le drapeau et la fleur seulement.** Le léopard et le coucal, sans source institutionnelle, ne sont plus affichés (leurs textes sont toujours dans `data/narrative.ts`). La phrase d'ouverture du chapitre a été raccourcie en conséquence dans les trois langues (« Le drapeau, la fleur : chacun raconte… ») : tamoul à relire.
  - **La patrie** : plus de voyage en dix écrans ; c'est l'atlas à consulter, avec ses dix lieux. Le code du voyage est toujours là, éteint (`styles.journey` dans `ChPatrie.tsx`) : à supprimer si ce choix est gardé.
  - **L'urne en bois, en 3D (21 novembre, demande de l'auteur)** : l'urne de « La promesse » est un objet éclairé (`gl/GlBallot.tsx`), plus un dessin : caisse de planches vue de trois quarts, veinage propre à chaque planche (cernes, nœuds, bois de bout aux angles), arêtes usées, fente creusée dans le couvercle, moraillon et cadenas, jour venant de la gauche, ombres portées (celle du bulletin sur le couvercle, celle de la caisse sur la table). Les bulletins sont du papier plié qui descend dans la fente, au même rythme qu'avant. Le dessin SVG (lui aussi refait en bois) reste ce qu'on voit en mouvement réduit, en lecture calme et sans WebGL. `gl/mount.ts` accepte maintenant `antialias` et `shadows` pour une scène. À décider par l'auteur : la forme est une caisse en bois générique (les urnes sri-lankaises étaient bien en bois, mais ni la forme ni le cadenas ne viennent d'une photo de 1977) ; la scène, jusque-là en noir et blanc, a la couleur du bois. À regarder sur un vrai téléphone.
  - **Optimisation et retrait de la valise (21 novembre, demande de l'auteur)** : la scène « 03 · Évocation visuelle » de « Juillet noir » (la pièce, la valise) est retirée, ses fichiers supprimés ; l'évocation de Maaveerar devient la 03. À décider par l'auteur : la phrase « Ce que l'exil emporte ne tient pas dans une valise. » est restée, elle se lit seule. Chargement : hydratation chapitre par chapitre (`Suspense`), three.js réduit à ce qui sert (`gl/three.ts`, −42 kB compressés), trois fichiers de police en moins (le « ᵉ » des ordinaux français est devenu « e » : « XIIIe s. »), plus de restyle de tout le document à l'ouverture (`--draught`, `data-theme`, `:has()`), cache d'un jour sur images et sons. Mesuré en local, profil téléphone ralenti 4× : blocage du fil principal d'environ 575 ms à 300 ms, JavaScript 469 → 425 kB, polices 461 → 393 kB. Suite, le même jour : les textes sont séparés par langue au build (`scripts/lang-loader.cjs`, voir DESIGN.md) sans toucher aux fichiers de `data/` ; les shaders se compilent à côté de la page ; `public/images/prologue/` est supprimé ; le latin de Noto Serif Tamil ne se charge plus que sur une page en tamoul (en français et en anglais, les lettres latines mêlées à du tamoul, comme « N'oublions jamais · », sont en Newsreader). Après tout cela, en local, profil téléphone ralenti 4× : JavaScript 469 → 400 kB, polices 461 → 356 kB (10 → 6 fichiers), blocage du fil principal d'environ 575 → 340 ms. À vérifier sur un vrai téléphone : le changement de langue sur un réseau lent (la page reste dans la langue en cours jusqu'à l'arrivée du fichier, sans indicateur), et les arrivées sur les scènes 3D.
  - **Le drapeau en 3D (20 novembre, demande de l'auteur)** : le drapeau est une étoffe qui ondule (`gl/GlFlag.tsx`), dessinée par-dessus l'image avec ses propres pixels ; plis éclairés, monté sur une hampe en bois avec deux bagues et un pommeau en laiton, le pointeur tourne autour de la hampe. Le geste de déroulement au défilement est gardé. Sans WebGL, en mouvement réduit et en lecture calme : l'image plate, comme avant. À regarder sur un vrai téléphone (il s'anime en continu tant qu'il est à l'écran).
  - **La patrie, sans districts (19 novembre, demande de l'auteur)** : l'onglet « Districts », la liste des districts, le lien « Dans le district », la légende et les frontières intérieures sont retirés ; la terre est dessinée d'un seul tenant et on ne choisit plus que des lieux. Le voyage est rallumé (il remplace la ligne ci-dessus) : le défilement mène de lieu en lieu, plus vite qu'avant (`--leg: 36svh`). Sans zoom (20 novembre, demande de l'auteur) : la carte ne bouge plus, seuls la lumière et son trait voyagent ; sur téléphone la carte est cadrée sur le Nord et l'Est (le Sud, où il n'y a aucun lieu, est coupé) pour que les lieux restent lisibles. L'animation est gardée : à chaque arrivée, la zone autour du lieu s'éclaire, son contour se trace, un reflet la traverse (c'est toujours le tracé du district, sans le nommer). À trancher : garder ou non la mention « Limites des districts · geoBoundaries » (les tracés viennent toujours de là, donc je l'ai laissée).
  - **Prabhakaran** : déplacé dans les repères, texte et portrait inchangés (la question des droits du portrait reste ouverte, voir « Droits »).
  - **Chapitres calmés, puis rendus à leurs scènes** : voir plus haut le retrait de « Ceux qui ne rentrent pas ».
  - **Habillage** : cartons de titre à deux tiers d'écran ; la phrase du chapitre suivant n'est plus répétée en fin de chapitre ; le générique des 42 sources est replié (il s'ouvre quand on clique « Les sources » où que ce soit) ; la mention « J / K » est retirée (les touches fonctionnent toujours).
  - **Non fait** : le bandeau « Lecture calme / son / sources » sous l'ouverture est resté (pas de place pour ces options dans l'en-tête sur téléphone) ; les redites de dates entre chapitres n'ont pas été réécrites.
- [ ] **Chapitre « Ceux qui ne rentrent pas » retiré de la page (15 novembre)**, à votre demande. « L'aube » devient le chapitre VII et suit directement Mullivaikkal. Le site ne parle plus des disparitions forcées que par une ligne de « L'aube » (« 2024 — Chercher les disparus », avec sa source). Rien n'est supprimé du dépôt : `components/vigil/ChDisparus.tsx`, `Disparus.module.css`, ses textes et ses sources restent là, inutilisés ; pour le remettre, une ligne dans `app/page.tsx` et son entrée dans `chapters` (`data/narrative.ts`). À supprimer pour de bon si le choix est définitif.
  - La place rendue est allée aux scènes qui avaient été raccourcies ou figées : les bulletins de « La promesse » se glissent de nouveau dans l'urne au défilement (un écran un tiers au lieu de deux), les murs de « L'étau » se resserrent de nouveau, les rayonnages du « Feu », la valise de « Juillet » et la marche de « La terre » ont retrouvé de la longueur.
- [ ] **Deuxième allègement, après relecture sur 128 captures (15 novembre)** : le site fait maintenant 36,5 écrans sur ordinateur et 41 sur téléphone (il en faisait 73 et 82). À relire :
  - **Les repères sont quatre cartes fermées** après la lampe (`Reperes.tsx`) : La patrie, Les symboles, Maaveerar Naal, Prabhakaran. Chacune s'ouvre sur son chapitre ; un lien vers l'un d'eux l'ouvre au passage. Ils ne sont plus dans le rail ni atteints par J/K.
  - **Le champ de lampes du 27 novembre est revenu dans le récit**, à la fin de « L'aube », juste avant la lampe du lecteur. Il porte toujours la mention « 04 · Évocation visuelle ». Le repère « Maaveerar Naal » n'a plus cette scène.
  - **Fin de chapitre** : plus de bloc « Poursuivre le récit » (le titre était dit deux fois) ; il ne reste que les sources, dont le libellé est devenu « Sources » dans les trois langues (« ஆதாரங்கள் »). Les textes `researchCopy.next` et `.end` ne servent plus.
  - **Ouverture** : le titre reste à l'écran pendant que les lampes partent ; les deux phrases reprises de « L'aube » en sont retirées (elles ne sont plus dites qu'une fois, dans « L'aube »).
  - **Téléphone** : la pastille de chapitre se range quand on descend et revient quand on remonte.
  - Les disparus et la marche de « La terre » sont plus courts ; l'urne de « La promesse » est plus petite ; le mot tamoul derrière les cartons de titre est deux fois plus visible ; la fin de page est resserrée.
  - **Constat corrigé** : j'avais écrit que le texte était trop petit sur ordinateur. Mesuré : le corps est à 17 px partout, sauf deux paragraphes des « Disparus » (15 px), passés à 16,5 px. Rien d'autre n'a été changé.
- [ ] **Palmiers et fleur redessinés (15 novembre)**, à regarder :
  - Les palmiers de « La terre » sont maintenant de vrais palmyres (feuilles en éventail au bout de longs pétioles, tête ronde, jupe de feuilles mortes, tronc annelé plus épais au pied). Ils restent des silhouettes à contre-jour : c'est le parti pris de la scène. Les montrer en couleurs, de jour, demanderait de refaire toute la scène.
  - La fleur de karthigai (Gloriosa superba) est redessinée d'après la plante : six tépales rejetés en arrière et presque droits (une première version les courbait trop), bords ondulés jaunes, corps écarlate, ovaire vert, six étamines à grandes anthères, style coudé, fleur pendue à une crosse, tige qui grimpe en courbes lentes, une feuille par nœud en alternance, pliée sur la nervure et terminée en vrille, boutons. Un grain fin donne la matière.
  - Un décor a été ajouté derrière elle dans « La terre » (`KarthigaiSetting`) : le fourré flou où elle grimpe, deux de ses fleurs plus loin, la lumière à travers les feuilles, des herbes montées en graine, la branche sèche que tiennent ses vrilles, le sol et l'herbe à son pied. Le décor ne bouge pas ; seule la plante se balance devant. La petite fleur de « Maaveerar Naal » reste sans décor.
  - Elle se balance désormais d'un seul bloc, sur ordinateur comme sur téléphone : les pétales ne bougent plus séparément (le grain et les ombres douces coûteraient trop à repeindre à chaque image).
  - Ce sont des dessins, pas des photographies. Si vous voulez du photographique, il faut de vraies photos libres de droits (la photo de palmier envoyée porte un filigrane Dreamstime : elle n'a servi que de modèle, elle n'est pas dans le site).
- [ ] **Mullivaikkal refait en vraie 3D (20-21 novembre, demandes de l'auteur)**, à regarder et valider :
  - Un seul lieu (`gl/GlShore.tsx`, `gl/shore/`) : ciel couvert, mer, lagune, bande de sable, abris de toile, douze lampes à huile, vus par une vraie caméra qui change de place selon le passage (la bande vue de haut ; le camp vu d'une dune ; au ras du sable pour le kanji). Les anciens dessins plats, l'ancienne mer (`gl/GlSea.tsx`), le voile rouge et les deux images posées par-dessus (`MullivaikkalScenery.tsx`, `MemorialLamp.tsx`) sont supprimés.
  - **Le bombardement et le sang sont montrés (demande de l'auteur, 21 novembre : « ça manque du sang et bombardement »).** `PRODUCT.md` dit encore, ligne 27 : « La violence est évoquée par le geste et l'absence, jamais montrée. » **C'est à l'auteur de corriger cette ligne ou de revenir en arrière** ; je ne l'ai pas modifiée. Ce qui est à l'écran sous « Sous les obus » (`shore/shells.ts`) : des obus tombent dans la mer (gerbe d'eau) et au bord du camp (éclat, sable soulevé, fumée) toutes les 2 à 5 secondes, quelque chose brûle près de l'eau avec sa colonne de fumée, le sol tremble un peu, la mer rougit le long du sable et des flaques de sang apparaissent entre les abris ; le rouge reste dans l'eau jusqu'au bilan et s'efface au souvenir. **Aucune personne, aucun corps n'est dessiné.** Les éclats restent courts et espacés (jamais plus de trois par seconde).
  - **Le kanji est dans une demi-noix de coco** (`shore/offering.ts`), posée dans le sable à un avant-bras d'une lampe ; il fume tant qu'il est chaud, plus au silence ; au souvenir il est à côté de la lampe qui est restée. Plus d'image : c'est un objet du lieu, éclairé par les lampes.
  - **Le camp** : 22 abris (tentes à faîtière, appentis, auvents à quatre piquets avec saris ou bâches), quelques objets (marmite sur trois pierres, jarres, bidons, ballots), trois foyers en braises. Vérifier que cela sonne juste pour mai 2009.
  - **Les lampes** sont des coupelles de terre (agal vilakku). L'ordre d'allumage et d'extinction est inchangé.
  - **Les mouvements de caméra** sont continus (un ressort amorti) : plus de passage par le noir, plus d'écran bleu-vert (c'était le fond d'attente qui apparaissait derrière l'image ; il est maintenant sombre).
  - Pendant ce chapitre, le halo de la « lampe du lecteur » et la poussière dorée du site sont éteints (ils faisaient une tache jaune sur la nuit) : choix à confirmer.
  - Sur grand écran dense, la scène est dessinée à une densité de 1,5 (au lieu de 1,75) pour tenir 60 images par seconde ; la fumée et le feu de « Juillet noir » à 1,25, parce qu'ils divisaient la cadence par deux juste avant ce chapitre.
  - Mode papier : la scène est imprimée en lavis d'encre ; le sang n'y est pas rouge, les toiles y sortent plus claires que le sable.
  - Non mesuré : la fluidité et la chauffe sur un vrai téléphone, et la cadence dans un vrai Firefox (le Firefox de test n'a pas de carte graphique). `MemorialObjects.module.css` garde des règles de l'ancienne lampe en image, à nettoyer.
- [ ] **Palmiers, maison et fumée de la terre** (la valise et ses objets ont été retirés le 21 novembre) : vérifier qu'ils sonnent juste pour un foyer tamoul de 1983 et pour le Nord ; ce sont des évocations dessinées, pas des archives.
- [ ] Les rayonnages utilisent `color-mix()` : sur un très vieux navigateur, les étagères sont vides du début à la fin.
- [ ] **Son** : aucune musique ni voix n'a été ajoutée. Une voix de narrateur ou une tanpura réelles seraient le plus fort levier d'émotion ; une synthèse n'a pas été tentée (impossible à juger sans oreille, et risquée sur ce sujet).
- [x] Vérifié le 15 novembre dans WebKit (le moteur de Safari ; tailles 390×844, 360×740 et ordinateur) et dans Firefox : les douze scènes s'affichent, aucune erreur, aucun débordement horizontal en français, anglais et tamoul.
- [ ] Reste à voir sur de vrais appareils : la fluidité sur un téléphone (le coût GPU n'est pas mesurable en émulation) ; un iPhone qui n'est pas à jour (les versions de Safari antérieures à 26 n'ont pas le fondu lié au défilement : le site doit rester lisible, simplement sans ce fondu) ; l'impression.

## Sources

- [ ] Ouvrir à la main, dans un navigateur, les sources qui bloquent les robots : UNHCR (citoyenneté), Library of Congress (country study), UK Parliament (question 53578), Refworld (Panel 2011 et OISL). Le contenu du Panel, de l'OISL et de l'Internal Review Panel a été vérifié sur des miroirs officiels ; celui des trois premières ne l'a pas été.
- [ ] Lire le rapport du HCDH de 2024 sur les disparitions forcées : c'est un PDF scanné, illisible par script.
- [ ] Mettre à jour « Références consultées le 11 septembre 2026 » (`data/research.ts`, `researchCopy.reviewed`) une fois les deux points ci-dessus faits.
- [ ] International Crisis Group : le lien pointe vers leur espace de stockage (`icg-prod.s3.amazonaws.com`), lu mais moins stable. Le remplacer par la page officielle si elle s'ouvre normalement dans un navigateur.
- [ ] Tribunal permanent des peuples : le PDF anglais du jugement renvoie une erreur 403 ; le site cite la page de la session. Ne pas écrire que l'Inde a été jugée complice : le jugement reporte sa décision sur ce point.
- [ ] Décider si le chiffre officiel de Statistique Canada (environ 237 900 personnes capables de converser en tamoul, recensement 2021) entre dans « L'aube » ; le site ne donne aujourd'hui aucun chiffre pour la diaspora.

## Droits

- [ ] **Portrait de Prabhakaran** : obtenir l'autorisation de Reuters / NTB Scanpix avant toute publication, ou le remplacer. Voir `public/archive/prabhakaran-portrait.md`.

## Tamoul à relire

Ces phrases ont été écrites pendant la session, sans relecture par un locuteur.

- [ ] `components/vigil/Prologue.tsx` : « ஒலியுடன் நுழையுங்கள் » et l'indication sur le casque.
- [ ] `hooks/useAmbience.ts` : reprises telles quelles de l'ancien bandeau, à vérifier au passage.

## À vérifier sur de vrais appareils

- [ ] Un vrai téléphone, milieu de gamme si possible : fluidité des scènes WebGL (le feu, juillet, la mer de Mullivaikkal). Seule l'émulation a été testée.
- [ ] Safari et Firefox : le fondu depuis le noir des cartons de chapitre n'a été regardé que dans Chrome. Ailleurs, le site doit rester tel qu'avant.
- [ ] Le son sur iPhone : démarrage après « Entrer avec le son ».

## Mise en scène : réglages possibles

- [ ] Bandes noires sur téléphone : presque invisibles à 6 % de la hauteur. Les rendre visibles demande environ 12 %, donc de revoir la place des cartons en tamoul.
- [ ] Petits écrans (360×740) : « Entrer avec le son » demande environ 50 px de défilement.
- [ ] Titres de chapitre en tamoul sur ordinateur : réduits de 96 à 80 px pour tenir entre les bandes. À valider à l'œil.
- [ ] Durée des mouvements de caméra sur les photographies (9 à 12 s) : à juger en regardant, `components/vigil/Camera.module.css`.
- [ ] Grain vivant : à retirer s'il gêne (règle « Living grain » et `@keyframes grain-live` dans `app/globals.css`).

## Ménage

- [ ] Choisir la version à garder et la fusionner dans `main` (`git checkout main && git merge immersion && git push`, ou `film` pour la version sans les scènes).
- [ ] `components/vigil/Kaarthigai.tsx` et `gl/GlKaarthigai.tsx` ne sont importés nulle part : les supprimer ou les remettre en service.
- [ ] `tsconfig.json` contient une ligne `.next-dev-3002` ajoutée par un serveur de dev : la garder ou l'enlever.
- [ ] `.env.example` mentionne un jeton Mapbox qu'aucun code n'utilise.
- [ ] Après un `npm run fetch:fonts`, mettre à jour les trois noms de fichiers préchargés dans `app/layout.tsx` si la version des polices a changé.
- [ ] Les navigateurs de test Playwright (environ 300 Mo) sont dans `~/Library/Caches/ms-playwright` ; à supprimer s'ils ne servent plus.
