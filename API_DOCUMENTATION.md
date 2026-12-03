# Word Puzzle — API Documentation (Frontend Integration)

**Base URL:** `http://localhost:5001/api`  
**Content-Type:** `application/json`  
**Default port:** `5001`

### Frontend config

| Platform | Host |
|----------|------|
| iOS Simulator | `localhost` |
| Android Emulator | `10.0.2.2` |
| Physical device | Your Mac LAN IP (e.g. `192.168.1.10`) |

Already set in: `WordPuzzle/src/api/config.ts`  
Client helpers: `WordPuzzle/src/api/client.ts`

---

## Common response shape

**Success**
```json
{
  "success": true,
  "...": "endpoint-specific fields"
}
```

**Error**
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## 1. Health Check

Check if the API is running.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/health` |
| **Auth** | None |
| **Used in frontend** | Optional (debug / splash) |

### Response `200`
```json
{
  "success": true,
  "message": "Word Puzzle API is running"
}
```

### Example
```bash
curl http://localhost:5001/api/health
```

```ts
await fetch(`${API_BASE_URL}/health`);
```

---

## 2. Register / Login User (by username)

Create a new user **or** return existing user.  
Call this when the user taps **Play Now** and enters a username.

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/users/register` |
| **Used in frontend** | `SplashScreen` → `UsernameModal` → `UserContext.loginWithUsername` |
| **Client helper** | `registerUser(username)` |

### Request body
```json
{
  "username": "Rajesh"
}
```

| Field | Type | Rules |
|-------|------|--------|
| `username` | string | Required, 2–24 chars, letters / numbers / `_` only (spaces become `_`) |

### Response `201` (new user) or `200` (existing)
```json
{
  "success": true,
  "isNew": true,
  "user": {
    "id": "6b11f3c1514b8a3a914afe7b",
    "username": "Rajesh",
    "coins": 100,
    "level": 1,
    "score": 0,
    "progress": 0,
    "completedLevels": [],
    "avatarColor": "#81D4FA",
    "lastPlayedAt": "2026-12-03T22:57:05.659Z",
    "createdAt": "2026-12-03T22:57:05.660Z"
  }
}
```

### Frontend flow
1. User taps **Play Now**
2. If no saved username → show modal
3. Call this API
4. Save `username` in AsyncStorage
5. Navigate to **Home**

### Example
```bash
curl -X POST http://localhost:5001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"Rajesh"}'
```

```ts
import {registerUser} from '../api/client';

const {user, isNew} = await registerUser('Rajesh');
// user.coins, user.level, user.score ...
```

---

## 3. Get User Profile

Fetch one user’s saved data by username.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/users/:username` |
| **Used in frontend** | `UserContext` (app launch + Home refresh) |
| **Client helper** | `fetchUser(username)` |

### Path params
| Param | Example |
|-------|---------|
| `username` | `Rajesh` |

### Response `200`
```json
{
  "success": true,
  "user": {
    "id": "...",
    "username": "Rajesh",
    "coins": 150,
    "level": 3,
    "score": 2400,
    "progress": 0.4,
    "completedLevels": [1, 2],
    "avatarColor": "#81D4FA",
    "lastPlayedAt": "...",
    "createdAt": "..."
  }
}
```

### Error `404`
```json
{ "success": false, "message": "User not found" }
```

### Example
```bash
curl http://localhost:5001/api/users/Rajesh
```

```ts
const {user} = await fetchUser('Rajesh');
// Show: Hello, {user.username}!  Coins: {user.coins}
```

---

## 4. Update User

Manually update coins / level / score / progress.

| | |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/api/users/:username` |
| **Used in frontend** | Optional (settings, admin, rewards) |
| **Client helper** | Not wrapped yet — call with `fetch` |

### Request body (all fields optional)
```json
{
  "coins": 200,
  "level": 5,
  "score": 5000,
  "progress": 0.6,
  "completedLevels": [1, 2, 3, 4]
}
```

### Response `200`
```json
{
  "success": true,
  "user": { "...updated user object..." }
}
```

### Example
```bash
curl -X PATCH http://localhost:5001/api/users/Rajesh \
  -H "Content-Type: application/json" \
  -d '{"coins":200,"level":5}'
```

---

## 5. List All Levels

Returns every auto-generated level.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/levels` |
| **Used in frontend** | Optional (level select screen) |

### Response `200`
```json
{
  "success": true,
  "count": 50,
  "levels": [
    {
      "levelNumber": 1,
      "letters": ["P", "L", "A", "Y"],
      "words": ["PLAY", "PAY", "LAY", "LAP"],
      "primaryWords": ["PLAY"],
      "grid": [["P", "L", "A", "Y"]],
      "difficulty": "easy",
      "coinReward": 42,
      "generated": true
    }
  ]
}
```

### Example
```bash
curl http://localhost:5001/api/levels
```

---

## 6. Get One Level (gameplay)

Fetch letters, valid words, and grid for a level.  
If the level does not exist, backend **auto-creates** it.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/levels/:levelNumber` |
| **Used in frontend** | `GameScreen` on mount |
| **Client helper** | `fetchLevel(levelNumber)` |

### Path params
| Param | Example |
|-------|---------|
| `levelNumber` | `1`, `12`, `25` |

### Response `200`
```json
{
  "success": true,
  "level": {
    "level": 12,
    "letters": ["D", "N", "A", "L", "T", "M", "H"],
    "words": ["HALT", "HAND", "LAND", "MATH", "AND", "HAT"],
    "primaryWords": ["LAND", "HAND"],
    "grid": [
      ["L", "A", "N", "D"],
      ["H", "", "", ""],
      ["A", "", "", ""],
      ["N", "", "", ""],
      ["D", "", "", ""]
    ],
    "difficulty": "easy",
    "coinReward": 64
  }
}
```

### How to use in Game screen
| Field | UI use |
|-------|--------|
| `letters` | Circle / wheel tiles |
| `words` | Valid answers player can form |
| `primaryWords` | Words needed to clear the level |
| `grid` | Crossword board |
| `coinReward` | Coins shown on Level Complete |

### Example
```bash
curl http://localhost:5001/api/levels/12
```

```ts
const {level} = await fetchLevel(12);
setLetters(level.letters);
// complete when all primaryWords are found
```

---

## 7. Regenerate Levels (admin)

Deletes existing levels and auto-generates new ones.

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/levels/regenerate` |
| **Used in frontend** | Admin / debug only |

### Request body
```json
{
  "count": 50
}
```

### Response `200`
```json
{
  "success": true,
  "message": "Generated 50 levels automatically",
  "count": 50
}
```

### Example
```bash
curl -X POST http://localhost:5001/api/levels/regenerate \
  -H "Content-Type: application/json" \
  -d '{"count":50}'
```

---

## 8. Complete Level (save progress)

Call when the player finishes a level. Updates coins, score, level, and completed list in MongoDB under that username.

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/game/complete` |
| **Used in frontend** | `GameScreen` → before `LevelComplete` |
| **Client helper** | `completeLevel({ username, level, score, foundWords })` |

### Request body
```json
{
  "username": "Rajesh",
  "level": 12,
  "score": 850,
  "foundWords": ["LAND", "HAND", "AND", "HAT"]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username` | string | Yes | Player username |
| `level` | number | Yes | Level number just finished |
| `score` | number | Yes | Score earned this round |
| `foundWords` | string[] | No | Words found in this session |

### Response `200`
```json
{
  "success": true,
  "alreadyCompleted": false,
  "coinsEarned": 64,
  "foundWords": ["LAND", "HAND", "AND", "HAT"],
  "user": {
    "id": "...",
    "username": "Rajesh",
    "coins": 164,
    "level": 13,
    "score": 850,
    "progress": 0.2,
    "completedLevels": [12],
    "avatarColor": "#81D4FA"
  }
}
```

### Notes
- First clear → full coin reward + score
- Replay → ~25% coins/score bonus
- `user.level` becomes `completedLevel + 1`

### Example
```bash
curl -X POST http://localhost:5001/api/game/complete \
  -H "Content-Type: application/json" \
  -d '{
    "username":"Rajesh",
    "level":12,
    "score":850,
    "foundWords":["LAND","HAND"]
  }'
```

```ts
const res = await completeLevel({
  username: user.username,
  level: 12,
  score: 850,
  foundWords: ['LAND', 'HAND'],
});
setUser(res.user);
navigation.replace('LevelComplete', {
  level: 12,
  score: 850,
  coins: res.coinsEarned,
});
```

---

## 9. Validate Word

Check if a word is valid for a level (optional — GameScreen currently validates locally from `level.words`).

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/game/validate-word` |
| **Used in frontend** | Optional online check |

### Request body
```json
{
  "level": 12,
  "word": "LAND"
}
```

### Response `200`
```json
{
  "success": true,
  "valid": true,
  "word": "LAND",
  "points": 200
}
```

Invalid word:
```json
{
  "success": true,
  "valid": false,
  "word": "XYZ",
  "points": 0
}
```

### Example
```bash
curl -X POST http://localhost:5001/api/game/validate-word \
  -H "Content-Type: application/json" \
  -d '{"level":12,"word":"LAND"}'
```

---

## 10. Leaderboard

Ranked players by score. Pass `username` to mark **You** and get sticky rank.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/leaderboard?username=Rajesh&limit=20` |
| **Used in frontend** | `LeaderboardScreen` |
| **Client helper** | `fetchLeaderboard(username?)` |

### Query params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `username` | string | — | Highlight current player |
| `limit` | number | `20` | Max top players (max 100) |

### Response `200`
```json
{
  "success": true,
  "leaderboard": [
    {
      "id": "...",
      "rank": 1,
      "name": "Emma_Queen",
      "score": 28450,
      "avatarColor": "#F48FB1",
      "level": 40,
      "isYou": false
    },
    {
      "id": "...",
      "rank": 8,
      "name": "Rajesh",
      "score": 12450,
      "avatarColor": "#FFE082",
      "level": 12,
      "isYou": true
    }
  ],
  "you": {
    "id": "...",
    "rank": 8,
    "name": "Rajesh",
    "score": 12450,
    "avatarColor": "#FFE082",
    "level": 12,
    "isYou": true
  }
}
```

### Example
```bash
curl "http://localhost:5001/api/leaderboard?username=Rajesh&limit=20"
```

```ts
const {leaderboard, you} = await fetchLeaderboard(user?.username);
// FlatList data={leaderboard}
// Footer: Your rank #{you.rank}
```

---

## 11. Dashboard Stats (admin)

Aggregate stats for an admin dashboard.

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/leaderboard/stats` |
| **Used in frontend** | Admin dashboard (not in mobile app yet) |

### Response `200`
```json
{
  "success": true,
  "stats": {
    "totalPlayers": 125480,
    "activeToday": 32,
    "completedLevels": 98220,
    "totalRewards": 48500
  }
}
```

### Example
```bash
curl http://localhost:5001/api/leaderboard/stats
```

---

## User object (shared)

Used in register / get / update / complete responses:

| Field | Type | Meaning |
|-------|------|---------|
| `id` | string | MongoDB `_id` |
| `username` | string | Unique player name |
| `coins` | number | Wallet balance |
| `level` | number | Current playable level |
| `score` | number | Total score |
| `progress` | number | `0`–`1` progress bar |
| `completedLevels` | number[] | Levels already cleared |
| `avatarColor` | string | Hex color for avatar |
| `lastPlayedAt` | string | ISO date |
| `createdAt` | string | ISO date |

---

## Frontend integration map

| Screen | API(s) |
|--------|--------|
| **Splash / Play Now** | `POST /users/register` |
| **Home** | `GET /users/:username` |
| **Game** | `GET /levels/:n` → play → `POST /game/complete` |
| **Level Complete** | Uses data returned from complete |
| **Leaderboard** | `GET /leaderboard?username=` |

### Already wired in app
```
src/api/config.ts          → base URL
src/api/client.ts          → registerUser, fetchUser, fetchLevel, completeLevel, fetchLeaderboard
src/context/UserContext.tsx → username storage + login
src/screens/SplashScreen.tsx
src/screens/HomeScreen.tsx
src/screens/GameScreen.tsx
src/screens/LeaderboardScreen.tsx
```

---

## Quick Postman / curl checklist

```bash
# 1 Health
curl http://localhost:5001/api/health

# 2 Register
curl -X POST http://localhost:5001/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"Rajesh"}'

# 3 Get user
curl http://localhost:5001/api/users/Rajesh

# 4 Get level
curl http://localhost:5001/api/levels/1

# 5 Complete level
curl -X POST http://localhost:5001/api/game/complete \
  -H "Content-Type: application/json" \
  -d '{"username":"Rajesh","level":1,"score":500,"foundWords":["PLAY"]}'

# 6 Leaderboard
curl "http://localhost:5001/api/leaderboard?username=Rajesh"

# 7 Stats
curl http://localhost:5001/api/leaderboard/stats
```

---

## Start backend before testing

```bash
cd WordPuzzleBackend
npm run dev
```

API must be running on port **5001** for the React Native app to load levels and save usernames.
