# TableTurn, first slice

Pind Rasoi Highway Dhabas, Release 1.0. This is the **first slice** approved on 18 Dec 2026:

> login, one dhaba, one captain order saved by the server, and one ticket on one kitchen station screen.

Nothing beyond it is built until the client approves the slice in writing (DL-09).

## What works

| Address | What it does |
| --- | --- |
| `POST /api/v1/auth/login` | Sign in with `loginId` and `password` (or `pin`). Captains use a 4-digit PIN. |
| `GET /api/v1/outlets/{id}/menu` | Menu for a dhaba. Hindi and English names, rates in paise, GST included. |
 order-task

| `PUT /api/v1/outlets/{id}/menu/{itemId}/availability` | The sold-out switch (`{"soldOut": true}`), shift managers and administrators only. A sold-out item leaves the menu, is listed under `soldOut`, and orders for it are refused. |
 main
| `GET /api/v1/outlets/{id}/tables` | Open tables for the dhaba (not one of the ten fixed addresses). |
| `POST /api/v1/orders` | Saves an order and its kitchen tickets in one transaction. The server works out every price. Send `clientOrderId`: the same ID twice returns the first order and creates nothing. |
| `GET /api/v1/orders/{id}` | One order with lines, total and tickets. |
| `GET /api/v1/kitchen/tickets?station=` | Open tickets for one station, oldest first. |
| `POST /api/v1/kitchen/tickets/{id}/ready` | Marks a ticket ready. |
| `GET /api/v1/health` | Database status, uptime, version. |

`POST /imports/menu` and `GET /reports/day` answer **501** until after approval.

 order-task
Screens (`web/`): sign in, captain ordering (table, menu, cart, send), kitchen display (large type, Hindi first, Ready button, "no connection" banner, refreshes every 3 seconds).
Screens (`web/`): sign in, captain ordering (table, menu, cart, send), a sold-out strip on every till and kitchen screen, the manager's sold-out switch, kitchen display (large type, Hindi first, Ready button, "no connection" banner, refreshes every 3 seconds).
 main

## Order task (Week 2)

Built on top of the first slice, on its own branch. It goes beyond decision DL-09, so check before merging.

* `POST /api/v1/orders` accepts `channel`: `CAPTAIN` (default), `COUNTER`, `ORDER_DESK`, or a guest table QR (`X-Table-Token` header). Captains cannot send `COUNTER` or `ORDER_DESK`. Every order still needs a table.
* Table QR is **off** unless `ENABLE_QR_ORDERS=true` is in `api/.env`, because the client excluded it from Release 1.0.
* `POST /api/v1/orders/{id}/status`: `PLACED` to `PREPARING` to `READY` to `SERVED`. Cancelling needs a reason, and a manager once preparing has started. Illegal moves answer 409.
* Demo: with the API running and seeded, run `npm run demo` in `api`.

## Run it

Needs Node 22 and Docker.

```bash
docker compose up -d                      # Postgres 16 on port 5433 (also creates the test database)
cd api
cp .env.example .env                      # then set JWT_SECRET
npm install
npm run generate                          # Prisma client
npm run migrate                           # applies prisma/migrations
npm run seed                              # demo data: Murthal dhaba, a few real menu rows, demo logins
npm run dev                               # API on http://localhost:4000

cd ../web
npm install
npm run dev                               # screens on http://localhost:5173
```

Demo logins (seed only, never for a real installation): `sonu` / `1234` (captain), `manager1` / `manager-demo-1`, `cashier1` / `cashier-demo-1`, `viewer1` / `viewer-demo-1`, `admin` / `admin-demo-1`,
`tandoor1` / `tandoor-demo-1`, `main1` / `main-demo-1`, `halwai1` / `halwai-demo-1`, `chai1` / `chai-demo-1`.

**Port 5433, not 5432.** Docker's database is published on 5433 so it cannot clash with a Postgres already installed on your computer (a common cause of
"password authentication failed for user tt"). If you change the port, change it in `docker-compose.yml` and `api/.env`.

## Test it

```bash
cd api && npm test          # the tests against a real Postgres test database
cd web && npm run build     # typecheck and production build
```

The tests cover: server-side pricing; one ticket per station item; the same order ID sent 10 times at once gives one order;
15 orders at once get unique numbers and ticket positions (no deadlock); one company cannot see another's records (404);
order-task
a dhaba's staff cannot reach another dhaba; kitchen screens see only their own station; each of the six roles can do only its allowed actions (a table of allowed and refused calls); a switched-off account stops working at once;

a dhaba's staff cannot reach another dhaba; kitchen screens see only their own station; each of the six roles can do only its allowed actions (a table of allowed and refused calls); a switched-off account stops working at once; the sold-out switch (item leaves the menu, orders refused, per dhaba, manager and admin only, 20 orders at once, a flip in the middle of a rush, and the switch waits for orders in progress);
 main
no PIN or password is stored readable; the 06:00 business-day boundary.

## What is deliberately not in this slice

 order-task
Offline queue and the Waiting to send badge, bus groups and the tandoor Bus first group, billing, menu import, reports, the Murthal AC rule,

Daily limits (the client said no item has one, decision DL-16), offline queue and the Waiting to send badge, bus groups and the tandoor Bus first group, billing, menu import, reports, the Murthal AC rule,
 main
pre-booking, Socket.io (screens poll every 3 seconds), Redis and BullMQ.
**Until the offline queue is built, a captain tablet with no internet shows that the order was NOT sent and keeps it on screen.**
The retry carries the same order ID, so it cannot be saved twice.

## Things to know

- `prisma/migrations/20261221000000_init/migration.sql` was written by hand to match `schema.prisma`, because Prisma's migration engine could not be downloaded where this slice was built.
  The test suite runs against it. On a normal machine, run `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` after `npm run migrate` to confirm there is no drift.
- Names the client has not supplied stay empty (DL-06). The screens show the name that exists.
- AC hall tables are switched off until the Murthal AC pricing rule is built, so no AC order can be priced without the extra.
- Login lockout (5 wrong tries, 5 minutes) is held in memory. It resets when the server restarts and is per server instance.
- The screens were checked in a headless Chromium at tablet and wall-display sizes, not on real Android tablets or kitchen monitors.

The decision log is in `DECISIONS.md`.
