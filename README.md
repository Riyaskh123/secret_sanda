# Secret Santa draw

## Setup
1. Create a Firebase project and add a Web app.
2. Authentication > enable Email/Password.
3. Create a Firestore database, paste `firestore.rules` into Rules, and publish.
4. Add document `settings/game` with boolean field `drawOpen` = false.
5. Copy `.env.example` to `.env` and fill in the web app config.
6. `npm install && npm run dev`

## Running the event
Everyone registers and adds their name. Then set `drawOpen` to true. Registration closes and drawing starts.
Needs at least 2 members. Don't delete members once the draw has started.

## Deploy
`npm run build`, then host the `dist` folder (Firebase Hosting, Vercel or Netlify).
