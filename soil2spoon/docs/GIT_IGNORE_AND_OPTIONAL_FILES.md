# Git: what to push vs what to ignore

This project uses **two** Git ignore files: [`.gitignore`](../.gitignore) at the repo root (frontend / shared) and [`backend/.gitignore`](../backend/.gitignore) for Java/Maven paths. Prefer this doc plus those files over memorizing paths.

---

## What to push to GitHub

**Source and definitions**

- **Frontend:** `src/`, `public/`, `index.html`, Vite/Tailwind/ESLint configs, `package.json`, **`package-lock.json`** (so installs are reproducible).
- **Backend:** `backend/src/`, **`backend/pom.xml`**, **Maven Wrapper** (`backend/mvnw`, `backend/mvnw.cmd`, `backend/.mvn/`) unless your team excludes the wrapper deliberately.
- **Shared:** `.gitignore`, `Dockerfile`(s), `docker-compose*.yml`, **`/.env.example`**, CI config under `.github/workflows/` when you add it.

**Documentation**

- Root [`README.md`](../README.md) and everything under [`docs/`](README.md) you intend to share (deployment guides, API docs, etc.).

**Practice**

- Commit **templates** (`*.example`, documented env var names)—not real `.env` values.
- Optionally commit **`.vscode/extensions.json`** (root `.gitignore` allows it) so teammates get the same recommended extensions.

---

## Do not push to GitHub

These contain secrets, build output, or local/IDE data. They are (or should be) in `.gitignore`. **Never commit them.**

| File or folder | Reason |
|----------------|--------|
| **`.env`** (project root) | Holds secrets: `SUPABASE_DB_PASSWORD`, `JWT_SECRET`, `APP_ADMIN_*`, `GOOGLE_GEOCODING_API_KEY`, etc. |
| **`.env.local`**, **`.env.*.local`** | Same as above; local overrides. |
| **`backend/.env`**, **`backend/.env.local`**, **`backend/*.env`** | Backend secrets (DB, JWT, admin, etc.). |
| **`node_modules/`** | NPM dependencies; reinstall with `npm install`. |
| **`dist/`**, **`dist-ssr/`** | Frontend build output; regenerate with `npm run build`. |
| **`backend/target/`** | Maven build output and JAR; regenerate with `mvn package`. |
| **`logs/`**, **`*.log`** | Log files. |
| **`.idea/`**, **`.vscode/`** (except allowed) | IDE settings; often machine-specific. (Root `.gitignore` keeps `.vscode/extensions.json` so recommended extensions can be shared.) |
| **`.DS_Store`**, **`*.suo`**, **`*.sln`**, **`*.sw?`** | OS/editor cruft. |
| **`.ai/`** (if present) | Local AI/terminal output; not part of the app. |

**Check before pushing:**  
- Run `git status` and make sure no `.env` or `backend/target/` or `node_modules/` is staged.  
- Use `.env.example` (and `backend` / `deploy` examples) as templates; never commit real keys.
- Before important pushes, skim staged text for obvious secrets (e.g. long random strings that look like API keys, `password=`, `BEGIN PRIVATE KEY`).

---

## Gray areas (your team’s choice)

| Topic | Guidance |
|--------|----------|
| **Coverage / test artifacts** | Folders like `coverage/`—often ignored; commit only if you want snapshots in-repo (uncommon). |
| **Large binaries** | Prefer [Git LFS](https://git-lfs.com/) or external storage so the repo stays small. |
| **Database dumps** | Never commit dumps with **real/production** customer data; sample fixtures are OK only if sanitized and deliberate. |

---

## Not required (optional or disposable)

These can be omitted from the repo or deleted locally without breaking the app. You can add more of them to `.gitignore` if you want.

| File or folder | Notes |
|----------------|--------|
| **`.ai/`** | E.g. `.ai/terminal/` for command output. Safe to add to `.gitignore` and not push. |
| **`deploy/.env`** | If you use Docker/deploy env files, keep them local; don’t commit. |
| **`*.local`** | Local overrides (Vite, etc.); usually already ignored. |
| **`.vscode/`** (except `extensions.json`) | Workspace settings; optional to share. |
| **`backend/.idea/`** | IntelliJ project; not needed for build or deploy. |
| **`docs/`** | Documentation is useful to push (e.g. `GOING_LIVE.md`, `PAYMENT_GATEWAY.md`). Only exclude if you keep truly private notes here. |
| **Root [`README.md`](../README.md)**, **[`docs/README.md`](README.md)**, **[`docs/backend/README.md`](backend/README.md)** | Required for others to run the project; do push. |
| **`.env.example`** | Template without secrets; **do push** so others know which env vars to set. |

---

## Summary

- **Push:** Application source (`src/`, `backend/src/`), lockfiles (`package-lock.json`), `pom.xml` and Maven wrapper, tracked Spring config that follows the project convention (secrets only via env in production — see [backend README](backend/README.md)), `Dockerfile`, `.gitignore`, `.env.example`, root `README.md`, and shared `docs/`.
- **Do not push:** Secrets (`.env`, `.env.local`, `backend/.env`), build output (`node_modules/`, `dist/`, `backend/target/`), IDE/OS noise, logs, local-only folders like `.ai/`, and real DB dumps with sensitive data.

---

## If these files have already been pushed

Use this to **stop tracking** them and (if they had secrets) **remove them from history**.

### Step 1: Stop tracking (keep files on your machine)

From the **project root**:

```bash
# Remove from Git index only; files stay on disk
git rm -r --cached .env .env.local 2>/dev/null || true
git rm -r --cached node_modules 2>/dev/null || true
git rm -r --cached dist 2>/dev/null || true
git rm -r --cached backend/target 2>/dev/null || true
git rm -r --cached .ai 2>/dev/null || true
git rm -r --cached .idea backend/.idea 2>/dev/null || true
```

Only run this for **paths that exist and are currently tracked**. If you get “fatal: pathspec ... did not match”, that path wasn’t tracked; skip it. Add or remove paths to match what you actually committed.

### Step 2: Commit the removal

```bash
git add .gitignore
git commit -m "Stop tracking .env, build output, and local folders"
```

Then push: `git push origin <your-branch>`.

After this, the files are **no longer tracked** in new commits. They still exist **in old commits**, so if they contained **secrets** (e.g. `.env`), do Step 3.

### Step 3: Remove from history (required if secrets were committed)

If **`.env` or any file with secrets** was ever committed, it remains in history and should be removed so it can’t be cloned or reverted.

**Option A — Remove a specific file from all commits (e.g. `.env`):**

```bash
git filter-branch --force --index-filter \
  "git rm -r --cached --ignore-unmatch .env backend/.env" \
  --prune-empty --tag-name-filter cat -- --all
```

**Option B — Use BFG Repo-Cleaner (simpler for many files):**

1. Install [BFG](https://rtyley.github.io/bfg-repo-cleaner/) (e.g. download the JAR).
2. Clone a fresh copy: `git clone --mirror https://github.com/youruser/soil2spoon.git soil2spoon-mirror && cd soil2spoon-mirror`
3. Run: `java -jar bfg.jar --delete-files .env` (repeat for other secret filenames if needed).
4. Run: `git reflog expire --expire=now --all && git gc --prune=now --aggressive`
5. Push: `git push --force` (from the mirror; then from your normal repo, force-push the updated branch).

**Option C — Nuclear: rewrite history with `git filter-repo` (if installed):**

```bash
git filter-repo --path .env --invert-paths
git filter-repo --path backend/.env --invert-paths
```

After rewriting history, **force-push** the affected branch:

```bash
git push origin <branch> --force
```

**Warning:** Force-pushing rewrites history. Anyone else who has cloned the repo will need to re-clone or reset their copy. Coordinate with them. Prefer doing this on a branch (e.g. `main`) when you’re the only one pushing.

### Step 4: Rotate any exposed secrets

If `.env` (or similar) was ever in the repo, assume its contents are **compromised**:

- Change **Supabase** database password (Supabase Dashboard → Project Settings → Database).
- Generate a new **JWT_SECRET** and set it everywhere (local `.env`, Railway/Render, etc.).
- If you used **APP_ADMIN_EMAIL** / **APP_ADMIN_PASSWORD**, change the admin password after redeploying with the new env.
- Regenerate or revoke any **GOOGLE_GEOCODING_API_KEY**, SMTP credentials, or other keys that were in the committed file.

Then update your local `.env` and deployment env vars with the new values.
