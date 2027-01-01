# Chulla Festival – Govinda Yatra

Devotee registration, slot management and festival-day attendance. It starts with four slots of 30 Chullas; admins can add, change and remove slots. Built with React, TypeScript, Vite and Tailwind CSS, with Firestore, one server function and Firebase Authentication behind it.

## Run it

```sh
npm install
npm --prefix functions install
npm run dev             # development server; uses the live database
npm test                # booking rules, in memory
npm run test:database   # server function and security rules on a local Firestore (needs Java)
npm run build           # type check and production build
```

- Registration page: `/`
- Admin: `/admin-govinda-seva`

## Where the data is

Firebase project `forseva-21d12`, Firestore database `govinda-yatra`:

```text
Puri Yatra 2027                     one collection per yatra
└── Chulla Festival                 one document per event: open or paused, next numbers
    ├── slots/slot_1 …              time, capacity, its Chulla numbers, how many are registered
    ├── registrations/{id} …        devotee, mobile number, prasadam, slot, Chulla, attendance
    └── admins/{user UID}           who may use the admin pages
```

Nothing is stored twice. The names are set in `src/constants/databasePath.ts`. For the next yatra, change `YATRA` there, publish the server and the site, and set the new festival up; earlier years stay as they are. Other events can sit beside `Chulla Festival`.

## How it fits together

```text
reading:  pages → services/festivalData.ts → Firestore (live)
changing: pages → services/festivalActions.ts → server function → domain → Firestore
```

| Folder | Contents |
|---|---|
| `src/features`, `src/components` | Pages and shared UI |
| `src/domain` | Booking rules, used by the server function, the pages and the tests |
| `src/services` | Live data, requests to the server, sign-in |
| `functions` | The server function `chullaFestival` |
| `firestore.rules` | Who may read what. Browsers can never write. |
| `tests` | Booking rules; `tests/emulator` runs against a local Firestore |

Every change is one Firestore transaction. Which Chullas are taken is worked out from the registrations themselves inside that transaction, so two devotees can never get the same Chulla. The function runs as a single instance and handles submissions in turn, so a crowd pressing Submit together does not collide. Each opened form has its own ID, so sending it again after a lost connection returns the same Chulla.

Chulla numbers are unique across the festival. A new or enlarged slot gets unused numbers. A slot's time is fixed once somebody has registered for it, and a slot with registrations cannot be removed.

## Adding an admin

1. Firebase console → Authentication → Users → Add user. Copy the new User UID.
2. Firestore → database `govinda-yatra` → `Puri Yatra 2027` → `Chulla Festival` → collection `admins` → Add document. Use the User UID as the document ID and add a field such as `name`.

To remove an admin, delete that document. An account alone gives no access, because other sites share this Firebase project.

## Hosting

The site is hosted at https://govinda-yatra-chappan-bhog.web.app (Firebase project `forseva-21d12`). To publish changes, sign in once with `firebase login`, then run:

```
npm run deploy
```

This builds the site and uploads `dist` to this one site only. Other sites in the same project are not affected. Do not run a plain `firebase deploy`.

The server function and the database rules are published separately:

```sh
npm run deploy:server
```

The function must allow public access, because devotees do not sign in. Only a project Owner can set this: Google Cloud console → Cloud Run → `chullafestival` → Security → Allow public access.
