/* ============================================================
               FILE: js/ultra-main.js
               ============================================================ */

        // ---- APP STATE ----
        const APP = {
            version: '2.0.0',
            music: [],
            movies: [],
            storage: [],
            downloads: [],
            playlist: [],
            favorites: [],
            history: [],
            settings: {
                volume: 0.7,
                quality: 'medium',
                autoPlay: true,
                videoQuality: '720p',
                storageLimit: 1000,
                autoClean: true,
                offlineMode: false,
                wifiOnly: true,
                theme: 'dark',
                animations: true,
            },
            currentView: 'dashboard',
            currentTrack: null,
            currentVideo: null,
            isPlaying: false,
            isVideoPlaying: false,
            isOffline: false,
            eqValues: new Array(10).fill(0),
            bgSetting: 'default',
        };

        // ---- DOM REFS ----
        const $ = (s) => document.querySelector(s);
        const $$ = (s) => document.querySelectorAll(s);

        const mainContent = $('#mainContent');
        const sidebar = $('#sidebar');
        const navToggle = $('#navToggle');
        const brandLink = $('#brandLink');
        const navLinks = $$('.nav-links a[data-view]');
        const sidebarLinks = $$('#sidebarLinks a[data-view]');
        const searchInput = $('#searchInput');
        const themeToggle = $('#themeToggle');
        const uploadBtn = $('#uploadBtn');
        const offlineBanner = $('#offlineBanner');
        const notificationContainer = $('#notificationContainer');
        const modalOverlay = $('#modalOverlay');
        const modalClose = $('#modalClose');
        const modalCancel = $('#modalCancel');
        const modalConfirm = $('#modalConfirm');
        const shortcutsHint = $('#shortcutsHint');

        // ---- UTILITY FUNCTIONS ----
        function formatTime(seconds) {
            if (!seconds || isNaN(seconds)) return '0:00';
            const m = Math.floor(seconds / 60);
            const s = Math.floor(seconds % 60);
            return `${m}:${s.toString().padStart(2, '0')}`;
        }

        function formatSize(bytes) {
            if (bytes === 0) return '0 B';
            const k = 1024;
            const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
        }

        function generateId() {
            return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        }

        function getFileExtension(filename) {
            return filename.split('.').pop().toLowerCase();
        }

        function isAudioFile(ext) {
            return ['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'wma'].includes(ext);
        }

        function isVideoFile(ext) {
            return ['mp4', 'webm', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'm4v'].includes(ext);
        }

        function isSubtitleFile(ext) {
            return ['srt', 'vtt', 'ass', 'ssa'].includes(ext);
        }

        function renderIcon(name, filled = false) {
            const fill = filled ? 'currentColor' : 'none';
            return `<svg class="icon" aria-hidden="true" focusable="false" style="fill:${fill}"><use href="#i-${name}"></use></svg>`;
        }

        const HERO_MEDIA = Object.freeze({
            video: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
            image: 'images/hero-poster.svg',
        });

        function initHeroMedia() {
            const layer = document.querySelector('.hero-media-layer');
            const poster = document.getElementById('heroMediaPoster');
            const video = document.getElementById('heroMediaVideo');
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            if (!layer || !poster || !video) return;

            poster.src = HERO_MEDIA.image;
            video.poster = HERO_MEDIA.image;

            let loadScheduled = false;
            let videoLoaded = false;
            const loadVideo = () => {
                loadScheduled = false;
                if (videoLoaded || reducedMotion.matches || navigator.connection?.saveData ||
                    typeof video.canPlayType !== 'function' || !video.canPlayType('video/mp4')) return;

                videoLoaded = true;
                video.src = HERO_MEDIA.video;
                video.load();
                video.addEventListener('canplay', () => {
                    if (reducedMotion.matches) return;
                    Promise.resolve(video.play()).then(() => {
                        layer.classList.add('is-playing');
                    }).catch(() => {
                        layer.classList.remove('is-playing');
                    });
                }, { once: true });
                video.addEventListener('error', () => layer.classList.remove('is-playing'), { once: true });
            };

            const scheduleVideo = () => {
                if (loadScheduled || videoLoaded || reducedMotion.matches) return;
                loadScheduled = true;
                if ('requestIdleCallback' in window) {
                    window.requestIdleCallback(loadVideo, { timeout: 1800 });
                } else {
                    window.setTimeout(loadVideo, 700);
                }
            };

            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        observer.disconnect();
                        scheduleVideo();
                    }
                });
                observer.observe(layer);
            } else {
                scheduleVideo();
            }

            reducedMotion.addEventListener?.('change', (event) => {
                if (event.matches) {
                    video.pause();
                    layer.classList.remove('is-playing');
                } else {
                    scheduleVideo();
                }
            });
        }

        // ---- NOTIFICATIONS ----
        function notify(message, type = 'info', duration = 3500) {
            const icons = {
                info: '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-info"></use></svg>',
                success: '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-check-circle"></use></svg>',
                error: '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x-circle"></use></svg>',
                warning: '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-alert-triangle"></use></svg>'
            };
            const el = document.createElement('div');
            el.className = `notification ${type}`;
            el.innerHTML = `
                <span class="icon">${icons[type] || '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-info"></use></svg>'}</span>
                <span class="msg">${message}<span class="sub">${new Date().toLocaleTimeString()}</span></span>
                <button class="close"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
            `;
            el.querySelector('.close').addEventListener('click', () => el.remove());
            notificationContainer.appendChild(el);
            setTimeout(() => {
                if (el.parentNode) el.remove();
            }, duration);
        }

        // ---- MODAL ----
        function showModal(title, bodyHTML, confirmText = 'Confirm', cancelText = 'Cancel') {
            return new Promise((resolve) => {
                $('#modalTitle').textContent = title;
                $('#modalBody').innerHTML = bodyHTML;
                $('#modalConfirm').textContent = confirmText;
                $('#modalCancel').textContent = cancelText;
                modalOverlay.classList.add('active');
                const cleanup = () => {
                    modalOverlay.classList.remove('active');
                    modalConfirm.removeEventListener('click', onConfirm);
                    modalCancel.removeEventListener('click', onCancel);
                    modalClose.removeEventListener('click', onCancel);
                    modalOverlay.removeEventListener('click', onOverlay);
                };
                const onConfirm = () => { cleanup();
                    resolve(true); };
                const onCancel = () => { cleanup();
                    resolve(false); };
                const onOverlay = (e) => { if (e.target === modalOverlay) onCancel(); };
                modalConfirm.addEventListener('click', onConfirm);
                modalCancel.addEventListener('click', onCancel);
                modalClose.addEventListener('click', onCancel);
                modalOverlay.addEventListener('click', onOverlay);
            });
        }

        // ---- STORAGE (IndexedDB) ----
        const DB_NAME = 'OtaraUltraDB';
        const DB_VERSION = 2;
        let db = null;

        function openDB() {
            return new Promise((resolve, reject) => {
                const req = indexedDB.open(DB_NAME, DB_VERSION);
                req.onupgradeneeded = (e) => {
                    const d = e.target.result;
                    if (!d.objectStoreNames.contains('music')) d.createObjectStore('music', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('movies')) d.createObjectStore('movies', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('storage')) d.createObjectStore('storage', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('playlist')) d.createObjectStore('playlist', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('favorites')) d.createObjectStore('favorites', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('history')) d.createObjectStore('history', { keyPath: 'id' });
                    if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
                    if (!d.objectStoreNames.contains('downloads')) d.createObjectStore('downloads', { keyPath: 'id' });
                };
                req.onsuccess = (e) => { db = e.target.result;
                    resolve(db); };
                req.onerror = (e) => { reject(e.target.error); };
            });
        }

        function dbPut(storeName, data) {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                const req = store.put(data);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
        }

        function dbGetAll(storeName) {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readonly');
                const store = tx.objectStore(storeName);
                const req = store.getAll();
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
        }

        function dbGet(storeName, id) {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readonly');
                const store = tx.objectStore(storeName);
                const req = store.get(id);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
        }

        function dbDelete(storeName, id) {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                const req = store.delete(id);
                req.onsuccess = () => resolve();
                req.onerror = () => reject(req.error);
            });
        }

        function dbClear(storeName) {
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                const req = store.clear();
                req.onsuccess = () => resolve();
                req.onerror = () => reject(req.error);
            });
        }

        // ---- SAVE / LOAD STATE ----
        async function saveState() {
            try {
                await dbPut('settings', { key: 'settings', value: APP.settings });
                await dbPut('settings', { key: 'bg', value: APP.bgSetting });
                await dbPut('settings', { key: 'eq', value: APP.eqValues });
                for (const item of APP.music) await dbPut('music', item);
                for (const item of APP.movies) await dbPut('movies', item);
                for (const item of APP.storage) await dbPut('storage', item);
                for (const item of APP.playlist) await dbPut('playlist', item);
                for (const item of APP.favorites) await dbPut('favorites', item);
                for (const item of APP.history) await dbPut('history', item);
                for (const item of APP.downloads) await dbPut('downloads', item);
            } catch (e) {
                console.warn('Save state error:', e);
            }
        }

        async function loadState() {
            try {
                const settings = await dbGet('settings', 'settings');
                if (settings) APP.settings = { ...APP.settings, ...settings.value };
                const bg = await dbGet('settings', 'bg');
                if (bg) APP.bgSetting = bg.value;
                const eq = await dbGet('settings', 'eq');
                if (eq) APP.eqValues = eq.value;

                APP.music = await dbGetAll('music');
                APP.movies = await dbGetAll('movies');
                APP.storage = await dbGetAll('storage');
                APP.playlist = await dbGetAll('playlist');
                APP.favorites = await dbGetAll('favorites');
                APP.history = await dbGetAll('history');
                APP.downloads = await dbGetAll('downloads');
            } catch (e) {
                console.warn('Load state error:', e);
            }
        }

        // ---- NAVIGATION ----
        function navigateTo(view) {
            $$('.tab-content').forEach(el => el.classList.remove('active'));
            const target = document.getElementById(`view-${view}`);
            if (target) target.classList.add('active');

            const allLinks = [...document.querySelectorAll('.nav-links a[data-view]')];
            allLinks.forEach(el => el.classList.remove('active'));
            allLinks.forEach(el => {
                if (el.dataset.view === view) el.classList.add('active');
            });

            APP.currentView = view;
            if (view === 'dashboard') renderDashboard();
            if (view === 'music') renderMusic();
            if (view === 'cinema') renderMovies();
            if (view === 'storage') renderStorage();
            if (view === 'downloads') renderDownloads();
            if (view === 'local-files') renderLocalFiles();
            if (view === 'playlist') renderPlaylistFull();
            if (view === 'favorites') renderFavoritesFull();
            if (view === 'history') renderHistory();
            if (view === 'equalizer') renderEqualizer();
            if (view === 'subtitle') renderSubtitles();
            if (view === 'import-export') {}
            if (view === 'bg-settings') renderBgSettings();
            if (view === 'settings') renderSettings();

            if (window.innerWidth <= 1024) sidebar.classList.remove('open');
            updateBadges();
            updateSidebarStats();
        }

        // ---- RENDER FUNCTIONS ----
        function renderDashboard() {
            document.getElementById('statMusic').textContent = APP.music.length;
            document.getElementById('statMovies').textContent = APP.movies.length;
            const totalSize = APP.storage.reduce((sum, f) => sum + (f.size || 0), 0);
            document.getElementById('statStorage').textContent = formatSize(totalSize);
            document.getElementById('statDownloads').textContent = APP.downloads.filter(d => d.status === 'completed')
                .length;
            document.getElementById('statFavorites').textContent = APP.favorites.length;
            document.getElementById('statHistory').textContent = APP.history.length;

            const recent = APP.history.slice(-6).reverse();
            const grid = document.getElementById('recentGrid');
            if (recent.length === 0) {
                grid.innerHTML =
                    `<div style="background:var(--bg-card);border-radius:var(--radius);padding:18px;text-align:center;border:1px solid var(--glass-border);">
                    <div style="font-size:36px;margin-bottom:6px;"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg></div>
                    <div style="font-size:14px;font-weight:500;">No recent</div>
                    <div style="font-size:12px;color:var(--text-muted);">Play something first</div>
                </div>`;
            } else {
                grid.innerHTML = recent.map(item => `
                    <div style="background:var(--bg-card);border-radius:var(--radius);padding:14px;text-align:center;border:1px solid var(--glass-border);cursor:pointer;" onclick="playHistoryItem('${item.id}')">
                        <div style="font-size:32px;margin-bottom:4px;">${item.type === 'music' ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg>'}</div>
                        <div style="font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.title || 'Untitled'}</div>
                        <div style="font-size:11px;color:var(--text-muted);">${new Date(item.timestamp).toLocaleDateString()}</div>
                    </div>
                `).join('');
            }
        }

        function renderMusic() {
            const grid = document.getElementById('musicGrid');
            if (APP.music.length === 0) {
                grid.innerHTML =
                    `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--text-muted);font-size:16px;">No music tracks. Upload some!</div>`;
                return;
            }
            grid.innerHTML = APP.music.map(track => `
                <div class="music-card-ultra" onclick="playMusicTrack('${track.id}')">
                    <div class="art"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg></div>
                    <div class="title">${track.title || 'Untitled'}</div>
                    <div class="artist">${track.artist || 'Unknown'}</div>
                    <div class="duration">${formatTime(track.duration)}</div>
                    ${APP.favorites.some(f => f.id === track.id && f.type === 'music') ? '<span class="badge-overlay"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-heart"></use></svg></span>' : ''}
                </div>
            `).join('');
            renderPlaylistFull();
            renderMusicFavorites();
        }

        function renderMusicFavorites() {
            const container = document.getElementById('musicFavoritesList');
            const favs = APP.favorites.filter(f => f.type === 'music');
            if (favs.length === 0) {
                container.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No favorite music yet</div>`;
                return;
            }
            container.innerHTML = favs.map(f => `
                <div class="fav-item">
                    <span class="icon"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg></span>
                    <span class="name">${f.title || 'Untitled'}</span>
                    <span class="type">Music</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="playMusicTrack('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                        <button class="btn btn-ghost btn-sm" onclick="removeFavorite('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderPlaylistFull() {
            const container = document.getElementById('playlistFullList');
            if (APP.playlist.length === 0) {
                container.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">Playlist is empty. Add some tracks!</div>`;
                return;
            }
            container.innerHTML = APP.playlist.map((item, idx) => `
                <div class="playlist-item">
                    <span class="index">${idx + 1}</span>
                    <span class="title">${item.title || 'Untitled'}</span>
                    <span style="color:var(--text-muted);font-size:12px;">${item.artist || 'Unknown'}</span>
                    <span class="duration">${formatTime(item.duration)}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="playPlaylistItem(${idx})"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                        <button class="btn btn-ghost btn-sm" onclick="removePlaylistItem(${idx})"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderMovies() {
            const grid = document.getElementById('movieGrid');
            if (APP.movies.length === 0) {
                grid.innerHTML =
                    `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--text-muted);font-size:16px;">No movies. Upload some!</div>`;
                return;
            }
            grid.innerHTML = APP.movies.map(movie => `
                <div class="movie-card-ultra" onclick="playMovie('${movie.id}')">
                    <div class="poster"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg></div>
                    <div class="title">${movie.title || 'Untitled'}</div>
                    <div class="year">${movie.year || 'Unknown'}</div>
                    ${APP.favorites.some(f => f.id === movie.id && f.type === 'movie') ? '<span class="badge-overlay"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-heart"></use></svg></span>' : ''}
                </div>
            `).join('');
            const container = document.getElementById('movieFavoritesList');
            const favs = APP.favorites.filter(f => f.type === 'movie');
            if (favs.length === 0) {
                container.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No favorite movies yet</div>`;
            } else {
                container.innerHTML = favs.map(f => `
                    <div class="fav-item">
                        <span class="icon"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg></span>
                        <span class="name">${f.title || 'Untitled'}</span>
                        <span class="type">Movie</span>
                        <div class="actions">
                            <button class="btn btn-ghost btn-sm" onclick="playMovie('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                            <button class="btn btn-ghost btn-sm" onclick="removeFavorite('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                        </div>
                    </div>
                `).join('');
            }
        }

        function renderStorage() {
            document.getElementById('storageTotalFiles').textContent = APP.storage.length;
            const totalSize = APP.storage.reduce((sum, f) => sum + (f.size || 0), 0);
            document.getElementById('storageTotalSize').textContent = formatSize(totalSize);
            document.getElementById('storageMusicCount').textContent = APP.music.length;
            document.getElementById('storageMovieCount').textContent = APP.movies.length;
            document.getElementById('storageOtherCount').textContent = APP.storage.length - APP.music.length - APP.movies
                .length;

            const limit = APP.settings.storageLimit === 0 ? 1 : APP.settings.storageLimit * 1024 * 1024;
            const pct = limit > 0 ? Math.min(100, (totalSize / limit) * 100) : 0;
            document.getElementById('storageUsageBar').style.width = pct + '%';

            const list = document.getElementById('storageFileList');
            if (APP.storage.length === 0) {
                list.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No files in storage</div>`;
                return;
            }
            list.innerHTML = APP.storage.map(f => `
                <div class="file-item">
                    <span class="icon">${isAudioFile(f.ext) ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg>' : isVideoFile(f.ext) ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-file"></use></svg>'}</span>
                    <span class="name">${f.name || 'Untitled'}</span>
                    <span class="size">${formatSize(f.size || 0)}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="storagePlay('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                        <button class="btn btn-danger btn-sm" onclick="storageDelete('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderDownloads() {
            const list = document.getElementById('downloadList');
            if (APP.downloads.length === 0) {
                list.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No downloads yet</div>`;
                return;
            }
            list.innerHTML = APP.downloads.map(d => `
                <div class="download-item">
                    <span class="icon">${d.status === 'completed' ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-check-circle"></use></svg>' : d.status === 'downloading' ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-download"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-pause"></use></svg>'}</span>
                    <div class="info">
                        <div class="name">${d.name || 'Untitled'}</div>
                        <div class="meta">${formatSize(d.size || 0)} · ${d.status}</div>
                    </div>
                    <div class="progress"><div class="bar" style="width:${d.progress || 0}%;"></div></div>
                    <span class="status">${d.status === 'completed' ? 'Done' : (d.progress || 0) + '%'}</span>
                    <div class="actions">
                        ${d.status === 'completed' ? `<button class="btn btn-ghost btn-sm" onclick="downloadPlay('${d.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>` : ''}
                        <button class="btn btn-ghost btn-sm" onclick="downloadRemove('${d.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
            document.getElementById('downloadBadge').textContent = APP.downloads.filter(d => d.status === 'completed')
                .length;
        }

        function renderLocalFiles() {
            const list = document.getElementById('localFileList');
            const files = APP.storage.filter(f => f.source === 'local');
            if (files.length === 0) {
                list.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:16px;">No local files loaded</div>`;
                return;
            }
            list.innerHTML = files.map(f => `
                <div class="file-item">
                    <span class="icon">${isAudioFile(f.ext) ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg>' : isVideoFile(f.ext) ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-file"></use></svg>'}</span>
                    <span class="name">${f.name || 'Untitled'}</span>
                    <span class="size">${formatSize(f.size || 0)}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="storagePlay('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                        <button class="btn btn-danger btn-sm" onclick="storageDelete('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderHistory() {
            const list = document.getElementById('historyList');
            if (APP.history.length === 0) {
                list.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No history yet</div>`;
                return;
            }
            list.innerHTML = APP.history.slice().reverse().map(item => `
                <div class="history-item">
                    <span class="icon">${item.type === 'music' ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg>'}</span>
                    <span class="name">${item.title || 'Untitled'}</span>
                    <span class="time">${new Date(item.timestamp).toLocaleString()}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="playHistoryItem('${item.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderEqualizer() {
            const inputs = document.querySelectorAll('#eqBands input');
            inputs.forEach((input, i) => {
                if (APP.eqValues[i] !== undefined) {
                    input.value = APP.eqValues[i];
                    const valSpan = input.closest('.band').querySelector('.value');
                    if (valSpan) valSpan.textContent = APP.eqValues[i];
                }
            });
        }

        function renderSubtitles() {
            const list = document.getElementById('subtitleList');
            const subs = APP.storage.filter(f => isSubtitleFile(f.ext));
            if (subs.length === 0) {
                list.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No subtitle files loaded</div>`;
                return;
            }
            list.innerHTML = subs.map(f => `
                <div class="sub-item">
                    <span class="name">${f.name || 'Untitled'}</span>
                    <span class="lang">${f.lang || 'en'}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="applySubtitle('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-subtitles"></use></svg> Apply</button>
                        <button class="btn btn-danger btn-sm" onclick="storageDelete('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        function renderBgSettings() {
            const options = document.querySelectorAll('#bgOptions .option');
            options.forEach(el => {
                el.classList.toggle('active', el.dataset.bg === APP.bgSetting);
            });
        }

        function renderSettings() {
            document.getElementById('settingsVolume').value = APP.settings.volume * 100;
            document.getElementById('settingsVolumeLabel').textContent = Math.round(APP.settings.volume * 100) + '%';
            document.getElementById('settingsQuality').value = APP.settings.quality;
            const autoPlayToggle = document.getElementById('settingsAutoPlay');
            autoPlayToggle.classList.toggle('active', APP.settings.autoPlay);
            document.getElementById('settingsVideoQuality').value = APP.settings.videoQuality;
            document.getElementById('settingsStorageLimit').value = APP.settings.storageLimit;
            const autoCleanToggle = document.getElementById('settingsAutoClean');
            autoCleanToggle.classList.toggle('active', APP.settings.autoClean);
            const offlineToggle = document.getElementById('settingsOfflineMode');
            offlineToggle.classList.toggle('active', APP.settings.offlineMode);
            const wifiToggle = document.getElementById('settingsWifiOnly');
            wifiToggle.classList.toggle('active', APP.settings.wifiOnly);
            document.getElementById('settingsTheme').value = APP.settings.theme;
            const animToggle = document.getElementById('settingsAnimations');
            animToggle.classList.toggle('active', APP.settings.animations);
        }

        // ---- UPDATE BADGES & SIDEBAR ----
        function updateBadges() {
            document.getElementById('storageBadge').textContent = APP.storage.length;
            document.getElementById('downloadBadge').textContent = APP.downloads.filter(d => d.status === 'completed')
                .length;
        }

        function updateSidebarStats() {
            const totalSize = APP.storage.reduce((sum, f) => sum + (f.size || 0), 0);
            document.getElementById('sidebarStorageUsed').textContent = formatSize(totalSize);
            document.getElementById('sidebarFileCount').textContent = APP.storage.length;
            const limit = APP.settings.storageLimit === 0 ? 1 : APP.settings.storageLimit * 1024 * 1024;
            const pct = limit > 0 ? Math.min(100, (totalSize / limit) * 100) : 0;
            document.getElementById('sidebarStorageFill').style.width = pct + '%';
        }

        // ---- MUSIC PLAYER ----
        const audio = new Audio();
        let audioQueue = [];
        let currentTrackIndex = -1;
        let isShuffled = false;
        let isRepeating = false;

        function playMusicTrack(id) {
            const track = APP.music.find(t => t.id === id);
            if (!track) { notify('Track not found', 'error'); return; }
            if (!track.data) { notify('Track data unavailable', 'error'); return; }
            APP.currentTrack = track;
            audio.src = track.data;
            audio.volume = APP.settings.volume;
            audio.play().then(() => {
                APP.isPlaying = true;
                updateMusicUI();
                addHistory('music', track.id, track.title || 'Untitled');
                saveState();
                notify(`Playing: ${track.title || 'Untitled'}`, 'success');
            }).catch(e => {
                notify('Error playing track: ' + e.message, 'error');
            });
        }

        function updateMusicUI() {
            const track = APP.currentTrack;
            if (track) {
                document.getElementById('nowPlayingTitle').textContent = track.title || 'Untitled';
                document.getElementById('nowPlayingArtist').textContent = track.artist || 'Unknown';
                document.getElementById('nowPlayingMeta').textContent = `${formatTime(track.duration || 0)} · ${track.bitrate || '128kbps'}`;
                document.getElementById('playPauseBtn').innerHTML = APP.isPlaying ? renderIcon('pause') : renderIcon('play');
                document.getElementById('playbackStatus').textContent = APP.isPlaying ? 'Playing' : 'Paused';
                document.getElementById('favBtn').innerHTML = renderIcon('heart', APP.favorites.some(f => f.id === track.id && f.type === 'music'));
                document.getElementById('nowPlayingArt').classList.toggle('playing', APP.isPlaying);
            }
            if (APP.isPlaying && audio.duration) {
                document.getElementById('currentTime').textContent = formatTime(audio.currentTime);
                document.getElementById('totalTime').textContent = formatTime(audio.duration);
                document.getElementById('progressSlider').value = (audio.currentTime / audio.duration) * 100;
            }
            updateVisualizer();
        }

        // ---- VISUALIZER ----
        const canvas = document.getElementById('visualizerCanvas');
        const ctx = canvas.getContext('2d');
        let audioContext = null;
        let analyser = null;
        let source = null;

        function initVisualizer() {
            if (!audioContext) {
                audioContext = new(window.AudioContext || window.webkitAudioContext)();
                analyser = audioContext.createAnalyser();
                analyser.fftSize = 64;
                source = audioContext.createMediaElementSource(audio);
                source.connect(analyser);
                analyser.connect(audioContext.destination);
            }
            drawVisualizer();
        }

        function updateVisualizer() {
            if (!analyser && APP.isPlaying) {
                try { initVisualizer(); } catch (e) {}
            }
        }

        function drawVisualizer() {
            if (!analyser) { requestAnimationFrame(drawVisualizer); return; }
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            analyser.getByteFrequencyData(dataArray);

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const w = canvas.width;
            const h = canvas.height;
            const barWidth = (w / bufferLength) * 1.5;
            let barHeight;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * h;
                const gradient = ctx.createLinearGradient(0, h - barHeight, 0, h);
                gradient.addColorStop(0, 'rgba(201,168,76,0.6)');
                gradient.addColorStop(0.5, 'rgba(201,168,76,0.3)');
                gradient.addColorStop(1, 'rgba(201,168,76,0.05)');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, h - barHeight, barWidth, barHeight);
                x += barWidth + 1;
            }
            requestAnimationFrame(drawVisualizer);
        }

        canvas.width = canvas.parentElement.offsetWidth || 800;
        canvas.height = 60;
        window.addEventListener('resize', () => {
            canvas.width = canvas.parentElement.offsetWidth || 800;
        });

        audio.addEventListener('timeupdate', () => {
            if (APP.currentTrack && APP.isPlaying) {
                const pct = (audio.currentTime / audio.duration) * 100;
                document.getElementById('progressSlider').value = isNaN(pct) ? 0 : pct;
                document.getElementById('currentTime').textContent = formatTime(audio.currentTime);
                document.getElementById('totalTime').textContent = formatTime(audio.duration);
            }
        });

        audio.addEventListener('ended', () => {
            APP.isPlaying = false;
            document.getElementById('playPauseBtn').innerHTML = renderIcon('play');
            document.getElementById('playbackStatus').textContent = 'Finished';
            if (isRepeating) {
                audio.play().catch(() => {});
            } else {
                nextTrack();
            }
        });

        audio.addEventListener('error', (e) => {
            notify('Audio error: ' + (e.message || 'unknown'), 'error');
            APP.isPlaying = false;
            document.getElementById('playPauseBtn').innerHTML = renderIcon('play');
        });

        document.getElementById('playPauseBtn').addEventListener('click', () => {
            if (APP.currentTrack) {
                if (APP.isPlaying) {
                    audio.pause();
                    APP.isPlaying = false;
                } else {
                    audio.play().catch(() => {});
                    APP.isPlaying = true;
                }
                updateMusicUI();
            } else {
                notify('No track loaded', 'warning');
            }
        });

        document.getElementById('prevTrack').addEventListener('click', prevTrack);
        document.getElementById('nextTrack').addEventListener('click', nextTrack);

        function prevTrack() {
            if (APP.playlist.length > 0) {
                const idx = currentTrackIndex - 1;
                if (idx < 0) {
                    if (isRepeating) { currentTrackIndex = APP.playlist.length - 1; } else { return; }
                } else { currentTrackIndex = idx; }
                const item = APP.playlist[currentTrackIndex];
                if (item) playMusicTrack(item.id);
            } else {
                notify('No tracks in playlist', 'warning');
            }
        }

        function nextTrack() {
            if (APP.playlist.length > 0) {
                const idx = currentTrackIndex + 1;
                if (idx >= APP.playlist.length) {
                    if (isRepeating) { currentTrackIndex = 0; } else { return; }
                } else { currentTrackIndex = idx; }
                const item = APP.playlist[currentTrackIndex];
                if (item) playMusicTrack(item.id);
            } else {
                notify('No tracks in playlist', 'warning');
            }
        }

        document.getElementById('shuffleBtn').addEventListener('click', () => {
            isShuffled = !isShuffled;
            document.getElementById('shuffleBtn').style.color = isShuffled ? 'var(--gold)' : '';
            if (isShuffled && APP.playlist.length > 1) {
                for (let i = APP.playlist.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [APP.playlist[i], APP.playlist[j]] = [APP.playlist[j], APP.playlist[i]];
                }
                renderPlaylistFull();
                notify('Playlist shuffled', 'info');
            }
        });

        document.getElementById('repeatBtn').addEventListener('click', () => {
            isRepeating = !isRepeating;
            document.getElementById('repeatBtn').style.color = isRepeating ? 'var(--gold)' : '';
            notify(isRepeating ? 'Repeat on' : 'Repeat off', 'info');
        });

        document.getElementById('favBtn').addEventListener('click', () => {
            if (!APP.currentTrack) { notify('No track loaded', 'warning'); return; }
            const exists = APP.favorites.some(f => f.id === APP.currentTrack.id && f.type === 'music');
            if (exists) {
                APP.favorites = APP.favorites.filter(f => !(f.id === APP.currentTrack.id && f.type === 'music'));
                notify('Removed from favorites', 'info');
            } else {
                APP.favorites.push({ id: APP.currentTrack.id, type: 'music', title: APP.currentTrack.title || 'Untitled',
                    artist: APP.currentTrack.artist || 'Unknown', timestamp: Date.now() });
                notify('Added to favorites <svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-heart"></use></svg>', 'success');
            }
            updateMusicUI();
            saveState();
            renderMusicFavorites();
        });

        document.getElementById('progressSlider').addEventListener('input', (e) => {
            if (audio.duration) {
                const pct = parseFloat(e.target.value);
                audio.currentTime = (pct / 100) * audio.duration;
            }
        });

        document.getElementById('volumeSlider').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            audio.volume = val;
            APP.settings.volume = val;
            document.getElementById('volumeLabel').textContent = Math.round(val * 100) + '%';
            saveState();
        });

        // ---- CINEMA PLAYER ----
        const video = document.getElementById('videoPlayer');
        const vidPlaceholder = document.getElementById('videoPlaceholder');
        const vidContainer = document.getElementById('videoContainer');

        function playMovie(id) {
            const movie = APP.movies.find(m => m.id === id);
            if (!movie) { notify('Movie not found', 'error'); return; }
            if (!movie.data) { notify('Movie data unavailable', 'error'); return; }
            APP.currentVideo = movie;
            vidPlaceholder.style.display = 'none';
            video.style.display = 'block';
            video.src = movie.data;
            video.volume = APP.settings.volume;
            video.play().then(() => {
                APP.isVideoPlaying = true;
                document.getElementById('vidPlayPause').innerHTML = renderIcon('pause');
                document.getElementById('vidStatus').textContent = 'Playing';
                document.getElementById('vidFileInfo').textContent = `${movie.title || 'Untitled'} · ${formatSize(movie.size || 0)}`;
                addHistory('movie', movie.id, movie.title || 'Untitled');
                saveState();
                notify(`Playing: ${movie.title || 'Untitled'}`, 'success');
            }).catch(e => {
                notify('Error playing video: ' + e.message, 'error');
            });
        }

        video.addEventListener('timeupdate', () => {
            if (APP.isVideoPlaying && video.duration) {
                const pct = (video.currentTime / video.duration) * 100;
                document.getElementById('vidProgress').value = isNaN(pct) ? 0 : pct;
                document.getElementById('vidCurrentTime').textContent = formatTime(video.currentTime);
                document.getElementById('vidTotalTime').textContent = formatTime(video.duration);
            }
        });

        video.addEventListener('ended', () => {
            APP.isVideoPlaying = false;
            document.getElementById('vidPlayPause').innerHTML = renderIcon('play');
            document.getElementById('vidStatus').textContent = 'Finished';
        });

        document.getElementById('vidPlayPause').addEventListener('click', () => {
            if (APP.currentVideo) {
                if (APP.isVideoPlaying) { video.pause();
                    APP.isVideoPlaying = false;
                    document.getElementById('vidPlayPause').innerHTML = renderIcon('play');
                    document.getElementById('vidStatus').textContent = 'Paused'; } else { video.play().catch(() => {});
                    APP.isVideoPlaying = true;
                    document.getElementById('vidPlayPause').innerHTML = renderIcon('pause');
                    document.getElementById('vidStatus').textContent = 'Playing'; }
            } else { notify('No video loaded', 'warning'); }
        });

        document.getElementById('vidStop').addEventListener('click', () => {
            if (APP.currentVideo) {
                video.pause();
                video.currentTime = 0;
                APP.isVideoPlaying = false;
                document.getElementById('vidPlayPause').innerHTML = renderIcon('play');
                document.getElementById('vidStatus').textContent = 'Stopped';
            }
        });

        document.getElementById('vidFullscreen').addEventListener('click', () => {
            if (vidContainer.requestFullscreen) vidContainer.requestFullscreen();
        });

        document.getElementById('vidPip').addEventListener('click', () => {
            if (document.pictureInPictureElement) {
                document.exitPictureInPicture().catch(() => {});
            } else if (video) {
                video.requestPictureInPicture().catch(() => {});
            }
        });

        document.getElementById('vidMute').addEventListener('click', () => {
            video.muted = !video.muted;
            document.getElementById('vidMute').innerHTML = video.muted ? renderIcon('volume-x') : renderIcon('volume');
        });

        document.getElementById('vidProgress').addEventListener('input', (e) => {
            if (video.duration) {
                const pct = parseFloat(e.target.value);
                video.currentTime = (pct / 100) * video.duration;
            }
        });

        document.getElementById('vidSpeed').addEventListener('click', function() {
            const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
            let current = parseFloat(this.textContent);
            let idx = speeds.indexOf(current);
            idx = (idx + 1) % speeds.length;
            video.playbackRate = speeds[idx];
            this.innerHTML = `${renderIcon('timer')} ${speeds[idx]}x`;
            notify(`Speed: ${speeds[idx]}x`, 'info');
        });

        document.getElementById('vidScreenshot').addEventListener('click', () => {
            if (APP.currentVideo) {
                const c = document.createElement('canvas');
                c.width = video.videoWidth;
                c.height = video.videoHeight;
                const ctx2 = c.getContext('2d');
                ctx2.drawImage(video, 0, 0);
                const link = document.createElement('a');
                link.download = `screenshot-${Date.now()}.png`;
                link.href = c.toDataURL('image/png');
                link.click();
                notify('Screenshot saved', 'success');
            } else { notify('No video playing', 'warning'); }
        });

        document.getElementById('vidLoop').addEventListener('click', function() {
            video.loop = !video.loop;
            this.style.color = video.loop ? 'var(--gold)' : '';
            notify(video.loop ? 'Loop on' : 'Loop off', 'info');
        });

        // ---- STORAGE ACTIONS ----
        function storagePlay(id) {
            const file = APP.storage.find(f => f.id === id);
            if (!file) { notify('File not found', 'error'); return; }
            if (isAudioFile(file.ext)) {
                const track = APP.music.find(t => t.id === file.id);
                if (track) playMusicTrack(track.id);
                else {
                    const newTrack = { id: file.id, title: file.name, artist: 'Unknown', duration: 0, data: file.data,
                        ext: file.ext, size: file.size };
                    APP.music.push(newTrack);
                    saveState();
                    playMusicTrack(newTrack.id);
                }
            } else if (isVideoFile(file.ext)) {
                const movie = APP.movies.find(m => m.id === file.id);
                if (movie) playMovie(movie.id);
                else {
                    const newMovie = { id: file.id, title: file.name, year: 'Unknown', data: file.data, ext: file.ext,
                        size: file.size };
                    APP.movies.push(newMovie);
                    saveState();
                    playMovie(newMovie.id);
                }
            } else { notify('Unsupported file type', 'warning'); }
        }

        function storageDelete(id) {
            APP.storage = APP.storage.filter(f => f.id !== id);
            APP.music = APP.music.filter(f => f.id !== id);
            APP.movies = APP.movies.filter(f => f.id !== id);
            APP.favorites = APP.favorites.filter(f => f.id !== id);
            APP.history = APP.history.filter(f => f.id !== id);
            saveState();
            renderStorage();
            renderMusic();
            renderMovies();
            updateBadges();
            updateSidebarStats();
            notify('File deleted', 'info');
        }

        // ---- PLAYLIST ACTIONS ----
        function playPlaylistItem(idx) {
            const item = APP.playlist[idx];
            if (item) {
                currentTrackIndex = idx;
                playMusicTrack(item.id);
            }
        }

        function removePlaylistItem(idx) {
            APP.playlist.splice(idx, 1);
            saveState();
            renderPlaylistFull();
            renderMusic();
            notify('Removed from playlist', 'info');
        }

        document.getElementById('clearPlaylist').addEventListener('click', () => {
            APP.playlist = [];
            saveState();
            renderPlaylistFull();
            renderMusic();
            notify('Playlist cleared', 'info');
        });

        document.getElementById('playlistClear').addEventListener('click', () => {
            APP.playlist = [];
            saveState();
            renderPlaylistFull();
            renderMusic();
            notify('Playlist cleared', 'info');
        });

        // ---- FAVORITES ACTIONS ----
        function removeFavorite(id) {
            APP.favorites = APP.favorites.filter(f => f.id !== id);
            saveState();
            renderMusicFavorites();
            renderMusic();
            renderMovies();
            renderFavoritesFull();
            notify('Removed from favorites', 'info');
        }

        function renderFavoritesFull() {
            const container = document.getElementById('favoritesFullList');
            if (APP.favorites.length === 0) {
                container.innerHTML =
                    `<div style="color:var(--text-muted);font-size:14px;text-align:center;padding:24px;">No favorites yet</div>`;
                return;
            }
            container.innerHTML = APP.favorites.map(f => `
                <div class="fav-item">
                    <span class="icon">${f.type === 'music' ? '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg>' : '<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg>'}</span>
                    <span class="name">${f.title || 'Untitled'}</span>
                    <span class="type">${f.type === 'music' ? 'Music' : 'Movie'}</span>
                    <div class="actions">
                        <button class="btn btn-ghost btn-sm" onclick="${f.type === 'music' ? `playMusicTrack('${f.id}')` : `playMovie('${f.id}')`}"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-play"></use></svg></button>
                        <button class="btn btn-ghost btn-sm" onclick="removeFavorite('${f.id}')"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-x"></use></svg></button>
                    </div>
                </div>
            `).join('');
        }

        document.getElementById('favoritesClear').addEventListener('click', async () => {
            const confirm = await showModal('Clear Favorites', 'Are you sure you want to remove all favorites?');
            if (confirm) {
                APP.favorites = [];
                saveState();
                renderFavoritesFull();
                renderMusic();
                renderMovies();
                notify('All favorites cleared', 'info');
            }
        });

        // ---- HISTORY ACTIONS ----
        function addHistory(type, id, title) {
            APP.history.push({ id, type, title, timestamp: Date.now() });
            if (APP.history.length > 200) APP.history = APP.history.slice(-200);
            saveState();
        }

        function playHistoryItem(id) {
            const item = APP.history.find(h => h.id === id);
            if (!item) { notify('Item not found', 'error'); return; }
            if (item.type === 'music') playMusicTrack(item.id);
            else if (item.type === 'movie') playMovie(item.id);
        }

        document.getElementById('historyClear').addEventListener('click', async () => {
            const confirm = await showModal('Clear History', 'Are you sure you want to clear all history?');
            if (confirm) {
                APP.history = [];
                saveState();
                renderHistory();
                renderDashboard();
                notify('History cleared', 'info');
            }
        });

        // ---- EQUALIZER ----
        document.querySelectorAll('#eqBands input').forEach(input => {
            input.addEventListener('input', function() {
                const val = parseFloat(this.value);
                const band = this.closest('.band');
                const valSpan = band.querySelector('.value');
                if (valSpan) valSpan.textContent = val;
                const idx = Array.from(this.closest('.bands').children).indexOf(band);
                APP.eqValues[idx] = val;
                saveState();
            });
        });

        document.querySelectorAll('.presets .btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const preset = this.dataset.eq;
                const presets = {
                    flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    bass: [4, 4, 3, 2, 0, -1, -2, -2, -1, 0],
                    treble: [0, -1, -2, -2, -1, 0, 2, 3, 4, 4],
                    vocal: [0, 0, 1, 2, 3, 3, 2, 1, 0, 0],
                    rock: [2, 1, 0, -1, 0, 2, 3, 2, 1, 0],
                    jazz: [2, 2, 1, 0, 0, 1, 2, 3, 2, 1],
                };
                const vals = presets[preset] || presets.flat;
                const inputs = document.querySelectorAll('#eqBands input');
                inputs.forEach((input, i) => {
                    input.value = vals[i] || 0;
                    const band = input.closest('.band');
                    const valSpan = band.querySelector('.value');
                    if (valSpan) valSpan.textContent = vals[i] || 0;
                    APP.eqValues[i] = vals[i] || 0;
                });
                saveState();
                notify(`EQ Preset: ${preset.charAt(0).toUpperCase() + preset.slice(1)}`, 'info');
            });
        });

        document.getElementById('eqReset').addEventListener('click', () => {
            const inputs = document.querySelectorAll('#eqBands input');
            inputs.forEach((input, i) => {
                input.value = 0;
                const band = input.closest('.band');
                const valSpan = band.querySelector('.value');
                if (valSpan) valSpan.textContent = '0';
                APP.eqValues[i] = 0;
            });
            saveState();
            notify('EQ reset to flat', 'info');
        });

        // ---- SUBTITLE ----
        function applySubtitle(id) {
            const sub = APP.storage.find(f => f.id === id);
            if (!sub || !sub.data) { notify('Subtitle file not found', 'error'); return; }
            notify(`Subtitle applied: ${sub.name}`, 'success');
        }

        // ---- DROP ZONE ----
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');

        dropZone.addEventListener('click', () => fileInput.click());

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) handleFiles(files);
        });

        fileInput.addEventListener('change', () => {
            if (fileInput.files.length > 0) handleFiles(fileInput.files);
            fileInput.value = '';
        });

        function handleFiles(files) {
            Array.from(files).forEach(file => {
                const ext = getFileExtension(file.name);
                const reader = new FileReader();
                reader.onload = (e) => {
                    const data = e.target.result;
                    const id = generateId();
                    const entry = { id, name: file.name, ext, size: file.size, data, source: 'local',
                        timestamp: Date.now() };
                    APP.storage.push(entry);
                    if (isAudioFile(ext)) {
                        APP.music.push({ id, title: file.name.replace(/\.[^.]+$/, ''), artist: 'Unknown',
                            duration: 0, data, ext, size: file.size, bitrate: '128kbps' });
                    } else if (isVideoFile(ext)) {
                        APP.movies.push({ id, title: file.name.replace(/\.[^.]+$/, ''), year: 'Unknown',
                            data, ext, size: file.size });
                    } else if (isSubtitleFile(ext)) {
                        // subtitle
                    }
                    saveState();
                    renderStorage();
                    renderMusic();
                    renderMovies();
                    renderLocalFiles();
                    renderSubtitles();
                    updateBadges();
                    updateSidebarStats();
                    notify(`Loaded: ${file.name}`, 'success');
                };
                if (isAudioFile(ext) || isVideoFile(ext) || isSubtitleFile(ext)) {
                    reader.readAsDataURL(file);
                } else {
                    notify(`Unsupported file type: ${ext}`, 'warning');
                }
            });
        }

        // ---- UPLOAD BUTTON ----
        document.getElementById('uploadBtn').addEventListener('click', () => fileInput.click());
        document.getElementById('quickUpload').addEventListener('click', () => fileInput.click());
        document.getElementById('musicUpload').addEventListener('click', () => fileInput.click());
        document.getElementById('cinemaUpload').addEventListener('click', () => fileInput.click());

        // ---- SEARCH ----
        searchInput.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            if (APP.currentView === 'music') {
                const filtered = APP.music.filter(t => (t.title || '').toLowerCase().includes(q) || (t.artist || '')
                .toLowerCase().includes(q));
                const grid = document.getElementById('musicGrid');
                if (filtered.length === 0) {
                    grid.innerHTML =
                        `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">No results</div>`;
                } else {
                    grid.innerHTML = filtered.map(track => `
                        <div class="music-card-ultra" onclick="playMusicTrack('${track.id}')">
                            <div class="art"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-music"></use></svg></div>
                            <div class="title">${track.title || 'Untitled'}</div>
                            <div class="artist">${track.artist || 'Unknown'}</div>
                            <div class="duration">${formatTime(track.duration)}</div>
                        </div>
                    `).join('');
                }
            } else if (APP.currentView === 'cinema') {
                const filtered = APP.movies.filter(m => (m.title || '').toLowerCase().includes(q));
                const grid = document.getElementById('movieGrid');
                if (filtered.length === 0) {
                    grid.innerHTML =
                        `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">No results</div>`;
                } else {
                    grid.innerHTML = filtered.map(movie => `
                        <div class="movie-card-ultra" onclick="playMovie('${movie.id}')">
                            <div class="poster"><svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-film"></use></svg></div>
                            <div class="title">${movie.title || 'Untitled'}</div>
                            <div class="year">${movie.year || 'Unknown'}</div>
                        </div>
                    `).join('');
                }
            }
        });

        // ---- KEYBOARD SHORTCUTS ----
        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                searchInput.focus();
            }
            if (e.key === ' ' && e.target === document.body) {
                e.preventDefault();
                document.getElementById('playPauseBtn').click();
            }
        });

        // ---- THEME TOGGLE ----
        themeToggle.addEventListener('click', () => {
            const themes = ['dark', 'darker', 'midnight'];
            let current = themes.indexOf(APP.settings.theme);
            current = (current + 1) % themes.length;
            APP.settings.theme = themes[current];
            document.documentElement.style.setProperty('--bg-dark', current === 0 ? '#080e08' : current === 1 ? '#050a05' :
                '#0a0a12');
            notify(`Theme: ${themes[current].charAt(0).toUpperCase() + themes[current].slice(1)}`, 'info');
            saveState();
        });

        // ---- NAVIGATION EVENTS ----
        navLinks.forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                navigateTo(el.dataset.view);
            });
        });

        sidebarLinks.forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                navigateTo(el.dataset.view);
            });
        });

        navToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });

        brandLink.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo('dashboard');
        });

        // ---- MODAL EVENTS ----
        modalClose.addEventListener('click', () => modalOverlay.classList.remove('active'));
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) modalOverlay.classList.remove('active');
        });

        // ---- OFFLINE DETECTION ----
        window.addEventListener('online', () => {
            APP.isOffline = false;
            offlineBanner.classList.remove('active');
            document.getElementById('onlineStatus').innerHTML = `${renderIcon('wifi')} Online`;
            notify('Back online', 'success');
        });

        window.addEventListener('offline', () => {
            APP.isOffline = true;
            offlineBanner.classList.add('active');
            document.getElementById('onlineStatus').innerHTML = `${renderIcon('wifi-off')} Offline`;
            notify('You are offline', 'warning');
        });

        // ---- SETTINGS EVENTS ----
        document.getElementById('settingsVolume').addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            document.getElementById('settingsVolumeLabel').textContent = val + '%';
            APP.settings.volume = val / 100;
            audio.volume = APP.settings.volume;
            saveState();
        });

        document.getElementById('settingsQuality').addEventListener('change', (e) => {
            APP.settings.quality = e.target.value;
            saveState();
        });

        document.getElementById('settingsAutoPlay').addEventListener('click', function() {
            this.classList.toggle('active');
            APP.settings.autoPlay = this.classList.contains('active');
            saveState();
        });

        document.getElementById('settingsVideoQuality').addEventListener('change', (e) => {
            APP.settings.videoQuality = e.target.value;
            saveState();
        });

        document.getElementById('settingsStorageLimit').addEventListener('change', (e) => {
            APP.settings.storageLimit = parseInt(e.target.value);
            saveState();
            updateSidebarStats();
        });

        document.getElementById('settingsAutoClean').addEventListener('click', function() {
            this.classList.toggle('active');
            APP.settings.autoClean = this.classList.contains('active');
            saveState();
        });

        document.getElementById('settingsOfflineMode').addEventListener('click', function() {
            this.classList.toggle('active');
            APP.settings.offlineMode = this.classList.contains('active');
            saveState();
        });

        document.getElementById('settingsWifiOnly').addEventListener('click', function() {
            this.classList.toggle('active');
            APP.settings.wifiOnly = this.classList.contains('active');
            saveState();
        });

        document.getElementById('settingsTheme').addEventListener('change', (e) => {
            APP.settings.theme = e.target.value;
            saveState();
        });

        document.getElementById('settingsAnimations').addEventListener('click', function() {
            this.classList.toggle('active');
            APP.settings.animations = this.classList.contains('active');
            saveState();
        });

        document.getElementById('settingsResetAll').addEventListener('click', async () => {
            const confirm = await showModal('<svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-alert-triangle"></use></svg> Reset All Data', 'This will permanently delete all your data. Are you sure?',
                'Yes, reset everything');
            if (confirm) {
                APP.music = [];
                APP.movies = [];
                APP.storage = [];
                APP.playlist = [];
                APP.favorites = [];
                APP.history = [];
                APP.downloads = [];
                APP.settings = { volume: 0.7, quality: 'medium', autoPlay: true, videoQuality: '720p',
                    storageLimit: 1000, autoClean: true, offlineMode: false, wifiOnly: true, theme: 'dark',
                    animations: true };
                APP.eqValues = new Array(10).fill(0);
                await dbClear('music');
                await dbClear('movies');
                await dbClear('storage');
                await dbClear('playlist');
                await dbClear('favorites');
                await dbClear('history');
                await dbClear('downloads');
                await dbClear('settings');
                saveState();
                renderDashboard();
                renderMusic();
                renderMovies();
                renderStorage();
                renderDownloads();
                renderPlaylistFull();
                renderFavoritesFull();
                renderHistory();
                renderEqualizer();
                renderSettings();
                updateBadges();
                updateSidebarStats();
                notify('All data has been reset', 'info');
            }
        });

        document.getElementById('settingsClearCache').addEventListener('click', async () => {
            const confirm = await showModal('Clear Cache', 'This will clear cached data. Continue?');
            if (confirm) {
                notify('Cache cleared', 'success');
            }
        });

        // ---- BG SETTINGS ----
        document.querySelectorAll('#bgOptions .option').forEach(el => {
            el.addEventListener('click', function() {
                document.querySelectorAll('#bgOptions .option').forEach(o => o.classList.remove('active'));
                this.classList.add('active');
                APP.bgSetting = this.dataset.bg;
                saveState();
                notify(`Background set to ${this.dataset.bg}`, 'info');
            });
        });

        document.getElementById('bgUploadCustom').addEventListener('click', () => {
            document.getElementById('bgUploadInput').click();
        });

        document.getElementById('bgUploadInput').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    document.body.style.backgroundImage = `url(${ev.target.result})`;
                    notify('Custom background applied', 'success');
                };
                reader.readAsDataURL(file);
            }
        });

        // ---- EXPORT / IMPORT ----
        document.getElementById('exportData').addEventListener('click', () => {
            const data = {
                version: APP.version,
                music: APP.music,
                movies: APP.movies,
                storage: APP.storage,
                playlist: APP.playlist,
                favorites: APP.favorites,
                history: APP.history,
                downloads: APP.downloads,
                settings: APP.settings,
                eqValues: APP.eqValues,
                bgSetting: APP.bgSetting,
                timestamp: Date.now()
            };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const link = document.createElement('a');
            link.download = `otara-backup-${new Date().toISOString().slice(0,10)}.json`;
            link.href = URL.createObjectURL(blob);
            link.click();
            URL.revokeObjectURL(link.href);
            notify('Data exported successfully', 'success');
        });

        document.getElementById('importData').addEventListener('click', () => {
            document.getElementById('importFileInput').click();
        });

        document.getElementById('importFileInput').addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (data.music) APP.music = data.music;
                    if (data.movies) APP.movies = data.movies;
                    if (data.storage) APP.storage = data.storage;
                    if (data.playlist) APP.playlist = data.playlist;
                    if (data.favorites) APP.favorites = data.favorites;
                    if (data.history) APP.history = data.history;
                    if (data.downloads) APP.downloads = data.downloads;
                    if (data.settings) APP.settings = { ...APP.settings, ...data.settings };
                    if (data.eqValues) APP.eqValues = data.eqValues;
                    if (data.bgSetting) APP.bgSetting = data.bgSetting;
                    await saveState();
                    renderDashboard();
                    renderMusic();
                    renderMovies();
                    renderStorage();
                    renderDownloads();
                    renderPlaylistFull();
                    renderFavoritesFull();
                    renderHistory();
                    renderEqualizer();
                    renderSettings();
                    renderBgSettings();
                    updateBadges();
                    updateSidebarStats();
                    notify('Data imported successfully', 'success');
                } catch (err) {
                    notify('Import failed: ' + err.message, 'error');
                }
            };
            reader.readAsText(file);
            e.target.value = '';
        });

        document.getElementById('exportMusic').addEventListener('click', () => {
            const tracks = APP.music.map(t => ({ title: t.title, artist: t.artist, duration: t.duration, data: t.data }));
            const blob = new Blob([JSON.stringify(tracks, null, 2)], { type: 'application/json' });
            const link = document.createElement('a');
            link.download = `otara-music-${new Date().toISOString().slice(0,10)}.json`;
            link.href = URL.createObjectURL(blob);
            link.click();
            URL.revokeObjectURL(link.href);
            notify('Music exported', 'success');
        });

        document.getElementById('importMedia').addEventListener('click', () => {
            document.getElementById('importMediaInput').click();
        });

        document.getElementById('importMediaInput').addEventListener('change', (e) => {
            const files = e.target.files;
            if (files.length > 0) handleFiles(files);
            e.target.value = '';
        });

        // ---- CLEAR STORAGE ----
        document.getElementById('clearAllStorage').addEventListener('click', async () => {
            const confirm = await showModal('Clear All Storage', 'This will permanently delete all files. Continue?');
            if (confirm) {
                APP.storage = [];
                APP.music = [];
                APP.movies = [];
                APP.favorites = APP.favorites.filter(f => !APP.storage.some(s => s.id === f.id));
                await dbClear('storage');
                await dbClear('music');
                await dbClear('movies');
                saveState();
                renderStorage();
                renderMusic();
                renderMovies();
                updateBadges();
                updateSidebarStats();
                notify('All storage cleared', 'info');
            }
        });

        document.getElementById('refreshStorage').addEventListener('click', () => {
            renderStorage();
            updateSidebarStats();
            notify('Storage refreshed', 'info');
        });

        // ---- CLEAR DOWNLOADS ----
        document.getElementById('clearDownloads').addEventListener('click', async () => {
            const confirm = await showModal('Clear Downloads', 'Remove completed downloads?');
            if (confirm) {
                APP.downloads = APP.downloads.filter(d => d.status !== 'completed');
                saveState();
                renderDownloads();
                notify('Completed downloads cleared', 'info');
            }
        });

        document.getElementById('downloadUrlBtn').addEventListener('click', async () => {
            const url = await showModal('Download URL', '<input type="text" id="downloadUrlInput" placeholder="Enter URL..." style="width:100%;padding:10px;background:rgba(255,255,255,0.04);border:1px solid var(--glass-border);border-radius:var(--radius-sm);color:var(--text-primary);font-size:14px;" />',
                'Download');
            if (url) {
                const input = document.getElementById('downloadUrlInput');
                if (input && input.value) {
                    APP.downloads.push({ id: generateId(), name: 'Downloaded file', size: 0, progress: 100,
                        status: 'completed', url: input.value, timestamp: Date.now() });
                    saveState();
                    renderDownloads();
                    notify('Download added', 'success');
                }
            }
        });

        function downloadRemove(id) {
            APP.downloads = APP.downloads.filter(d => d.id !== id);
            saveState();
            renderDownloads();
            notify('Download removed', 'info');
        }

        function downloadPlay(id) {
            const d = APP.downloads.find(d => d.id === id);
            if (d && d.url) {
                window.open(d.url, '_blank');
                notify('Opening download...', 'info');
            } else {
                notify('Download file not found', 'error');
            }
        }

        // ---- SHORTCUTS HINT ----
        setTimeout(() => {
            shortcutsHint.classList.add('show');
            setTimeout(() => shortcutsHint.classList.remove('show'), 6000);
        }, 2000);

        // ---- INIT ----
        async function init() {
            try {
                await openDB();
                await loadState();
                renderDashboard();
                renderMusic();
                renderMovies();
                renderStorage();
                renderDownloads();
                renderPlaylistFull();
                renderFavoritesFull();
                renderHistory();
                renderEqualizer();
                renderSettings();
                renderBgSettings();
                renderSubtitles();
                renderLocalFiles();
                updateBadges();
                updateSidebarStats();
                updateMusicUI();

                if (navigator.onLine === false) {
                    APP.isOffline = true;
                    offlineBanner.classList.add('active');
                    document.getElementById('onlineStatus').innerHTML = `${renderIcon('wifi-off')} Offline`;
                }

                // Apply saved background
                if (APP.bgSetting && APP.bgSetting !== 'default') {
                    document.querySelectorAll('#bgOptions .option').forEach(el => {
                        el.classList.toggle('active', el.dataset.bg === APP.bgSetting);
                    });
                }

                // Apply EQ values
                renderEqualizer();

                document.getElementById('footerVersion').textContent = `v${APP.version}`;
                document.getElementById('sidebarVersion').textContent = `v${APP.version}`;

                // Update storage used on sidebar
                updateSidebarStats();

                notify('Otara Shows & Groove is ready <svg class="icon" aria-hidden="true" focusable="false" style="fill:none"><use href="#i-target"></use></svg>', 'success');
            } catch (e) {
                console.error('Init error:', e);
                notify('Initialization error: ' + e.message, 'error');
            }
        }

        // ---- START ----
        initHeroMedia();
        init();

        if ('serviceWorker' in navigator && location.protocol !== 'file:') {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./service-worker.js').catch((error) => {
                    console.error('Offline support could not be enabled:', error);
                });
            });
        }

        // ---- EXPOSE GLOBALS FOR INLINE EVENTS ----
        window.playMusicTrack = playMusicTrack;
        window.playMovie = playMovie;
        window.storagePlay = storagePlay;
        window.storageDelete = storageDelete;
        window.playPlaylistItem = playPlaylistItem;
        window.removePlaylistItem = removePlaylistItem;
        window.removeFavorite = removeFavorite;
        window.playHistoryItem = playHistoryItem;
        window.downloadPlay = downloadPlay;
        window.downloadRemove = downloadRemove;
        window.applySubtitle = applySubtitle;
