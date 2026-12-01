/** Photos du concert de Massat, classées par numéro de prise de vue. */
const photos: [number, number, string][] = [
  [1365, 2048, "Coline sur scène en surimpression dans la lumière violette"],
  [1366, 2048, "Stan à la flûte traversière devant le djembé"],
  [2048, 1366, "Stan joue de la flûte derrière les claviers"],
  [1365, 2048, "Les mains de Stan au-dessus des machines"],
  [2048, 1365, "Coline chante au côté de Stan devant la Lune"],
  [1365, 2048, "Coline au micro sous une lumière verte"],
  [1365, 2048, "Les mains de Coline autour du micro"],
  [1365, 2048, "Stan penché sur sa console sous les lumières bleues"],
  [1365, 2048, "Gros plan sur les machines et la main du musicien"],
  [2048, 1366, "Le duo sur scène devant la Lune illuminée"],
  [2048, 1365, "Coline et Stan derrière leur table de scène"],
  [1365, 2048, "Coline sur scène de profil dans la pénombre"],
  [2048, 1365, "Coline au micro, les mains ouvertes devant la Lune"],
  [2048, 1366, "Les deux artistes face au public dans la lumière bleue"],
  [1365, 2048, "Stan lève la main dans le faisceau du projecteur"],
  [1366, 2048, "Stan en veste rayée derrière les claviers"],
  [1365, 2048, "La main de Stan sur les commandes de la console"],
  [1365, 2048, "Stan penché vers un micro sur scène"],
  [1365, 2048, "Coline chante dans une lumière bleue et rose"],
  [2048, 1365, "Stan et Coline devant les lettres lumineuses de Moonshine Project"],
  [1365, 2048, "Portrait de Coline au chant, de profil"],
  [2048, 1365, "Stan joue de la flûte devant la Lune blanche"],
  [1365, 2048, "La Lune lumineuse au-dessus du duo en concert"],
  [1365, 2048, "Stan aux instruments sous les lumières roses"],
  [1365, 2048, "Stan souffle dans le didgeridoo"],
  [1365, 2048, "Coline et Stan dans les ombres de la scène"],
  [1365, 2048, "Coline au micro devant le disque lunaire"],
  [1365, 2048, "Gros plan sur les mains aux claviers et aux machines"],
  [2048, 1366, "Vue large du duo et de la scénographie lunaire"],
  [2048, 1365, "Le duo à Massat dans les lumières violettes"],
];

const mobilePhoto = 20;
const selection = [1, 2, 6, 10, 13, mobilePhoto, 21, 22, 28, 30];

export function concertPhotos(featured: boolean) {
  const numbers = featured ? selection : photos.map((_, i) => i + 1);
  return numbers.map(n => {
    const [width, height, alt] = photos[n - 1];
    const path = `/img/massat/${String(n).padStart(2, '0')}`;
    const mobileOnly = featured && n === mobilePhoto ? ' data-mobile-photo' : '';
    return `<a${mobileOnly} href="${path}.webp" data-pswp-width="${width}" data-pswp-height="${height}" data-cropped="true">
      <img src="${path}-mini.webp" width="${width}" height="${height}" loading="lazy" decoding="async" alt="${alt}">
    </a>`;
  }).join('\n');
}
