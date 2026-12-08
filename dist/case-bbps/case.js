const viewer = document.querySelector('#screen-viewer');
document.querySelectorAll('[data-enlarge]').forEach(button => button.addEventListener('click', () => {
  const source = button.querySelector('img');
  viewer.querySelector('img').src = source.currentSrc || source.src;
  viewer.querySelector('img').alt = source.alt;
  viewer.querySelector('p').textContent = button.dataset.caption;
  viewer.showModal();
}));
document.querySelector('[data-close-viewer]').addEventListener('click', () => viewer.close());
[viewer].forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}));
const themeButton = document.querySelector('.theme-switch');
themeButton.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
  themeButton.setAttribute('aria-pressed', String(dark));
});
const chapters = [...document.querySelectorAll('main > section[id]')];
const links = [...document.querySelectorAll('.chapter-nav a')];
let scheduled = false;
function updateChapter() {
  const threshold = window.innerWidth <= 760 ? 200 : 180;
  let active = chapters[0];
  for (const chapter of chapters) if (chapter.getBoundingClientRect().top <= threshold) active = chapter;
  for (const link of links) {
    if (link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  scheduled = false;
}
window.addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(updateChapter); } }, { passive: true });
window.addEventListener('resize', updateChapter);
updateChapter();

const glance = document.querySelector('[data-glance]');
if (glance) {
  const stage = glance.querySelector('.glance-stage');
  const selectors = [...glance.querySelectorAll('[data-glance-select]')];
  const panels = [...glance.querySelectorAll('[data-glance-media]')];
  const copies = selectors.map(button => document.getElementById(button.getAttribute('aria-controls').split(' ')[0]));
  const labels = ['V1 / The first structure', 'Research / One fleet, one mental model', 'V2 / The redesign'];
  const mobile = window.matchMedia('(max-width: 760px)');
  let selected = 0;
  glance.querySelectorAll('.glance-play').forEach(button => { button.hidden = true; });
  function placeStage() {
    if (mobile.matches) copies[selected].before(stage);
    else glance.prepend(stage);
  }
  function selectSummary(index, focus = false) {
    selected = (index + selectors.length) % selectors.length;
    selectors.forEach((button, i) => {
      const active = i === selected;
      button.setAttribute('aria-expanded', String(active));
      button.closest('.glance-step').classList.toggle('is-active', active);
      button.querySelector('.glance-symbol').textContent = active ? '−' : '+';
      copies[i].hidden = !active;
      panels[i].hidden = !active;
    });
    glance.querySelector('[data-glance-label]').textContent = labels[selected];
    glance.querySelector('[data-glance-count]').textContent = `0${selected + 1} / 03`;
    placeStage();
    document.dispatchEvent(new Event('draft:mediachange'));
    if (focus) selectors[selected].focus();
  }
  selectors.forEach((button, i) => {
    button.addEventListener('click', () => selectSummary(i));
    button.addEventListener('keydown', event => {
      const target = event.key === 'ArrowDown' ? selected + 1 : event.key === 'ArrowUp' ? selected - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : null;
      if (target === null) return;
      event.preventDefault();
      selectSummary(target, true);
    });
  });
  glance.querySelector('[data-glance-prev]').addEventListener('click', () => selectSummary(selected - 1));
  glance.querySelector('[data-glance-next]').addEventListener('click', () => selectSummary(selected + 1));
  mobile.addEventListener('change', placeStage);
  selectSummary(0);
}
// All flow videos use the same silent, visible-only looping behavior.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const videoUpdates = [];
document.querySelectorAll('video').forEach(video => {
  let userPaused = false;
  let automaticPause = false;
  video.muted = true;
  video.loop = true;
  video.controls = true;
  video.autoplay = !motionPreference.matches;
  function visible() {
    const rect = video.getBoundingClientRect();
    return video.getClientRects().length > 0 && !video.closest('[hidden]') && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
  }
  function pauseAutomatically() {
    if (!video.paused) { automaticPause = true; video.pause(); }
  }
  function update() {
    if (document.hidden || !visible() || motionPreference.matches) pauseAutomatically();
    else if (!userPaused) video.play().catch(() => {});
  }
  video.addEventListener('pause', () => {
    if (automaticPause) automaticPause = false;
    else userPaused = true;
  });
  video.addEventListener('play', () => {
    if (document.hidden || !visible() || motionPreference.matches) { pauseAutomatically(); return; }
    userPaused = false;
  });
  const observer = new IntersectionObserver(update, { threshold: [0, 0.15] });
  observer.observe(video);
  videoUpdates.push(update);
});
function updateVideos() { videoUpdates.forEach(update => update()); }
document.addEventListener('draft:mediachange', updateVideos);
document.addEventListener('visibilitychange', updateVideos);
motionPreference.addEventListener('change', updateVideos);
window.addEventListener('resize', updateVideos);
