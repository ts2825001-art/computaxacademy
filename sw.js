self.addEventListener('install', function(event) {
    self.skipWaiting();
});

self.addEventListener('activate', function(event) {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function(event) {
    // We only intercept document navigation requests to show the 404 page
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request).then(function(response) {
                if (response.status === 404) {
                    return fetch('/pages/404.html');
                }
                return response;
            }).catch(function() {
                // If network fails or page does not exist, serve our 404 page
                return fetch('/pages/404.html');
            })
        );
    }
});
