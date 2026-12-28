# Tawam — توأم

![tawam-duplicates screenshot](tawam-screenshot.png)

A desktop duplicate-file finder. Pick a folder, and the app lists the files that exist more than once: it compares sizes first, fingerprints only the files that share a size, and then shows each group with the copy worth keeping and the copies that can go.

- **Tech:** HTML, CSS, JavaScript, Electron (Node `fs` and `crypto` for the real scan)
- **Live demo:** https://fatmahadad.github.io/tawam-duplicates/
- **Code:** this repository
- **Tests:** `npm test` (the size sieve, the fingerprint grouping, the waste total, the keeper rule)

## What it does

- Walks a folder tree, skipping hidden files, symlinks and `node_modules`.
- Two-step comparison: size first, SHA-256 second, so it never hashes files that cannot match.
- Groups are ordered by how much space they waste, biggest first.
- Suggests which copy to keep: the shallowest path, then the shortest name.
- Deletes only what you tick, after a confirmation, and never the copy marked "احتفظ".
- Files over 100 MB are fingerprinted from their first and last 8 MB plus their exact size, and the row says so instead of pretending it hashed the whole file.

The browser demo runs the same pipeline over a few sample files it builds in the page; deleting is a desktop-only action, and the demo says that instead of offering a button that cannot work.

## Run it

```bash
npm install
npm start
```

Built by Fatma Hadad as a portfolio project. The demo above is the app itself, running in the browser.
