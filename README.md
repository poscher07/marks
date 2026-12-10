# GradeScope

GradeScope is an offline-first student marks and progress tracker for teachers. Records are saved locally and synced to the GradeScope API when online.

## Features

- Teacher accounts with teacher ID, password, and profile name
- Student records with unique roll numbers; names can be repeated
- Add tests and update existing subject marks
- Roll-number-sorted student list
- Per-test percentages, subject performance categories, pie charts, and progress graphs
- PDF reports with the teacher's name

## Development

Install dependencies and start the Expo app:

```sh
npm install --legacy-peer-deps
npx expo start
```

Export the web app or Android JavaScript bundle:

```sh
npx expo export --platform web
npx expo export --platform android
```

Pushes to `main` run the Android APK workflow in `.github/workflows/build-apk.yml`. Download the generated APK from the workflow run's artifacts.

## Cloud API

The API is in `backend/` and can be deployed from the repository's `render.yaml` Blueprint. Configure `DATABASE_URL` with a persistent external PostgreSQL or MongoDB connection string and keep the generated `SESSION_SECRET` configured in Render. The API supports either database based on the URL scheme.

When `DATABASE_URL` is unset, the API uses `backend/data/gradescope-db.json` as a local fallback. This file is ignored by Git; file storage on Render Free is ephemeral and is not suitable for production data.

The app defaults to `https://gradescope-api-wa8y.onrender.com`. Set `EXPO_PUBLIC_API_URL` at build time to use a different API deployment.
