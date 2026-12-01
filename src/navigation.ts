import { pageFromPath, pageMetadata } from './page-metadata';
import { closePhotoViewer } from './photo-viewer';

function currentPage() {
  return pageFromPath(location.pathname);
}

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
    const metadata = pageMetadata(activePage);
    document.title = metadata.title;
    document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = metadata.description;
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href = metadata.url;
    document.getElementById('page-schema')!.textContent = metadata.jsonLd;
    for (const { attribute, key, content } of metadata.socialTags) {
      document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)!.content = content;
    }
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
