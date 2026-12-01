const origin = 'https://moonshineproject.fr';
export const logoPath = '/logo/moonshine-project-384.png';

const groupId = origin + '/#groupe';

const pages = {
  home: {
    path: '/',
    image: 'moonshine-project',
    imageAlt: 'Le logo lunaire de Moonshine Project entre Stan à la flûte et Coline au chant, sur fond d’aurores.',
    title: 'Moonshine Project — Duo électro-organique en live',
    description: 'Coline et Stan mêlent didgeridoo, flûtes, guimbardes et synthés dans un live électro-organique de 1 h 30. Écoutez leurs morceaux et découvrez le duo sur scène.',
  },
  album: {
    path: '/galerie/',
    image: 'concert-massat',
    imageAlt: 'Coline et Stan sur scène à Massat devant les lettres lumineuses de Moonshine Project. Photo d’Alex Reyto.',
    title: 'Moonshine Project en concert à Massat — Galerie photo',
    description: 'Les 30 photos du concert de Moonshine Project à Massat le 14 novembre 2026. Retrouvez Coline et Stan sur scène à travers les images d’Alex Reyto.',
  },
  legal: {
    path: '/mentions-legales/',
    image: 'mentions-legales',
    imageAlt: 'Le logo lunaire de Moonshine Project sur fond d’aurores, au-dessus du titre « Mentions légales ».',
    title: 'Mentions légales et crédits — Moonshine Project',
    description: 'Éditeur, hébergement et contacts du site de Moonshine Project. Retrouvez les crédits de la musique, du logo et des photographies de concert.',
  },
};

export function pageFromPath(pathname: string): keyof typeof pages {
  const path = pathname.replace(/(?:\/index\.html|\/)$/, '');
  if (path === '/mentions-legales') return 'legal';
  return path === '/galerie' ? 'album' : 'home';
}

export function pageMetadata(key: keyof typeof pages) {
  const { title, description, path, image, imageAlt } = pages[key];
  const imageUrl = origin + '/partage/' + image + '.jpg';
  const url = origin + path;
  const schema = key === 'home' ? {
    '@type': 'MusicGroup',
    '@id': groupId,
    name: 'Moonshine Project',
    logo: origin + logoPath,
    image: origin + '/img/massat/20.webp',
    email: 'moonshineproject09@gmail.com',
    genre: ['House', 'Dub', 'Drum and bass', 'Trance', 'Acid techno'],
    member: ['Coline', 'Stan'].map(name => ({ '@type': 'Person', name })),
    sameAs: [
      'https://www.youtube.com/@MoonShineProject',
      'https://www.facebook.com/profile.php?id=61596971825942',
    ],
  } : {
    '@type': key === 'album' ? 'ImageGallery' : 'WebPage',
    name: title,
    inLanguage: 'fr',
    ...(key === 'album' && { about: { '@id': groupId } }),
  };

  return {
    title, description, url,
    socialTags: [
      ...Object.entries({
        'og:type': 'website', 'og:locale': 'fr_FR', 'og:site_name': 'Moonshine Project',
        'og:title': title, 'og:description': description, 'og:url': url, 'og:image': imageUrl,
        'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': imageAlt,
      }).map(([key, content]) => ({ attribute: 'property', key, content })),
      ...Object.entries({
        'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
        'twitter:image': imageUrl, 'twitter:image:alt': imageAlt,
      }).map(([key, content]) => ({ attribute: 'name', key, content })),
    ],
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', ...schema, url, description }),
  };
}
