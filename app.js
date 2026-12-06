const PLATFORMS = {
  'Crunchyroll': { color: '#f47521', icon: '🟠' },
  'Netflix': { color: '#e50914', icon: '🔴' },
  'Amazon Prime Video': { color: '#00a8e1', icon: '🔵' },
  'Prime Video': { color: '#00a8e1', icon: '🔵' },
  'Disney Plus': { color: '#113ccf', icon: '🔷' },
  'HIDIVE': { color: '#00b3a4', icon: '🟢' },
  'Hulu': { color: '#1ce783', icon: '💚' },
  'ADN': { color: '#7b2d8e', icon: '🟣' },
  'Wakanim': { color: '#ff0033', icon: '🔴' },
  'Funimation': { color: '#5b0bb5', icon: '🟪' }
};

let allAnimes = [];
let favorites = JSON.parse(localStorage.getItem('animeFavorites') || '[]');
let currentFilter = 'now';
let currentGenre = 'all';
let searchQuery = '';
let notified = JSON.parse(localStorage.getItem('animeNotified') || '{}');

async function fetchAnimes(type) {
  const grid = document.getElementById('grid');
  grid.innerHTML = '<div class="loader"><div class="spinner"></div><p>Chargement...</p></div>';
  try {
    let url = '';
    if (type === 'now') url = 'https://api.jikan.moe/v4/seasons/now?limit=24';
    else if (type === 'upcoming') url = 'https://api.jikan.moe/v4/seasons/upcoming?limit=24';
    else if (type === 'top') url = 'https://api.jikan.moe/v4/top/anime?limit=24&filter=airing';
    const res = await fetch(url);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    allAnimes = data.data.map(a => ({
      id: a.mal_id, title: a.title,
      image: a.images.jpg.large_image_url || a.images.jpg.image_url,
      synopsis: a.synopsis || 'Pas de description.',
      genres: a.genres.map(g => g.name).join(', ') || 'N/A',
      genreList: a.genres.map(g => g.name),
      score: a.score, episodes: a.episodes || '?',
      status: a.status, aired: a.aired?.string || 'Inconnue',
      startDate: a.aired?.from, streaming: a.streaming || [], type: a.type
    }));
    render();
    checkReleases();
  } catch (err) {
    grid.innerHTML = '<div class="empty">⚠️ Erreur de connexion<br><br><button onclick="fetchAnimes(\''+type+'\')" style="padding:10px 20px;background:#ff4081;border:none;color:#fff;border-radius:20px;cursor:pointer;">Réessayer</button></div>';
  }
}

function checkReleases() {
  const today = new Date(); today.setHours(0,0,0,0);
  favorites.forEach(favId => {
    const anime = allAnimes.find(a => a.id === favId);
    if (!anime || !anime.startDate) return;
    const release = new Date(anime.startDate); release.setHours(0,0,0,0);
    const diffDays = Math.floor((release - today) / (1000*60*60*24));
    if (diffDays === 0 && !notified[anime.id]) {
      showToast(`🎉 "${anime.title}" sort AUJOURD'HUI !`);
      sendBrowserNotif(`🎉 ${anime.title} est sorti !`);
      notified[anime.id] = true;
    } else if (diffDays === 1 && !notified[anime.id + '_tomorrow']) {
      showToast(`⏰ "${anime.title}" sort DEMAIN !`);
      sendBrowserNotif(`⏰ ${anime.title} sort demain !`);
      notified[anime.id + '_tomorrow'] = true;
    } else if (diffDays === 7 && !notified[anime.id + '_week']) {
      showToast(`📅 "${anime.title}" dans 1 semaine !`);
      notified[anime.id + '_week'] = true;
    }
  });
  localStorage.setItem('animeNotified', JSON.stringify(notified));
  updateStats();
}

function sendBrowserNotif(title) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title);
  }
}

function enableNotifs() {
  if ('Notification' in window) {
    Notification.requestPermission().then(p => {
      document.getElementById('notifBanner').classList.add('hidden');
      if (p === 'granted') showToast('✅ Notifications activées !');
    });
  }
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

function toggleFav(id, e) {
  if (e) e.stopPropagation();
  if (favorites.includes(id)) {
    favorites = favorites.filter(f => f !== id);
    showToast('Retiré des favoris');
  } else {
    favorites.push(id);
    showToast('❤️ Ajouté aux favoris !');
  }
  localStorage.setItem('animeFavorites', JSON.stringify(favorites));
  render();
  updateStats();
}

function getStatusInfo(anime) {
  if (!anime.startDate) return { label: anime.status || '?', cls: 'soon' };
  const today = new Date(); today.setHours(0,0,0,0);
  const rel = new Date(anime.startDate); rel.setHours(0,0,0,0);
  const diff = Math.floor((rel - today) / (1000*60*60*24));
  if (anime.status === 'Currently Airing') return { label: 'En cours', cls: 'new' };
  if (anime.status === 'Finished Airing') return { label: 'Terminé', cls: 'out' };
  if (diff <= 7 && diff >= 0) return { label: 'Bientôt', cls: 'new' };
  return { label: 'À venir', cls: 'soon' };
}

function getMainPlatform(streaming) {
  if (!streaming || streaming.length === 0) return null;
  const priority = ['Crunchyroll', 'Netflix', 'Amazon Prime Video', 'Disney Plus', 'HIDIVE', 'ADN'];
  for (const p of priority) {
    const found = streaming.find(s => s.name.includes(p));
    if (found) return found;
  }
  return streaming[0];
}

function getPlatformStyle(name) {
  for (const key in PLATFORMS) {
    if (name.includes(key)) return PLATFORMS[key];
  }
  return { color: '#666', icon: '📺' };
}

function render() {
  const grid = document.getElementById('grid');
  let list = [...allAnimes];
  if (currentFilter === 'fav') {
    list = list.filter(a => favorites.includes(a.id));
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty">❤️ Aucun favori<br>Ajoute des animés !</div>';
      return;
    }
  }
  if (currentGenre !== 'all') list = list.filter(a => a.genreList.includes(currentGenre));
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(a => a.title.toLowerCase().includes(q));
  }
  if (list.length === 0) {
    grid.innerHTML = '<div class="empty">Aucun résultat</div>';
    return;
  }
  grid.innerHTML = list.map(a => {
    const s = getStatusInfo(a);
    const isFav = favorites.includes(a.id);
    const platform = getMainPlatform(a.streaming);
    const platStyle = platform ? getPlatformStyle(platform.name) : null;
    return `
      <div class="card" onclick="openModal(${a.id})">
        <div class="card-img" style="background-image:url('${a.image}')">
          <span class="badge ${s.cls}">${s.label}</span>
          ${a.score ? `<span class="score">⭐ ${a.score}</span>` : ''}
          <button class="fav-btn ${isFav?'active':''}" onclick="toggleFav(${a.id}, event)">${isFav?'❤️':'🤍'}</button>
          ${platform ? `<div class="platform-badge" style="background:${platStyle.color};color:#fff;">${platStyle.icon} ${platform.name}</div>` : ''}
        </div>
        <div class="card-body">
          <h3>${a.title}</h3>
          <div class="genre">${a.genres.substring(0, 35)}${a.genres.length > 35 ? '...' : ''}</div>
          <div class="date">📅 ${a.aired}</div>
        </div>
      </div>`;
  }).join('');
  updateStats();
}

function openModal(id) {
  const a = allAnimes.find(x => x.id === id);
  if (!a) return;
  const s = getStatusInfo(a);
  const isFav = favorites.includes(a.id);
  const platformsHtml = a.streaming && a.streaming.length > 0 ? `
    <div class="platforms-list">
      ${a.streaming.map(p => {
        const style = getPlatformStyle(p.name);
        return `<a href="${p.url}" target="_blank" class="platform-chip" style="background:${style.color};">${style.icon} ${p.name}</a>`;
      }).join('')}
    </div>` : '<p style="opacity:0.6;">📺 Aucune plateforme renseignée</p>';
  document.getElementById('modalBody').innerHTML = `
    <img src="${a.image}" class="modal-img" alt="${a.title}">
    <h2>${a.title}</h2>
    <p><strong>🎭 Genres :</strong> ${a.genres}</p>
    <p><strong>📅 Sortie :</strong> ${a.aired} <span class="badge ${s.cls}" style="display:inline-block;margin-left:8px;">${s.label}</span></p>
    <p><strong>🎬 Épisodes :</strong> ${a.episodes}</p>
    ${a.score ? `<p><strong>⭐ Note :</strong> ${a.score}/10</p>` : ''}
    <p style="margin-top:12px;"><strong>Synopsis :</strong></p>
    <p>${a.synopsis}</p>
    <div style="margin-top:15px;"><strong>📺 Plateformes :</strong>${platformsHtml}</div>
    <button onclick="toggleFav(${a.id}, event); openModal(${a.id});" style="margin-top:15px;background:${isFav?'#ff4081':'transparent'};color:#fff;border:2px solid #ff4081;padding:10px 20px;border-radius:20px;cursor:pointer;font-weight:600;">
      ${isFav?'❤️ Retirer':'🤍 Ajouter aux favoris'}
    </button>
  `;
  document.getElementById('modal').classList.add('show');
}

function closeModal() { document.getElementById('modal').classList.remove('show'); }

function updateStats() {
  document.getElementById('totalCount').textContent = allAnimes.length;
  document.getElementById('favCount').textContent = favorites.length;
  document.getElementById('notifCount').textContent = Object.keys(notified).length;
}

document.querySelectorAll('nav button').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    currentFilter = b.dataset.filter;
    if (['now', 'upcoming', 'top'].includes(currentFilter)) fetchAnimes(currentFilter);
    else render();
  };
});
document.querySelectorAll('.filter-btn').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    currentGenre = b.dataset.genre;
    render();
  };
});
document.getElementById('searchInput').addEventListener('input', e => { searchQuery = e.target.value; render(); });
document.getElementById('modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

if ('Notification' in window && Notification.permission === 'default') {
  document.getElementById('notifBanner').classList.remove('hidden');
}

fetchAnimes('now');
setInterval(checkReleases, 3600000);