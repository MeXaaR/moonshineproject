import gsap from 'gsap';

/**
 * Musique de fond. Le site est muet au départ (contrainte autoplay des navigateurs) :
 * le fichier n'est même pas téléchargé avant le premier clic.
 *
 * Pour remplacer le placeholder : déposer le vrai fichier dans `public/audio/`
 * et changer AUDIO_SRC (mp3 ou m4a, boucle propre de préférence).
 */
export const AUDIO_SRC = `${import.meta.env.BASE_URL}audio/fond-placeholder.mp3`;
const VOLUME = 0.8;

export function setupAudio(soundButton: HTMLButtonElement, listenButton: HTMLButtonElement | null) {
  let audio: HTMLAudioElement | null = null;
  let playing = false;
  const label = listenButton?.querySelector<HTMLElement>('.listen__label');

  const render = () => {
    soundButton.setAttribute('aria-pressed', String(playing));
    soundButton.setAttribute('aria-label', playing ? 'Couper la musique' : 'Activer la musique');
    listenButton?.setAttribute('aria-pressed', String(playing));
    if (label) label.textContent = playing ? 'En écoute · couper' : 'Écouter';
  };

  async function play() {
    if (!audio) {
      audio = new Audio(AUDIO_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
    }
    try {
      await audio.play();
    } catch {
      playing = false;
      render();
      return;
    }
    gsap.killTweensOf(audio);
    gsap.to(audio, { volume: VOLUME, duration: 1.2, ease: 'power1.out' });
  }

  function stop() {
    if (!audio) return;
    const a = audio;
    gsap.killTweensOf(a);
    gsap.to(a, { volume: 0, duration: 0.5, ease: 'power1.in', onComplete: () => a.pause() });
  }

  const set = (on: boolean) => {
    if (on === playing) return;
    playing = on;
    render();
    if (on) void play();
    else stop();
  };

  soundButton.addEventListener('click', () => set(!playing));
  listenButton?.addEventListener('click', () => set(!playing));
  render();
}
