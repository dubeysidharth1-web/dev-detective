const form = document.getElementById('search-form');
const input = document.getElementById('username-input');
const battleCheckbox = document.getElementById('battle-checkbox');
const battleForm = document.getElementById('battle-form');
const usernameA = document.getElementById('username-a');
const usernameB = document.getElementById('username-b');
const battleBtn = document.getElementById('battle-btn');
const statusEl = document.getElementById('status');
const profileContainer = document.getElementById('profile-container');

form.addEventListener('submit', e => {
  e.preventDefault();
  const username = input.value.trim();
  if (!username) return showError('Please enter a username');
  fetchAndRenderUser(username);
});

battleCheckbox.addEventListener('change', e => {
  battleForm.style.display = e.target.checked ? 'flex' : 'none';
});

battleBtn.addEventListener('click', () => {
  const a = usernameA.value.trim();
  const b = usernameB.value.trim();
  if (!a || !b) return showError('Enter both usernames for Battle Mode');
  runBattle(a, b);
});

function getAuthHeaders(){
  const token = localStorage.getItem('GITHUB_PAT');
  return token ? { Authorization: `token ${token}` } : {};
}

async function fetchAndRenderUser(username){
  clearUI();
  showLoading(true);
  try{
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers: getAuthHeaders() });
    if (res.status === 404) return showNotFound(username);
    if (!res.ok) throw new Error(`Network error: ${res.status}`);
    const user = await res.json();
    renderProfile(user);

    // Phase 2: fetch repos and render top 5 latest
    if (user.repos_url){
      const reposRes = await fetch(`${user.repos_url}?sort=created&per_page=5`, { headers: getAuthHeaders() });
      if (reposRes.ok){
        const repos = await reposRes.json();
        renderRepos(repos);
      }
    }
  }catch(err){
    showError(err.message || 'Something went wrong');
  }finally{
    showLoading(false);
  }
}

async function runBattle(userA, userB){
  clearUI();
  showLoading(true);
  try{
    const headers = { headers: getAuthHeaders() };
    // fetch both user profiles in parallel
    const [resA, resB] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(userA)}`, headers),
      fetch(`https://api.github.com/users/${encodeURIComponent(userB)}`, headers)
    ]);

    if (resA.status === 404 || resB.status === 404){
      const missing = resA.status === 404 ? userA : userB;
      return showNotFound(missing);
    }
    if (!resA.ok || !resB.ok) throw new Error('Network error during Battle fetch');

    const [userObjA, userObjB] = await Promise.all([resA.json(), resB.json()]);

    // fetch repos for both users (per_page=100 to gather most repos)
    const [reposARes, reposBRes] = await Promise.all([
      fetch(`${userObjA.repos_url}?per_page=100`, headers),
      fetch(`${userObjB.repos_url}?per_page=100`, headers)
    ]);

    const reposA = reposARes.ok ? await reposARes.json() : [];
    const reposB = reposBRes.ok ? await reposBRes.json() : [];

    const starsA = Array.isArray(reposA) ? reposA.reduce((s,r)=>s+(r.stargazers_count||0),0) : 0;
    const starsB = Array.isArray(reposB) ? reposB.reduce((s,r)=>s+(r.stargazers_count||0),0) : 0;

    renderBattleResults(userObjA, userObjB, starsA, starsB);

  }catch(err){
    showError(err.message || 'Battle failed');
  }finally{
    showLoading(false);
  }
}

function clearUI(){
  statusEl.textContent = '';
  profileContainer.innerHTML = '';
}

function showLoading(on){
  statusEl.innerHTML = on ? '<span class="spinner" aria-hidden="true"></span> Loading...' : '';
}

function showNotFound(username){
  statusEl.innerHTML = `<span class="error">User "${username}" not found.</span>`;
  profileContainer.innerHTML = '';
}

function showError(msg){
  statusEl.innerHTML = `<span class="error">${escapeHtml(msg)}</span>`;
}

function renderProfile(user){
  const joined = formatDate(user.created_at);
  const portfolio = user.blog ? `<a href="${escapeHtml(user.blog)}" target="_blank" rel="noopener">${escapeHtml(user.blog)}</a>` : '—';
  profileContainer.innerHTML = `
    <div class="profile">
      <img class="avatar" src="${escapeHtml(user.avatar_url)}" alt="${escapeHtml(user.login)} avatar">
      <div class="meta">
        <h2>${escapeHtml(user.name || user.login)}</h2>
        <p>${escapeHtml(user.bio || '')}</p>
        <p class="muted">Joined: ${joined} • Portfolio: ${portfolio}</p>
      </div>
    </div>
    <div id="repos" class="repos"></div>
  `;
}

function renderRepos(repos){
  const el = document.getElementById('repos');
  if (!repos || repos.length === 0) return;
  el.innerHTML = '<h3>Latest Repositories</h3>' + repos.map(r => `
    <div class="repo">
      <a href="${escapeHtml(r.html_url)}" target="_blank" rel="noopener">${escapeHtml(r.name)}</a>
      <div class="meta muted">${escapeHtml(r.description || '')}</div>
    </div>
  `).join('');
}

function renderBattleResults(a, b, starsA, starsB){
  const winnerA = starsA > starsB;
  const winnerB = starsB > starsA;
  profileContainer.innerHTML = `
    <div class="profiles">
      <div class="profile ${winnerA? 'winner':''} ${!winnerA && starsA<starsB? 'loser':''}">
        <img class="avatar" src="${escapeHtml(a.avatar_url)}" alt="${escapeHtml(a.login)} avatar">
        <div class="meta"><h2>${escapeHtml(a.name || a.login)}</h2>
          <p>${escapeHtml(a.bio||'')}</p>
          <p class="muted">Total Stars: ${starsA}</p>
        </div>
      </div>
      <div class="profile ${winnerB? 'winner':''} ${!winnerB && starsB<starsA? 'loser':''}">
        <img class="avatar" src="${escapeHtml(b.avatar_url)}" alt="${escapeHtml(b.login)} avatar">
        <div class="meta"><h2>${escapeHtml(b.name || b.login)}</h2>
          <p>${escapeHtml(b.bio||'')}</p>
          <p class="muted">Total Stars: ${starsB}</p>
        </div>
      </div>
    </div>
  `;
}

function formatDate(iso){
  if (!iso) return '—';
  const d = new Date(iso);
  const opts = { day: '2-digit', month: 'short', year: 'numeric' };
  return d.toLocaleDateString(undefined, opts);
}

function escapeHtml(s){
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
