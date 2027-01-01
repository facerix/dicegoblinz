import { serviceWorkerManager } from '/src/ServiceWorkerManager.js';
import { CharacterSheet } from '/src/characterSheet.js';
import { DiceTable } from '/src/diceTable.js';
import { h } from '/src/domUtils.js';
import { icon, required } from '/src/ui.js';
import type { Icon } from '/src/ui.js';
import '/components/UpdateNotification.js';

for (const element of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  element.append(icon(element.dataset.icon as Icon));
}

const sheet = new CharacterSheet((formula, label) => {
  void table.roll(formula, label);
  if (matchMedia('(max-width: 860px)').matches)
    required('roll-stage').scrollIntoView({ block: 'nearest' });
});
const table = new DiceTable(
  () => sheet.active?.name ?? '',
  pending => sheet.setRollPending(pending)
);

function showView() {
  const rolling = location.hash === '#dice';
  required('character-heading').hidden = rolling;
  required('character-sheet').hidden = rolling;
  required('room-heading').hidden = !rolling;
  required('room-view').hidden = !rolling;
  required('nav-characters').setAttribute('aria-current', rolling ? 'false' : 'page');
  required('nav-dice').setAttribute('aria-current', rolling ? 'page' : 'false');

  const roomView = required('room-view');
  const history = required('history-panel');
  if (rolling) roomView.append(history);
  else document.querySelector('.dice-column')?.append(history);
}

if (new URLSearchParams(location.search).has('room') && !location.hash) {
  history.replaceState(null, '', '#dice');
}
required('room-view').append(
  h('section', { className: 'room-banner panel' }, [
    h('span', { className: 'room-banner-icon' }, [
      h('span', { className: 'die-icon die-icon--d20', ariaHidden: 'true' }),
    ]),
    h('div', {}, [
      h('h2', { textContent: 'The Rolling Table' }),
      h('p', { textContent: 'Share a room link to see everyone’s rolls in one history.' }),
    ]),
  ])
);
showView();
window.addEventListener('hashchange', showView);

function updateConnection() {
  required('connection-text').textContent = navigator.onLine ? 'Local saves' : 'Offline';
}
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

try {
  await sheet.init();
} catch (error) {
  console.error('Could not load your character sheets:', error);
  const message = required('app-error');
  message.textContent =
    'Could not load your character sheets. Check that this browser allows local storage.';
  message.hidden = false;
  required<HTMLButtonElement>('new-character').disabled = true;
}

window.addEventListener('sw-update-available', event => {
  document.querySelector('update-notification')?.show(event.detail.pendingWorker);
});

await serviceWorkerManager.register();
