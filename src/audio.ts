import gsap from 'gsap';

function setupListenHint(
  hint: HTMLElement, ambience: HTMLAudioElement, tracks: NodeListOf<HTMLAudioElement>,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const evaporate = () => {
    if (hint.hidden || hint.hasAttribute('data-evaporating')) return;
    hint.setAttribute('data-evaporating', '');
    const finish = () => {
      if (!hint.hasAttribute('data-evaporating') || hint.getAnimations().some(a => a.playState === 'running')) return;
      hint.hidden = true;
      hint.removeAttribute('data-evaporating');
    };
    const [animation] = hint.getAnimations();
    if (animation) void animation.finished.then(finish, finish);
    else finish();
  };
  const show = () => {
    hint.removeAttribute('data-evaporating');
    hint.hidden = false;
  };
  const dismiss = () => {
    window.clearTimeout(timeout);
    controller.abort();
    evaporate();
  };
  const timeout = window.setTimeout(dismiss, 10_000);

  show();
  window.addEventListener('blur', evaporate, options);
  window.addEventListener('focus', show, options);
  for (const audio of [ambience, ...tracks]) audio.addEventListener('playing', dismiss, options);
}

function setupTrackPlayer(track: HTMLAudioElement) {
  const title = document.getElementById(track.getAttribute('aria-labelledby')!)!.textContent;
  const player = document.createElement('div');
  player.className = 'track-player';
  const button = document.createElement('button');
  button.type = 'button';
  const seek = document.createElement('input');
  seek.type = 'range';
  seek.min = '0';
  seek.step = '1';
  seek.value = '0';
  seek.disabled = true;
  seek.setAttribute('aria-label', `Position dans « ${title} »`);

  const updateButton = () => {
    button.toggleAttribute('data-playing', !track.paused);
    button.setAttribute('aria-label', `${track.paused ? 'Lire' : 'Mettre en pause'} « ${title} »`);
  };
  const updatePosition = () => {
    const seconds = Math.floor(track.currentTime);
    seek.value = String(seconds);
    seek.setAttribute('aria-valuetext', `${Math.floor(seconds / 60)} min ${seconds % 60} s`);
  };
  button.addEventListener('click', () => {
    if (track.paused) void track.play().catch(updateButton);
    else track.pause();
  });
  track.addEventListener('play', updateButton);
  track.addEventListener('pause', updateButton);
  track.addEventListener('durationchange', () => {
    if (Number.isFinite(track.duration)) {
      seek.max = String(Math.floor(track.duration));
      seek.disabled = false;
    }
  });
  track.addEventListener('timeupdate', updatePosition);
  seek.addEventListener('input', () => { track.currentTime = seek.valueAsNumber; });
  track.addEventListener('error', () => {
    player.remove();
    track.controls = true;
  }, { once: true });

  updateButton();
  updatePosition();
  player.append(button, seek);
  track.after(player);
  track.controls = false;
}

export function setupAudio(
  soundButton: HTMLButtonElement,
  ambience: HTMLAudioElement,
  tracks: NodeListOf<HTMLAudioElement>,
) {
  let resumeAfterTrack = false;
  let currentTrack: HTMLAudioElement | null = null;
  const videos = document.querySelectorAll<HTMLVideoElement>('.live-videos video');

  const render = () => {
    soundButton.setAttribute('aria-pressed', String(!ambience.paused));
    soundButton.setAttribute('aria-label', ambience.paused ? 'Activer la musique d’ambiance' : 'Couper la musique d’ambiance');
  };

  function playAmbience() {
    gsap.killTweensOf(ambience);
    ambience.volume = 0;
    void ambience.play().then(() => {
      if (!ambience.paused) gsap.to(ambience, { volume: 0.8, duration: 1.2, ease: 'power1.out' });
    }).catch(render);
  }

  setupListenHint(document.getElementById('listen-hint')!, ambience, tracks);
  ambience.addEventListener('play', render);
  ambience.addEventListener('pause', render);
  soundButton.addEventListener('click', () => {
    resumeAfterTrack = false;
    currentTrack = null;
    if (ambience.paused) {
      tracks.forEach(track => track.pause());
      videos.forEach(video => video.pause());
      playAmbience();
    } else {
      ambience.pause();
    }
  });

  tracks.forEach(track => {
    setupTrackPlayer(track);
    track.addEventListener('play', () => {
      if (track.paused) return;
      currentTrack = track;
      resumeAfterTrack ||= !ambience.paused;
      ambience.pause();
      videos.forEach(video => video.pause());
      tracks.forEach(other => { if (other !== track) other.pause(); });
    });
    track.addEventListener('ended', () => {
      if (currentTrack !== track) return;
      currentTrack = null;
      if (resumeAfterTrack) {
        resumeAfterTrack = false;
        playAmbience();
      }
    });
  });
  videos.forEach(video => {
    video.addEventListener('play', () => {
      if (video.paused) return;
      resumeAfterTrack = false;
      currentTrack = null;
      ambience.pause();
      tracks.forEach(track => track.pause());
      videos.forEach(other => { if (other !== video) other.pause(); });
    });
  });
  document.addEventListener('sitepagechange', () => videos.forEach(video => video.pause()));
  render();
}
