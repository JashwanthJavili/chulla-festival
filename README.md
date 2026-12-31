# Chulla Festival – Govinda Yatra

Devotee registration, slot management and festival-day attendance. It starts with four slots of 30 Chullas; admins can add, change and remove slots. In the code a slot is called a "shift". Built with React, TypeScript, Vite and Tailwind CSS. It currently runs on mock data stored in the browser.

## Run it

```sh
npm install
npm run dev      # development server
npm test         # allocation and data-consistency tests
npm run build    # type check and production build
```

- Registration page: `/`
- Admin: `/admin`, using the development login shown on the sign-in page

## How it fits together

```text
pages and components → services → repositories → Database interface → mock database
```

| Folder | Contents |
|---|---|
| `src/features` | Registration and admin pages with their components |
| `src/components` | Shared UI and layouts |
| `src/services` | Business rules, repositories, mock login |
| `src/services/database` | `Database` interface and its mock implementation |
| `src/data` | Sample data in the Firestore document structure |

All allocation rules live in `src/services/allocationService.ts`. Every change to a registration, its Chulla, the shift count and the free list, including capacity checks, happens in one transaction.

`systemState/allocation` holds the free Chulla numbers of each slot, in order. Firestore client transactions can read documents by ID but cannot run queries, so this one document is what makes "lowest available in the chosen slot" safe under simultaneous registrations.

Chulla numbers are unique across the festival. A new or enlarged slot gets the next unused numbers. A slot's time is fixed once somebody has registered for it, and a slot with registrations cannot be removed.

`registrations/{id}.attendedAt` is set when a volunteer marks a devotee as arrived. Until Firebase is connected, data lives in one browser, so attendance marked on one phone does not appear on another.

`contactNumbers/{number}` records which registration holds each mobile number, so a number can be registered only once, even with simultaneous submissions.

## Hosting

The site is hosted at https://govinda-yatra-chappan-bhog.web.app (Firebase project `forseva-21d12`). To publish changes, sign in once with `firebase login`, then run:

```
npm run deploy
```

This builds the site and uploads `dist` to this one site only. Other sites in the same project are not affected. Do not run a plain `firebase deploy`.

The Firebase app is initialised in `src/services/firebase.ts`. The database is not connected yet, so each registration stays in the browser it was made in and does not reach the team.

## Moving to Firebase

1. Implement the `Database` interface (`src/services/database/database.types.ts`) with Firestore, converting Timestamps to `Date` and writing `serverTimestamp()` for `createdAt`, `updatedAt` and `attendedAt`. Export it from `src/services/database/index.ts`.
2. Seed `shifts`, `chullas`, `contactNumbers`, `appConfig/festival_config` and `systemState/allocation`. `createSnapshot(0)` in `src/data/mockSnapshot.ts` produces them.
3. Implement `AuthService` (`src/services/authService.ts`) with Firebase Authentication.
4. Remove `demoDataService.ts`, the test data card in Settings, and the login hint.
5. Protect the data. The admin route check in the browser is not security. Only admins may read `registrations` and `chullas`. The safest option for public registration is to run `createRegistration` in a Cloud Function, because rules that let the public update the free list directly are hard to make tamper-proof.
