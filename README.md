# podcast.com

Backend for a podcast/video platform built with Node.js and Express.

## Features
- User registration / authentication (JWT)
- Video upload, processing and streaming (Cloudinary)
- Playlists, likes, comments and subscriptions
- RESTful APIs with MongoDB persistence

## Tech Stack
- Node.js, Express
- MongoDB (Mongoose)
- Cloudinary for media storage
- JWT for authentication

## Prerequisites
- Node.js (>=14) and npm
- MongoDB (local or Atlas)
- Cloudinary account (for media storage)

## Environment Variables
Create a `.env` file in the project root with the following keys:

- `PORT` (optional)
- `MONGO_URI` (MongoDB connection string)
- `JWT_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## Install & Run

Install dependencies:

```bash
npm install
```

Run development server:

```bash
npm run dev
```

Start production server:

```bash
npm start
```

## Project Structure (high level)

- `src/`
  - `controllers/` — route handlers
  - `models/` — Mongoose models (user, video, comment, like, playlist, subscription)
  - `routes/` — route definitions
  - `middlewares/` — auth, multer, etc.
  - `db/` — database connection
  - `utils/` — helpers, error handling, cloudinary wrapper

## API Overview
Core groups of endpoints (examples):

- `POST /api/auth/register` — register user
- `POST /api/auth/login` — login and receive JWT
- `POST /api/videos/upload` — upload video (authenticated)
- `GET /api/videos/:id` — get video details/stream
- `POST /api/playlists` — create/manage playlists
- `POST /api/comments` — add comment

Refer to route files in `src/routes/` for full endpoint details.

## Contributing
- Open issues or PRs for bug fixes and features. Keep changes focused and include tests where appropriate.

## License
Specify your license here (e.g., MIT).
