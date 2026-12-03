# Word Puzzle Backend

Express + MongoDB API for the Word Puzzle mobile game. Levels and words are **auto-generated** on startup (no manual word entry).

## Setup

1. Copy `.env.example` to `.env` and set your MongoDB Atlas URI.
2. Install & run:

```bash
npm install
npm run dev
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users/register` | Create or login by username `{ "username": "Rajesh" }` |
| GET | `/api/users/:username` | Get user profile |
| PATCH | `/api/users/:username` | Update coins/level/score |
| GET | `/api/levels` | List all levels |
| GET | `/api/levels/:levelNumber` | Get one level (auto-creates if missing) |
| POST | `/api/levels/regenerate` | Rebuild all levels `{ "count": 50 }` |
| POST | `/api/game/complete` | Save level completion |
| POST | `/api/game/validate-word` | Check if word is valid for a level |
| GET | `/api/leaderboard?username=` | Ranked players |
| GET | `/api/leaderboard/stats` | Dashboard stats |

Default port: `5001`
