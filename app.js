// Doomscroller App Logic

// App State
let state = {
    activeScreen: 'setup',
    limitSeconds: 30, // Default to 30 seconds for easy test, user can change
    elapsedSeconds: 0,
    timerInterval: null,
    isTimerRunning: false,
    hasExceededLimit: false,
    shameGallery: [],
    mediaStream: null,
    capturedImage: null,
    postsPage: 1
};

// Mock Doomscroll Post Data Generator
const mockAuthors = [
    { name: 'iradesiz_scrollcu', avatar: '🦦' },
    { name: 'dopamin_avcisi', avatar: '🐱' },
    { name: 'procrastinator_pro', avatar: '🦥' },
    { name: 'zaman_hirsizi', avatar: '🕵️' },
    { name: 'beyin_eriten_post', avatar: '🧠' },
    { name: 'kedi_sever_3000', avatar: '🦁' },
    { name: 'motivation_bot', avatar: '🤖' }
];

const mockCaptions = [
    "Az önce 5 dakika önce kalkacaktım, şimdi saat kaç olmuş fark etmedim bile...",
    "Doomscroll yaparken beynimin salgıladığı dopamin miktarı ektedir.",
    "Bunu okuyorsan muhtemelen yapman gereken önemli bir işi erteliyorsun.",
    "Bakın bu çok önemli: Hayat kısa ama kaydırma çubuğu sonsuz.",
    "Günde ortalama 3 saati burada harcayıp sonra 'vaktim yok' diyen o muhteşem insan tipi.",
    "Ekrana bakmaktan gözleri kızarmış dostum, hadi bi su iç ya da uyu artık.",
    "Bunu geçme! Bu post senin iradeni test etmek için tasarlandı. Geçebilecek misin?",
    "En iyi fikirlerin yatakta tavanı izlerken ya da tuvalette doomscroll yaparken çıkması?",
    "Sadece 1 post daha bakıp çıkacağım yalanını kaçıncı kez söyledik bugün?",
    "Kurgusal bir dünyada kaydırarak gerçek hayatı kaçırmak... Harika bir plan."
];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadShameGallery();
    setupEventListeners();
    setScreen('setup'); // Default start
});

// Load Shame Gallery from LocalStorage
function loadShameGallery() {
    const saved = localStorage.getItem('doomscroller_gallery');
    if (saved) {
        try {
            state.shameGallery = JSON.parse(saved);
        } catch (e) {
            state.shameGallery = [];
        }
    }
    renderGallery();
}

// Save Shame Gallery to LocalStorage
function saveShameGallery() {
    localStorage.setItem('doomscroller_gallery', JSON.stringify(state.shameGallery));
    renderGallery();
}

// Setup Navigation & Event Listeners
function setupEventListeners() {
    // Navigation Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const screen = e.currentTarget.dataset.screen;
            
            // Check if limit exceeded, block access to feed/setup if so!
            if (state.hasExceededLimit && (screen === 'feed' || screen === 'setup')) {
                setScreen('warning');
                return;
            }

            setScreen(screen);
        });
    });

    // Preset limits selection
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            const value = parseInt(e.currentTarget.dataset.seconds);
            document.getElementById('limit-input').value = value;
            state.limitSeconds = value;
        });
    });

    // Custom limit input
    document.getElementById('limit-input').addEventListener('input', (e) => {
        document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
        const value = parseInt(e.target.value);
        if (value > 0) {
            state.limitSeconds = value;
        }
    });

    // Start Doomscroll Button
    document.getElementById('start-scroll-btn').addEventListener('click', () => {
        const inputVal = parseInt(document.getElementById('limit-input').value);
        if (isNaN(inputVal) || inputVal <= 0) {
            alert('Lütfen geçerli bir süre girin.');
            return;
        }
        
        state.limitSeconds = inputVal;
        state.elapsedSeconds = 0;
        state.hasExceededLimit = false;
        
        // Start Timer
        startTimer();
        
        // Render Initial Posts
        const feedList = document.getElementById('feed-list');
        feedList.innerHTML = '';
        state.postsPage = 1;
        appendPosts(5);
        
        setScreen('feed');
    });

    // Infinite scroll listener for feed
    const feedScreen = document.getElementById('screen-feed');
    feedScreen.addEventListener('scroll', () => {
        if (feedScreen.scrollTop + feedScreen.clientHeight >= feedScreen.scrollHeight - 100) {
            appendPosts(5);
        }
    });

    // Warning actions
    document.getElementById('warning-exit-btn').addEventListener('click', () => {
        resetApp();
    });

    document.getElementById('warning-continue-btn').addEventListener('click', () => {
        startCameraFlow();
    });

    // Result screen close
    document.getElementById('shame-close-btn').addEventListener('click', () => {
        setScreen('gallery');
    });

    // Reset Gallery
    document.getElementById('clear-gallery-btn').addEventListener('click', () => {
        if (confirm('Bütün utanç verici anılarını temizlemek istediğine emin misin?')) {
            state.shameGallery = [];
            saveShameGallery();
        }
    });
}

// Router
function setScreen(screenId) {
    state.activeScreen = screenId;
    
    // Hide all screens
    document.querySelectorAll('.app-screen').forEach(screen => {
        screen.classList.remove('active');
    });

    // Show selected screen
    const targetScreen = document.getElementById(`screen-${screenId}`);
    if (targetScreen) {
        targetScreen.classList.add('active');
    }

    // Update Tab Bar highlighting
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.dataset.screen === screenId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Handle special screen states (like pausing/resuming timer, starting/stopping camera)
    if (screenId !== 'feed') {
        stopTimerDisplay();
    } else {
        startTimer();
    }

    if (screenId !== 'camera' && state.mediaStream) {
        stopCamera();
    }
}

// Timer Logic
function startTimer() {
    if (state.isTimerRunning) return;
    state.isTimerRunning = true;
    
    state.timerInterval = setInterval(() => {
        state.elapsedSeconds++;
        updateTimerDisplay();

        if (state.elapsedSeconds >= state.limitSeconds) {
            state.hasExceededLimit = true;
            stopTimerDisplay();
            setScreen('warning');
            triggerVibration();
        }
    }, 1000);
}

function stopTimerDisplay() {
    state.isTimerRunning = false;
    if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
    }
}

function updateTimerDisplay() {
    const remaining = Math.max(0, state.limitSeconds - state.elapsedSeconds);
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    
    const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    
    // Update DOM timer
    const timerText = document.getElementById('timer-text');
    const timerContainer = document.getElementById('timer-container');
    
    if (timerText) timerText.innerText = formatted;
    
    // Warning styling in timer
    if (remaining <= state.limitSeconds * 0.2) {
        timerContainer.classList.add('warning');
    } else {
        timerContainer.classList.remove('warning');
    }
}

function resetApp() {
    stopTimerDisplay();
    state.elapsedSeconds = 0;
    state.hasExceededLimit = false;
    setScreen('setup');
}

// Append Simulated Posts
function appendPosts(count) {
    const feedList = document.getElementById('feed-list');
    
    for (let i = 0; i < count; i++) {
        const author = mockAuthors[Math.floor(Math.random() * mockAuthors.length)];
        const caption = mockCaptions[Math.floor(Math.random() * mockCaptions.length)];
        const likes = Math.floor(Math.random() * 1200) + 12;
        const index = state.postsPage * 10 + i;
        
        const postHTML = `
            <div class="post-card" id="post-${index}">
                <div class="post-header">
                    <div class="post-avatar">${author.avatar}</div>
                    <div class="post-meta">
                        <span class="post-author">@${author.name}</span>
                        <span class="post-time">${Math.floor(Math.random() * 59) + 1} dk önce</span>
                    </div>
                </div>
                <div class="post-body">
                    ${caption}
                </div>
                <div class="post-media">
                    <div class="post-media-gradient"></div>
                    <svg class="post-media-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="g-${index}" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" style="stop-color:hsl(${Math.random() * 360}, 70%, 20%)" />
                                <stop offset="100%" style="stop-color:hsl(${Math.random() * 360}, 70%, 10%)" />
                            </linearGradient>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#g-${index})" />
                        <circle cx="50" cy="50" r="${20 + Math.random() * 15}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="2" />
                    </svg>
                    <span class="post-media-caption">🔥 DOPAMINE #${index}</span>
                </div>
                <div class="post-actions">
                    <span class="post-action-btn" onclick="toggleLike(this)">
                        <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                        <span>${likes}</span>
                    </span>
                    <span class="post-action-btn" onclick="mockAction('Yorumlar çoktan kapatıldı. Zaten okumayacaktın.')">
                        <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm0-3h12v2H6V6zm0 6h9v2H6v-2z"/></svg>
                        <span>${Math.floor(likes / 4)}</span>
                    </span>
                    <span class="post-action-btn" onclick="mockAction('Bu iradesizliğini kimseyle paylaşmak istemezsin.')">
                        <svg viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
                        <span>Paylaş</span>
                    </span>
                </div>
            </div>
        `;
        feedList.insertAdjacentHTML('beforeend', postHTML);
    }
    
    state.postsPage++;
}

// Like Button Simulation
window.toggleLike = function(element) {
    element.classList.toggle('liked');
    const label = element.querySelector('span');
    let count = parseInt(label.innerText);
    if (element.classList.contains('liked')) {
        count++;
    } else {
        count--;
    }
    label.innerText = count;
};

// Generic mock message
window.mockAction = function(message) {
    alert(message);
};

// WebRTC Camera Management
function startCameraFlow() {
    setScreen('camera');
    
    const video = document.getElementById('camera-preview');
    
    // Request front camera
    navigator.mediaDevices.getUserMedia({ 
        video: { 
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 640 }
        } 
    })
    .then(stream => {
        state.mediaStream = stream;
        video.srcObject = stream;
        video.play();
        
        // Start countdown
        startCountdown(3, () => {
            capturePhoto();
        });
    })
    .catch(err => {
        console.error('Camera access failed:', err);
        // Fallback if camera permissions or device isn't available
        alert('Kamera erişimi başarısız oldu. Test amaçlı varsayılan bir karikatür fotoğraf atanacak!');
        captureFallback();
    });
}

function stopCamera() {
    if (state.mediaStream) {
        state.mediaStream.getTracks().forEach(track => track.stop());
        state.mediaStream = null;
    }
}

// Countdown overlay
function startCountdown(seconds, callback) {
    const countdownEl = document.getElementById('camera-countdown');
    countdownEl.innerText = seconds;
    countdownEl.classList.add('active');
    
    let current = seconds;
    
    const interval = setInterval(() => {
        current--;
        if (current > 0) {
            countdownEl.innerText = current;
        } else {
            clearInterval(interval);
            countdownEl.classList.remove('active');
            callback();
        }
    }, 1000);
}

// Capture Picture from Video
function capturePhoto() {
    const video = document.getElementById('camera-preview');
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    
    const ctx = canvas.getContext('2d');
    
    // Mirror image for front camera selfie format
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    
    // Draw centered square crop of video
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const minSize = Math.min(videoWidth, videoHeight);
    const sx = (videoWidth - minSize) / 2;
    const sy = (videoHeight - minSize) / 2;
    
    ctx.drawImage(video, sx, sy, minSize, minSize, 0, 0, canvas.width, canvas.height);
    
    // Flash shutter effect
    const flash = document.getElementById('camera-flash');
    flash.classList.add('shutter-animation');
    setTimeout(() => {
        flash.classList.remove('shutter-animation');
    }, 300);
    
    // Stop camera
    stopCamera();
    
    // Get image data
    state.capturedImage = canvas.toDataURL('image/jpeg');
    
    // Process and go to results
    showShameResult();
}

// Fallback image if camera doesn't exist
function captureFallback() {
    // Generate a funny placeholder canvas
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    
    // Draw dynamic stylized emoji
    ctx.fillStyle = '#ff0055';
    ctx.fillRect(0, 0, 480, 480);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '80px Outfit';
    ctx.textAlign = 'center';
    ctx.fillText('🫣', 240, 200);
    
    ctx.font = '28px Outfit';
    ctx.fillText('KAMERA DETEKTED EDİLEMEDİ', 240, 300);
    ctx.fillText('(Ama yine de buradasın...)', 240, 350);
    
    state.capturedImage = canvas.toDataURL('image/jpeg');
    showShameResult();
}

// Display shame photo result
function showShameResult() {
    const photoImg = document.getElementById('shame-photo');
    photoImg.src = state.capturedImage;
    
    // Calculate values
    const date = new Date().toLocaleDateString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const exceededText = formatTime(state.elapsedSeconds - state.limitSeconds);
    
    // Update labels
    document.getElementById('report-limit').innerText = formatTime(state.limitSeconds);
    document.getElementById('report-spent').innerText = formatTime(state.elapsedSeconds);
    document.getElementById('report-exceeded').innerText = exceededText;
    document.getElementById('report-date').innerText = date;
    
    // Save record to list
    const shameItem = {
        id: Date.now(),
        image: state.capturedImage,
        date: date,
        limit: formatTime(state.limitSeconds),
        exceeded: exceededText
    };
    
    state.shameGallery.unshift(shameItem); // Add to beginning
    saveShameGallery();
    
    setScreen('result');
}

// Render shame grid gallery
function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (state.shameGallery.length === 0) {
        grid.innerHTML = `
            <div class="gallery-empty">
                <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
                <p>Henüz burası temiz...</p>
                <p style="font-size: 11px;">Böyle kalmasını umuyoruz.</p>
            </div>
        `;
        return;
    }
    
    state.shameGallery.forEach(item => {
        const itemHTML = `
            <div class="gallery-item">
                <img src="${item.image}" alt="Utanç Anı">
                <div class="gallery-item-info">
                    <span class="gallery-item-date">${item.date}</span>
                    <span class="gallery-item-overtime">Aşım: +${item.exceeded}</span>
                </div>
            </div>
        `;
        grid.insertAdjacentHTML('beforeend', itemHTML);
    });
}

// Formatter helper
function formatTime(totalSeconds) {
    if (totalSeconds < 60) return `${totalSeconds} sn`;
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins} dk ${secs} sn`;
}

// Vibration Mock (Can use navigator.vibrate if mobile)
function triggerVibration() {
    if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
    }
}
