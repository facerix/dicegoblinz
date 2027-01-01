// App-specific offline resources. Shared room API requests always go to the network.
const AppCacheResources = Object.freeze({
  core: [
    '/components/ConfirmationModal.js',
    '/components/UpdateNotification.js',
    '/src/characterEntries.js',
    '/src/characterSheet.js',
    '/src/characters.js',
    '/src/DataStore.js',
    '/src/dice.js',
    '/src/diceTable.js',
    '/src/domUtils.js',
    '/src/journalDrafts.js',
    '/src/ServiceWorkerManager.js',
    '/src/ui.js',
    '/src/uuid.js',
    '/fonts/Anta-OFL.txt',
  ],
  static: [
    '/fonts/Anta-Regular.woff2',
    '/images/asha-drift.jpg',
    '/images/dice/d4.svg',
    '/images/dice/d6.svg',
    '/images/dice/d8.svg',
    '/images/dice/d10.svg',
    '/images/dice/d12.svg',
    '/images/dice/d20.svg',
    '/images/dice/d100.svg',
  ],
});

self.AppCacheResources = AppCacheResources;
