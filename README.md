# GradeScope

GradeScope is an offline-first student marks and progress tracker for teachers. Records are stored on the current device.

## Features

- Teacher profile setup and sign-in by teacher ID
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
