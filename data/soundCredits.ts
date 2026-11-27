/**
 * The recordings the ambient sound is made from (public/audio), from
 * Wikimedia Commons and Pixabay: field recordings only.
 * Each was trimmed, filtered and level-matched for the page; the CC BY-SA
 * ones remain under that licence, the Pixabay ones under the Pixabay
 * Content License.
 */

export interface SoundCredit {
  file: string
  what: { fr: string; en: string; ta: string }
  author: string
  license: string
  licenseUrl: string
  href: string
}

export const soundCredits: SoundCredit[] = [
  {
    file: 'sea.mp3',
    what: { fr: 'Vagues sur une plage', en: 'Waves on a beach', ta: 'கடற்கரை அலைகள்' },
    author: 'soundangel1111',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-ocean-beach-waves-332383/',
  },
  {
    file: 'fire.mp3',
    what: { fr: 'Un grand feu', en: 'A blazing fire', ta: 'கொழுந்துவிட்டெரியும் தீ' },
    author: 'SoundReality',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-blazing-fire-394355/',
  },
  {
    file: 'crackle.mp3',
    what: { fr: 'Le bois qui craque dans le feu', en: 'Wood crackling in a fire', ta: 'தீயில் வெடிக்கும் விறகு' },
    author: 'SoundReality',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-fire-crackling-sound-499636/',
  },
  {
    file: 'shells.mp3',
    what: { fr: 'Explosions lointaines', en: 'Distant explosions', ta: 'தொலைதூர வெடிப்புகள்' },
    author: 'Alban_Gogh',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-quot-distant-explosions-quot-sound-effect-411722/',
  },
  {
    file: 'wind.mp3',
    what: { fr: 'Vent dans les arbres', en: 'Wind in the trees', ta: 'மரங்களில் காற்று' },
    author: 'SoundsForYou',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-wind-in-trees-117477/',
  },
  {
    file: 'birds.mp3',
    what: { fr: 'Forêt au matin', en: 'A forest in the morning', ta: 'காலைக் காடு' },
    author: 'TanwerAman',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-forest-ambience-hq-356807/',
  },
  {
    file: 'robin.mp3',
    what: { fr: 'Le shama dayal (magpie robin)', en: 'The oriental magpie robin', ta: 'குண்டுக்கரிச்சான்' },
    author: 'ashraf6475ali',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-oriental-magpie-robin-singing-melodious-doyle-bird-call-in-nature-313373/',
  },
  {
    file: 'rain.mp3',
    what: { fr: 'Pluie douce sur un toit de tuiles', en: 'Soft rain on a tiled roof', ta: 'ஓட்டுக் கூரையில் மென்மழை' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/nature-soft-rain-on-a-tile-roof-14515/',
  },
  {
    file: 'crowd.mp3',
    what: { fr: 'Une foule qui murmure', en: 'A crowd murmuring', ta: 'முணுமுணுக்கும் கூட்டம்' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/people-crowd-murmuring-60721/',
  },
  {
    file: 'crowd-room.mp3',
    what: { fr: 'Murmures dans une salle', en: 'Murmurs in a room', ta: 'அறையில் முணுமுணுப்பு' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/people-indoor-adult-murmur-small-groupwav-14573/',
  },
  {
    file: 'shot.mp3',
    what: { fr: 'Un coup de fusil', en: 'A rifle shot', ta: 'துப்பாக்கிச் சூடு' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-single-gunshot-54-40780/',
  },
  {
    file: 'stamp.mp3',
    what: { fr: 'Un tampon', en: 'A rubber stamp', ta: 'முத்திரை' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-traditional-stamp-44189/',
  },
  {
    file: 'typewriter.mp3',
    what: { fr: 'Une machine à écrire', en: 'A typewriter', ta: 'தட்டச்சுப்பொறி' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-typewriter-typing-68696/',
  },
  {
    file: 'paper.mp3',
    what: { fr: 'Une feuille posée', en: 'A sheet set down', ta: 'வைக்கப்படும் தாள்' },
    author: 'OxidVideos',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-paper-slide-short-478835/',
  },
  {
    file: 'page.mp3',
    what: { fr: 'Une page', en: 'A page', ta: 'ஒரு பக்கம்' },
    author: 'CreatorsHome',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-turn-a-page-336933/',
  },
  {
    file: 'pencil.mp3',
    what: { fr: 'Un crayon qui trace', en: 'A pencil drawing a line', ta: 'கோடு வரையும் பென்சில்' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-drawing-a-line-69277/',
  },
  {
    file: 'flag.mp3',
    what: { fr: 'Un drapeau dans le vent', en: 'A flag in the wind', ta: 'காற்றில் கொடி' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-flag-6367/',
  },
  {
    file: 'match.mp3',
    what: { fr: 'Une allumette qu’on frotte', en: 'A match struck', ta: 'உரசப்படும் தீக்குச்சி' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-striking-match-46839/',
  },
  {
    file: 'ignite.mp3',
    what: { fr: 'Une flamme qui prend', en: 'A flame catching', ta: 'பற்றும் சுடர்' },
    author: 'freesound_community',
    license: 'Pixabay',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
    href: 'https://pixabay.com/sound-effects/film-special-effects-match-ignite-no-strike-37252/',
  },
  {
    file: 'crickets.mp3',
    what: { fr: 'Grillons', en: 'Crickets', ta: 'சில்வண்டுகள்' },
    author: 'Fortunamarco2003',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    href: 'https://commons.wikimedia.org/wiki/File:Night_original_format.wav',
  },
  {
    file: 'clock.mp3',
    what: { fr: 'Une horloge comtoise', en: 'A grandfather clock', ta: 'ஒரு பழைய சுவர்க்கடிகாரம்' },
    author: 'Jud McCranie',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    href: 'https://commons.wikimedia.org/wiki/File:Grandfather_Clock_Ticking.ogg',
  },
  {
    file: 'koel.mp3',
    what: { fr: 'Le koël (kuyil), Ezhimala, Kerala', en: 'The Asian koel (kuyil), Ezhimala, Kerala', ta: 'குயில், எழிமலை, கேரளம்' },
    author: 'Manoj Karingamadathil',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    href: 'https://commons.wikimedia.org/wiki/File:Asian_Koel_Eudynamys_scolopaceus_from_Ezhimala_Kannur_Kerala.wav',
  },
  {
    file: 'bell.mp3',
    what: { fr: 'Ghanta, cloche rituelle en laiton', en: 'Ghanta, a brass ritual bell', ta: 'கண்டாமணி, பித்தளைப் பூசை மணி' },
    author: 'the_very_Real_Horst',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    href: 'https://commons.wikimedia.org/wiki/File:274316_the-very-real-horst_ghanta-leather-mallet-2015-05-16.wav',
  },
]

export const soundCreditsLabel = {
  fr: 'Sons — enregistrements de terrain',
  en: 'Sound — field recordings',
  ta: 'ஒலிகள் — கள ஒலிப்பதிவுகள்',
}
