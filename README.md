# Dev-Detective — GitHub Profile Search

Static vanilla-JS client to search GitHub users, render a profile card, and show the top 5 latest repositories.

Quick start

1. Open `index.html` in a browser, or serve the folder with a simple server:

```powershell
# from the project folder
python -m http.server 8000
# then open http://localhost:8000
```

2. (Optional) To avoid GitHub rate limits, create a Personal Access Token and store it in the browser console:

```javascript
localStorage.setItem('GITHUB_PAT', 'ghp_xxx...');
```

Files

- `index.html` — app UI
- `styles.css` — styles and spinner
- `app.js` — fetch logic, rendering, and date formatting
- `Prompts.md` — AI prompts and notes

Next steps (suggested)

- Add Battle Mode (Promise.all) for two-user comparison
- Deploy to Vercel/Netlify and add the live link to the submission
- Record a 2-minute QA demo showing Loading and 404 states
