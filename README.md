# Anonymous 1-to-1 Chat (Omegle-like)

This workspace contains a **Next.js** frontend and a **Node.js + Socket.IO** backend for a simple anonymous 1-to-1 chat app.

## Project Structure

- `/client` - Next.js frontend
- `/server` - Node.js Socket.IO server

---

## Development

### 1) Start the backend server

```bash
cd server
node server.js
```

The backend listens on **http://localhost:4000** by default.

### 2) Start the frontend

```bash
cd client
npm run dev
```

Then open **http://localhost:3000** in your browser.

---

## How it works

- The frontend connects to the backend via Socket.IO.
- The server keeps a queue of waiting users and pairs them into private rooms.
- Messages are sent only between the two matched users.
- There is no login and no persistence—sessions are fully ephemeral.
