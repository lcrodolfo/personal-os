# Personal OS PWA

Responsive React/TypeScript implementation of Personal OS.

## Development

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. Local development uses the root path.

## GitHub Pages deployment

The production build is configured for the `/personal-os/` repository subdirectory.

1. Create a public GitHub repository named `personal-os`.
2. Initialize and push this project:

```sh
git init
git add .
git commit -m "Initial Personal OS deployment"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/personal-os.git
git push -u origin main
```

3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, select **GitHub Actions**.
5. In the **Actions** tab, run or verify `Deploy Personal OS to GitHub Pages`.

The public URL format is:

`https://YOUR-USERNAME.github.io/personal-os/`

Do not add secrets or private API credentials to this repository.

## Production

```sh
GITHUB_PAGES=true npm run build
npm run preview
```

On Windows PowerShell, use:

```powershell
$env:GITHUB_PAGES='true'; npm run build
npm run preview
```

Deploy over HTTPS for install and service-worker support.

## Local data

The PWA stores data in `localStorage` under `personal-os-v1`. Desktop and iPhone data do not synchronize until a remote database is implemented.

Use **Import desktop JSON** to migrate data from:

`%LOCALAPPDATA%\PersonalOS\personal-os.json`

## iPhone installation

Open the GitHub Pages URL in Safari, tap Share, then choose Add to Home Screen.

## Future phases

- Supabase authentication and live synchronization
- Web Push with server-side scheduling and VAPID
- Google Calendar OAuth and synchronization
- AI assistant backend
