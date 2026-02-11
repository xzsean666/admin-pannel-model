
// This is a dummy service worker to prevent 404 errors if the browser requests it.
// It also ensures any old service workers are unregistered.

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', () => {
    self.registration.unregister()
        .then(() => {
            return self.clients.matchAll();
        })
        .then((clients) => {
            clients.forEach((client) => client.navigate(client.url));
        });
});
