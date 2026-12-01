import { closePhotoViewer } from './photo-viewer';

function currentPage() {
  const path = location.pathname.replace(/(?:\/index\.html|\/)$/, '');
  if (path === '/mentions-legales') return 'legal';
  return path === '/galerie' ? 'album' : 'home';
}

const titles = {
  legal: 'Mentions légales et crédits — Moonshine Project',
  album: 'Concert à Massat — Moonshine Project',
  home: 'Moonshine Project — duo électro, souffle et voix',
};

export function setupNavigation(startHome: () => void) {
  const scroller = document.getElementById('scroller')!;
  const album = document.querySelector<HTMLElement>('.album-content')!;
  const legal = document.getElementById('mentions-legales')!;
  const returnLink = legal.querySelector<HTMLAnchorElement>('[data-page-link]')!;
  const homeSearch = currentPage() === 'home' ? location.search : '';
  const liveLink = album.querySelector<HTMLAnchorElement>('[data-page-link]')!;
  liveLink.href = '/' + homeSearch + '#live';

  let homeStarted = false;
  let albumStarted = false;
  let activePage: ReturnType<typeof currentPage>;

  function showPage() {
    activePage = currentPage();
    closePhotoViewer();
    document.body.classList.toggle('album-page', activePage === 'album');
    document.body.classList.toggle('legal-page', activePage === 'legal');
    scroller.inert = activePage !== 'home';
    document.title = titles[activePage];
    if (activePage === 'legal') {
      returnLink.href = history.state?.fromAlbum ? '/galerie/' : '/' + homeSearch + '#contact';
      returnLink.textContent = history.state?.fromAlbum ? '← Retour à la galerie' : '← Retour au site';
      legal.focus({ preventScroll: true });
    } else if (activePage === 'album') {
      if (!albumStarted && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        albumStarted = true;
        import('./gl/gallery-sky').then(({ startGallerySky }) => {
          startGallerySky(document.querySelector<HTMLCanvasElement>('.album-sky')!);
        }).catch(() => { /* Le fond CSS reste visible sans WebGL. */ });
      }
      album.focus({ preventScroll: true });
    } else {
      if (!homeStarted) {
        homeStarted = true;
        startHome();
      }
      scroller.focus({ preventScroll: true });
    }
    document.dispatchEvent(new Event('sitepagechange'));
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-page-link]')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState({ fromAlbum: activePage === 'album' }, '', link.href);
      showPage();
      if (activePage === 'home') document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
      else document.body.scrollTop = 0;
    });
  }
  window.addEventListener('popstate', () => {
    if (activePage !== currentPage()) showPage();
  });
  showPage();
}
