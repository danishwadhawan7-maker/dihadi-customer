# Dihadi — Customer App

Part of the **Dihadi** daily-wage labor booking platform. Customers use this app to post jobs and get matched with verified workers in real time.

## Features

- Post a job by selecting a trade (Plumbing, Carpentry, Painting, Masonry)
- Enter work address, daily wage, and your contact details
- Share your GPS location so the worker can find you
- Live job tracking — get notified the instant a worker accepts
- View and call the assigned worker directly

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` by copying the example file:

   ```bash
   copy .env.local.example .env.local
   ```

   Then fill in your Firebase project values.

3. Set up Firestore security rules (Firebase Console → Firestore Database → Rules):

   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if true;
       }
     }
   }
   ```

4. Run the dev server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000)

## Firebase Collections Used

| Collection | Purpose |
|---|---|
| `jobs` | Job postings with `status: pending/accepted` |

## Deploy on Vercel

Import this repo at [vercel.com/new](https://vercel.com/new), then add the same environment variables from `.env.local` under **Project → Settings → Environment Variables**.
