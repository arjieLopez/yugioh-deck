# Yu-gi-oh_Express

Simple Express proxy + frontend that searches the YGOPRODeck API and shows card results.

How to run

1. Open a terminal in this folder.
2. Install dependencies:

```powershell
npm install
```

3. Start the server:

```powershell
npm start
```

4. Open http://localhost:4000 in your browser.

Notes

- Backend endpoints:
  - `GET /api/cards?q=partial+name` — search (proxied to YGOPRODeck using `fname` for partial matches)
  - `GET /api/cards/:id` — get card details by id
- A small in-memory cache is used to reduce repeated upstream calls (TTL 60s).

This is a minimal starter; feel free to extend it with favorites, decks, server-side caching with Redis, or a proper frontend framework.
