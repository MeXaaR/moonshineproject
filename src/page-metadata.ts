const origin = 'https://moonshineproject.fr';
export const logoPath = '/logo/moonshine-project-384.png';

const pages = {
  home: {
    path: '/',
    title: 'Moonshine Project — Duo électro instrumental en live',
    description: 'Coline et Stan mêlent didgeridoo, flûtes, guimbardes et synthés dans un live électro de 1 h 30. Écoutez leurs morceaux et découvrez le duo sur scène.',
  },
  album: {
    path: '/galerie/',
    title: 'Moonshine Project en concert à Massat — Galerie photo',
    description: 'Les 30 photos du concert de Moonshine Project à Massat le 14 novembre 2026. Retrouvez Coline et Stan sur scène à travers les images d’Alex Reyto.',
  },
  legal: {
    path: '/mentions-legales/',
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
  const { title, description, path } = pages[key];
  const url = origin + path;
  const schema = key === 'home' ? {
    '@type': 'MusicGroup',
    '@id': origin + '/#groupe',
    name: 'Moonshine Project',
    logo: origin + logoPath,
    genre: ['House', 'Dub', 'Drum and bass', 'Trance', 'Acid techno'],
    member: ['Coline', 'Stan'].map(name => ({ '@type': 'Person', name })),
    sameAs: ['https://www.youtube.com/@MoonShineProject'],
  } : {
    '@type': key === 'album' ? 'ImageGallery' : 'WebPage',
    name: title,
    inLanguage: 'fr',
  };

  return {
    title, description, url,
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', ...schema, url, description }),
  };
}
