# Loopin 

A full-stack social media app: posts, stories, follow/connect, and real-time chat.

**Stack:** React + Vite + Redux Toolkit + Tailwind CSS (client) · Node + Express + MongoDB (server) · Clerk (auth) · ImageKit (media) · Inngest (background jobs) · Nodemailer (email)

## Features

- Sign in / sign up with Clerk
- Feed with text and image posts, likes
- 24-hour stories (text, image, video), auto-deleted by an Inngest job
- Discover people, follow / unfollow
- Connection requests with email + 24-hour reminder
- One-to-one chat with image messages and real-time delivery (Server-Sent Events)
- Daily 9 AM (IST) email digest of unseen messages
- Edit profile with profile and cover photo

## Project structure

```
PingUp/
├── client/     React frontend
└── server/     Express backend
```

## Setup

### 1. Accounts and keys

| Service | What for | Where |
|---|---|---|
| MongoDB Atlas | database | https://www.mongodb.com/atlas |
| Clerk | authentication | https://dashboard.clerk.com |
| ImageKit | image/video storage | https://imagekit.io |
| Inngest | background jobs | https://app.inngest.com (or the local dev server) |
| SMTP (Brevo, Gmail, ...) | emails | any SMTP provider |

### 2. Server

```bash
cd server
cp .env.example .env     # then fill in the values
npm install
npm run dev              # http://localhost:4000
```

### 3. Client

```bash
cd client
cp .env.example .env     # VITE_CLERK_PUBLISHABLE_KEY and VITE_BASEURL
npm install
npm run dev              # http://localhost:5173
```

### 4. Connect Clerk to Inngest (creates users in MongoDB)

When someone signs up, Clerk must tell the server so a `User` document is created.
This is done with the Inngest integration:

1. In the Clerk dashboard, enable the **Inngest** integration (Webhooks / Integrations).
2. Subscribe to `user.created`, `user.updated` and `user.deleted`.
3. In Inngest, sync your app using the URL `<your-server-url>/api/inngest`.

For local development run the Inngest dev server in a third terminal:

```bash
npx inngest-cli@latest dev -u http://localhost:4000/api/inngest
```

Without this step, sign-up works in Clerk but the app shows a loading screen because no user exists in MongoDB.

## API overview

| Route | Method | Purpose |
|---|---|---|
| `/api/user/data` | GET | current user |
| `/api/user/update` | POST | update profile (multipart) |
| `/api/user/discover` | POST | search users |
| `/api/user/follow`, `/unfollow` | POST | follow / unfollow |
| `/api/user/connect`, `/accept` | POST | connection requests |
| `/api/user/connections` | GET | connections, followers, following, pending |
| `/api/user/profiles` | POST | a profile and its posts |
| `/api/post/add`, `/feed`, `/like` | POST / GET / POST | posts |
| `/api/story/create`, `/get` | POST / GET | stories |
| `/api/message/send`, `/get`, `/recent` | POST / POST / GET | chat |
| `/api/message/:userId` | GET | SSE stream for real-time messages |
| `/api/inngest` | ALL | Inngest endpoint |

## Notes

- The SSE connection list is kept in memory, so real-time chat works on a single server instance. Use Redis pub/sub if you scale out.
- The SSE endpoint identifies the user by the id in the URL, which is fine for a learning project. For production, add a signed token check.
- Update `FRONTEND_URL` in `server/.env` when you deploy, since it controls CORS and email links.
