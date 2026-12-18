const desktop = document.querySelector('#desktop');
const mailAlert = document.querySelector('#mail-alert');
const mailOpen = document.querySelector('#mail-open');
const mailLater = document.querySelector('#mail-later');
const appleMenu = document.querySelector('#apple-menu');
const appleMenuButton = document.querySelector('#apple-menu-button');
const spotlight = document.querySelector('#spotlight');
const spotlightInput = document.querySelector('#spotlight-input');
const spotlightResults = document.querySelector('#spotlight-results');
const notificationCenter = document.querySelector('#notification-center');
const notificationButton = document.querySelector('#notification-button');
const launchpad = document.querySelector('#launchpad');
const appMenuName = document.querySelector('#app-menu-name');
let topZIndex = 100;
let activeWindow = null;
let mailRead = false;
let toastTimer;
let systemVolumeLevel = 0.65;
let systemMuted = false;
let selectedAlertSound = 'sosumi';
const soundCache = {};

function playSound(name, scale = 1) {
  if (systemMuted || systemVolumeLevel === 0) return;
  const sources = {
    'new-mail': 'assets/sounds/new-mail.m4a', sosumi: 'assets/sounds/sosumi.m4a',
    basso: 'assets/sounds/basso.m4a', glass: 'assets/sounds/glass.m4a',
    hero: 'assets/sounds/hero.m4a', pop: 'assets/sounds/pop.m4a', tink: 'assets/sounds/tink.m4a'
  };
  if (!sources[name]) return;
  const audio = soundCache[name] || new Audio(sources[name]);
  soundCache[name] = audio;
  audio.currentTime = 0;
  audio.volume = Math.min(1, systemVolumeLevel * scale);
  audio.play().catch(() => {});
}

function playStartupChime() {
  if (systemMuted) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.setValueAtTime(0.0001, context.currentTime);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0001, systemVolumeLevel * 0.22), context.currentTime + 0.08);
  master.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 2.8);
  master.connect(context.destination);
  [185, 233.08, 277.18, 369.99].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = index === 0 ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    oscillator.connect(master);
    oscillator.start();
    oscillator.stop(context.currentTime + 3);
  });
  setTimeout(() => context.close(), 3200);
}

const bootScreen = document.querySelector('#boot-screen');
bootScreen.addEventListener('pointerdown', playStartupChime, { once: true });
setTimeout(() => {
  bootScreen.classList.add('leaving');
  playSound('new-mail', 0.85);
  setTimeout(() => { bootScreen.hidden = true; }, 340);
}, 2200);

document.querySelectorAll('.dock-item').forEach((item) => {
  item.setAttribute('aria-label', item.dataset.label);
});
document.querySelectorAll('.finder-toolbar button, .finder-layout aside button, .mailbox-list button').forEach((button) => {
  button.disabled = true;
});

const apps = [
  { id: 'letter-window', name: 'Birthday message', icon: 'assets/mail.png' },
  { id: 'browser-window', name: 'Safari', icon: 'assets/safari.png' },
  { id: 'mail-window', name: 'Mail', icon: 'assets/mail.png' },
  { id: 'notes-window', name: 'Notes', icon: 'assets/notes.png' },
  { id: 'activity-window', name: 'Activity Monitor', icon: 'assets/activity.png?v=2' },
  { id: 'photos-window', name: 'Preview', icon: 'assets/preview.png' },
  { id: 'quicktime-window', name: 'QuickTime Player', icon: 'assets/quicktime.png' },
  { id: 'chess-window', name: 'Chess', icon: 'assets/chess.png' },
  { id: 'mines-window', name: 'Minesweeper', icon: 'assets/minesweeper.svg' },
  { id: 'calculator-window', name: 'Calculator', icon: 'assets/calculator.png' },
  { id: 'settings-window', name: 'System Preferences', icon: 'assets/settings.png' },
  { id: 'terminal-window', name: 'Terminal', icon: 'assets/terminal.png' },
  { id: 'bootcamp-window', name: 'Boot Camp Assistant', icon: 'assets/bootcamp.png' },
  { id: 'finder-window', name: 'Macintosh HD', icon: 'assets/finder.png' }
];

function showToast(message) {
  const toast = document.querySelector('#desktop-toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

function closeMenus() {
  appleMenu.hidden = true;
  appleMenuButton.setAttribute('aria-expanded', 'false');
  spotlight.hidden = true;
  notificationCenter.hidden = true;
  notificationButton.setAttribute('aria-expanded', 'false');
}

function syncDock() {
  document.querySelectorAll('.dock-item').forEach((item) => {
    const target = document.getElementById(item.dataset.open);
    const running = target && !target.hidden && target.classList.contains('mac-window');
    item.classList.toggle('is-running', Boolean(running));
    let dot = item.querySelector('.running-dot');
    if (running && !dot) {
      dot = document.createElement('span');
      dot.className = 'running-dot';
      item.appendChild(dot);
    } else if (!running && dot && item.dataset.open !== 'finder-window') {
      dot.remove();
    }
  });
  document.querySelector('#activity-windows').textContent = document.querySelectorAll('.mac-window:not([hidden])').length;
  updateActivity();
}

function focusWindow(windowElement) {
  topZIndex += 1;
  windowElement.style.zIndex = topZIndex;
  activeWindow = windowElement;
  appMenuName.textContent = windowElement.dataset.app || 'Finder';
}

function openWindow(id) {
  closeMenus();
  launchpad.hidden = true;
  if (id === 'mail-alert') {
    playSound('new-mail', 0.85);
    mailAlert.hidden = false;
    mailOpen.focus();
    return;
  }
  const windowElement = document.getElementById(id);
  if (!windowElement) return;
  playSound('pop', 0.35);
  if (id === 'settings-window') openSettingsPane(null);
  if (id === 'about-window') {
    windowElement.classList.remove('show-details');
    document.querySelector('#about-summary').hidden = false;
    document.querySelector('#about-details').hidden = true;
  }
  windowElement.hidden = false;
  focusWindow(windowElement);
  syncDock();
  if (id === 'mines-window' && !document.querySelector('#mine-grid').children.length) resetMines();
  if (id === 'chess-window' && !document.querySelector('#chess-board').children.length) resetChess();
  if (id === 'terminal-window') setTimeout(() => document.querySelector('#terminal-input').focus(), 0);
  if (id === 'activity-window') updateActivity();
  const focusTarget = windowElement.querySelector('button, input');
  if (focusTarget && window.innerWidth > 760) focusTarget.focus({ preventScroll: true });
}

function closeWindow(windowElement) {
  if (windowElement.id === 'quicktime-window') document.querySelector('#quicktime-video').pause();
  windowElement.hidden = true;
  windowElement.classList.remove('maximized');
  if (activeWindow === windowElement) {
    activeWindow = null;
    appMenuName.textContent = 'Finder';
  }
  syncDock();
}

function closeMailAlert() {
  mailAlert.hidden = true;
}

mailOpen.addEventListener('click', () => {
  closeMailAlert();
  mailRead = true;
  document.querySelector('#mail-badge').hidden = true;
  openWindow('letter-window');
});
mailLater.addEventListener('click', closeMailAlert);
mailOpen.focus();

document.addEventListener('click', (event) => {
  const opener = event.target.closest('[data-open]');
  if (opener) {
    openWindow(opener.dataset.open);
    if (opener.dataset.settingsPane) openSettingsPane(opener.dataset.settingsPane);
  }
  const photoFile = event.target.closest('[data-photo-file]');
  if (photoFile) {
    photoIndex = Number(photoFile.dataset.photoFile);
    photoScale = 1;
    renderPhoto();
    openWindow('photos-window');
  }
  const videoFile = event.target.closest('[data-video-file]');
  if (videoFile) openVideo(Number(videoFile.dataset.videoFile));
  const closeButton = event.target.closest('[data-close]');
  if (closeButton) closeWindow(closeButton.closest('.mac-window'));
  const minimizeButton = event.target.closest('[data-minimize]');
  if (minimizeButton) closeWindow(minimizeButton.closest('.mac-window'));
  const zoomButton = event.target.closest('[data-zoom]');
  if (zoomButton) {
    const windowElement = zoomButton.closest('.mac-window');
    windowElement.classList.toggle('maximized');
    focusWindow(windowElement);
  }
});

document.querySelectorAll('.mac-window').forEach((windowElement) => {
  windowElement.addEventListener('pointerdown', () => focusWindow(windowElement));
  const handle = windowElement.querySelector('.drag-handle');
  handle.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button') || window.innerWidth <= 760 || windowElement.classList.contains('maximized')) return;
    event.preventDefault();
    focusWindow(windowElement);
    const bounds = windowElement.getBoundingClientRect();
    const offsetX = event.clientX - bounds.left;
    const offsetY = event.clientY - bounds.top;
    windowElement.classList.add('is-dragging');
    windowElement.style.transform = 'none';
    windowElement.style.left = `${bounds.left}px`;
    windowElement.style.top = `${bounds.top}px`;
    handle.setPointerCapture(event.pointerId);

    function drag(moveEvent) {
      const maxLeft = Math.max(0, desktop.clientWidth - bounds.width);
      const dockHeight = document.querySelector('.dock').getBoundingClientRect().height;
      const maxTop = Math.max(18, desktop.clientHeight - bounds.height - dockHeight + 12);
      windowElement.style.left = `${Math.min(maxLeft, Math.max(0, moveEvent.clientX - offsetX))}px`;
      windowElement.style.top = `${Math.min(maxTop, Math.max(18, moveEvent.clientY - offsetY))}px`;
    }

    function stopDrag() {
      windowElement.classList.remove('is-dragging');
      handle.removeEventListener('pointermove', drag);
      handle.removeEventListener('pointerup', stopDrag);
      handle.removeEventListener('pointercancel', stopDrag);
    }

    handle.addEventListener('pointermove', drag);
    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);
  });
});

appleMenuButton.addEventListener('click', (event) => {
  event.stopPropagation();
  const willOpen = appleMenu.hidden;
  closeMenus();
  appleMenu.hidden = !willOpen;
  appleMenuButton.setAttribute('aria-expanded', String(willOpen));
});

notificationButton.addEventListener('click', (event) => {
  event.stopPropagation();
  const willOpen = notificationCenter.hidden;
  closeMenus();
  notificationCenter.hidden = !willOpen;
  notificationButton.setAttribute('aria-expanded', String(willOpen));
});

document.querySelector('#dnd-toggle').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const enabled = button.getAttribute('aria-checked') !== 'true';
  button.setAttribute('aria-checked', String(enabled));
  button.querySelector('.dnd-label').textContent = enabled ? 'ON' : 'OFF';
});
document.querySelector('#dismiss-notification').addEventListener('click', () => {
  document.querySelector('#mail-notification').hidden = true;
  document.querySelector('#mail-badge').hidden = true;
});
document.querySelector('#notification-settings').addEventListener('click', () => showToast('Mail notifications are enabled.'));

function openSpotlight() {
  closeMenus();
  spotlight.hidden = false;
  spotlightInput.value = '';
  renderSpotlight('');
  spotlightInput.focus();
}

document.querySelector('#spotlight-button').addEventListener('click', openSpotlight);

function renderSpotlight(query) {
  spotlightResults.replaceChildren();
  const matches = query ? apps.filter((app) => app.name.toLowerCase().includes(query.toLowerCase())) : [];
  matches.forEach((app, index) => {
    const row = document.createElement('div');
    row.className = 'spotlight-result-row';
    const category = document.createElement('span');
    category.className = 'spotlight-category';
    category.textContent = index === 0 ? 'Top Hit' : index === 1 ? 'Applications' : '';
    const button = document.createElement('button');
    button.innerHTML = `<img src="${app.icon}" alt=""><span>${app.name}</span>`;
    button.addEventListener('click', () => openWindow(app.id));
    row.append(category, button);
    spotlightResults.appendChild(row);
  });
  if (query && !matches.length) spotlightResults.innerHTML = '<p class="spotlight-empty">No results</p>';
}

document.querySelector('#spotlight-preferences').addEventListener('click', () => showToast('Spotlight is searching Mori’s birthday apps.'));
spotlightInput.addEventListener('input', () => renderSpotlight(spotlightInput.value));
spotlightInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    const first = spotlightResults.querySelector('button');
    if (first) first.click();
  }
});

document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.dropdown, .apple-menu-button, .spotlight, #spotlight-button, .notification-center, #notification-button')) closeMenus();
});

document.querySelector('#launchpad-button').addEventListener('click', () => {
  closeMenus();
  launchpad.hidden = !launchpad.hidden;
  document.querySelector('#launchpad-search').value = '';
  document.querySelectorAll('.launchpad-grid button').forEach((button) => { button.hidden = false; });
});
document.querySelector('#launchpad-close').addEventListener('click', () => { launchpad.hidden = true; });
launchpad.addEventListener('click', (event) => {
  if (event.target === launchpad) launchpad.hidden = true;
});
document.querySelector('#launchpad-search').addEventListener('input', (event) => {
  const query = event.target.value.toLowerCase();
  document.querySelectorAll('.launchpad-grid button').forEach((button) => {
    button.hidden = !button.textContent.toLowerCase().includes(query);
  });
});

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.code === 'Space') {
    event.preventDefault();
    openSpotlight();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'w' && activeWindow) {
    event.preventDefault();
    closeWindow(activeWindow);
  }
  if (event.key === 'Escape') {
    closeMenus();
    launchpad.hidden = true;
  }
});

appMenuName.addEventListener('click', () => showToast('This is Mori’s Mac. Click an icon or try the Dock.'));
document.querySelector('#about-details-button').addEventListener('click', () => {
  document.querySelector('#about-window').classList.add('show-details');
  document.querySelector('#about-summary').hidden = true;
  document.querySelector('#about-details').hidden = false;
});
document.querySelector('.about-summary .aqua-button').addEventListener('click', () => showToast('OS X 10.9.5 is up to date'));
document.querySelector('.about-actions button:first-child').addEventListener('click', () => openWindow('activity-window'));
document.querySelector('.about-actions button:last-child').addEventListener('click', () => showToast('OS X 10.9.5 is up to date'));

document.querySelectorAll('input[aria-label="Search files"], input[aria-label="Search photos"], input[aria-label="Search games"], input[aria-label="Search Mail"]').forEach((input) => {
  input.addEventListener('input', () => {
    const windowElement = input.closest('.mac-window');
    const query = input.value.toLowerCase();
    windowElement.querySelectorAll('.file-grid button, .pics-content button, .games-content button, .message-row').forEach((button) => {
      button.hidden = !button.textContent.toLowerCase().includes(query);
    });
  });
});

function openSettingsPane(name) {
  document.querySelector('#settings-home').hidden = Boolean(name);
  document.querySelector('#settings-back').hidden = !name;
  document.querySelector('#settings-search').value = '';
  document.querySelectorAll('[data-settings-panel]').forEach((panel) => {
    panel.hidden = panel.dataset.settingsPanel !== name;
  });
  if (!name) {
    document.querySelectorAll('.settings-home button').forEach((button) => { button.hidden = false; });
  }
}

document.querySelectorAll('[data-settings-pane]').forEach((button) => {
  if (button.id !== 'volume-button') button.addEventListener('click', () => openSettingsPane(button.dataset.settingsPane));
});
document.querySelector('#settings-back').addEventListener('click', () => openSettingsPane(null));
document.querySelector('#settings-search').addEventListener('input', (event) => {
  const query = event.target.value.toLowerCase();
  openSettingsPane(null);
  event.target.value = query;
  document.querySelectorAll('.settings-home button').forEach((button) => {
    button.hidden = !button.textContent.toLowerCase().includes(query);
  });
});
document.querySelector('#appearance-blue').addEventListener('click', () => {
  document.body.classList.remove('graphite');
  document.querySelector('#appearance-blue').classList.add('selected');
  document.querySelector('#appearance-graphite').classList.remove('selected');
});
document.querySelector('#appearance-graphite').addEventListener('click', () => {
  document.body.classList.add('graphite');
  document.querySelector('#appearance-graphite').classList.add('selected');
  document.querySelector('#appearance-blue').classList.remove('selected');
});
document.querySelector('#show-desktop-icons').addEventListener('change', (event) => {
  document.body.classList.toggle('hide-desktop-icons', !event.target.checked);
});
document.querySelector('#dock-size').addEventListener('input', (event) => {
  document.documentElement.style.setProperty('--dock-icon-size', `${event.target.value}px`);
});
document.querySelector('#show-running-indicators').addEventListener('change', (event) => {
  document.body.classList.toggle('hide-running-indicators', !event.target.checked);
});
document.querySelector('#system-volume').addEventListener('input', (event) => {
  systemVolumeLevel = Number(event.target.value) / 100;
});
document.querySelector('#system-mute').addEventListener('change', (event) => {
  systemMuted = event.target.checked;
});
document.querySelector('#alert-sound').addEventListener('change', (event) => {
  selectedAlertSound = event.target.value;
});
document.querySelector('#test-sound').addEventListener('click', () => playSound(selectedAlertSound));
document.querySelector('#reduce-motion').addEventListener('change', (event) => {
  document.body.classList.toggle('reduce-motion', event.target.checked);
});

const terminalForm = document.querySelector('#terminal-form');
const terminalInput = document.querySelector('#terminal-input');
const terminalOutput = document.querySelector('#terminal-output');
const terminalScreen = document.querySelector('#terminal-screen');

function terminalPrint(text) {
  String(text).split('\n').forEach((lineText) => {
    const line = document.createElement('div');
    line.className = 'terminal-line';
    line.textContent = lineText || ' ';
    terminalOutput.appendChild(line);
  });
  terminalScreen.scrollTop = terminalScreen.scrollHeight;
}

terminalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const command = terminalInput.value.trim();
  if (!command) return;
  terminalInput.value = '';
  terminalPrint(`mori@mac ~ % ${command}`);
  const [verb, ...args] = command.split(/\s+/);
  const argument = args.join(' ');
  if (verb === 'help') {
    terminalPrint('Commands: help, open [app], date, say [text], echo [text], neofetch, clear, exit\nApps: mail, pics, safari, chess, minesweeper, notes, terminal, settings, bootcamp');
  } else if (verb === 'open') {
    const targets = {
      mail: 'mail-window', pics: 'pics-window', safari: 'browser-window', osu: 'browser-window',
      chess: 'chess-window', minesweeper: 'mines-window', notes: 'notes-window', terminal: 'terminal-window',
      settings: 'settings-window', preferences: 'settings-window', bootcamp: 'bootcamp-window', letter: 'letter-window'
    };
    const target = targets[argument.toLowerCase()];
    terminalPrint(target ? `Opening ${argument}…` : `open: unknown app: ${argument}`);
    if (target) openWindow(target);
  } else if (verb === 'date') {
    terminalPrint(new Date().toString());
  } else if (verb === 'echo') {
    terminalPrint(argument);
  } else if (verb === 'say') {
    terminalPrint(argument || 'Nothing to say.');
    if (argument && !systemMuted && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(argument);
      utterance.volume = systemVolumeLevel;
      speechSynthesis.speak(utterance);
    }
  } else if (verb === 'neofetch') {
    terminalPrint('MacBook Pro Retina, 15-inch, Early 2013\nOS X 10.9.5\n2.7 GHz Intel Core i7\n16 GB 1600 MHz DDR3\nResolution: this very fine browser window');
  } else if (verb === 'clear') {
    terminalOutput.textContent = '';
  } else if (verb === 'exit') {
    closeWindow(document.querySelector('#terminal-window'));
  } else {
    terminalPrint(`zsh: command not found: ${verb}`);
  }
});

document.querySelector('#bootcamp-install').addEventListener('click', () => {
  const installButton = document.querySelector('#bootcamp-install');
  const slider = document.querySelector('#bootcamp-size');
  installButton.disabled = true;
  slider.disabled = true;
  document.querySelector('#bootcamp-progress').hidden = false;
  const messages = ['Formatting imaginary partition…', 'Copying very important cats…', 'Installing Solitaire…', 'Applying birthday updates…', 'Finishing pretend installation…'];
  let progress = 0;
  const timer = setInterval(() => {
    progress += 10;
    document.querySelector('#bootcamp-progress-bar').value = progress;
    document.querySelector('#bootcamp-progress-text').textContent = messages[Math.min(messages.length - 1, Math.floor(progress / 25))];
    if (progress === 100) {
      clearInterval(timer);
      document.querySelector('#bootcamp-progress-text').textContent = 'Windows 95 is pretend-installed. Your Mac is still a Mac.';
      document.querySelector('#bootcamp-finish').hidden = false;
      installButton.hidden = true;
      playSound('hero');
    }
  }, 260);
});
document.querySelector('#bootcamp-size').addEventListener('input', (event) => {
  document.querySelector('#bootcamp-size-output').textContent = `${event.target.value} GB`;
});
document.querySelector('#bootcamp-finish').addEventListener('click', () => closeWindow(document.querySelector('#bootcamp-window')));

const pageStartedAt = Date.now();
function updateActivity() {
  document.querySelector('#activity-cores').textContent = navigator.hardwareConcurrency || 'Not disclosed';
  document.querySelector('#activity-uptime').textContent = `${Math.floor((Date.now() - pageStartedAt) / 1000)} seconds`;
  document.querySelector('#activity-memory').textContent = performance.memory
    ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(1)} MB used by JavaScript`
    : 'Managed by the browser';
}
setInterval(updateActivity, 1000);

function updateClock() {
  document.querySelector('#menu-clock').textContent = new Intl.DateTimeFormat('en-US', {
    weekday: 'short', hour: 'numeric', minute: '2-digit'
  }).format(new Date()).replace(',', '');
}
updateClock();
setInterval(updateClock, 30000);

const photos = [
  { src: 'assets/glungus.jpg?v=2', name: 'glungus.jpg', alt: 'A wide-eyed orange cat' },
  { src: 'assets/blurry-cat.jpg?v=2', name: 'blurry-cat.jpg', alt: 'A blurry close-up of a cat' },
  { src: 'assets/pink-nose-cat.jpg?v=2', name: 'pink-nose-cat.jpg', alt: 'A close-up of a cat with a pink nose' },
  { src: 'assets/android-in-the-bios.jpg', name: 'android-in-the-bios.jpg', alt: 'Android in the BIOS meme' },
  { src: 'assets/macbook-back.jpg', name: 'macbook-back.jpg', alt: 'The underside of a MacBook' }
];
let photoIndex = 0;
let photoScale = 1;

function renderPhoto() {
  const photo = photos[photoIndex];
  const image = document.querySelector('#photo-main');
  image.src = photo.src;
  image.alt = photo.alt;
  image.style.transform = `scale(${photoScale})`;
  document.querySelector('#photos-title').textContent = photo.name;
  document.querySelectorAll('[data-photo]').forEach((button) => {
    button.classList.toggle('selected', Number(button.dataset.photo) === photoIndex);
  });
}

function changePhoto(direction) {
  photoIndex = (photoIndex + direction + photos.length) % photos.length;
  photoScale = 1;
  renderPhoto();
}

document.querySelector('#photo-previous').addEventListener('click', () => changePhoto(-1));
document.querySelector('#photo-next').addEventListener('click', () => changePhoto(1));
document.querySelector('#photo-zoom-in').addEventListener('click', () => { photoScale = Math.min(2.5, photoScale + 0.25); renderPhoto(); });
document.querySelector('#photo-zoom-out').addEventListener('click', () => { photoScale = Math.max(0.5, photoScale - 0.25); renderPhoto(); });
document.querySelectorAll('[data-photo]').forEach((button) => {
  button.addEventListener('click', () => {
    photoIndex = Number(button.dataset.photo);
    photoScale = 1;
    renderPhoto();
  });
});
renderPhoto();

const movies = [
  { src: 'assets/doohickey.mp4', poster: 'assets/doohickey.jpg', name: 'doohickey.mp4', aspect: 576 / 1024 },
  { src: 'assets/doc_2026-12-16_01-29-08.mp4', poster: 'assets/doc_2026-12-16_01-29-08.jpg', name: 'doc_2026-12-16_01-29-08.mp4', aspect: 320 / 234 }
];
const videoPlayer = document.querySelector('#quicktime-video');
const quicktimePlay = document.querySelector('#quicktime-play');
const quicktimeSeek = document.querySelector('#quicktime-seek');
const quicktimeVolume = document.querySelector('#quicktime-volume');
let currentMovieIndex = 0;
videoPlayer.volume = Number(quicktimeVolume.value);

function fitQuickTimeVideo() {
  const stage = document.querySelector('#quicktime-stage');
  const aspect = movies[currentMovieIndex].aspect;
  const width = Math.min(stage.clientWidth, stage.clientHeight * aspect);
  videoPlayer.style.width = `${width}px`;
  videoPlayer.style.height = `${width / aspect}px`;
}

new ResizeObserver(fitQuickTimeVideo).observe(document.querySelector('#quicktime-stage'));

function videoTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function updateQuickTimeControls() {
  quicktimePlay.querySelector('use').setAttribute('href', videoPlayer.paused ? '#icon-play' : '#icon-pause');
  document.querySelector('#quicktime-current').textContent = videoTime(videoPlayer.currentTime);
  document.querySelector('#quicktime-duration').textContent = videoTime(videoPlayer.duration);
  quicktimeSeek.value = Number.isFinite(videoPlayer.duration) && videoPlayer.duration
    ? Math.round(videoPlayer.currentTime / videoPlayer.duration * 1000)
    : 0;
  document.querySelector('#quicktime-mute').style.opacity = videoPlayer.muted || videoPlayer.volume === 0 ? 0.45 : 1;
}

function toggleQuickTimePlayback() {
  if (videoPlayer.paused) videoPlayer.play().catch(() => {});
  else videoPlayer.pause();
}

function openVideo(index) {
  const movie = movies[index];
  if (!movie) return;
  currentMovieIndex = index;
  videoPlayer.pause();
  videoPlayer.src = movie.src;
  videoPlayer.poster = movie.poster;
  videoPlayer.load();
  document.querySelector('#quicktime-title').textContent = movie.name;
  quicktimeSeek.value = 0;
  fitQuickTimeVideo();
  openWindow('quicktime-window');
  videoPlayer.play().catch(() => {});
}

quicktimePlay.addEventListener('click', toggleQuickTimePlayback);
videoPlayer.addEventListener('click', toggleQuickTimePlayback);
videoPlayer.addEventListener('play', updateQuickTimeControls);
videoPlayer.addEventListener('pause', updateQuickTimeControls);
videoPlayer.addEventListener('timeupdate', updateQuickTimeControls);
videoPlayer.addEventListener('loadedmetadata', updateQuickTimeControls);
videoPlayer.addEventListener('volumechange', updateQuickTimeControls);
document.querySelector('#quicktime-rewind').addEventListener('click', () => { videoPlayer.currentTime = Math.max(0, videoPlayer.currentTime - 10); });
document.querySelector('#quicktime-forward').addEventListener('click', () => { videoPlayer.currentTime = Math.min(videoPlayer.duration || 0, videoPlayer.currentTime + 10); });
quicktimeSeek.addEventListener('input', () => {
  if (Number.isFinite(videoPlayer.duration)) videoPlayer.currentTime = Number(quicktimeSeek.value) / 1000 * videoPlayer.duration;
});
quicktimeVolume.addEventListener('input', () => {
  videoPlayer.volume = Number(quicktimeVolume.value);
  videoPlayer.muted = videoPlayer.volume === 0;
});
document.querySelector('#quicktime-mute').addEventListener('click', () => { videoPlayer.muted = !videoPlayer.muted; });
document.querySelector('#quicktime-fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.querySelector('#quicktime-window').requestFullscreen().catch(() => {});
});

const noteEditor = document.querySelector('#note-editor');
let notes;
try {
  const savedNotes = JSON.parse(localStorage.getItem('mori-birthday-notes'));
  notes = Array.isArray(savedNotes) && savedNotes.length ? savedNotes : [{ id: Date.now(), text: '' }];
} catch {
  notes = [{ id: Date.now(), text: '' }];
}
let currentNoteId = notes[0].id;

function saveNotes() {
  try { localStorage.setItem('mori-birthday-notes', JSON.stringify(notes)); } catch { }
}

function renderNoteList() {
  const list = document.querySelector('.notes-layout aside');
  list.replaceChildren();
  notes.forEach((note) => {
    const lines = note.text.split('\n');
    const button = document.createElement('button');
    const title = document.createElement('span');
    const preview = document.createElement('small');
    title.textContent = lines[0] || 'Untitled note';
    preview.textContent = lines.slice(1).join(' ') || 'No additional text';
    button.append(title, preview);
    if (note.id === currentNoteId) button.classList.add('selected');
    button.addEventListener('click', () => {
      currentNoteId = note.id;
      noteEditor.value = note.text;
      renderNoteList();
    });
    list.appendChild(button);
  });
}

noteEditor.value = notes[0].text;
renderNoteList();
noteEditor.addEventListener('input', () => {
  const note = notes.find((item) => item.id === currentNoteId);
  note.text = noteEditor.value;
  saveNotes();
  renderNoteList();
});
document.querySelector('#new-note').addEventListener('click', () => {
  const note = { id: Date.now(), text: '' };
  notes.unshift(note);
  currentNoteId = note.id;
  noteEditor.value = '';
  saveNotes();
  renderNoteList();
  noteEditor.focus();
});
document.querySelector('#delete-note').addEventListener('click', () => {
  notes = notes.filter((note) => note.id !== currentNoteId);
  if (!notes.length) notes = [{ id: Date.now(), text: '' }];
  currentNoteId = notes[0].id;
  noteEditor.value = notes[0].text;
  saveNotes();
  renderNoteList();
});

let blessings = 0;
document.querySelector('#blessing-button').addEventListener('click', () => {
  playSound('hero');
  blessings += 1;
  document.querySelector('#blessing-status').textContent = blessings === 1
    ? 'Birthday blessing accepted. The council of cats approves.'
    : `Birthday blessing accepted ${blessings} times.`;
  document.querySelector('#blessing-button').textContent = 'Bless me again';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.querySelector('#confetti-layer');
  const colors = ['#e75c74', '#f2cc58', '#5e94cc', '#76a66a', '#ffffff'];
  for (let index = 0; index < 64; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[index % colors.length];
    piece.style.setProperty('--drift', `${Math.random() * 240 - 120}px`);
    piece.style.animationDelay = `${Math.random() * 260}ms`;
    layer.appendChild(piece);
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
  }
});

let calculatorValue = '0';
let calculatorStored = null;
let calculatorOperator = null;
let calculatorWaiting = false;
const calculatorDisplay = document.querySelector('#calculator-display');

function calculatorNumber(value) {
  return String(Number.parseFloat(Number(value).toPrecision(12)));
}

function calculateValues(a, b, operator) {
  if (operator === '+') return a + b;
  if (operator === '−') return a - b;
  if (operator === '×') return a * b;
  if (operator === '÷') return b === 0 ? NaN : a / b;
  return b;
}

function updateCalculator() {
  calculatorDisplay.textContent = calculatorValue === 'NaN' ? 'Error' : calculatorValue;
}

document.querySelector('#calculator-keys').addEventListener('click', (event) => {
  const key = event.target.closest('button');
  if (!key) return;
  const value = key.textContent;
  if (/^\d$/.test(value)) {
    calculatorValue = calculatorWaiting || calculatorValue === '0' ? value : calculatorValue + value;
    calculatorWaiting = false;
  } else if (value === '.') {
    if (calculatorWaiting) {
      calculatorValue = '0.';
      calculatorWaiting = false;
    } else if (!calculatorValue.includes('.')) calculatorValue += '.';
  } else if (value === 'C') {
    calculatorValue = '0';
    calculatorStored = null;
    calculatorOperator = null;
    calculatorWaiting = false;
  } else if (value === '±') {
    calculatorValue = calculatorNumber(-Number(calculatorValue));
  } else if (value === '%') {
    calculatorValue = calculatorNumber(Number(calculatorValue) / 100);
  } else if (['+', '−', '×', '÷'].includes(value)) {
    if (calculatorOperator && !calculatorWaiting) {
      calculatorValue = calculatorNumber(calculateValues(Number(calculatorStored), Number(calculatorValue), calculatorOperator));
    }
    calculatorStored = Number(calculatorValue);
    calculatorOperator = value;
    calculatorWaiting = true;
  } else if (value === '=') {
    if (calculatorOperator) {
      calculatorValue = calculatorNumber(calculateValues(Number(calculatorStored), Number(calculatorValue), calculatorOperator));
      calculatorStored = null;
      calculatorOperator = null;
      calculatorWaiting = true;
    }
  }
  updateCalculator();
});

const chessBoard = document.querySelector('#chess-board');
const chessStatus = document.querySelector('#chess-status');
const pieceNames = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
let chessState;
let chessSelected = null;
let chessTurn;
let chessOver;
let chessThinking = false;
let chessBotTimer;

function initialChessState() {
  return [
    'rnbqkbnr'.split(''), 'pppppppp'.split(''), Array(8).fill(''), Array(8).fill(''),
    Array(8).fill(''), Array(8).fill(''), 'PPPPPPPP'.split(''), 'RNBQKBNR'.split('')
  ];
}

function chessColor(piece) {
  return piece && piece === piece.toUpperCase() ? 'white' : 'black';
}

function insideBoard(row, column) {
  return row >= 0 && row < 8 && column >= 0 && column < 8;
}

function chessMoves(row, column, state = chessState) {
  const piece = state[row][column];
  if (!piece) return [];
  const color = chessColor(piece);
  const type = piece.toLowerCase();
  const moves = [];
  const add = (nextRow, nextColumn) => {
    if (!insideBoard(nextRow, nextColumn)) return false;
    const target = state[nextRow][nextColumn];
    if (target && chessColor(target) === color) return false;
    moves.push([nextRow, nextColumn]);
    return !target;
  };
  const slide = (directions) => {
    directions.forEach(([rowStep, columnStep]) => {
      let nextRow = row + rowStep;
      let nextColumn = column + columnStep;
      while (insideBoard(nextRow, nextColumn)) {
        if (!add(nextRow, nextColumn)) break;
        nextRow += rowStep;
        nextColumn += columnStep;
      }
    });
  };

  if (type === 'p') {
    const direction = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;
    if (insideBoard(row + direction, column) && !state[row + direction][column]) {
      add(row + direction, column);
      if (row === startRow && !state[row + direction * 2][column]) add(row + direction * 2, column);
    }
    [-1, 1].forEach((step) => {
      const target = insideBoard(row + direction, column + step) && state[row + direction][column + step];
      if (target && chessColor(target) !== color) add(row + direction, column + step);
    });
  } else if (type === 'n') {
    [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([r,c]) => add(row + r, column + c));
  } else if (type === 'k') {
    [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([r,c]) => add(row + r, column + c));
  } else {
    const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]];
    const straight = [[1,0],[-1,0],[0,1],[0,-1]];
    if (type === 'b') slide(diagonal);
    if (type === 'r') slide(straight);
    if (type === 'q') slide([...diagonal, ...straight]);
  }
  return moves;
}

function chessApplyMove(state, from, to) {
  const next = state.map((row) => row.slice());
  const [fromRow, fromColumn] = from;
  const [toRow, toColumn] = to;
  const piece = next[fromRow][fromColumn];
  next[toRow][toColumn] = piece.toLowerCase() === 'p' && (toRow === 0 || toRow === 7)
    ? (chessColor(piece) === 'white' ? 'Q' : 'q')
    : piece;
  next[fromRow][fromColumn] = '';
  return next;
}

function chessSquareAttacked(row, column, byColor, state) {
  const pawn = byColor === 'white' ? 'P' : 'p';
  const knight = byColor === 'white' ? 'N' : 'n';
  const king = byColor === 'white' ? 'K' : 'k';
  const pawnRow = row + (byColor === 'white' ? 1 : -1);
  if ([-1, 1].some((step) => insideBoard(pawnRow, column + step) && state[pawnRow][column + step] === pawn)) return true;
  if ([[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].some(([r,c]) => {
    const nextRow = row + r;
    const nextColumn = column + c;
    return insideBoard(nextRow, nextColumn) && state[nextRow][nextColumn] === knight;
  })) return true;
  if ([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].some(([r,c]) => {
    const nextRow = row + r;
    const nextColumn = column + c;
    return insideBoard(nextRow, nextColumn) && state[nextRow][nextColumn] === king;
  })) return true;
  const rays = [
    { directions: [[1,0],[-1,0],[0,1],[0,-1]], pieces: ['r', 'q'] },
    { directions: [[1,1],[1,-1],[-1,1],[-1,-1]], pieces: ['b', 'q'] }
  ];
  return rays.some(({ directions, pieces }) => directions.some(([rowStep, columnStep]) => {
    let nextRow = row + rowStep;
    let nextColumn = column + columnStep;
    while (insideBoard(nextRow, nextColumn)) {
      const piece = state[nextRow][nextColumn];
      if (piece) return chessColor(piece) === byColor && pieces.includes(piece.toLowerCase());
      nextRow += rowStep;
      nextColumn += columnStep;
    }
    return false;
  }));
}

function chessInCheck(color, state) {
  const king = color === 'white' ? 'K' : 'k';
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      if (state[row][column] === king) return chessSquareAttacked(row, column, color === 'white' ? 'black' : 'white', state);
    }
  }
  return true;
}

function chessLegalMoves(row, column, state = chessState) {
  const piece = state[row][column];
  if (!piece) return [];
  const color = chessColor(piece);
  return chessMoves(row, column, state).filter(([toRow, toColumn]) => {
    if (state[toRow][toColumn].toLowerCase() === 'k') return false;
    return !chessInCheck(color, chessApplyMove(state, [row, column], [toRow, toColumn]));
  });
}

function chessAllLegalMoves(color, state) {
  const moves = [];
  state.forEach((row, fromRow) => {
    row.forEach((piece, fromColumn) => {
      if (!piece || chessColor(piece) !== color) return;
      chessLegalMoves(fromRow, fromColumn, state).forEach((to) => moves.push({ from: [fromRow, fromColumn], to }));
    });
  });
  return moves;
}

function chessPositionValue(state) {
  const values = { k: 0, q: 900, r: 500, b: 330, n: 320, p: 100 };
  let score = 0;
  state.forEach((row, rowIndex) => {
    row.forEach((piece, columnIndex) => {
      if (!piece) return;
      const color = chessColor(piece);
      const sign = color === 'black' ? 1 : -1;
      const type = piece.toLowerCase();
      const center = 7 - Math.abs(3.5 - rowIndex) - Math.abs(3.5 - columnIndex);
      let positional = type === 'k' ? 0 : center * (type === 'n' || type === 'b' ? 4 : type === 'p' ? 2 : 1);
      if ((type === 'n' || type === 'b') && rowIndex !== (color === 'black' ? 0 : 7)) positional += 18;
      if (type === 'p') positional += (color === 'black' ? rowIndex - 1 : 6 - rowIndex) * 4;
      score += sign * (values[type] + positional);
    });
  });
  return score;
}

function chooseComputerChessMove(state) {
  const moves = chessAllLegalMoves('black', state);
  moves.forEach((move) => {
    const next = chessApplyMove(state, move.from, move.to);
    const replies = chessAllLegalMoves('white', next);
    if (!replies.length) {
      move.score = chessInCheck('white', next) ? 100000 : chessPositionValue(next);
      return;
    }
    let bestReply = Infinity;
    replies.forEach((reply) => {
      const value = chessPositionValue(chessApplyMove(next, reply.from, reply.to));
      bestReply = Math.min(bestReply, value);
    });
    move.score = bestReply + (chessInCheck('white', next) ? 15 : 0) + Math.random() * 4;
  });
  moves.sort((a, b) => b.score - a.score);
  return moves[0] || null;
}

function renderChess() {
  chessBoard.replaceChildren();
  const legal = chessSelected ? chessLegalMoves(...chessSelected) : [];
  chessState.forEach((row, rowIndex) => {
    row.forEach((piece, columnIndex) => {
      const square = document.createElement('button');
      square.className = `chess-square ${(rowIndex + columnIndex) % 2 ? 'dark' : 'light'}`;
      square.setAttribute('role', 'gridcell');
      const coordinate = `${String.fromCharCode(65 + columnIndex)}${8 - rowIndex}`;
      square.setAttribute('aria-label', `${coordinate}${piece ? ` ${chessColor(piece)} ${pieceNames[piece.toLowerCase()]}` : ''}`);
      if (chessSelected && chessSelected[0] === rowIndex && chessSelected[1] === columnIndex) square.classList.add('selected');
      if (legal.some(([r,c]) => r === rowIndex && c === columnIndex)) square.classList.add('legal');
      if (piece) {
        const color = chessColor(piece) === 'white' ? 'w' : 'b';
        square.innerHTML = `<img class="chess-piece" src="assets/chess3d/${color}${piece.toUpperCase()}.png" alt="">`;
        const image = square.querySelector('img');
        image.draggable = chessTurn === 'white' && chessColor(piece) === 'white' && !chessThinking && !chessOver;
        image.addEventListener('dragstart', (event) => {
          chessSelected = [rowIndex, columnIndex];
          event.dataTransfer.setData('text/plain', `${rowIndex},${columnIndex}`);
          event.dataTransfer.effectAllowed = 'move';
        });
        image.addEventListener('dragend', () => {
          if (!chessSelected || chessSelected[0] !== rowIndex || chessSelected[1] !== columnIndex) return;
          chessSelected = null;
          renderChess();
        });
      }
      if (columnIndex === 0) square.insertAdjacentHTML('beforeend', `<span class="rank-label">${8 - rowIndex}</span>`);
      if (rowIndex === 7) square.insertAdjacentHTML('beforeend', `<span class="file-label">${String.fromCharCode(97 + columnIndex)}</span>`);
      square.addEventListener('click', () => selectChessSquare(rowIndex, columnIndex));
      square.addEventListener('dragover', (event) => {
        if (!chessSelected) return;
        const legal = chessLegalMoves(...chessSelected).some(([r,c]) => r === rowIndex && c === columnIndex);
        if (legal) event.preventDefault();
      });
      square.addEventListener('drop', (event) => {
        event.preventDefault();
        if (chessSelected) selectChessSquare(rowIndex, columnIndex);
      });
      chessBoard.appendChild(square);
    });
  });
}

function selectChessSquare(row, column) {
  if (chessOver || chessThinking || chessTurn === 'black') return;
  const piece = chessState[row][column];
  if (chessSelected) {
    const legal = chessLegalMoves(...chessSelected).some(([r,c]) => r === row && c === column);
    if (legal) {
      playSound('tink', 0.45);
      chessState = chessApplyMove(chessState, chessSelected, [row, column]);
      chessSelected = null;
      chessTurn = 'black';
      const replies = chessAllLegalMoves('black', chessState);
      chessOver = !replies.length;
      chessStatus.textContent = chessOver
        ? (chessInCheck('black', chessState) ? 'White wins by checkmate' : 'Stalemate')
        : 'Black to move';
      renderChess();
      if (!chessOver) computerChessMove();
      return;
    }
  }
  if (piece && chessColor(piece) === chessTurn) {
    chessSelected = chessSelected && chessSelected[0] === row && chessSelected[1] === column ? null : [row, column];
  } else {
    chessSelected = null;
  }
  renderChess();
}

function computerChessMove() {
  chessThinking = true;
  chessStatus.textContent = 'Computer is thinking…';
  clearTimeout(chessBotTimer);
  chessBotTimer = setTimeout(() => {
    const move = chooseComputerChessMove(chessState);
    chessThinking = false;
    if (!move) {
      chessOver = true;
      chessStatus.textContent = chessInCheck('black', chessState) ? 'White wins by checkmate' : 'Stalemate';
      renderChess();
      return;
    }
    playSound('tink', 0.45);
    chessState = chessApplyMove(chessState, move.from, move.to);
    chessTurn = 'white';
    const replies = chessAllLegalMoves('white', chessState);
    chessOver = !replies.length;
    chessStatus.textContent = chessOver
      ? (chessInCheck('white', chessState) ? 'Computer wins by checkmate' : 'Stalemate')
      : (chessInCheck('white', chessState) ? 'Your move — check' : 'Your move');
    renderChess();
  }, 500);
}

function resetChess() {
  clearTimeout(chessBotTimer);
  chessState = initialChessState();
  chessSelected = null;
  chessTurn = 'white';
  chessOver = false;
  chessThinking = false;
  chessStatus.textContent = 'Your move';
  renderChess();
}

document.querySelector('#new-chess-game').addEventListener('click', resetChess);

const mineGrid = document.querySelector('#mine-grid');
const mineCount = document.querySelector('#mine-count');
const mineTime = document.querySelector('#mine-time');
const mineSize = 9;
const totalMines = 10;
let mineCells = [];
let mineStarted = false;
let mineOver = false;
let mineSeconds = 0;
let mineTimer = null;
let mineRevealed = 0;

function resetMines() {
  clearInterval(mineTimer);
  mineCells = Array.from({ length: mineSize * mineSize }, () => ({ mine: false, number: 0, revealed: false, flagged: false }));
  mineStarted = false;
  mineOver = false;
  mineSeconds = 0;
  mineRevealed = 0;
  mineGrid.replaceChildren();
  mineCells.forEach((cell, index) => {
    const button = document.createElement('button');
    button.className = 'mine-cell';
    button.setAttribute('role', 'gridcell');
    button.setAttribute('aria-label', `Row ${Math.floor(index / mineSize) + 1}, column ${index % mineSize + 1}`);
    let pressTimer;
    let longPressed = false;
    button.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      longPressed = false;
      pressTimer = setTimeout(() => {
        longPressed = true;
        toggleMineFlag(index);
      }, 500);
    });
    button.addEventListener('pointerup', () => clearTimeout(pressTimer));
    button.addEventListener('pointercancel', () => clearTimeout(pressTimer));
    button.addEventListener('click', () => {
      if (longPressed) {
        longPressed = false;
        return;
      }
      revealMine(index);
    });
    button.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      toggleMineFlag(index);
    });
    mineGrid.appendChild(button);
  });
  renderMines();
}

function placeMines(firstIndex) {
  const safe = new Set([firstIndex]);
  const firstRow = Math.floor(firstIndex / mineSize);
  const firstColumn = firstIndex % mineSize;
  for (let row = firstRow - 1; row <= firstRow + 1; row += 1) {
    for (let column = firstColumn - 1; column <= firstColumn + 1; column += 1) {
      if (row >= 0 && row < mineSize && column >= 0 && column < mineSize) safe.add(row * mineSize + column);
    }
  }
  const candidates = mineCells.map((_, index) => index).filter((index) => !safe.has(index));
  for (let count = 0; count < totalMines; count += 1) {
    const selected = Math.floor(Math.random() * candidates.length);
    mineCells[candidates.splice(selected, 1)[0]].mine = true;
  }
  mineCells.forEach((cell, index) => {
    if (cell.mine) return;
    const row = Math.floor(index / mineSize);
    const column = index % mineSize;
    let number = 0;
    for (let nextRow = row - 1; nextRow <= row + 1; nextRow += 1) {
      for (let nextColumn = column - 1; nextColumn <= column + 1; nextColumn += 1) {
        if (insideMineBoard(nextRow, nextColumn) && mineCells[nextRow * mineSize + nextColumn].mine) number += 1;
      }
    }
    cell.number = number;
  });
}

function insideMineBoard(row, column) {
  return row >= 0 && row < mineSize && column >= 0 && column < mineSize;
}

function startMineTimer() {
  mineStarted = true;
  mineTimer = setInterval(() => {
    mineSeconds = Math.min(999, mineSeconds + 1);
    mineTime.textContent = String(mineSeconds).padStart(3, '0');
  }, 1000);
}

function revealMine(index) {
  const cell = mineCells[index];
  if (mineOver || cell.revealed || cell.flagged) return;
  if (!mineStarted) {
    placeMines(index);
    startMineTimer();
  }
  if (cell.mine) {
    cell.revealed = true;
    finishMines(false);
    return;
  }
  const queue = [index];
  const visited = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    const currentCell = mineCells[current];
    if (currentCell.revealed || currentCell.flagged || currentCell.mine) continue;
    currentCell.revealed = true;
    mineRevealed += 1;
    if (currentCell.number === 0) {
      const row = Math.floor(current / mineSize);
      const column = current % mineSize;
      for (let nextRow = row - 1; nextRow <= row + 1; nextRow += 1) {
        for (let nextColumn = column - 1; nextColumn <= column + 1; nextColumn += 1) {
          if (insideMineBoard(nextRow, nextColumn)) queue.push(nextRow * mineSize + nextColumn);
        }
      }
    }
  }
  if (mineRevealed === mineCells.length - totalMines) finishMines(true);
  renderMines();
}

function toggleMineFlag(index) {
  if (mineOver || mineCells[index].revealed) return;
  mineCells[index].flagged = !mineCells[index].flagged;
  renderMines();
}

function finishMines(won) {
  playSound(won ? 'hero' : 'basso');
  mineOver = true;
  clearInterval(mineTimer);
  mineCells.forEach((cell) => { if (cell.mine) cell.revealed = true; });
  document.querySelector('#mine-reset').textContent = won ? 'You won' : 'Boom';
  renderMines();
}

function renderMines() {
  Array.from(mineGrid.children).forEach((button, index) => {
    const cell = mineCells[index];
    button.className = `mine-cell${cell.revealed ? ' revealed' : ''}${cell.revealed && cell.mine ? ' mine' : ''}`;
    button.textContent = cell.flagged && !cell.revealed ? '⚑' : cell.revealed ? (cell.mine ? '●' : (cell.number || '')) : '';
    button.dataset.number = cell.number;
    button.setAttribute('aria-label', cell.revealed ? (cell.mine ? 'Mine' : `${cell.number} nearby mines`) : cell.flagged ? 'Flagged cell' : 'Hidden cell');
  });
  const flags = mineCells.filter((cell) => cell.flagged).length;
  mineCount.textContent = String(Math.max(0, totalMines - flags)).padStart(3, '0');
  mineTime.textContent = String(mineSeconds).padStart(3, '0');
  if (!mineOver) document.querySelector('#mine-reset').textContent = 'New Game';
}

document.querySelector('#mine-reset').addEventListener('click', resetMines);
