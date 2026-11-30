# Training Lab PWA — iPhone 15

Upload all files to the root of a GitHub repository. Enable GitHub Pages from `main` / root. Open the HTTPS address in Safari on iPhone and choose Share → Add to Home Screen.

Data remains in IndexedDB `training-lab-db`, key `state`. Existing sessions are preserved when the app is updated on the same origin. Export JSON backups regularly. Import replaces local data after confirmation. Never change the IndexedDB name/key without a migration.
