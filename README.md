# Notes Sharing App

Public notes-sharing web app with a static frontend and a small Express + MongoDB backend. No authentication is required, so every device sees the same shared notes.

## Local Run

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env` and set your MongoDB Atlas connection string.
3. Keep `config.js` pointing to your backend URL. For local development it already uses `http://localhost:5000`.
4. Start the backend:
   `npm run dev`
5. Open:
   `http://localhost:5000`

If you want the frontend to call a different backend, update `config.js` or create a deploy-time replacement using `config.example.js`.

## API

- `GET /notes` returns all notes
- `POST /notes` creates a note
- `PUT /notes/:id` updates a note
- `DELETE /notes/:id` deletes a note
- `GET /health` returns a simple health response

## Deployment

### Backend

Deploy the whole project to Render or Railway as a Node service.

- Start command: `npm start`
- Environment variables:
  - `MONGODB_URI`
  - `PORT`
  - `CORS_ORIGIN`

For `CORS_ORIGIN`, use `*` for a public demo or set it to your frontend domain like `https://your-frontend-domain.vercel.app`.

### Frontend

Deploy the root static files to Netlify or Vercel Static Hosting.

Before deploying the frontend separately:

1. Copy `config.example.js` to `config.js`
2. Set `API_BASE_URL` to your deployed backend URL
3. Deploy `index.html`, `style.css`, `script.js`, and `config.js`

## Notes Schema

The backend stores these required fields:

```json
{
  "id": "string",
  "title": "string",
  "content": "string",
  "createdAt": "timestamp"
}
```

To preserve current UI behavior, the app also stores:

```json
{
  "subject": "string",
  "description": "string",
  "fileUrl": "string",
  "attachment": {
    "name": "string",
    "type": "string",
    "size": 123,
    "dataUrl": "string"
  }
}
```
