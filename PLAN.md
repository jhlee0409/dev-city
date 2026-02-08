# Dev-Verse City - Implementation Plan

> A web application that visualizes GitHub developer jhlee0409's repositories as an isometric pixel art city.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Directory Structure](#project-directory-structure)
3. [Data Flow](#data-flow)
4. [Firestore Schema](#firestore-schema)
5. [Phase 0: Project Setup](#phase-0-project-setup)
6. [Phase 1: Data Pipeline](#phase-1-data-pipeline)
7. [Phase 2: City Generation Engine](#phase-2-city-generation-engine)
8. [Phase 3: Asset Generation](#phase-3-asset-generation)
9. [Phase 4: Frontend Rendering](#phase-4-frontend-rendering)
10. [Phase 5: Real-time Updates](#phase-5-real-time-updates)
11. [Phase 6: Polish & Deploy](#phase-6-polish-and-deploy)
12. [Critical Decision Log](#critical-decision-log)
13. [Risk Register](#risk-register)

---

## Architecture Overview

```
+------------------+     +------------------+     +------------------+
|   GitHub API     |     |   PixelLab MCP   |     |   Claude AI      |
|  (GraphQL/REST)  |     |  (Tile Gen API)  |     |  (Narrative Gen) |
+--------+---------+     +--------+---------+     +--------+---------+
         |                         |                        |
         v                         v                        v
+--------+---------+     +--------+---------+     +--------+---------+
| Cloud Functions  |     | Asset Pipeline   |     | Lore Generator   |
| (Data Sync)      |     | (Gen/Store/Cache)|     | (City Narrative)  |
+--------+---------+     +--------+---------+     +--------+---------+
         |                         |                        |
         +------------+------------+------------------------+
                      |
                      v
         +------------+------------+
         |       Firestore         |
         | (Users, Repos, City,    |
         |  Assets, Narratives)    |
         +------------+------------+
                      |
                      v
         +------------+------------+
         |   Next.js Frontend      |
         | +--------------------+  |
         | | PixiJS Renderer    |  |
         | | (Isometric City)   |  |
         | +--------------------+  |
         | | React UI Overlay   |  |
         | | (Panels, Info)     |  |
         | +--------------------+  |
         +-------------------------+
```

**Tech Stack:**
- **Frontend:** Next.js 14 (App Router) + TypeScript + PixiJS 8 + Tailwind CSS
- **Backend:** Firebase (Firestore, Auth, Storage, Cloud Functions, Hosting)
- **APIs:** GitHub GraphQL/REST, PixelLab MCP, Claude AI
- **Build:** pnpm, ESLint, Prettier

---

## Project Directory Structure

```
dev-city/
├── .env.local                     # Local environment variables
├── .env.example                   # Template for env vars
├── .firebaserc                    # Firebase project alias
├── firebase.json                  # Firebase config (hosting, functions, firestore)
├── firestore.rules                # Firestore security rules
├── firestore.indexes.json         # Firestore composite indexes
├── storage.rules                  # Firebase Storage security rules
├── next.config.ts                 # Next.js configuration
├── tailwind.config.ts             # Tailwind configuration
├── tsconfig.json                  # TypeScript config
├── package.json
├── pnpm-lock.yaml
│
├── public/
│   ├── favicon.ico
│   └── fallback-tiles/            # Static fallback tiles if PixelLab fails
│       ├── grass_32.png
│       ├── road_32.png
│       └── water_32.png
│
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── layout.tsx             # Root layout with providers
│   │   ├── page.tsx               # Landing page / city viewer
│   │   ├── globals.css            # Global styles + Tailwind
│   │   ├── login/
│   │   │   └── page.tsx           # GitHub OAuth login page
│   │   ├── city/
│   │   │   └── [username]/
│   │   │       └── page.tsx       # City view for a specific user
│   │   └── api/
│   │       ├── github/
│   │       │   ├── sync/
│   │       │   │   └── route.ts   # Manual sync trigger endpoint
│   │       │   └── webhook/
│   │       │       └── route.ts   # GitHub webhook receiver
│   │       └── generate/
│   │           ├── assets/
│   │           │   └── route.ts   # Asset generation trigger
│   │           └── narrative/
│   │               └── route.ts   # Narrative generation trigger
│   │
│   ├── lib/                       # Core libraries
│   │   ├── firebase/
│   │   │   ├── config.ts          # Firebase app initialization
│   │   │   ├── admin.ts           # Firebase Admin SDK (server-side)
│   │   │   ├── auth.ts            # Auth helpers (signIn, signOut, onAuthStateChanged)
│   │   │   ├── firestore.ts       # Firestore helpers (CRUD operations)
│   │   │   └── storage.ts         # Storage helpers (upload, getURL)
│   │   │
│   │   ├── github/
│   │   │   ├── client.ts          # GitHub API client (Octokit wrapper)
│   │   │   ├── graphql-queries.ts # GraphQL query definitions
│   │   │   ├── data-collector.ts  # Orchestrates all GitHub data fetching
│   │   │   ├── normalizer.ts      # Raw GitHub data → normalized RepoData
│   │   │   └── types.ts           # GitHub API response types
│   │   │
│   │   ├── city/
│   │   │   ├── types.ts           # City data types (District, Tile, Building, etc.)
│   │   │   ├── metrics-mapper.ts  # GitHub metrics → city attributes
│   │   │   ├── district-generator.ts  # Generate 5x5 district layout per repo
│   │   │   ├── meta-grid.ts       # Arrange districts into city grid
│   │   │   ├── road-connector.ts  # Connect districts with roads
│   │   │   └── narrative.ts       # AI narrative/lore generation
│   │   │
│   │   ├── assets/
│   │   │   ├── pixellab-client.ts # PixelLab API wrapper
│   │   │   ├── asset-generator.ts # Orchestrates asset generation
│   │   │   ├── asset-cache.ts     # Cache layer (check before generating)
│   │   │   ├── tile-prompts.ts    # Prompt templates for each tile type
│   │   │   └── types.ts           # Asset types and naming conventions
│   │   │
│   │   └── utils/
│   │       ├── constants.ts       # App-wide constants
│   │       └── helpers.ts         # Utility functions
│   │
│   ├── components/                # React components
│   │   ├── providers/
│   │   │   ├── AuthProvider.tsx    # Firebase Auth context
│   │   │   └── CityProvider.tsx   # City data context
│   │   │
│   │   ├── city/
│   │   │   ├── CityCanvas.tsx     # Main PixiJS canvas wrapper
│   │   │   ├── IsometricRenderer.ts   # PixiJS isometric rendering engine
│   │   │   ├── ViewportManager.ts     # Pan, zoom, click handling
│   │   │   ├── DistrictRenderer.ts    # Renders a single 5x5 district
│   │   │   ├── TileSprite.ts          # Individual tile sprite
│   │   │   ├── BuildingSprite.ts      # Building sprite with animations
│   │   │   └── DecorSprite.ts         # Decoration sprite
│   │   │
│   │   ├── ui/
│   │   │   ├── Header.tsx         # Top navigation bar
│   │   │   ├── CityOverview.tsx   # City stats panel (total repos, commits, etc.)
│   │   │   ├── DistrictPanel.tsx  # Side panel showing district/repo info
│   │   │   ├── RepoCard.tsx       # Repo details card (on click)
│   │   │   ├── NarrativePanel.tsx # City lore/narrative display
│   │   │   ├── ActivityFeed.tsx   # Recent activity stream
│   │   │   ├── LoadingScreen.tsx  # Loading state with progress
│   │   │   ├── MiniMap.tsx        # Mini-map for navigation
│   │   │   └── ShareButton.tsx    # Share/embed functionality
│   │   │
│   │   └── auth/
│   │       ├── LoginButton.tsx    # GitHub OAuth login button
│   │       └── UserAvatar.tsx     # User avatar display
│   │
│   ├── hooks/
│   │   ├── useAuth.ts             # Auth state hook
│   │   ├── useCity.ts             # City data hook
│   │   ├── useFirestore.ts        # Generic Firestore subscription hook
│   │   └── useViewport.ts         # Viewport state hook
│   │
│   └── types/
│       └── index.ts               # Shared TypeScript types
│
└── functions/                     # Firebase Cloud Functions
    ├── package.json
    ├── tsconfig.json
    ├── src/
    │   ├── index.ts               # Function exports
    │   ├── github-sync.ts         # Scheduled GitHub data sync
    │   ├── webhook-handler.ts     # GitHub webhook processor
    │   ├── asset-generator.ts     # Background asset generation
    │   └── narrative-generator.ts # Background narrative generation
    └── lib/
        ├── github.ts              # GitHub API utilities (server-side)
        ├── firestore.ts           # Firestore utilities
        └── pixellab.ts            # PixelLab API utilities
```

---

## Data Flow

### Initial City Generation Flow

```
1. User logs in via GitHub OAuth
                |
                v
2. Cloud Function triggers GitHub data sync
                |
                v
3. GitHub GraphQL API: Fetch all repos (name, description, language, stars, forks, etc.)
   GitHub REST API: Fetch per-repo stats (commit activity, contributors, languages breakdown)
                |
                v
4. Normalizer transforms raw data into RepoData objects
                |
                v
5. Store normalized RepoData in Firestore: users/{uid}/repositories/{repoId}
                |
                v
6. City Generation Engine runs:
   a. metrics-mapper: RepoData → CityAttributes (building type, height, style, decor)
   b. district-generator: CityAttributes → 5x5 District grid (tile placement)
   c. meta-grid: All Districts → MetaGrid (city layout, district positions)
   d. road-connector: MetaGrid → Connected city with road network
                |
                v
7. Store city layout in Firestore: users/{uid}/city/layout
                |
                v
8. Asset Generation Pipeline:
   a. Identify unique tile types needed
   b. Check asset cache (Firebase Storage)
   c. Generate missing tiles via PixelLab MCP
   d. Upload to Firebase Storage, store URLs in Firestore
                |
                v
9. Narrative Generator: City data → AI-generated lore
   Store in Firestore: users/{uid}/city/narrative
                |
                v
10. Frontend loads city data + asset URLs + narrative
    PixiJS renders isometric city
```

### Incremental Update Flow (Webhook)

```
1. GitHub webhook fires (push, create, star, fork, issues, etc.)
                |
                v
2. Next.js API route receives webhook, validates signature
                |
                v
3. Identify affected repository, fetch updated data
                |
                v
4. Update Firestore: users/{uid}/repositories/{repoId}
                |
                v
5. Re-run city generation for affected district only
                |
                v
6. Generate any new assets needed
                |
                v
7. Firestore real-time listener triggers frontend update
                |
                v
8. PixiJS animates the change (building grows, new decor appears, etc.)
```

---

## Firestore Schema

```
firestore-root/
│
├── users/{uid}/
│   ├── displayName: string
│   ├── githubUsername: string        # "jhlee0409"
│   │                                  # NOTE: GitHub tokens are NOT stored in Firestore.
│   │                                  # They are stored securely via Firebase Auth's credential system
│   │                                  # (GithubAuthProvider.credentialFromResult) and accessed server-side
│   │                                  # only through Cloud Functions.
│   ├── avatarUrl: string
│   ├── lastSyncAt: timestamp
│   ├── cityGeneratedAt: timestamp
│   │
│   ├── repositories/{repoId}/       # One doc per GitHub repo
│   │   ├── name: string              # "dev-city"
│   │   ├── fullName: string          # "jhlee0409/dev-city"
│   │   ├── description: string
│   │   ├── primaryLanguage: string   # "TypeScript"
│   │   ├── languages: map            # { "TypeScript": 80, "CSS": 15, "HTML": 5 }
│   │   ├── stars: number
│   │   ├── forks: number
│   │   ├── watchers: number
│   │   ├── openIssues: number
│   │   ├── totalCommits: number
│   │   ├── linesOfCode: number
│   │   ├── contributors: number
│   │   ├── createdAt: timestamp
│   │   ├── updatedAt: timestamp
│   │   ├── lastPushAt: timestamp
│   │   ├── isArchived: boolean
│   │   ├── isFork: boolean
│   │   ├── topics: string[]
│   │   ├── commitActivity: number[]  # Last 52 weeks of commit counts
│   │   ├── fetchedAt: timestamp      # When this data was last fetched
│   │   │
│   │   ├── cityAttributes/           # Subcollection
│   │   │   └── current/
│   │   │       ├── buildingType: string      # "skyscraper" | "house" | "factory" | etc.
│   │   │       ├── buildingHeight: number    # 1-5
│   │   │       ├── buildingStyle: string     # Based on primary language
│   │   │       ├── auxiliaryType: string     # "park" | "shop" | "library" | etc.
│   │   │       ├── decorItems: string[]      # ["tree", "fountain", "bench"]
│   │   │       ├── activityLevel: string     # "bustling" | "active" | "quiet" | "dormant"
│   │   │       ├── theme: string             # "tech" | "nature" | "industrial" | etc.
│   │   │       └── specialFeatures: string[] # ["neon_signs", "rooftop_garden"]
│   │   │
│   │   └── (district data moved to users/{uid}/districts/{repoId} — see below)
│   │
│   ├── districts/{repoId}/           # Flat subcollection for district layouts
│   │   │                              # Districts are stored as a flat subcollection for efficient
│   │   │                              # collection group queries and reduced read depth.
│   │   ├── grid: array               # 5x5 array of tile definitions
│   │   │   # Each tile: { type, x, y, zIndex, assetKey, rotation }
│   │   ├── buildings: array           # Building placements
│   │   │   # Each: { type, x, y, width, height, assetKey, metadata }
│   │   ├── decor: array               # Decoration placements
│   │   │   # Each: { type, x, y, assetKey }
│   │   └── generatedAt: timestamp
│   │
│   ├── city/
│   │   ├── layout/                   # Single document
│   │   │   ├── metaGrid: array       # 2D array of district positions
│   │   │   │   # Each: { repoId, gridX, gridY, districtSize: 5 }
│   │   │   ├── totalWidth: number    # Total city width in tiles
│   │   │   ├── totalHeight: number   # Total city height in tiles
│   │   │   ├── roads: array          # Inter-district road segments
│   │   │   │   # Each: { from: {x,y}, to: {x,y}, type: "main"|"side" }
│   │   │   └── generatedAt: timestamp
│   │   │
│   │   ├── assetManifest/             # Single document
│   │   │   └── current/
│   │   │       ├── assets: map       # { assetKey: url, ... } — all asset URLs in one document
│   │   │       │                      # Instead of reading 100+ individual asset documents,
│   │   │       │                      # the frontend loads a single manifest document containing all asset URLs.
│   │   │       └── updatedAt: timestamp
│   │   │
│   │   └── narrative/                # Single document
│   │       ├── cityName: string      # AI-generated city name
│   │       ├── overview: string      # City-level narrative
│   │       ├── districtLore: map     # { repoId: "narrative string" }
│   │       ├── generatedAt: timestamp
│   │       └── version: number
│   │
│   └── assets/                       # Asset registry
│       └── {assetKey}/
│           ├── url: string           # Firebase Storage download URL
│           ├── type: string          # "tile" | "building" | "decor"
│           ├── category: string      # "road" | "grass" | "water" | "building_ts" etc.
│           ├── size: number          # 32
│           ├── pixellabPrompt: string # The prompt used to generate
│           ├── generatedAt: timestamp
│           └── version: number
│
└── meta/
    ├── stats/
    │   └── global/
    │       ├── totalCities: number
    │       └── totalAssets: number
    └── commonAssets/                  # Shared assets across all cities
        └── {assetKey}/
            ├── url: string
            ├── type: string
            └── generatedAt: timestamp
```

---

## Phase 0: Project Setup

### Task 0.1: Initialize Next.js Project
**Complexity:** S | **Dependencies:** None

**Steps:**
1. Run in `/Users/jack/client/dev-city/`:
   ```bash
   pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm
   ```
2. Install core dependencies:
   ```bash
   pnpm add firebase pixi.js @octokit/graphql @octokit/rest
   # Note: @pixi/react v8 requires React 19 which is incompatible with Next.js 14. We use imperative PixiJS instead.
   pnpm add -D @types/node
   ```
3. Install utility dependencies:
   ```bash
   pnpm add zustand clsx tailwind-merge lucide-react
   ```
4. Create base Zustand store for city/viewport state:
   ```typescript
   // src/store/useCityStore.ts
   import { create } from 'zustand';
   import { CityLayout, District } from '@/lib/city/types';

   interface CityState {
     cityLayout: CityLayout | null;
     districts: District[];
     assetUrls: Map<string, string>;
     selectedRepoId: string | null;
     viewportZoom: number;
     loading: boolean;
     loadingMessage: string;
     setCityLayout: (layout: CityLayout) => void;
     setDistricts: (districts: District[]) => void;
     setAssetUrls: (urls: Map<string, string>) => void;
     selectRepo: (repoId: string | null) => void;
     setViewportZoom: (zoom: number) => void;
     setLoading: (loading: boolean, message?: string) => void;
   }

   export const useCityStore = create<CityState>((set) => ({
     cityLayout: null,
     districts: [],
     assetUrls: new Map(),
     selectedRepoId: null,
     viewportZoom: 1,
     loading: true,
     loadingMessage: 'Loading city data...',
     setCityLayout: (layout) => set({ cityLayout: layout }),
     setDistricts: (districts) => set({ districts }),
     setAssetUrls: (urls) => set({ assetUrls: urls }),
     selectRepo: (repoId) => set({ selectedRepoId: repoId }),
     setViewportZoom: (zoom) => set({ viewportZoom: zoom }),
     setLoading: (loading, message) =>
       set({ loading, ...(message ? { loadingMessage: message } : {}) }),
   }));
   ```
5. Verify project builds: `pnpm build`

**Files created:**
- `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`

**Acceptance criteria:**
- `pnpm dev` starts dev server on localhost:3000
- `pnpm build` completes without errors
- TypeScript strict mode enabled in tsconfig.json

---

### Task 0.2: Setup Firebase Project
**Complexity:** M | **Dependencies:** Task 0.1

**Steps:**
1. Use Firebase MCP to create project:
   - Call `firebase_create_project` with name "dev-verse-city"
   - Call `firebase_create_app` with platform "WEB" and app name "dev-verse-city-web"
   - Call `firebase_get_sdk_config` to get client config
2. Enable required Firebase services via Firebase Console or CLI:
   - Firestore (production mode)
   - Authentication (GitHub provider)
   - Storage
   - Hosting
3. Initialize Firebase in the project:
   ```bash
   npx firebase init firestore hosting storage functions
   ```
   - Firestore rules file: `firestore.rules`
   - Hosting: Select "Next.js" when prompted (Firebase framework-aware hosting)
   - Functions language: TypeScript
4. Create environment file `.env.local`:
   ```
   # Firebase Client
   NEXT_PUBLIC_FIREBASE_API_KEY=xxx
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=dev-verse-city
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
   NEXT_PUBLIC_FIREBASE_APP_ID=xxx

   # Firebase Admin (server-side)
   FIREBASE_ADMIN_PROJECT_ID=dev-verse-city
   FIREBASE_ADMIN_CLIENT_EMAIL=xxx
   FIREBASE_ADMIN_PRIVATE_KEY=xxx

   # GitHub
   GITHUB_CLIENT_ID=xxx
   GITHUB_CLIENT_SECRET=xxx
   GITHUB_PERSONAL_ACCESS_TOKEN=xxx

   # PixelLab
   PIXELLAB_API_KEY=xxx

   # Claude AI (for narrative)
   ANTHROPIC_API_KEY=xxx
   ```
5. Create `.env.example` with placeholder values (no secrets).
6. Add `.env.local` to `.gitignore` if not already there.

**Files created:**
- `.env.local`, `.env.example`
- `.firebaserc`, `firebase.json`
- `firestore.rules`, `firestore.indexes.json`, `storage.rules`
- `functions/package.json`, `functions/tsconfig.json`, `functions/src/index.ts`

**Files modified:**
- `src/lib/firebase/config.ts` (new file with Firebase initialization)
- `src/lib/firebase/admin.ts` (new file with Admin SDK init)

**Acceptance criteria:**
- Firebase project exists and is accessible
- `firebase deploy --only firestore:rules` succeeds
- Firebase client SDK initializes without errors in browser console

---

### Task 0.3: Create Firebase Client Configuration
**Complexity:** S | **Dependencies:** Task 0.2

**File: `src/lib/firebase/config.ts`**
```typescript
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
```

**File: `src/lib/firebase/admin.ts`**
```typescript
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

if (getApps().length === 0) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

export const adminDb = getFirestore();
export const adminStorage = getStorage();
```

**Acceptance criteria:**
- Importing `config.ts` in a client component does not error
- Importing `admin.ts` in a server component / API route does not error

---

### Task 0.4: Setup GitHub OAuth in Firebase Auth
**Complexity:** M | **Dependencies:** Task 0.2

**Steps:**
1. Go to GitHub Developer Settings > OAuth Apps > New OAuth App:
   - Application name: "Dev-Verse City"
   - Homepage URL: `https://dev-verse-city.web.app`
   - Authorization callback URL: `https://dev-verse-city.firebaseapp.com/__/auth/handler`
2. Copy Client ID and Client Secret to `.env.local`
3. In Firebase Console > Authentication > Sign-in method:
   - Enable GitHub provider
   - Paste Client ID and Client Secret
4. Create auth helper file.

**File: `src/lib/firebase/auth.ts`**
```typescript
import { signInWithPopup, GithubAuthProvider, signOut as firebaseSignOut, onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './config';

const githubProvider = new GithubAuthProvider();
githubProvider.addScope('public_repo'); // 'public_repo' is read-only for public repos. 'repo' would grant write access which is unnecessary.
githubProvider.addScope('read:user');

export async function signInWithGitHub() {
  const result = await signInWithPopup(auth, githubProvider);
  const credential = GithubAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;

  // GitHub token is kept in memory only (via AuthProvider state).
  // It is NOT stored in Firestore. Server-side access uses
  // Firebase Auth's credential system via Cloud Functions.

  return { user: result.user, token };
}

export async function signOut() {
  return firebaseSignOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
```

**File: `src/components/providers/AuthProvider.tsx`**
```typescript
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { onAuthChange } from '@/lib/firebase/auth';
import { db } from '@/lib/firebase/config';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  githubToken: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  githubToken: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [githubToken, setGithubToken] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, githubToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

**Acceptance criteria:**
- Clicking "Login with GitHub" opens GitHub OAuth popup
- Successful login stores user in Firebase Auth
- GitHub access token is retrievable after login

---

### Task 0.5: Configure PixelLab MCP
**Complexity:** S | **Dependencies:** None (parallel with 0.1-0.4)

**Steps:**
1. PixelLab MCP server is pre-configured and connected.
2. Available MCP tools:
   - `create_isometric_tile` — Ground tiles (road, grass, water, plaza, etc.)
   - `create_map_object` — Buildings and decorations (transparent background, up to 400x400px)
   - `create_character` — NPC characters with directional views and animations
   - `get_isometric_tile` / `get_map_object` / `get_character` — Check generation status
3. No REST API wrapper needed — MCP tools are called directly.
4. PixelLab API key is managed by the MCP server configuration.

**Asset Generation Strategy:**

| Asset Type | MCP Tool | Size | Key Params |
|-----------|----------|------|------------|
| Ground tiles (grass, road, water) | `create_isometric_tile` | 32px | `tile_shape: "block"` |
| Main buildings | `create_map_object` | 64-128px | `view: "low top-down"`, transparent bg |
| Auxiliary buildings | `create_map_object` | 48-96px | `view: "low top-down"`, transparent bg |
| Decorations (trees, fountains) | `create_map_object` | 32-64px | `view: "low top-down"`, transparent bg |
| NPC characters | `create_character` | 32-48px | `n_directions: 8`, `view: "low top-down"` |

**Style Matching Workflow:**
1. Generate base ground tiles first (establishes visual style)
2. Use `create_map_object` with `background_image` param to match subsequent assets to the established style
3. This ensures visual consistency across all city assets

**Processing Times:**
- Isometric tiles: ~10-20 seconds
- Map objects (buildings/decor): ~15-30 seconds
- Characters: 2-5 minutes
- Character animations: 2-4 minutes per animation

**File: `src/lib/assets/pixellab-client.ts`**
```typescript
// Thin wrapper around PixelLab MCP tools for type safety and error handling
// In development, MCP tools are called directly via Claude
// In production, this client calls the PixelLab REST API as fallback

const PIXELLAB_API_URL = 'https://api.pixellab.ai/v1';

export interface TileGenerationParams {
  description: string;
  size?: number;           // 16-64, default 32
  tileShape?: 'thick tile' | 'thin tile' | 'block';  // default 'block'
  detail?: 'low detail' | 'medium detail' | 'highly detailed';
  outline?: 'single color outline' | 'selective outline' | 'lineless';
  shading?: 'flat shading' | 'basic shading' | 'medium shading' | 'detailed shading';
  textGuidanceScale?: number;  // 1-20, default 8
  seed?: number;
}

export interface MapObjectParams {
  description: string;
  width?: number;          // 32-400
  height?: number;         // 32-400
  view?: 'low top-down' | 'high top-down' | 'side';
  detail?: 'low detail' | 'medium detail' | 'high detail';
  outline?: 'single color outline' | 'selective outline' | 'lineless';
  shading?: 'flat shading' | 'basic shading' | 'medium shading' | 'detailed shading';
  backgroundImage?: string;  // base64 or path for style matching
  inpainting?: string;       // JSON config for mask
}

export interface CharacterParams {
  description: string;
  name?: string;
  size?: number;           // 16-128, default 48
  nDirections?: 4 | 8;    // default 8
  view?: 'low top-down' | 'high top-down' | 'side';
  proportions?: string;    // JSON preset or custom
  detail?: string;
  outline?: string;
  shading?: string;
}

export class PixelLabClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  // Production fallback: REST API for isometric tiles
  async createIsometricTile(params: TileGenerationParams): Promise<{ tileId: string }> {
    const response = await fetch(`${PIXELLAB_API_URL}/create-isometric-tile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        description: params.description,
        size: params.size ?? 32,
        tile_shape: params.tileShape ?? 'block',
        detail: params.detail ?? 'medium detail',
        outline: params.outline ?? 'lineless',
        shading: params.shading ?? 'basic shading',
        text_guidance_scale: params.textGuidanceScale ?? 8,
        seed: params.seed,
      }),
    });

    if (!response.ok) {
      throw new Error(`PixelLab API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Production fallback: REST API for map objects (buildings, decorations)
  async createMapObject(params: MapObjectParams): Promise<{ objectId: string }> {
    const response = await fetch(`${PIXELLAB_API_URL}/create-map-object`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        description: params.description,
        width: params.width ?? 64,
        height: params.height ?? 64,
        view: params.view ?? 'low top-down',
        detail: params.detail ?? 'medium detail',
        outline: params.outline ?? 'single color outline',
        shading: params.shading ?? 'medium shading',
        background_image: params.backgroundImage,
        inpainting: params.inpainting,
      }),
    });

    if (!response.ok) {
      throw new Error(`PixelLab API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Poll for completion
  async waitForTile(tileId: string, maxWaitMs = 60000): Promise<Buffer> {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const response = await fetch(`${PIXELLAB_API_URL}/isometric-tiles/${tileId}`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
      });
      const data = await response.json();
      if (data.status === 'completed') {
        return Buffer.from(data.image, 'base64');
      }
      if (data.status === 'failed') {
        throw new Error(`Tile generation failed: ${data.error}`);
      }
      await new Promise(r => setTimeout(r, 3000));
    }
    throw new Error('Tile generation timed out');
  }

  async waitForMapObject(objectId: string, maxWaitMs = 60000): Promise<Buffer> {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const response = await fetch(`${PIXELLAB_API_URL}/map-objects/${objectId}`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
      });
      const data = await response.json();
      if (data.status === 'completed') {
        return Buffer.from(data.image, 'base64');
      }
      if (data.status === 'failed') {
        throw new Error(`Object generation failed: ${data.error}`);
      }
      await new Promise(r => setTimeout(r, 3000));
    }
    throw new Error('Object generation timed out');
  }
}
```

**Acceptance criteria:**
- MCP tools `create_isometric_tile` and `create_map_object` are callable
- REST fallback client compiles without errors
- Test: Generate a grass tile via MCP → returns valid tile_id

---

### Task 0.6: Setup Base Firestore Security Rules
**Complexity:** S | **Dependencies:** Task 0.2

**File: `firestore.rules`**
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    // SECURITY: GitHub OAuth tokens are NEVER stored in Firestore.
    // They are managed by Firebase Auth's credential system and only
    // accessed server-side via Cloud Functions. Never expose tokens client-side.
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;

      // Repositories subcollection
      match /repositories/{repoId} {
        allow read: if request.auth != null && request.auth.uid == userId;
        allow write: if false; // Only Cloud Functions write here
      }

      // City data
      match /city/{document=**} {
        allow read: if true; // Cities are public
        allow write: if false; // Only Cloud Functions write here
      }

      // Assets
      match /assets/{assetId} {
        allow read: if true; // Assets are public
        allow write: if false; // Only Cloud Functions write here
      }
    }

    // Common assets are readable by all
    match /meta/{document=**} {
      allow read: if true;
      allow write: if false;
    }
  }
}
```

**File: `storage.rules`**
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Asset tiles are publicly readable
    match /assets/{allPaths=**} {
      allow read: if true;
      allow write: if false; // Only admin/Cloud Functions
    }

    // User-specific assets
    match /users/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

**Acceptance criteria:**
- `firebase deploy --only firestore:rules,storage` succeeds
- Authenticated user can read their own data
- City data is publicly readable (for sharing)

---

### Task 0.7: Environment Variable Validation
**Complexity:** S | **Dependencies:** Task 0.2

**File: `src/lib/utils/env-validation.ts`**

Create a validation script that checks all required environment variables on startup. This prevents cryptic runtime errors when env vars are missing.

```typescript
const requiredEnvVars = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
  'FIREBASE_ADMIN_PROJECT_ID',
  'FIREBASE_ADMIN_CLIENT_EMAIL',
  'FIREBASE_ADMIN_PRIVATE_KEY',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'PIXELLAB_API_KEY',
  'ANTHROPIC_API_KEY',
] as const;

export function validateEnv(): void {
  const missing = requiredEnvVars.filter(
    (key) => !process.env[key]
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.map(k => `  - ${k}`).join('\n')}\n\nSee .env.example for reference.`
    );
  }
}
```

Import and call `validateEnv()` in `src/lib/firebase/config.ts` and `src/lib/firebase/admin.ts` before initialization.

**Acceptance criteria:**
- App fails fast with a clear error message if any required env var is missing
- Error message lists all missing vars, not just the first one
- `.env.example` contains all required keys

---

## Phase 1: Data Pipeline

### Task 1.1: GitHub API Client
**Complexity:** M | **Dependencies:** Phase 0

**File: `src/lib/github/client.ts`**

Create an Octokit-based client that supports both GraphQL and REST APIs.

**Implementation details:**
- Use `@octokit/graphql` for bulk repo fetching (single query gets all repos)
- Use `@octokit/rest` for per-repo statistics (commit activity, languages, contributors)
- Handle rate limiting with exponential backoff
- Accept either OAuth token (from user login) or PAT (for server-side)

**Key methods:**
```typescript
export class GitHubClient {
  // Fetch all repos for a user via GraphQL (paginated, 100 per page)
  async fetchAllRepos(username: string): Promise<RawRepoData[]>

  // Fetch detailed stats for a single repo via REST
  async fetchRepoStats(owner: string, repo: string): Promise<RepoStats>

  // Fetch contribution data via GraphQL
  async fetchContributions(username: string): Promise<ContributionData>

  // Fetch languages breakdown for a repo
  async fetchLanguages(owner: string, repo: string): Promise<Record<string, number>>

  // Fetch commit activity (last 52 weeks)
  async fetchCommitActivity(owner: string, repo: string): Promise<number[]>
}
```

**Acceptance criteria:**
- `fetchAllRepos("jhlee0409")` returns array of all public repos
- Rate limiting is handled gracefully (retry after header)
- Errors are caught and logged, not thrown to caller

---

### Task 1.2: GraphQL Query Definitions
**Complexity:** S | **Dependencies:** Task 1.1

**File: `src/lib/github/graphql-queries.ts`**

```typescript
export const FETCH_USER_REPOS = `
  query($username: String!, $cursor: String) {
    user(login: $username) {
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          nameWithOwner
          description
          url
          primaryLanguage { name color }
          languages(first: 10) {
            edges { size node { name color } }
            totalSize
          }
          stargazerCount
          forkCount
          watchers { totalCount }
          issues(states: OPEN) { totalCount }
          defaultBranchRef {
            target {
              ... on Commit {
                history { totalCount }
              }
            }
          }
          createdAt
          updatedAt
          pushedAt
          isArchived
          isFork
          repositoryTopics(first: 10) {
            nodes { topic { name } }
          }
        }
      }
    }
  }
`;

export const FETCH_CONTRIBUTIONS = `
  query($username: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $username) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
    }
  }
`;
```

**Acceptance criteria:**
- Queries execute without GraphQL validation errors
- Pagination works correctly for users with 100+ repos

---

### Task 1.3: Data Normalizer
**Complexity:** M | **Dependencies:** Task 1.1, 1.2

**File: `src/lib/github/normalizer.ts`**

Transform raw GitHub API responses into a clean, normalized format for city generation.

**Input:** Raw GitHub GraphQL + REST responses
**Output:** `NormalizedRepoData` objects

```typescript
export interface NormalizedRepoData {
  id: string;                    // Firestore document ID (repo name slug)
  name: string;
  fullName: string;
  description: string;
  primaryLanguage: string;
  languages: Record<string, number>;  // language -> percentage
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  totalCommits: number;
  linesOfCode: number;           // Estimated from language bytes
  contributors: number;
  createdAt: Date;
  updatedAt: Date;
  lastPushAt: Date;
  isArchived: boolean;
  isFork: boolean;
  topics: string[];
  commitActivity: number[];      // 52 weeks
  activityScore: number;         // Computed: 0-100 based on recency + frequency
  sizeCategory: 'tiny' | 'small' | 'medium' | 'large' | 'massive';
  maturityLevel: 'new' | 'growing' | 'mature' | 'legacy';
}
```

**Key computations:**
- `activityScore`: Weighted combination of last push recency (40%), commit frequency last 4 weeks (30%), issue activity (15%), star growth (15%)
- `sizeCategory`: Based on LOC thresholds: tiny (<500), small (<5K), medium (<50K), large (<500K), massive (500K+)
- `maturityLevel`: Based on age + commit patterns: new (<3 months), growing (active + < 1 year), mature (stable + > 1 year), legacy (inactive > 6 months)
- `linesOfCode`: Estimated from total language bytes / average bytes-per-line (approx 40 bytes/line)

**Acceptance criteria:**
- All fields are populated for every repo
- `activityScore` ranges from 0-100
- `sizeCategory` and `maturityLevel` are always one of the defined values
- No null/undefined values in output (use sensible defaults)

---

### Task 1.4: Data Collector Orchestrator
**Complexity:** L | **Dependencies:** Task 1.1, 1.2, 1.3

**File: `src/lib/github/data-collector.ts`**

Orchestrates the full data collection pipeline: fetch all repos via GraphQL, then enrich each with REST API stats, then normalize.

**Implementation details:**
- Fetch all repos via GraphQL (1-2 paginated queries)
- For each repo, fetch additional stats via REST (parallel, max 5 concurrent)
- Apply rate limiting: track remaining requests, pause if approaching limit
- Normalize all data
- Return array of `NormalizedRepoData`

```typescript
export class DataCollector {
  constructor(private client: GitHubClient) {}

  async collectAll(username: string): Promise<NormalizedRepoData[]> {
    // 1. Fetch all repos via GraphQL
    const rawRepos = await this.client.fetchAllRepos(username);

    // 2. Enrich each repo with REST stats (parallel, batched)
    const enrichedRepos = await this.enrichRepos(rawRepos);

    // 3. Normalize
    return enrichedRepos.map(repo => normalize(repo));
  }

  private async enrichRepos(repos: RawRepoData[]): Promise<EnrichedRepoData[]> {
    // Process in batches of 5 to respect rate limits
    const batches = chunk(repos, 5);
    const results: EnrichedRepoData[] = [];

    for (const batch of batches) {
      const enriched = await Promise.all(
        batch.map(repo => this.enrichSingleRepo(repo))
      );
      results.push(...enriched);
    }

    return results;
  }
}
```

**Acceptance criteria:**
- Collects complete data for all repos of `jhlee0409`
- Does not exceed GitHub rate limits
- Handles API errors gracefully (skip repo on error, continue with others)
- Returns data within 30 seconds for < 100 repos

---

### Task 1.5: Firestore Data Storage
**Complexity:** M | **Dependencies:** Task 1.4, Task 0.3

**File: `src/lib/firebase/firestore.ts`**

CRUD operations for storing and retrieving city data from Firestore.

**Key functions:**
```typescript
// Store normalized repo data for a user
export async function storeRepoData(uid: string, repos: NormalizedRepoData[]): Promise<void>

// Get all repo data for a user
export async function getRepoData(uid: string): Promise<NormalizedRepoData[]>

// Store city layout
export async function storeCityLayout(uid: string, layout: CityLayout): Promise<void>

// Get city layout
export async function getCityLayout(uid: string): Promise<CityLayout | null>

// Store asset metadata
export async function storeAssetMeta(uid: string, assetKey: string, meta: AssetMeta): Promise<void>

// Store narrative
export async function storeNarrative(uid: string, narrative: CityNarrative): Promise<void>

// Real-time subscription to city layout changes
export function subscribeToCityLayout(uid: string, callback: (layout: CityLayout) => void): Unsubscribe
```

**Implementation notes:**
- Use batched writes for storing multiple repos (Firestore batch limit: 500)
- Use `serverTimestamp()` for all timestamp fields
- Use merge options for partial updates
- Implement optimistic concurrency with version fields

**Acceptance criteria:**
- Storing 50 repos completes in < 5 seconds
- Real-time subscription fires within 1 second of data change
- Batch writes are atomic (all succeed or all fail)

---

### Task 1.6: Cloud Function - Scheduled Sync
**Complexity:** M | **Dependencies:** Task 1.4, 1.5

**File: `functions/src/github-sync.ts`**

Cloud Function that runs on schedule to keep GitHub data fresh.

```typescript
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall } from 'firebase-functions/v2/https';

// Scheduled sync: runs every 6 hours
export const scheduledGitHubSync = onSchedule('every 6 hours', async (event) => {
  // 1. Get all users from Firestore
  // 2. For each user, run DataCollector
  // 3. Store updated data
  // 4. Trigger city regeneration if data changed
});

// Manual sync: callable from frontend
export const manualGitHubSync = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new Error('Unauthenticated');

  // 1. Get user's GitHub username and token
  // 2. Run DataCollector
  // 3. Store data
  // 4. Return success with repo count
});
```

**Acceptance criteria:**
- Scheduled function runs every 6 hours
- Manual sync can be triggered from frontend
- Only syncs repos that have changed (compare `updatedAt`)

---

## Phase 2: City Generation Engine

### Task 2.1: City Type Definitions
**Complexity:** S | **Dependencies:** Phase 1

**File: `src/lib/city/types.ts`**

```typescript
// === Building Types ===
export type BuildingType =
  | 'skyscraper'     // High stars + high commits
  | 'office'         // Medium activity, professional
  | 'house'          // Small personal project
  | 'factory'        // High LOC, utility/tool project
  | 'library'        // Documentation-heavy
  | 'lab'            // Experimental/research
  | 'shop'           // Published package/library
  | 'monument'       // Archived but historically significant
  | 'ruins'          // Archived, low activity
  | 'construction';  // Very new, < 1 week

// === Language Themes ===
export type LanguageTheme =
  | 'typescript_modern'    // Blue steel + glass
  | 'javascript_neon'      // Yellow neon signs
  | 'python_nature'        // Green vines + organic
  | 'rust_industrial'      // Orange rust + gears
  | 'go_minimal'           // Cyan clean lines
  | 'java_corporate'       // Red brick traditional
  | 'cpp_brutalist'        // Gray concrete
  | 'ruby_ornate'          // Red gemstone accents
  | 'swift_sleek'          // Orange modern curves
  | 'default_generic';     // Neutral

// === Tile Types ===
export type TileType = 'grass' | 'road' | 'water' | 'dirt' | 'sand' | 'plaza' | 'garden';

// === District ===
export interface District {
  repoId: string;
  repoName: string;
  gridX: number;           // Position in meta-grid
  gridY: number;
  tiles: Tile[][];         // 5x5 grid
  buildings: BuildingPlacement[];
  decor: DecorPlacement[];
  theme: LanguageTheme;
  activityLevel: ActivityLevel;
}

export interface Tile {
  type: TileType;
  x: number;              // Local tile coordinate (0-4)
  y: number;
  assetKey: string;       // Reference to asset in Firestore/Storage
  rotation: 0 | 90 | 180 | 270;
  elevation: number;      // 0 = ground level
}

export interface BuildingPlacement {
  type: BuildingType;
  x: number;              // Tile position within district
  y: number;
  width: number;          // Tiles wide (1-3)
  height: number;         // Tiles deep (1-3)
  floors: number;         // Visual height (1-5)
  assetKey: string;
  metadata: {
    repoName: string;
    language: string;
    stars: number;
    description: string;
  };
}

export interface DecorPlacement {
  type: DecorType;
  x: number;
  y: number;
  assetKey: string;
}

export type DecorType =
  | 'tree'           // Active, healthy project
  | 'dead_tree'      // Inactive project
  | 'fountain'       // High stars
  | 'bench'          // Has wiki/docs
  | 'streetlamp'     // Has CI/CD
  | 'flag'           // Has releases
  | 'statue'         // 100+ stars
  | 'garden'         // Has contributors
  | 'crane'          // Active development (commits this week)
  | 'sign'           // Has description
  | 'car'            // High traffic (clones/views)
  | 'person'         // Contributors
  | 'npc_developer'  // Walking NPC representing contributors
  | 'npc_visitor';   // Walking NPC representing stargazers

export type ActivityLevel = 'bustling' | 'active' | 'quiet' | 'dormant' | 'abandoned';

// === Meta Grid (City-level layout) ===
export interface CityLayout {
  metaGrid: DistrictPosition[];
  totalWidth: number;      // In tiles
  totalHeight: number;     // In tiles
  roads: RoadSegment[];    // Inter-district roads
  generatedAt: Date;
}

export interface DistrictPosition {
  repoId: string;
  gridX: number;          // District position (not tile position)
  gridY: number;
  districtSize: number;   // Always 5 for now
}

export interface RoadSegment {
  from: { x: number; y: number };
  to: { x: number; y: number };
  type: 'main' | 'side';
}
```

**Acceptance criteria:**
- All types compile without errors
- Types cover all possible city elements mentioned in requirements

---

### Task 2.2: Metrics-to-City-Attributes Mapper
**Complexity:** L | **Dependencies:** Task 2.1, Task 1.3

**File: `src/lib/city/metrics-mapper.ts`**

Core algorithm that transforms GitHub repository metrics into city building attributes.

**Mapping Rules:**

```typescript
export function mapRepoToCityAttributes(repo: NormalizedRepoData): CityAttributes {
  return {
    buildingType: determineBuildingType(repo),
    buildingFloors: determineBuildingHeight(repo),
    languageTheme: mapLanguageToTheme(repo.primaryLanguage),
    auxiliaryBuilding: determineAuxiliaryBuilding(repo),
    decor: determineDecor(repo),
    activityLevel: determineActivityLevel(repo),
    tileTheme: determineTileTheme(repo),
  };
}
```

**Building Type Logic:**
| Condition | Building Type |
|-----------|--------------|
| `isArchived && stars > 50` | monument |
| `isArchived && stars <= 50` | ruins |
| `maturityLevel === 'new' && age < 7 days` | construction |
| `stars > 100 && totalCommits > 500` | skyscraper |
| `topics includes 'library' or 'package'` | shop |
| `description includes 'experiment' or 'poc'` | lab |
| `LOC > 50000` | factory |
| `stars > 20 OR forks > 10` | office |
| `hasWiki or topics includes 'docs'` | library |
| default | house |

**Building Height (Floors) Logic:**
| Stars | Commits | Floors |
|-------|---------|--------|
| 0-5 | 0-50 | 1 |
| 6-20 | 51-200 | 2 |
| 21-50 | 201-500 | 3 |
| 51-200 | 501-2000 | 4 |
| 200+ | 2000+ | 5 |
Use max(starFloors, commitFloors).

**Language Theme Mapping:**
| Language | Theme |
|----------|-------|
| TypeScript | typescript_modern |
| JavaScript | javascript_neon |
| Python | python_nature |
| Rust | rust_industrial |
| Go | go_minimal |
| Java/Kotlin | java_corporate |
| C/C++ | cpp_brutalist |
| Ruby | ruby_ornate |
| Swift | swift_sleek |
| Other/None | default_generic |

**Activity Level Logic:**
| Last Push | Weekly Commits (avg 4wk) | Level |
|-----------|------------------------|-------|
| < 1 day | > 5 | bustling |
| < 1 week | > 2 | active |
| < 1 month | > 0 | quiet |
| < 6 months | any | dormant |
| > 6 months | 0 | abandoned |

**Decor Assignment Logic:**
| Condition | Decor Item |
|-----------|-----------|
| `activityLevel in ['bustling', 'active']` | tree (2-3) |
| `activityLevel === 'abandoned'` | dead_tree (1-2) |
| `stars > 50` | fountain |
| `stars > 100` | statue |
| `description.length > 0` | sign |
| `contributors > 3` | garden, person (1-3) |
| `forks > 5` | bench |
| `topics includes 'ci' or hasActions` | streetlamp |
| `has releases` | flag |
| `commits this week > 0` | crane |

**Acceptance criteria:**
- Every repo gets exactly one `buildingType`
- Floor count is always 1-5
- Decor items are 0-5 per district
- Activity level is always one of the 5 defined values
- Deterministic: same input always produces same output

---

### Task 2.3: District Layout Generator
**Complexity:** XL | **Dependencies:** Task 2.2

**File: `src/lib/city/district-generator.ts`**

Generates a 5x5 tile grid layout for a single repository district.

**Layout Template System:**

Each district follows a template based on building type and size:

```
Template: Standard (house/office, 1-2 floors)
+---+---+---+---+---+
| G | G | R | G | G |     G = Grass
+---+---+---+---+---+     R = Road
| G | B | B | G | D |     B = Building (main)
+---+---+---+---+---+     A = Auxiliary
| R | B | B | R | R |     D = Decor
+---+---+---+---+---+     P = Plaza
| G | A | G | D | G |
+---+---+---+---+---+
| G | G | R | G | G |
+---+---+---+---+---+

Template: Large (skyscraper/factory, 3-5 floors)
+---+---+---+---+---+
| G | R | R | R | G |
+---+---+---+---+---+
| R | B | B | B | R |
+---+---+---+---+---+
| R | B | B | B | R |
+---+---+---+---+---+
| R | A | P | D | R |
+---+---+---+---+---+
| G | R | R | R | G |
+---+---+---+---+---+

Template: Monument/Ruins
+---+---+---+---+---+
| G | G | R | G | G |
+---+---+---+---+---+
| G | P | P | P | G |
+---+---+---+---+---+
| R | P | B | P | R |
+---+---+---+---+---+
| G | P | P | P | G |
+---+---+---+---+---+
| G | G | R | G | G |
+---+---+---+---+---+
```

**Implementation:**
```typescript
export function generateDistrict(
  repo: NormalizedRepoData,
  cityAttributes: CityAttributes,
  position: { gridX: number; gridY: number }
): District {
  // 1. Select template based on building type
  const template = selectTemplate(cityAttributes.buildingType, cityAttributes.buildingFloors);

  // 2. Generate base tile grid from template
  const tiles = generateTileGrid(template, cityAttributes.tileTheme);

  // 3. Place main building
  const mainBuilding = placeMainBuilding(template, cityAttributes);

  // 4. Place auxiliary building
  const auxBuilding = placeAuxiliaryBuilding(template, cityAttributes);

  // 5. Place decor items
  const decor = placeDecor(tiles, cityAttributes.decor, template);

  // 6. Ensure road connectivity (roads on edges connect to neighbors)
  ensureRoadConnectivity(tiles);

  return {
    repoId: repo.id,
    repoName: repo.name,
    gridX: position.gridX,
    gridY: position.gridY,
    tiles,
    buildings: [mainBuilding, ...(auxBuilding ? [auxBuilding] : [])],
    decor,
    theme: cityAttributes.languageTheme,
    activityLevel: cityAttributes.activityLevel,
  };
}
```

**Road connectivity rules:**
- Every district MUST have road tiles on at least 2 edges (for inter-district connection)
- Roads always connect to the center of each edge
- Template defines primary road placement; generator adds edge connections

**Acceptance criteria:**
- Every district is exactly 5x5 tiles
- Main building is always placed (never fails)
- Road tiles exist on at least 2 edges
- No tile position is empty/undefined
- Building placements never overlap
- Decor items never overlap with buildings

---

### Task 2.4: Meta-Grid Layout (City Arrangement)
**Complexity:** L | **Dependencies:** Task 2.3

**File: `src/lib/city/meta-grid.ts`**

Arranges all districts into a city-level grid layout.

**Algorithm: Spiral placement with importance sorting**

```typescript
export function generateMetaGrid(repos: NormalizedRepoData[]): CityLayout {
  // 1. Sort repos by importance score
  //    importance = stars * 3 + forks * 2 + totalCommits * 0.1 + activityScore
  const sorted = repos.sort((a, b) => importance(b) - importance(a));

  // 2. Calculate grid dimensions
  //    For N repos: use ceil(sqrt(N)) x ceil(sqrt(N)) grid
  const gridSize = Math.ceil(Math.sqrt(sorted.length));

  // 3. Place repos in spiral order (most important at center)
  const positions = spiralOrder(gridSize);
  const metaGrid: DistrictPosition[] = sorted.map((repo, i) => ({
    repoId: repo.id,
    gridX: positions[i].x,
    gridY: positions[i].y,
    districtSize: 5,
  }));

  // 4. Calculate total dimensions
  const totalWidth = gridSize * 5 + (gridSize - 1) * 1;  // 1-tile gap for roads
  const totalHeight = gridSize * 5 + (gridSize - 1) * 1;

  // 5. Generate inter-district roads
  const roads = generateInterDistrictRoads(metaGrid, gridSize);

  return { metaGrid, totalWidth, totalHeight, roads, generatedAt: new Date() };
}
```

**Spiral order (center-out):**
```
For a 4x4 grid, placement order:
 13  12  11  10
 14   3   2   9
 15   4   1   8
 16   5   6   7

Repo[0] (most important) goes to position 1 (center)
Repo[1] goes to position 2
... and so on
```

**Gap roads:** Between each pair of adjacent districts, there is a 1-tile-wide road connecting them.

**Acceptance criteria:**
- Most important repo is at or near center
- All districts are placed without overlap
- Inter-district roads connect all adjacent districts
- Grid dimensions are correctly calculated
- Layout is deterministic given same input

---

### Task 2.5: Road Connector
**Complexity:** M | **Dependencies:** Task 2.4

**File: `src/lib/city/road-connector.ts`**

Generates the road network that connects districts.

```typescript
export function generateInterDistrictRoads(
  metaGrid: DistrictPosition[],
  gridSize: number
): RoadSegment[] {
  const roads: RoadSegment[] = [];

  // For each pair of adjacent districts, create a road segment
  for (const district of metaGrid) {
    // Check right neighbor
    const rightNeighbor = metaGrid.find(
      d => d.gridX === district.gridX + 1 && d.gridY === district.gridY
    );
    if (rightNeighbor) {
      roads.push({
        from: {
          x: district.gridX * 6 + 4,  // Right edge of current district
          y: district.gridY * 6 + 2,  // Middle
        },
        to: {
          x: rightNeighbor.gridX * 6,  // Left edge of next district
          y: rightNeighbor.gridY * 6 + 2,
        },
        type: 'main',
      });
    }

    // Check bottom neighbor
    const bottomNeighbor = metaGrid.find(
      d => d.gridX === district.gridX && d.gridY === district.gridY + 1
    );
    if (bottomNeighbor) {
      roads.push({
        from: {
          x: district.gridX * 6 + 2,
          y: district.gridY * 6 + 4,
        },
        to: {
          x: bottomNeighbor.gridX * 6 + 2,
          y: bottomNeighbor.gridY * 6,
        },
        type: 'main',
      });
    }
  }

  return roads;
}
```

**Acceptance criteria:**
- Every adjacent pair of districts has a road connecting them
- No duplicate road segments
- Road segments correctly account for district size + gap

---

### Task 2.6: AI Narrative Generator
**Complexity:** M | **Dependencies:** Task 2.4

**File: `src/lib/city/narrative.ts`**

Generates creative city lore and district descriptions using Claude API.

```typescript
import Anthropic from '@anthropic-ai/sdk';

export async function generateCityNarrative(
  username: string,
  repos: NormalizedRepoData[],
  cityLayout: CityLayout
): Promise<CityNarrative> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  const prompt = buildNarrativePrompt(username, repos, cityLayout);

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  return parseNarrativeResponse(response);
}

function buildNarrativePrompt(
  username: string,
  repos: NormalizedRepoData[],
  cityLayout: CityLayout
): string {
  const repoSummaries = repos.map(r =>
    `- ${r.name}: ${r.primaryLanguage}, ${r.stars} stars, ${r.totalCommits} commits, ${r.description || 'no description'}`
  ).join('\n');

  return `You are a creative writer describing a pixel art city. This city represents the GitHub profile of "${username}".

Each repository is a district in the city. Generate:
1. A creative city name (2-3 words)
2. A city overview paragraph (3-5 sentences) describing the city's character
3. For each district/repo, a 1-2 sentence creative description

Repositories:
${repoSummaries}

The city has ${repos.length} districts arranged in a ${Math.ceil(Math.sqrt(repos.length))}x${Math.ceil(Math.sqrt(repos.length))} grid.
The most important districts are at the center.

Respond in JSON format:
{
  "cityName": "...",
  "overview": "...",
  "districtLore": { "repo-name": "description", ... }
}`;
}
```

**Acceptance criteria:**
- Returns valid JSON with cityName, overview, and districtLore
- Every repo has a lore entry
- Narrative is creative and relevant to the repo's characteristics
- Total generation time < 10 seconds

---

## Phase 3: Asset Generation

**Style Matching (Key Feature):**
`create_map_object` supports a `background_image` parameter that enables AI style matching.
After generating the initial ground tiles, we can pass them as background context when generating
buildings and decorations. This ensures all assets share a consistent visual style without
manually specifying exact color palettes.

Workflow:
1. Generate ground tiles first (grass, road) → establishes base style
2. For each building/decoration, pass a ground tile as `background_image`
3. AI automatically matches colors, shading, and detail level

**Optional: NPC Characters**
For repositories with active contributors, we can generate walking NPC characters:
- `create_character` with 8 directional views (~48px, "low top-down" view)
- `animate_character` with "walking" template for idle animations
- Characters represent contributors (1-3 per active district)
- Processing time: 2-5 minutes per character, so generate async in background
- This is a stretch goal — implement after core city rendering works.

### Task 3.1: Asset Naming Convention & Types
**Complexity:** S | **Dependencies:** Phase 2

**File: `src/lib/assets/types.ts`**

```typescript
// === Asset Generation Method ===
export type AssetMethod = 'isometric_tile' | 'map_object' | 'character';

export interface AssetDefinition {
  key: string;
  method: AssetMethod;        // Which PixelLab tool to use
  prompt: string;              // Description for generation
  size: number;                // Tile: 16-64, Object: 32-400
  objectSize?: { width: number; height: number };  // For map_object only
  tileShape?: 'thick tile' | 'thin tile' | 'block';  // For isometric_tile only
  view?: 'low top-down' | 'high top-down' | 'side';
  category: 'ground' | 'building' | 'decor' | 'character';
}

export interface GeneratedAsset {
  key: string;
  url: string;           // Firebase Storage URL
  definition: AssetDefinition;
  generatedAt: Date;
}

// Ground tiles — generated via create_isometric_tile
export const COMMON_GROUND_TILES: AssetDefinition[] = [
  {
    key: 'tile_grass',
    method: 'isometric_tile',
    prompt: 'green grass ground, lush and vibrant',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road_straight',
    method: 'isometric_tile',
    prompt: 'gray asphalt road, straight with white lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road_corner',
    method: 'isometric_tile',
    prompt: 'gray asphalt road corner, 90 degree turn with lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_road_crossing',
    method: 'isometric_tile',
    prompt: 'gray asphalt road intersection, 4-way crossing with lane markings',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_water',
    method: 'isometric_tile',
    prompt: 'calm blue water with subtle ripples',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_plaza',
    method: 'isometric_tile',
    prompt: 'stone cobblestone plaza, warm gray tones',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_garden',
    method: 'isometric_tile',
    prompt: 'garden tile with small colorful flowers on green grass',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
  {
    key: 'tile_dirt',
    method: 'isometric_tile',
    prompt: 'brown dirt ground, earthy texture',
    size: 32,
    tileShape: 'block',
    category: 'ground',
  },
];

// Buildings — generated via create_map_object (transparent background, larger canvas)
export function buildingPrompt(language: string, buildingType: string, height: number): AssetDefinition {
  const LANGUAGE_STYLES: Record<string, string> = {
    typescript: 'sleek blue steel and glass modern',
    javascript: 'vibrant yellow neon-lit',
    python: 'organic green vine-covered nature-themed',
    rust: 'industrial orange rust-toned with gears',
    go: 'minimalist cyan clean-lined',
    java: 'classic red brick corporate',
    cpp: 'brutalist gray concrete',
    ruby: 'ornate red gemstone-accented',
    swift: 'sleek orange curved modern',
    default: 'neutral stone and wood',
  };

  const style = LANGUAGE_STYLES[language.toLowerCase()] ?? LANGUAGE_STYLES.default;
  const sizeMap = { 1: 48, 2: 64, 3: 80, 4: 96, 5: 128 };
  const objSize = sizeMap[Math.min(height, 5) as keyof typeof sizeMap] ?? 64;

  return {
    key: `building_${language.toLowerCase()}_${buildingType}_h${height}`,
    method: 'map_object',
    prompt: `isometric ${style} ${buildingType} building, ${height} floors tall, pixel art style, detailed`,
    size: objSize,
    objectSize: { width: objSize, height: objSize },
    view: 'low top-down',
    category: 'building',
  };
}

// Decorations — generated via create_map_object (smaller, transparent background)
export const DECOR_DEFINITIONS: Record<string, Omit<AssetDefinition, 'key'>> = {
  tree: { method: 'map_object', prompt: 'isometric green tree, healthy and leafy', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  dead_tree: { method: 'map_object', prompt: 'isometric dead leafless tree, bare branches', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  fountain: { method: 'map_object', prompt: 'isometric stone fountain with flowing water', size: 48, objectSize: { width: 48, height: 48 }, view: 'low top-down', category: 'decor' },
  bench: { method: 'map_object', prompt: 'isometric wooden park bench', size: 32, objectSize: { width: 32, height: 32 }, view: 'low top-down', category: 'decor' },
  streetlamp: { method: 'map_object', prompt: 'isometric vintage street lamp, glowing warm light', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  flag: { method: 'map_object', prompt: 'isometric flag on pole, waving in wind', size: 32, objectSize: { width: 32, height: 48 }, view: 'low top-down', category: 'decor' },
  statue: { method: 'map_object', prompt: 'isometric small golden statue on pedestal', size: 48, objectSize: { width: 48, height: 64 }, view: 'low top-down', category: 'decor' },
  crane: { method: 'map_object', prompt: 'isometric construction crane, yellow', size: 64, objectSize: { width: 64, height: 80 }, view: 'low top-down', category: 'decor' },
  sign: { method: 'map_object', prompt: 'isometric wooden signpost with arrow', size: 32, objectSize: { width: 32, height: 32 }, view: 'low top-down', category: 'decor' },
  car: { method: 'map_object', prompt: 'isometric small pixel car, parked', size: 32, objectSize: { width: 48, height: 32 }, view: 'low top-down', category: 'decor' },
};
```

**Acceptance criteria:**
- All common assets have unique keys
- Building asset keys are deterministic
- Prompts are descriptive enough for PixelLab to generate distinct tiles

---

### Task 3.2: Asset Cache Layer
**Complexity:** M | **Dependencies:** Task 3.1, Task 0.5

**File: `src/lib/assets/asset-cache.ts`**

Check Firebase Storage before generating new assets.

```typescript
export class AssetCache {
  // Check if an asset already exists
  async has(assetKey: string): Promise<boolean>

  // Get the download URL for an existing asset
  async getUrl(assetKey: string): Promise<string | null>

  // Store a newly generated asset
  async store(assetKey: string, imageBuffer: Buffer): Promise<string>

  // Get all cached asset keys
  async listCachedAssets(): Promise<string[]>

  // Determine which assets from a list need to be generated
  async findMissing(requiredKeys: string[]): Promise<string[]>
}
```

**Storage path convention:** `assets/{assetKey}.png`

**Implementation notes:**
- Use Firebase Storage metadata to store generation info
- Cache download URLs in memory during session
- Batch check existence using Storage list API

**Acceptance criteria:**
- `has()` correctly identifies existing vs missing assets
- `store()` uploads PNG to correct path and returns public URL
- `findMissing()` returns only keys not in Storage

---

### Task 3.3: Asset Generation Orchestrator
**Complexity:** L | **Dependencies:** Task 3.1, 3.2, Task 0.5

**File: `src/lib/assets/asset-generator.ts`**

Orchestrates the full asset generation pipeline.

```typescript
export class AssetGenerator {
  constructor(
    private pixellab: PixelLabClient,
    private cache: AssetCache,
    private storage: FirebaseStorage,
  ) {}

  async generateAsset(definition: AssetDefinition): Promise<string> {
    // 1. Check cache
    const cached = await this.cache.get(definition.key);
    if (cached) return cached;

    // 2. Generate based on method
    let imageBuffer: Buffer;

    switch (definition.method) {
      case 'isometric_tile': {
        const { tileId } = await this.pixellab.createIsometricTile({
          description: definition.prompt,
          size: definition.size,
          tileShape: definition.tileShape ?? 'block',
        });
        imageBuffer = await this.pixellab.waitForTile(tileId);
        break;
      }
      case 'map_object': {
        const { objectId } = await this.pixellab.createMapObject({
          description: definition.prompt,
          width: definition.objectSize?.width ?? definition.size,
          height: definition.objectSize?.height ?? definition.size,
          view: definition.view ?? 'low top-down',
        });
        imageBuffer = await this.pixellab.waitForMapObject(objectId);
        break;
      }
      default:
        throw new Error(`Unknown asset method: ${definition.method}`);
    }

    // 3. Upload to Firebase Storage
    const url = await this.uploadToStorage(definition.key, imageBuffer);

    // 4. Cache for future use
    await this.cache.set(definition.key, url, definition);

    return url;
  }

  // Generate multiple assets with concurrency control
  async generateBatch(
    definitions: AssetDefinition[],
    concurrency = 5,
  ): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    const queue = [...definitions];

    const workers = Array.from({ length: concurrency }, async () => {
      while (queue.length > 0) {
        const def = queue.shift()!;
        try {
          const url = await this.generateAsset(def);
          results.set(def.key, url);
        } catch (error) {
          console.error(`Failed to generate ${def.key}:`, error);
          // Use fallback tile if available
          results.set(def.key, `/fallback-tiles/${def.key}.png`);
        }
      }
    });

    await Promise.all(workers);
    return results;
  }

  private async uploadToStorage(key: string, buffer: Buffer): Promise<string> {
    const path = `assets/tiles/${key}.png`;
    const storageRef = ref(this.storage, path);
    await uploadBytes(storageRef, buffer, { contentType: 'image/png' });
    return getDownloadURL(storageRef);
  }
}
```

**Cost estimation:**
- Common tiles: ~15 assets x $0.01 = $0.15
- Per-repo buildings: ~2 unique per repo x $0.01 = $0.02/repo
- For 50 repos: $0.15 + (50 * $0.02) = $1.15 total
- Cached after first generation

**Acceptance criteria:**
- Common assets are always included
- Missing assets are generated, cached assets are reused
- Failed generations fall back to default assets
- Progress callback fires for each generated asset
- Total generation cost stays under $5 for initial run

---

### Task 3.4: Generate Common Tileset (One-time Bootstrap)
**Complexity:** M | **Dependencies:** Task 3.3

**Implementation:** A script/function that generates all common tiles on first run.

**File: `src/app/api/generate/assets/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { PixelLabClient } from '@/lib/assets/pixellab-client';
import { AssetCache } from '@/lib/assets/asset-cache';
import { AssetGenerator } from '@/lib/assets/asset-generator';
import { COMMON_GROUND_TILES, DECOR_DEFINITIONS, buildingPrompt } from '@/lib/assets/types';
import { getStorage } from 'firebase/storage';

const LANGUAGE_STYLES = ['typescript', 'javascript', 'python', 'rust', 'go', 'java', 'cpp', 'ruby', 'swift', 'default'];

export async function POST(request: NextRequest) {
  // Auth check: only admin/owner can trigger
  // ...

  const pixellab = new PixelLabClient(process.env.PIXELLAB_API_KEY!);
  const cache = new AssetCache();
  const storage = getStorage();
  const generator = new AssetGenerator(pixellab, cache, storage);

  // Generate all common ground tiles
  const groundResults = await generator.generateBatch(COMMON_GROUND_TILES, 3);

  // Generate sample building for each language theme
  const languageBuildings = LANGUAGE_STYLES.map(lang =>
    buildingPrompt(lang, 'office', 3)
  );
  const buildingResults = await generator.generateBatch(languageBuildings, 3);

  // Generate all common decorations
  const decorDefs = Object.entries(DECOR_DEFINITIONS).map(([key, def]) => ({
    ...def,
    key: `decor_${key}`,
  }));
  const decorResults = await generator.generateBatch(decorDefs, 3);

  const allResults = {
    ground: Object.fromEntries(groundResults),
    buildings: Object.fromEntries(buildingResults),
    decor: Object.fromEntries(decorResults),
    total: groundResults.size + buildingResults.size + decorResults.size,
  };

  return NextResponse.json(allResults);
}
```

**Acceptance criteria:**
- All common tile assets are generated and stored in Firebase Storage
- Each asset is a valid 32x32 PNG with transparent background
- Assets are accessible via public download URLs
- Idempotent: re-running skips already-generated assets

---

## Phase 4: Frontend Rendering

### Task 4.1: PixiJS Setup & Canvas Component
**Complexity:** M | **Dependencies:** Phase 0

**File: `src/components/city/CityCanvas.tsx`**

```typescript
'use client';

import { useEffect, useRef, useState } from 'react';
import { Application } from 'pixi.js';
import { IsometricRenderer } from './IsometricRenderer';
import { ViewportManager } from './ViewportManager';
import { CityLayout, District } from '@/lib/city/types';

interface CityCanvasProps {
  cityLayout: CityLayout;
  districts: District[];
  assetUrls: Map<string, string>;
  onDistrictClick?: (repoId: string) => void;
}

export default function CityCanvas({
  cityLayout,
  districts,
  assetUrls,
  onDistrictClick,
}: CityCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const app = new Application();

    const init = async () => {
      await app.init({
        resizeTo: canvasRef.current!,
        backgroundColor: 0x87ceeb,  // Sky blue background
        antialias: false,           // Pixel art = no antialiasing
        resolution: window.devicePixelRatio,
        autoDensity: true,
      });

      canvasRef.current!.appendChild(app.canvas);
      appRef.current = app;

      // Initialize renderer
      const renderer = new IsometricRenderer(app, assetUrls);
      await renderer.loadAssets();
      renderer.renderCity(cityLayout, districts);

      // Initialize viewport (pan, zoom)
      const viewport = new ViewportManager(app, renderer);
      viewport.enable();
      viewport.onDistrictClick = onDistrictClick;

      // Center on city
      viewport.centerOn(cityLayout.totalWidth / 2, cityLayout.totalHeight / 2);
    };

    init();

    return () => {
      app.destroy(true);
    };
  }, [cityLayout, districts, assetUrls]);

  return <div ref={canvasRef} className="w-full h-full" />;
}
```

**Acceptance criteria:**
- Canvas fills container and resizes with window
- PixiJS initializes without errors
- Background is sky blue
- Pixel art rendering (no antialiasing)
- Clean cleanup on unmount

---

### Task 4.2: Isometric Renderer
**Complexity:** XL | **Dependencies:** Task 4.1, Phase 2, Phase 3

**File: `src/components/city/IsometricRenderer.ts`**

Core isometric rendering engine using PixiJS.

```typescript
import { Application, Container, Sprite, Texture, Assets } from 'pixi.js';
import { CityLayout, District, Tile, BuildingPlacement, DecorPlacement } from '@/lib/city/types';

const TILE_WIDTH = 64;   // Display size (2x for clarity)
const TILE_HEIGHT = 32;  // Isometric half-height
const TILE_WIDTH_HALF = TILE_WIDTH / 2;
const TILE_HEIGHT_HALF = TILE_HEIGHT / 2;

export class IsometricRenderer {
  private app: Application;
  private cityContainer: Container;
  private textures: Map<string, Texture> = new Map();
  private assetUrls: Map<string, string>;

  // Layer-based rendering: separate containers for each visual layer
  // instead of a single sortableChildren container (better performance).
  private groundLayer: Container;    // Tiles — no sorting needed (rendered in order)
  private buildingLayer: Container;  // Buildings — sorted by depth
  private decorLayer: Container;     // Decorations — sorted by depth
  private uiLayer: Container;        // UI elements — always on top

  constructor(app: Application, assetUrls: Map<string, string>) {
    this.app = app;
    this.assetUrls = assetUrls;
    this.cityContainer = new Container();

    // Create layers in draw order (bottom to top)
    this.groundLayer = new Container();
    this.buildingLayer = new Container();
    this.buildingLayer.sortableChildren = true;   // Only buildings need depth sorting
    this.decorLayer = new Container();
    this.decorLayer.sortableChildren = true;       // Decor also needs depth sorting
    this.uiLayer = new Container();

    this.cityContainer.addChild(this.groundLayer);
    this.cityContainer.addChild(this.buildingLayer);
    this.cityContainer.addChild(this.decorLayer);
    this.cityContainer.addChild(this.uiLayer);

    this.app.stage.addChild(this.cityContainer);
  }

  // Convert tile coordinates to screen coordinates
  tileToScreen(tileX: number, tileY: number): { x: number; y: number } {
    return {
      x: (tileX - tileY) * TILE_WIDTH_HALF,
      y: (tileX + tileY) * TILE_HEIGHT_HALF,
    };
  }

  // Convert screen coordinates to tile coordinates
  screenToTile(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: Math.floor((screenX / TILE_WIDTH_HALF + screenY / TILE_HEIGHT_HALF) / 2),
      y: Math.floor((screenY / TILE_HEIGHT_HALF - screenX / TILE_WIDTH_HALF) / 2),
    };
  }

  async loadAssets(): Promise<void> {
    const loadPromises: Promise<void>[] = [];

    for (const [key, url] of this.assetUrls) {
      loadPromises.push(
        Assets.load(url).then((texture: Texture) => {
          this.textures.set(key, texture);
        }).catch((err) => {
          console.warn(`Failed to load asset ${key}:`, err);
        })
      );
    }

    await Promise.all(loadPromises);
  }

  // Viewport culling: only create sprites for tiles visible in the current viewport.
  // This is a CORE feature, not an optimization — it is essential for rendering
  // large cities without creating thousands of off-screen sprites.
  private isInViewport(screenX: number, screenY: number): boolean {
    const margin = 200; // px buffer for smooth scrolling
    const vw = this.app.screen.width;
    const vh = this.app.screen.height;
    const container = this.cityContainer;
    const adjustedX = screenX * container.scale.x + container.x;
    const adjustedY = screenY * container.scale.y + container.y;
    return (
      adjustedX > -margin && adjustedX < vw + margin &&
      adjustedY > -margin && adjustedY < vh + margin
    );
  }

  renderCity(layout: CityLayout, districts: District[]): void {
    this.cityContainer.removeChildren();

    // Render each district (viewport-culled)
    for (const district of districts) {
      this.renderDistrict(district, layout);
    }

    // Render inter-district roads (viewport-culled)
    for (const road of layout.roads) {
      this.renderRoadSegment(road);
    }
  }

  // Call this on viewport pan/zoom to re-cull sprites
  updateVisibility(): void {
    for (const child of this.cityContainer.children) {
      child.visible = this.isInViewport(child.x, child.y);
    }
  }

  private renderDistrict(district: District, layout: CityLayout): void {
    // Calculate world-space offset for this district
    const districtOffsetX = district.gridX * 6;  // 5 tiles + 1 gap
    const districtOffsetY = district.gridY * 6;

    // Render ground tiles (bottom layer)
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const tile = district.tiles[y][x];
        const worldX = districtOffsetX + x;
        const worldY = districtOffsetY + y;
        this.renderTile(tile, worldX, worldY);
      }
    }

    // Render buildings (z-sorted)
    for (const building of district.buildings) {
      const worldX = districtOffsetX + building.x;
      const worldY = districtOffsetY + building.y;
      this.renderBuilding(building, worldX, worldY);
    }

    // Render decor
    for (const decor of district.decor) {
      const worldX = districtOffsetX + decor.x;
      const worldY = districtOffsetY + decor.y;
      this.renderDecor(decor, worldX, worldY);
    }
  }

  private renderTile(tile: Tile, worldX: number, worldY: number): void {
    const texture = this.textures.get(tile.assetKey);
    if (!texture) return;

    const sprite = new Sprite(texture);
    const screenPos = this.tileToScreen(worldX, worldY);
    sprite.x = screenPos.x - TILE_WIDTH_HALF;
    sprite.y = screenPos.y;
    sprite.zIndex = worldX + worldY;  // Isometric z-ordering
    sprite.width = TILE_WIDTH;
    sprite.height = TILE_HEIGHT;

    this.groundLayer.addChild(sprite);  // Ground tiles go to groundLayer (no sorting)
  }

  private renderBuilding(building: BuildingPlacement, worldX: number, worldY: number): void {
    const texture = this.textures.get(building.assetKey);
    if (!texture) return;

    const sprite = new Sprite(texture);
    const screenPos = this.tileToScreen(worldX, worldY);

    // Buildings render above their tile, offset upward by floor height
    const buildingHeight = building.floors * TILE_HEIGHT_HALF;
    sprite.x = screenPos.x - TILE_WIDTH_HALF;
    sprite.y = screenPos.y - buildingHeight;
    sprite.zIndex = (worldX + worldY) * 10 + 5;  // Above tiles

    // Scale building sprite based on footprint
    sprite.width = TILE_WIDTH * building.width;
    sprite.height = TILE_HEIGHT * building.height + buildingHeight;

    // Make building interactive (clickable)
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    sprite.on('pointerdown', () => {
      // Emit event for UI to show repo info
      this.app.stage.emit('building-click', building.metadata);
    });

    this.buildingLayer.addChild(sprite);  // Buildings go to buildingLayer (depth-sorted)
  }

  private renderDecor(decor: DecorPlacement, worldX: number, worldY: number): void {
    const texture = this.textures.get(decor.assetKey);
    if (!texture) return;

    const sprite = new Sprite(texture);
    const screenPos = this.tileToScreen(worldX, worldY);
    sprite.x = screenPos.x - TILE_WIDTH_HALF;
    sprite.y = screenPos.y - TILE_HEIGHT_HALF;  // Decor sits above tile
    sprite.zIndex = (worldX + worldY) * 10 + 3;

    this.decorLayer.addChild(sprite);  // Decor goes to decorLayer (depth-sorted)
  }

  private renderRoadSegment(road: { from: { x: number; y: number }; to: { x: number; y: number }; type: string }): void {
    // Render road tiles between two points
    const dx = Math.sign(road.to.x - road.from.x);
    const dy = Math.sign(road.to.y - road.from.y);
    let x = road.from.x;
    let y = road.from.y;

    while (x !== road.to.x || y !== road.to.y) {
      const texture = this.textures.get('tile_road_straight_32');
      if (texture) {
        const sprite = new Sprite(texture);
        const screenPos = this.tileToScreen(x, y);
        sprite.x = screenPos.x - TILE_WIDTH_HALF;
        sprite.y = screenPos.y;
        sprite.zIndex = x + y;
        sprite.width = TILE_WIDTH;
        sprite.height = TILE_HEIGHT;
        this.groundLayer.addChild(sprite);  // Road tiles go to groundLayer
      }
      if (x !== road.to.x) x += dx;
      if (y !== road.to.y) y += dy;
    }
  }

  // Get the city container for viewport manipulation
  getContainer(): Container {
    return this.cityContainer;
  }
}
```

**Acceptance criteria:**
- All tiles render at correct isometric positions
- Buildings render above their tile with correct z-ordering
- Z-ordering works correctly (further tiles behind closer tiles)
- Buildings are clickable
- Performance: 60fps with 50 districts (1250 tiles)

---

### Task 4.3: Viewport Manager (Pan, Zoom, Click)
**Complexity:** L | **Dependencies:** Task 4.2

**File: `src/components/city/ViewportManager.ts`**

```typescript
import { Application, Container, FederatedPointerEvent } from 'pixi.js';
import { IsometricRenderer } from './IsometricRenderer';

export class ViewportManager {
  private app: Application;
  private renderer: IsometricRenderer;
  private container: Container;
  private isDragging = false;
  private lastPosition = { x: 0, y: 0 };
  private scale = 1;
  private minScale = 0.25;
  private maxScale = 3;

  onDistrictClick?: (repoId: string) => void;

  constructor(app: Application, renderer: IsometricRenderer) {
    this.app = app;
    this.renderer = renderer;
    this.container = renderer.getContainer();
  }

  enable(): void {
    const stage = this.app.stage;
    stage.eventMode = 'static';
    stage.hitArea = this.app.screen;

    // Pan (drag)
    stage.on('pointerdown', this.onDragStart.bind(this));
    stage.on('pointermove', this.onDragMove.bind(this));
    stage.on('pointerup', this.onDragEnd.bind(this));
    stage.on('pointerupoutside', this.onDragEnd.bind(this));

    // Zoom (scroll wheel)
    this.app.canvas.addEventListener('wheel', this.onWheel.bind(this), { passive: false });

    // Building click events
    stage.on('building-click', (metadata: any) => {
      this.onDistrictClick?.(metadata.repoName);
    });
  }

  centerOn(tileX: number, tileY: number): void {
    const screenPos = this.renderer.tileToScreen(tileX, tileY);
    const screenWidth = this.app.screen.width;
    const screenHeight = this.app.screen.height;

    this.container.x = screenWidth / 2 - screenPos.x * this.scale;
    this.container.y = screenHeight / 2 - screenPos.y * this.scale;
  }

  private onDragStart(event: FederatedPointerEvent): void {
    this.isDragging = true;
    this.lastPosition = { x: event.globalX, y: event.globalY };
  }

  private onDragMove(event: FederatedPointerEvent): void {
    if (!this.isDragging) return;

    const dx = event.globalX - this.lastPosition.x;
    const dy = event.globalY - this.lastPosition.y;

    this.container.x += dx;
    this.container.y += dy;

    this.lastPosition = { x: event.globalX, y: event.globalY };
  }

  private onDragEnd(): void {
    this.isDragging = false;
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();

    const direction = event.deltaY > 0 ? -1 : 1;
    const factor = 1 + direction * 0.1;
    const newScale = Math.max(this.minScale, Math.min(this.maxScale, this.scale * factor));

    // Zoom toward mouse position
    const mouseX = event.offsetX;
    const mouseY = event.offsetY;
    const worldX = (mouseX - this.container.x) / this.scale;
    const worldY = (mouseY - this.container.y) / this.scale;

    this.scale = newScale;
    this.container.scale.set(this.scale);

    this.container.x = mouseX - worldX * this.scale;
    this.container.y = mouseY - worldY * this.scale;
  }
}
```

**Acceptance criteria:**
- Mouse drag pans the city view smoothly
- Scroll wheel zooms in/out (0.25x to 3x)
- Zoom targets mouse cursor position
- Click on building triggers `onDistrictClick`
- Touch/mobile support (stretch goal)

---

### Task 4.4: City Page (Main View)
**Complexity:** L | **Dependencies:** Task 4.1, 4.2, 4.3

**File: `src/app/city/[username]/page.tsx`**

Main page that loads city data and renders the isometric view.

```typescript
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { CityLayout, District } from '@/lib/city/types';
import { CityNarrative } from '@/lib/city/narrative';
import Header from '@/components/ui/Header';
import DistrictPanel from '@/components/ui/DistrictPanel';
import CityOverview from '@/components/ui/CityOverview';
import NarrativePanel from '@/components/ui/NarrativePanel';
import LoadingScreen from '@/components/ui/LoadingScreen';

// Dynamic import for PixiJS (no SSR)
const CityCanvas = dynamic(() => import('@/components/city/CityCanvas'), {
  ssr: false,
  loading: () => <LoadingScreen message="Initializing renderer..." />,
});

export default function CityPage() {
  const { username } = useParams<{ username: string }>();
  const [cityLayout, setCityLayout] = useState<CityLayout | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [assetUrls, setAssetUrls] = useState<Map<string, string>>(new Map());
  const [narrative, setNarrative] = useState<CityNarrative | null>(null);
  const [selectedRepo, setSelectedRepo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading city data...');

  useEffect(() => {
    loadCity(username);
  }, [username]);

  async function loadCity(username: string) {
    try {
      setLoadingMessage('Fetching city layout...');
      // 1. Load city layout from Firestore
      // 2. Load districts
      // 3. Load asset URLs
      // 4. Load narrative
      setLoading(false);
    } catch (error) {
      console.error('Failed to load city:', error);
    }
  }

  if (loading) {
    return <LoadingScreen message={loadingMessage} />;
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-900">
      <Header username={username} narrative={narrative} />

      <div className="flex-1 relative overflow-hidden">
        {/* Main city canvas */}
        <CityCanvas
          cityLayout={cityLayout!}
          districts={districts}
          assetUrls={assetUrls}
          onDistrictClick={setSelectedRepo}
        />

        {/* Overlay panels */}
        <CityOverview
          cityLayout={cityLayout!}
          districts={districts}
          narrative={narrative}
          className="absolute top-4 left-4"
        />

        {selectedRepo && (
          <DistrictPanel
            repoId={selectedRepo}
            district={districts.find(d => d.repoId === selectedRepo)!}
            narrative={narrative?.districtLore[selectedRepo]}
            onClose={() => setSelectedRepo(null)}
            className="absolute top-4 right-4"
          />
        )}

        <NarrativePanel
          narrative={narrative}
          className="absolute bottom-4 left-4"
        />
      </div>
    </div>
  );
}
```

**Acceptance criteria:**
- Page loads city for given username
- Loading screen shows during data fetch
- Canvas renders full city
- Clicking a building opens district panel
- All UI panels are positioned correctly
- Responsive: works on desktop and tablet

---

### Task 4.5: UI Components
**Complexity:** M | **Dependencies:** Task 4.4

**Files to create:**
- `src/components/ui/Header.tsx` - Top bar with city name, username, nav
- `src/components/ui/CityOverview.tsx` - Total stats (repos, commits, languages)
- `src/components/ui/DistrictPanel.tsx` - Selected repo details (name, description, stats, lore)
- `src/components/ui/RepoCard.tsx` - Compact repo info card
- `src/components/ui/NarrativePanel.tsx` - City narrative/lore display
- `src/components/ui/LoadingScreen.tsx` - Loading animation with progress
- `src/components/ui/MiniMap.tsx` - Small overview map for navigation
- `src/components/ui/ShareButton.tsx` - Copy link / embed code

**Design guidelines:**
- Dark theme (gray-900 background, gray-800 panels)
- Semi-transparent panels with backdrop blur
- Pixel art inspired fonts (use Google Fonts: "Press Start 2P" for headings, system font for body)
- Subtle animations (slide-in panels, fade transitions)
- Tailwind CSS for all styling
- Mobile-responsive: stack panels on small screens

**Acceptance criteria:**
- All components render without errors
- Panels are semi-transparent with blur effect
- Click interactions work (open/close panels)
- Responsive layout on mobile

---

### Task 4.6: Landing Page & Login
**Complexity:** M | **Dependencies:** Task 0.4

**File: `src/app/page.tsx`**

Landing page with:
- Hero section explaining Dev-Verse City
- Login with GitHub button
- Example city preview (static image or demo)

**File: `src/app/login/page.tsx`**

Login page with GitHub OAuth flow.

**Flow:**
1. User lands on `/`
2. Clicks "Login with GitHub"
3. OAuth popup → grants access
4. Redirects to `/city/jhlee0409` (their username)
5. If city doesn't exist yet, triggers generation pipeline

**Acceptance criteria:**
- Landing page is visually appealing
- Login flow completes without errors
- After login, redirects to user's city
- Handles login errors gracefully

---

### Task 4.7: Error Boundary Component
**Complexity:** S | **Dependencies:** Task 4.1

**File: `src/components/city/CityErrorBoundary.tsx`**

Create a React Error Boundary wrapping the PixiJS canvas to gracefully handle rendering crashes.

```typescript
'use client';

import { Component, ReactNode, ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class CityErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('CityCanvas crashed:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div className="flex items-center justify-center h-full bg-gray-900 text-white">
          <div className="text-center p-8">
            <h2 className="text-xl font-bold mb-2">City rendering failed</h2>
            <p className="text-gray-400 mb-4">{this.state.error?.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

Wrap `<CityCanvas>` in `CityPage` with `<CityErrorBoundary>`.

**Acceptance criteria:**
- PixiJS crashes do not crash the entire page
- User sees a friendly error message with a retry button
- Error details are logged to console for debugging

---

## Phase 5: Real-time Updates

### Task 5.1: GitHub Webhook Handler
**Complexity:** L | **Dependencies:** Phase 1

**File: `src/app/api/github/webhook/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createHmac } from 'crypto';

export async function POST(request: NextRequest) {
  // 1. Verify webhook signature
  const signature = request.headers.get('x-hub-signature-256');
  const body = await request.text();

  if (!verifySignature(body, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  // 2. Parse event type
  const event = request.headers.get('x-github-event');
  const payload = JSON.parse(body);

  // 3. Handle based on event type
  switch (event) {
    case 'push':
      await handlePush(payload);
      break;
    case 'create':
      await handleCreate(payload);  // New repo/branch
      break;
    case 'star':
      await handleStar(payload);
      break;
    case 'fork':
      await handleFork(payload);
      break;
    case 'issues':
      await handleIssues(payload);
      break;
    case 'release':
      await handleRelease(payload);
      break;
    default:
      console.log(`Unhandled event: ${event}`);
  }

  return NextResponse.json({ received: true });
}

async function handlePush(payload: any) {
  // 1. Identify repo and user
  // 2. Update commit count in Firestore
  // 3. Trigger district regeneration
  // 4. Update activity level
}
```

**Steps to enable:**
1. In GitHub Settings > Webhooks > Add webhook
2. Payload URL: `https://dev-verse-city.web.app/api/github/webhook`
3. Content type: `application/json`
4. Secret: Generate and store in `.env.local` as `GITHUB_WEBHOOK_SECRET`
5. Events: push, create, star, fork, issues, release

**Acceptance criteria:**
- Webhook signature validation works
- Each event type updates the correct Firestore fields
- Invalid signatures are rejected with 401
- Unknown events are logged but don't error

---

### Task 5.2: Firestore Real-time Listeners
**Complexity:** M | **Dependencies:** Task 1.5

**File: `src/hooks/useCity.ts`**

```typescript
'use client';

import { useEffect, useState } from 'react';
import { onSnapshot, doc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { CityLayout, District } from '@/lib/city/types';

export function useCity(uid: string) {
  const [cityLayout, setCityLayout] = useState<CityLayout | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    // Subscribe to city layout changes
    const layoutUnsub = onSnapshot(
      doc(db, 'users', uid, 'city', 'layout'),
      (snapshot) => {
        if (snapshot.exists()) {
          setCityLayout(snapshot.data() as CityLayout);
        }
        setLoading(false);
      }
    );

    // Subscribe to repository changes
    const repoUnsub = onSnapshot(
      collection(db, 'users', uid, 'repositories'),
      (snapshot) => {
        // When repos change, districts may need regeneration
        // This is handled by Cloud Functions
      }
    );

    return () => {
      layoutUnsub();
      repoUnsub();
    };
  }, [uid]);

  return { cityLayout, districts, loading };
}
```

**Acceptance criteria:**
- UI updates within 2 seconds of Firestore change
- No memory leaks (unsubscribe on unmount)
- Handles document not found gracefully

---

### Task 5.3: Incremental City Updates
**Complexity:** M | **Dependencies:** Task 5.1, 5.2, Phase 2

**Implementation:** When a webhook triggers a data update:
1. Cloud Function updates repo data in Firestore
2. Cloud Function regenerates only the affected district
3. Firestore listener detects change
4. Frontend re-renders only the changed district
5. Optional: animate the change (building grows, crane appears)

**File: `functions/src/webhook-handler.ts`**

```typescript
export async function processWebhookEvent(
  event: string,
  payload: any,
  uid: string
): Promise<void> {
  const repoName = payload.repository?.name;
  if (!repoName) return;

  // 1. Fetch updated repo data from GitHub
  const updatedData = await fetchRepoData(uid, repoName);

  // 2. Update Firestore
  await updateRepoData(uid, repoName, updatedData);

  // 3. Regenerate district
  const cityAttributes = mapRepoToCityAttributes(updatedData);
  const district = generateDistrict(updatedData, cityAttributes, existingPosition);

  // 4. Generate any new assets needed
  await generateMissingAssets(district);

  // 5. Update district in Firestore (triggers real-time listener)
  await updateDistrict(uid, repoName, district);
}
```

**Acceptance criteria:**
- Push event updates commit count and may add crane decor
- Star event updates building height if threshold crossed
- New repo creates new district and expands city
- Updates complete within 10 seconds of webhook receipt

---

### Task 5.4: Local Webhook Testing Setup
**Complexity:** S | **Dependencies:** Task 5.1

Document and configure local webhook testing using cloudflared tunnels.

**Steps:**
1. Add npm script to `package.json`:
   ```json
   {
     "scripts": {
       "webhook:dev": "npx cloudflared tunnel --url http://localhost:3000"
     }
   }
   ```
2. Usage:
   ```bash
   # Terminal 1: Start dev server
   pnpm dev

   # Terminal 2: Start tunnel
   pnpm webhook:dev
   # Copy the generated URL (e.g., https://xxx.trycloudflare.com)
   ```
3. In GitHub Settings > Webhooks, set Payload URL to the tunnel URL + `/api/github/webhook`
4. Alternative: Use `ngrok http 3000` if cloudflared is not available

**Acceptance criteria:**
- `pnpm webhook:dev` starts a tunnel exposing localhost:3000
- GitHub webhook events reach the local dev server
- Documented in README or CONTRIBUTING.md

---

## Phase 6: Polish & Deploy

### Task 6.1: Firebase Hosting Deployment
**Complexity:** M | **Dependencies:** All previous phases

**Steps:**
1. Configure Next.js for Firebase framework-aware hosting:
   ```typescript
   // next.config.ts
   // NOTE: Do NOT set `output: 'export'` — Firebase framework-aware hosting
   // auto-detects Next.js and deploys SSR routes to Cloud Functions, while
   // static pages are served via CDN. This allows API routes to work.
   const nextConfig = {
     images: { unoptimized: true },
   };
   ```
2. Enable Firebase framework-aware hosting:
   ```bash
   firebase experiments:enable webframeworks
   firebase init hosting  # Select "Next.js" when prompted
   ```
3. Firebase will auto-generate the appropriate `firebase.json`. The hosting config will auto-detect Next.js and create Cloud Functions for server routes (API routes, SSR pages). Static pages are served via CDN.
4. Build and deploy:
   ```bash
   firebase deploy
   ```
5. Set up custom domain if desired.

**Acceptance criteria:**
- `firebase deploy` succeeds (framework-aware hosting handles both static and SSR routes)
- Site is accessible at `https://dev-verse-city.web.app`
- All routes work including API routes (SSR routes deployed as Cloud Functions)
- HTTPS enabled by default

---

### Task 6.2: Performance Optimization
**Complexity:** L | **Dependencies:** Phase 4

**Optimizations to implement:**

1. **Viewport Culling:** (Moved to Task 4.2 as a core renderer feature — see `IsometricRenderer.isInViewport()` and `updateVisibility()`)

2. **Sprite Batching:** Use PixiJS Container with `sortableChildren` for efficient batch rendering

3. **Asset Preloading:** Load visible district assets first, then load remaining in background

4. **Texture Atlasing:** Combine common tiles into a single spritesheet to reduce draw calls
   ```typescript
   // Use PixiJS Spritesheet
   const spritesheet = new Spritesheet(baseTexture, spritesheetData);
   await spritesheet.parse();
   ```

5. **Level of Detail (LOD):** At low zoom levels, replace individual tiles with simplified district sprites

6. **Lazy Loading:** Load district details only when zoomed in enough

**Acceptance criteria:**
- 60fps with 50+ districts at any zoom level
- Initial load time < 3 seconds (after assets cached)
- Memory usage < 200MB for large cities

---

### Task 6.3: Loading States & Transitions
**Complexity:** M | **Dependencies:** Phase 4

**File: `src/components/ui/LoadingScreen.tsx`**

Multi-stage loading screen:
1. "Connecting to GitHub..." (data fetch)
2. "Surveying the land..." (city generation)
3. "Commissioning pixel artists..." (asset generation)
4. "Building your city..." (rendering)

Each stage shows progress percentage and fun pixel art animation.

**File: `src/components/city/CityTransitions.ts`**

Animations for city changes:
- District appear: tiles fade in from bottom to top
- Building grow: scale animation from 0 to full height
- New decor: pop-in animation with slight bounce
- Activity change: color shift animation

**Acceptance criteria:**
- Loading screen shows meaningful progress
- Transitions are smooth (no jarring jumps)
- All animations complete within 1 second

---

### Task 6.4: Share/Embed Feature
**Complexity:** S | **Dependencies:** Task 4.4

**File: `src/components/ui/ShareButton.tsx`**

- Copy shareable URL: `https://dev-verse-city.web.app/city/jhlee0409`
- Generate embed code: `<iframe src="..." width="800" height="600" />`
- Open Graph meta tags for social media previews
- Screenshot capability (render city to PNG using PixiJS extract)

**File: `src/app/city/[username]/layout.tsx`**

Add Open Graph meta tags:
```typescript
export async function generateMetadata({ params }: { params: { username: string } }) {
  return {
    title: `${params.username}'s Dev-Verse City`,
    description: `Explore ${params.username}'s GitHub repositories as an isometric pixel art city`,
    openGraph: {
      title: `${params.username}'s Dev-Verse City`,
      description: `A pixel art city built from GitHub repositories`,
      images: [`/api/og/${params.username}`],  // Dynamic OG image
    },
  };
}
```

**Acceptance criteria:**
- Share URL is copyable to clipboard
- Embed iframe works on external sites
- Social media previews show city name and description
- OG image is auto-generated

---

### Task 6.5: OG Image Generation
**Complexity:** M | **Dependencies:** Task 6.4

**File: `src/app/city/[username]/opengraph-image.tsx`**

Create a dynamic Open Graph image endpoint using Next.js `ImageResponse` for social media previews.

```typescript
import { ImageResponse } from 'next/og';
import { adminDb } from '@/lib/firebase/admin';

export const runtime = 'edge';
export const alt = 'Dev-Verse City Preview';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OGImage({
  params,
}: {
  params: { username: string };
}) {
  const { username } = params;

  // Fetch city narrative for the title
  // const narrative = await getCityNarrative(username);

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <h1 style={{ fontSize: 64, marginBottom: 16 }}>
          {username}&apos;s Dev-Verse City
        </h1>
        <p style={{ fontSize: 28, color: '#a0aec0' }}>
          GitHub repositories visualized as an isometric pixel art city
        </p>
      </div>
    ),
    { ...size }
  );
}
```

**Acceptance criteria:**
- Visiting `/city/[username]` generates a unique OG image per user
- Image includes the username and city name
- Image is 1200x630px (standard OG size)
- Renders within 5 seconds

---

### Task 6.6: Firestore Composite Indexes
**Complexity:** S | **Dependencies:** Task 1.5

**File: `firestore.indexes.json`**

Define required composite indexes for efficient queries.

```json
{
  "indexes": [
    {
      "collectionGroup": "repositories",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "primaryLanguage", "order": "ASCENDING" },
        { "fieldPath": "stars", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "repositories",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "isArchived", "order": "ASCENDING" },
        { "fieldPath": "updatedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "districts",
      "queryScope": "COLLECTION_GROUP",
      "fields": [
        { "fieldPath": "generatedAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

**Acceptance criteria:**
- `firebase deploy --only firestore:indexes` succeeds
- Queries used by the app do not trigger Firestore "index required" errors
- Collection group query on `districts` works across all users

---

## Critical Decision Log

| # | Decision | Rationale | Alternatives Considered |
|---|----------|-----------|------------------------|
| 1 | **Next.js 14 App Router** | Server components for data fetching, API routes for webhooks, best DX | Vite + React (no SSR), Remix |
| 2 | **PixiJS 8** for rendering | Best 2D performance, native sprite batching, large community | Three.js (overkill for 2D), Phaser (game-focused), Canvas API (too low-level) |
| 3 | **Firestore** as primary DB | Real-time listeners, Firebase ecosystem synergy, no server to manage | PostgreSQL (needs server), MongoDB Atlas (less real-time) |
| 4 | **32x32 tile size** | PixelLab default, good balance of detail vs performance | 16x16 (too small), 64x64 (too expensive to generate) |
| 5 | **5x5 district grid** | Matches original prompt requirements, enough space for building + decor | 3x3 (too cramped), 7x7 (too sparse, expensive) |
| 6 | **Spiral layout** for meta-grid | Important repos visible at center, natural growth pattern | Grid left-to-right (boring), random (chaotic) |
| 7 | **pnpm** package manager | Faster, disk efficient, strict dependency resolution | npm (slower), yarn (fine but pnpm preferred) |
| 8 | **Firebase Framework-Aware Hosting** (auto-deploys SSR routes to Cloud Functions) | Firebase Hosting is free, fast CDN, supports both static and SSR routes needed for API endpoints | Vercel (vendor lock-in), AWS (complex), Static export (incompatible with API routes) |
| 9 | **GitHub OAuth via Firebase Auth** | Single auth system, secure token storage | Direct OAuth (more code), NextAuth (extra dependency) |
| 10 | **Claude Sonnet** for narrative | Good quality at reasonable cost, fast generation | Claude Opus (expensive), GPT-4 (different ecosystem) |
| 11 | **Zustand** for state management | Lightweight, simple, works with React 18+ | Redux (too heavy), Jotai (similar, less popular), Context API (prop drilling) |

---

## Risk Register

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| 1 | **PixelLab API unavailable/slow** | Medium | High | Implement fallback static tiles in `public/fallback-tiles/`. Cache all generated assets aggressively. |
| 2 | **GitHub API rate limiting** | Medium | Medium | Use GraphQL for bulk fetches (1-2 queries vs 50+ REST). Implement exponential backoff. Cache data in Firestore, sync every 6 hours. |
| 3 | **PixiJS performance with large cities** | Low | High | Viewport culling, LOD system, texture atlasing. Limit initial render to visible districts. |
| 4 | **Firebase costs escalate** | Low | Medium | Firestore reads are the main cost. Use caching, batch reads. Monitor usage dashboard. Free tier covers ~50K reads/day. |
| 5 | **PixelLab tile inconsistency** | Medium | Medium | Use `create_map_object` with `background_image` style matching to ensure visual consistency. Generate ground tiles first, then use them as style reference for buildings/decor. Use consistent `seed` values where reproducibility is needed. Visual QA step. |
| 6 | **OAuth token expiry** | Low | Medium | Firebase handles token refresh. Implement re-auth flow if token is invalid during API calls. |
| 7 | **City layout looks bad** | Medium | Medium | Extensive testing of layout algorithm with edge cases (1 repo, 100 repos, all tiny repos). Manual override capability. |
| 8 | **Webhook delivery failures** | Low | Low | GitHub retries webhooks. Scheduled sync (every 6 hours) as fallback. Manual sync button in UI. |
| 9 | **Large city rendering OOM** | Low | High | Implement sprite pooling, destroy off-screen sprites, lazy load district assets. Memory budget monitoring. |
| 10 | **PixelLab cost overrun** | Low | Medium | ~$0.01 per tile, ~$1-2 for full city. Cache everything. Budget alert at $10. Only regenerate changed assets. |

---

## Dependency Graph

```
Phase 0 (Setup)
  ├── 0.1 Init Next.js ──────────────────────┐
  ├── 0.2 Setup Firebase ──────┐              │
  │     └── 0.3 Firebase Config┤              │
  │     └── 0.6 Firestore Rules┘              │
  ├── 0.4 GitHub OAuth ────────────────────────┤
  ├── 0.5 PixelLab Config ─────────────────────┤
  └── 0.7 Env Var Validation ◄── 0.2 ─────────┤
                                               │
Phase 1 (Data Pipeline) ◄─────────────────────┘
  ├── 1.1 GitHub Client ──┐
  ├── 1.2 GraphQL Queries ┤
  ├── 1.3 Normalizer ─────┤
  ├── 1.4 Data Collector ◄┘
  ├── 1.5 Firestore CRUD ◄── 0.3
  └── 1.6 Scheduled Sync ◄── 1.4, 1.5
                               │
Phase 2 (City Engine) ◄───────┘
  ├── 2.1 Type Definitions ──┐
  ├── 2.2 Metrics Mapper ◄──┤
  ├── 2.3 District Generator ◄── 2.2
  ├── 2.4 Meta-Grid Layout ◄── 2.3
  ├── 2.5 Road Connector ◄── 2.4
  └── 2.6 Narrative Gen ◄── 2.4      (uses CityLayout from meta-grid)
                               │
Phase 3 (Assets) ◄────────────┘
  ├── 3.1 Asset Types ──────┐
  ├── 3.2 Asset Cache ◄────┤
  ├── 3.3 Asset Generator ◄── 3.1, 3.2, 0.5
  └── 3.4 Common Tileset ◄── 3.3
                               │
Phase 4 (Frontend) ◄──────────┘
  ├── 4.1 PixiJS Setup ──────┐
  ├── 4.2 Isometric Renderer ◄── 4.1 (includes viewport culling)
  ├── 4.3 Viewport Manager ◄── 4.2
  ├── 4.4 City Page ◄── 4.3
  ├── 4.5 UI Components ◄── 4.4
  ├── 4.6 Landing & Login ◄── 0.4
  └── 4.7 Error Boundary ◄── 4.1
                               │
Phase 5 (Real-time) ◄─────────┘
  ├── 5.1 Webhook Handler
  ├── 5.2 Firestore Listeners
  ├── 5.3 Incremental Updates ◄── 5.1, 5.2
  └── 5.4 Local Webhook Testing ◄── 5.1
                               │
Phase 6 (Polish) ◄────────────┘
  ├── 6.1 Firebase Deploy
  ├── 6.2 Performance Optimization
  ├── 6.3 Loading & Transitions
  ├── 6.4 Share/Embed
  ├── 6.5 OG Image Generation ◄── 6.4
  └── 6.6 Firestore Indexes ◄── 1.5
```

---

## Estimated Timeline

| Phase | Tasks | Complexity | Estimated Time |
|-------|-------|-----------|----------------|
| Phase 0 | 7 tasks | S-M | 3-4 hours |
| Phase 1 | 6 tasks | S-L | 4-6 hours |
| Phase 2 | 6 tasks | S-XL | 6-8 hours |
| Phase 3 | 4 tasks | S-L | 3-4 hours |
| Phase 4 | 7 tasks | S-XL | 10-14 hours |
| Phase 5 | 4 tasks | S-L | 4-6 hours |
| Phase 6 | 6 tasks | S-M | 6-8 hours |
| **Total** | **40 tasks** | | **50-70 hours** |

---

## Commit Strategy

| Commit Point | Description |
|-------------|-------------|
| After Phase 0 | `feat: initialize project with Next.js, Firebase, and auth setup` |
| After Task 1.4 | `feat: implement GitHub data collection pipeline` |
| After Task 1.6 | `feat: add Firestore storage and scheduled sync` |
| After Task 2.3 | `feat: implement city generation engine with district layouts` |
| After Task 2.6 | `feat: add meta-grid layout and AI narrative generation` |
| After Task 3.4 | `feat: implement PixelLab asset generation pipeline` |
| After Task 4.3 | `feat: add PixiJS isometric renderer with viewport controls` |
| After Task 4.6 | `feat: complete frontend with UI components and login flow` |
| After Phase 5 | `feat: add real-time updates via GitHub webhooks` |
| After Phase 6 | `feat: polish, optimize, and deploy to Firebase Hosting` |

---

## Revision Log

### Rev 1 (2026-02-08) - Architect Review
- FIXED: Static export → Firebase framework-aware hosting (SSR support)
- FIXED: Removed @pixi/react (React 19 incompatible with Next.js 14)
- FIXED: PixelLab API endpoints updated to match actual API
- FIXED: GitHub OAuth scope reduced (repo → public_repo)
- FIXED: GitHub token removed from Firestore (security)
- FIXED: District storage flattened for query efficiency
- FIXED: Asset manifest document added for batch loading
- FIXED: Viewport culling moved to Phase 4 (core feature)
- ADDED: Tasks 0.7, 4.7, 5.4, 6.5, 6.6
- FIXED: Layer-based rendering instead of single sorted container
- FIXED: Task 2.6 dependency corrected (2.2 → 2.4)
- UPDATED: Time estimate 30-40h → 50-70h

### Rev 2 (2026-02-08) - PixelLab MCP Verification
- FIXED: Replaced REST API wrapper with MCP direct tool calls
- FIXED: Added `create_map_object` for buildings/decorations (transparent bg, up to 400px)
- FIXED: Removed non-existent `createIsometricTileset` — individual tile generation only
- FIXED: Updated processing times (tiles: 10-20s, objects: 15-30s, not 2-3 min)
- FIXED: Updated all PixelLab parameters to match actual MCP tool signatures
- ADDED: Style matching workflow using background_image param
- ADDED: NPC character generation as stretch goal (create_character + animate_character)
- ADDED: Concurrency-controlled batch generation (5 parallel by default)
