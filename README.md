# EventNest

EventNest is a MERN web app for managing campus events. Organizers create events with a seat limit, students register in one click and receive a QR ticket, and organizers check tickets in at the venue.

## The problem it solves
Events in colleges are often managed with forms, chat groups and paper lists. Registrations get duplicated, seat limits are not enforced, organizers cannot see who actually attended, and students have no single place to find events or keep proof of registration. EventNest puts the whole flow, from event creation to check-in, in one system.

## Features
**Students**
- Sign up and log in (JWT authentication)
- Browse events with live seats-left count
- Register and cancel a registration
- My Tickets page with a QR code and ticket code
- See "Checked in" status after attending

**Organizers (admin)**
- Create, edit and delete events
- View the list of registered students per event
- Check in a ticket by its code (a ticket can be used only once)

**Rules enforced by the backend**
- Passwords are hashed with bcrypt
- Signup always creates a student; admin access is given only through the database
- A student cannot register twice for the same event
- A full event rejects new registrations
- Cancelled registrations free up their seat
- Admin routes return 403 for students

## Technologies
- **MongoDB** (Atlas) with Mongoose
- **Express.js** and **Node.js**
- **React** (Vite), React Router, Axios, qrcode.react
- JWT, bcryptjs, express-validator
- Node's built-in test runner for API tests

## Architecture
```
EventNest/
├── server/
│   ├── server.js                # starts the server
│   ├── src/
│   │   ├── app.js               # Express app and route mounting
│   │   ├── config/db.js         # MongoDB connection
│   │   ├── models/              # User, Event, Registration
│   │   ├── controllers/         # auth, event, registration logic
│   │   ├── routes/              # route definitions
│   │   ├── middleware/          # auth (JWT), role (admin), errorHandler
│   │   └── utils/ApiError.js
│   └── tests/api.test.js        # API integration tests
├── client/
│   └── src/
│       ├── api/axios.js         # axios instance with token
│       ├── context/AuthContext.jsx
│       ├── components/          # Navbar, ProtectedRoute
│       └── pages/               # Login, Signup, Events, MyTickets, Admin, CheckIn
└── docs/screenshots/
```
The React app talks to the Express API over REST. The API checks the JWT on every protected route and the user's role on admin routes, and stores data in MongoDB. The frontend only hides admin pages; the backend decides what is allowed.

## API overview
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/signup, /api/auth/login | Public |
| GET | /api/auth/me | Logged in |
| GET | /api/events, /api/events/:id | Logged in |
| POST, PUT, DELETE | /api/events, /api/events/:id | Admin |
| POST, DELETE | /api/events/:id/register | Student |
| GET | /api/registrations/me | Student |
| GET | /api/events/:id/registrations | Admin |
| POST | /api/checkin | Admin |

## Setup and installation
Requirements: Node.js 18 or newer, a MongoDB Atlas account (free tier).

1. Clone the repo
   ```
   git clone https://github.com/Vedika-Bagad/eventnest-mern.git
   
   ```
2. Server
   ```
   cd server
   npm install
   ```
   Copy `.env.example` to `.env` and fill in:
   ```
   PORT=5000
   MONGO_URI=<your MongoDB connection string>
   JWT_SECRET=<any long random text>
   ```
3. Client
   ```
   cd ../client
   npm install
   ```
   Copy `.env.example` to `.env`:
   ```
   VITE_API_URL=http://localhost:5000/api
   ```

## Running the application
Open two terminals.
```
# Terminal 1
cd server
npm run dev        # http://localhost:5000

# Terminal 2
cd client
npm run dev        # http://localhost:5173
```
**Creating the first admin:** sign up normally, then in MongoDB Atlas open the `users` collection and change that user's `role` from `student` to `admin`. Log out and log in again.

**Running the tests** (the server must be running, and an admin account must exist):
```
cd server
npm test
```
By default the tests log in as `test@example.com` / `test1234`; override with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables.

## Screenshots
| | |
|---|---|
| Signup | ![Signup](docs/screenshots/02-signup.png) |
| Login error message | ![Login error](docs/screenshots/03-login-error.png) |
| Events list | ![Events](docs/screenshots/04-events.png) |
| Registered | ![Registered](docs/screenshots/05-registered.png) |
| Ticket with QR code | ![Ticket](docs/screenshots/06-ticket-qr.png) |
| Admin: create event | ![Admin](docs/screenshots/07-admin-create.png) |
| Admin: attendees | ![Attendees](docs/screenshots/08-attendees.png) |
| Check-in success | ![Check-in](docs/screenshots/09-checkin-success.png) |
| Already checked in | ![Duplicate](docs/screenshots/10-checkin-duplicate.png) |
| Ticket after check-in | ![Checked in](docs/screenshots/11-ticket-checked-in.png) |
| Student blocked (403) | ![403](docs/screenshots/12-student-403.png) |
| Hashed password in database | ![Hash](docs/screenshots/13-hashed-password.png) |
| API tests passing | ![Tests](docs/screenshots/01-tests.png) |

**Demo video:** <https://drive.google.com/file/d/1xoNUO2JGfC6BfK7CIAQy3dD4TlGvQKXS/view?usp=sharing>

## Testing
`server/tests/api.test.js` contains 6 integration tests that run against the running API. They cover: the role sent at signup being ignored, requests without a token returning 401, a student being blocked from creating events (403), duplicate registration (409), a full event rejecting registration (400), and a ticket being checked in only once (409). All 6 pass. Other workflows (login, events CRUD, cancel, attendee list) were tested manually with Thunder Client and in the browser.

## AI development experience: how I used Code0
I used the Code0 VS Code extension (OpenRouter free model) to generate the first version of most backend modules. I wrote specific prompts, read every generated file, ran it, and tested the results myself. Code0 hit its free request limit twice, so I completed some parts myself and with help from Claude (the React pages and the API test file); I reviewed and tested that code too.

### Code0 tasks
**1. Express server skeleton and MongoDB connection**
- Asked for: folder structure, `db.js`, `app.js`, `server.js`, dev scripts, a health route, no secrets in code.
- Verified myself: the database URL comes from `.env`, the health route responds, the database connects.
- Outcome: running server. I fixed the Atlas network access and a DNS lookup problem on my network (`dns.setServers` in `server.js`) on my own.

**2. Mongoose models (User, Event, Registration)**
- Asked for: three schemas with validation and a unique index on (event, user).
- Verified: unique email, password hidden by default, `seatLimit` minimum, the unique registration index.
- Outcome: the data layer used by every route.

**3. Authentication (signup, login, JWT, role middleware, error handler)**
- Code0 stopped halfway because of its rate limit. I found mismatches between imports and exports (`authenticate`, `authorize`) and a wrong path in `app.js`, fixed them, and tested signup, login, `/me`, wrong password, duplicate email, and that a role sent at signup is ignored.
- Outcome: working JWT auth with admin and student roles.

**4. Event CRUD with seat counting**
- Asked for: admin-only create, update and delete; list and details with `seatsLeft`; validation.
- Verified: students get 403, past dates, `seatLimit: 0` and invalid ids are rejected, seat counts are correct.
- Outcome: events API.

**5. Registration and check-in**
- Asked for: register with seat and duplicate checks, cancel, my tickets, attendee list, ticket check-in.
- Debugging: a request returned a 500. I added error logging, found that `role.js` had lost its `ApiError` import, restored it, and re-tested with student and admin tokens.
- Verified: duplicate (409), cancel frees a seat, a ticket checks in only once.
- Outcome: complete registration flow.

## Known limitations
- Check-in is done by typing the ticket code; there is no camera scanner.
- No payments or email notifications.
- Admin accounts are created by editing the database; a production version would use an invite flow.
- The Atlas access list is open to all IPs for development, and should be restricted in production.
- The app is not deployed; it runs locally.
- Some network setups block MongoDB SRV lookups; `server.js` forces public DNS as a workaround.

## Author
Vedika Bagad