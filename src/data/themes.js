/**
 * Theme config that isn't content: font files and browser chrome colour.
 * Content per theme (hero photo, copy, floating pieces) lives in storeData.json → themes[].
 */
export const THEME_FONTS = {
  shaadi: null, // linked in index.html
  heera:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Manrope:wght@400;500;600;700&display=swap',
  darbar:
    'https://fonts.googleapis.com/css2?family=Marcellus&family=Manrope:wght@400;500;600;700&display=swap',
  gulabi:
    'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700;12..96,800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap',
  chandi:
    'https://fonts.googleapis.com/css2?family=Young+Serif&family=Outfit:wght@400;500;600&display=swap',
};
THEME_FONTS['grand-opening'] = THEME_FONTS.heera;

export const THEME_COLOR = {
  'grand-opening': '#101512',
  shaadi: '#FFF7EC',
  heera: '#0F0D0C',
  darbar: '#0E2F27',
  gulabi: '#FFF5F5',
  chandi: '#EEF1F8',
};
