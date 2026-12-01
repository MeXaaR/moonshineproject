import PhotoSwipeLightbox from 'photoswipe/lightbox';
import 'photoswipe/style.css';

const viewer = new PhotoSwipeLightbox({
  gallery: '.concert-grid',
  children: 'a',
  pswpModule: () => import('photoswipe'),
  bgOpacity: .97,
  closeTitle: 'Fermer',
  zoomTitle: 'Zoomer',
  arrowPrevTitle: 'Photo précédente',
  arrowNextTitle: 'Photo suivante',
  errorMsg: 'Impossible de charger cette photo.',
});
viewer.init();

export function closePhotoViewer() {
  const photo = viewer.pswp;
  if (!photo || photo.isDestroying) return;
  photo.options.returnFocus = false;
  photo.options.showHideAnimationType = 'none';
  if (photo.opener.isOpen) photo.close();
  else photo.on('openingAnimationEnd', () => photo.close());
}
