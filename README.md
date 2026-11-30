# Training Lab PWA — iPhone

Deploy the files in the repository root using GitHub Pages (HTTPS). On iPhone, open the site in Safari and use Share → Add to Home Screen.

## Data compatibility
- The IndexedDB database remains `training-lab-db`, object store `app`, key `state`.
- Existing training history and programs are retained when updating the same site origin.
- Bioimpedance measurements are stored in the same exported JSON state under `biaRecords`.
- Before updates, create a JSON backup. Import replaces the local dataset after confirmation.
- Do not change the database name/store/key without a migration.
- The service worker cache is versioned independently and does not delete IndexedDB.

## Current features
- One training record per calendar date; saving on an occupied date replaces that date's entry.
- Delete a training from its editor; the date becomes available for another training.
- Bioimpedance: weight required; all other fields optional. One record per date; saving updates it.
- Four swipeable graphs: exercise tonnage, body-composition metric, segmental fat, segmental muscle.
- The muscle map is an illustrative workload map based on recorded working sets over the last 30 days, not a physiological measurement.
