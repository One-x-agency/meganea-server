# meganea-server

**Type:** Backend API server

## Tech stack

- bcrypt
- Cloudinary
- Express
- JWT auth
- MongoDB (Mongoose)
- Multer uploads
- Winston logging
- Docker

## Project structure

```
docker-compose.yml
Dockerfile
LICENSE
package-lock.json
package.json
README.md
scripts/
server.js
src/
```

## Getting started

```bash
npm install
npm test
npm run dev
npm start
```

## Environment variables

Create a `.env` file (never commit it). Variables from `.env.example`:

- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `JWT_EXPIRES_IN`

## License

Proprietary. Copyright (c) 2026 One-x-agency. All rights reserved. See [LICENSE](LICENSE).
