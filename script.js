/**
 * ============================================================================
 * WEDDING INVITATION INTERACTIVE ENGINE - TAUFIK & RAHMA EDITION
 * ============================================================================
 */

// ============================================================================
// 1. GLOBAL CONFIGURATION & STATE
// ============================================================================
const CONFIG = {
    // Format ISO: YYYY-MM-DDTHH:mm:ss+07:00 (WIB)
    weddingDate: "2026-12-13T09:00:00+07:00",
    wishes: { perPage: 5 },
    toast: { duration: 3500 },
    giftAttention: {
        periodicIntervalMs: 4200
    },
    collections: {
        guests: "guests",
        rsvp: "rsvp_tamu",
        copyLogs: "gift_copy_logs",
        openLogs: "invite_open_logs"
    },
    // Data Firebase Project "taufik---rahma"
    firebase: {
        apiKey: "AIzaSyDe3cTG3Dtu3-068pP_4bztkMiCkxD5xgw",
        authDomain: "taufik---rahma.firebaseapp.com",
        projectId: "taufik---rahma",
        storageBucket: "taufik---rahma.firebasestorage.app",
        messagingSenderId: "164240300823",
        appId: "1:164240300823:web:f7d6e7bf97b57259aa3552"
    }
};

const STATE = {
    isPlaying: false,
    allWishes: [],
    currentWishesPage: 1,
    isFirebaseActive: false,
    db: null,
    guestCode: "",
    guestName: "Tamu Undangan",
    guestCategory: "",
    openLoggedInSession: false,
    lastSubmitTime: 0,
    submitCooldown: 5000,
    lastCopyTime: 0,
    copyCooldown: 1500
};

const DOM = {
    body: document.body,
    cover: document.getElementById('cover'),
    btnOpen: document.getElementById('btn-open'),
    bgMusic: document.getElementById('bg-music'),
    musicControl: document.getElementById('music-control'),
    guestNameEl: document.getElementById('nama-tamu'),
    guestCategoryEl: document.getElementById('kategori-tamu'),
    lightbox: {
        overlay: document.getElementById('lightbox'),
        img: document.getElementById('lightbox-img')
    },
    rsvp: {
        form: document.getElementById('rsvpForm'),
        name: document.getElementById('guestName'),
        attendance: document.getElementById('attendance'),
        wish: document.getElementById('guestWish'),
        submitBtn: document.querySelector('.submit-btn'),
        container: document.getElementById('wishes-container'),
        list: document.getElementById('wishes-list'),
        btnLoadMore: document.getElementById('btn-load-more'),
        navWrap: null,
        btnPrev: null,
        btnNext: null,
        pageInfo: null
    },
    toast: {
        container: document.getElementById('custom-toast'),
        message: document.getElementById('toast-message')
    },
    customSelect: {
        wrapper: document.getElementById('customSelect'),
        selected: document.querySelector('.select-selected'),
        text: document.getElementById('selected-text'),
        items: document.querySelector('.select-items')
    }
};

// ============================================================================
// 2. INITIALIZATION & GUEST CODE RESOLUTION
// ============================================================================
function initApp() {
    unlockPageScroll();
    initCustomSelect();
    initWishesSlideControls();
    initGiftButtonAttention();
    animateCoverOnLoad();
    initDatabaseAndGuest();
}

function unlockPageScroll() {
    document.documentElement.style.overflowY = '';
    DOM.body.style.overflowY = '';
    DOM.body.style.overflow = '';
}

function getGuestCodeFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const rawCode = (urlParams.get('g') || '').trim();
    return rawCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 4);
}

function applyGuestProfile({ code = "", name = "Tamu Undangan", category = "" }) {
    STATE.guestCode = code;
    STATE.guestName = name || "Tamu Undangan";
    STATE.guestCategory = category || "";

    if (DOM.guestNameEl) {
        DOM.guestNameEl.textContent = STATE.guestName;
        DOM.guestNameEl.setAttribute('data-guest-code', STATE.guestCode);
    }

    if (DOM.guestCategoryEl) {
        if (STATE.guestCategory) {
            DOM.guestCategoryEl.textContent = STATE.guestCategory;
            DOM.guestCategoryEl.style.display = 'block';
        } else {
            DOM.guestCategoryEl.textContent = '';
            DOM.guestCategoryEl.style.display = 'none';
        }
    }

    if (DOM.rsvp.name && STATE.guestName !== "Tamu Undangan" && !DOM.rsvp.name.value) {
        DOM.rsvp.name.value = STATE.guestName;
    }
}

function isLinkPreviewBot() {
    const ua = (navigator.userAgent || "").toLowerCase();
    return /bot|crawler|spider|preview|facebookexternalhit|instagram|whatsapp|telegrambot|slackbot|discordbot/.test(ua);
}

async function recordInvitationOpen() {
    if (!STATE.isFirebaseActive || !STATE.db || STATE.openLoggedInSession) return;
    if (!STATE.guestCode || isLinkPreviewBot()) return;

    STATE.openLoggedInSession = true;
    const cleanCode = STATE.guestCode.slice(0, 30);
    const cleanName = (STATE.guestName || "Tamu Undangan").slice(0, 60);

    try {
        await STATE.db.collection(CONFIG.collections.openLogs).add({
            guestCode: cleanCode,
            guestName: cleanName,
            openedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (err) {
        console.warn("Log buka undangan gagal dicatat:", err);
    }
}

async function resolveGuestFromDatabase() {
    const code = getGuestCodeFromURL();
    STATE.guestCode = code;

    if (!code || !STATE.isFirebaseActive || !STATE.db) {
        applyGuestProfile({ code, name: "Tamu Undangan", category: "" });
        return;
    }

    try {
        const docRef = STATE.db.collection(CONFIG.collections.guests).doc(code);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
            const data = docSnap.data() || {};
            applyGuestProfile({
                code,
                name: data.name || "Tamu Undangan",
                category: data.category || ""
            });
        } else {
            applyGuestProfile({ code, name: "Tamu Undangan", category: "" });
        }
    } catch (err) {
        console.warn("Gagal memuat data tamu berdasarkan kode:", err);
        applyGuestProfile({ code, name: "Tamu Undangan", category: "" });
    }
}

function animateCoverOnLoad() {
    const coverElements = document.querySelectorAll('#cover, #cover .animate-slide-up, #cover .animate-fade-in, #cover .animate-zoom');
    setTimeout(() => {
        coverElements.forEach(el => el.classList.add('is-visible'));
    }, 100);
}

if (DOM.btnOpen) {
    DOM.btnOpen.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        DOM.btnOpen.classList.add('btn-unlocking');
        recordInvitationOpen();

        try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
            }
        } catch (err) {
            // Abaikan jika browser menolak fullscreen
        }

        const coverArch = document.querySelector('.cover-glass-overlay');
        if (coverArch) coverArch.style.transform = 'scale(1.05)';

        setTimeout(() => {
            if (DOM.cover) {
                DOM.cover.classList.remove('is-visible', 'animate-zoom');
                DOM.cover.classList.add('opened-dramatic');
            }
            unlockPageScroll();
            initScrollAnimations();
            initCountUpNumbers();
        }, 400);

        setTimeout(() => {
            if (DOM.musicControl) DOM.musicControl.style.display = 'block';
            playAudio();
        }, 300);
    });
}

// ============================================================================
// 3. AUDIO & LIGHTBOX
// ============================================================================
function playAudio() {
    if (DOM.bgMusic) {
        DOM.bgMusic.play().then(() => {
            STATE.isPlaying = true;
            if (DOM.musicControl) {
                DOM.musicControl.classList.remove('paused');
                DOM.musicControl.classList.add('playing');
            }
        }).catch(err => console.warn("Autoplay diblokir:", err));
    }
}

if (DOM.musicControl) {
    DOM.musicControl.addEventListener('click', () => {
        if (STATE.isPlaying) {
            if (DOM.bgMusic) DOM.bgMusic.pause();
            DOM.musicControl.classList.add('paused');
            DOM.musicControl.classList.remove('playing');
        } else {
            if (DOM.bgMusic) DOM.bgMusic.play();
            DOM.musicControl.classList.remove('paused');
            DOM.musicControl.classList.add('playing');
        }
        STATE.isPlaying = !STATE.isPlaying;
    });
}

window.openLightbox = function(src) {
    if (src && src.match(/\.(jpeg|jpg|gif|png|webp)$/i) && DOM.lightbox.overlay && DOM.lightbox.img) {
        DOM.lightbox.img.src = src;
        DOM.lightbox.overlay.classList.add('active');
        document.documentElement.style.overflowY = 'hidden';
        DOM.body.style.overflowY = 'hidden';
    }
};

window.closeLightbox = function() {
    if (DOM.lightbox.overlay) {
        DOM.lightbox.overlay.classList.remove('active');
    }
    unlockPageScroll();
};

// ============================================================================
// 4. CUSTOM SELECT DROPDOWN LOGIC (RSVP)
// ============================================================================
function initCustomSelect() {
    if (!DOM.customSelect.wrapper) return;

    DOM.customSelect.selected.addEventListener("click", function(e) {
        e.stopPropagation();
        this.classList.toggle("select-arrow-active");
        DOM.customSelect.items.classList.toggle("select-hide");
    });

    const options = DOM.customSelect.items.querySelectorAll("div");
    options.forEach(option => {
        option.addEventListener("click", function(e) {
            e.stopPropagation();
            DOM.customSelect.text.textContent = this.textContent;
            DOM.rsvp.attendance.value = this.getAttribute("data-value");

            DOM.customSelect.selected.classList.remove("select-arrow-active");
            DOM.customSelect.items.classList.add("select-hide");
            DOM.customSelect.selected.style.borderColor = 'var(--bg-dark)';
        });
    });

    document.addEventListener("click", function(e) {
        if (!DOM.customSelect.wrapper.contains(e.target)) {
            DOM.customSelect.selected.classList.remove("select-arrow-active");
            DOM.customSelect.items.classList.add("select-hide");
        }
    });
}

// ============================================================================
// 5. ANIMATION SYSTEMS (OPTIMIZED SMOOTH SCROLL & COUNT)
// ============================================================================
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry, idx) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.classList.add('is-visible');
                }, idx * 70);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -20px 0px" });

    const targets = document.querySelectorAll(
        '.animate-slide-up, .animate-fade-in, .animate-fade-left, .animate-fade-right, .animate-zoom, .profile-anim'
    );
    targets.forEach(t => {
        if (DOM.cover && !DOM.cover.contains(t) && t !== DOM.cover) observer.observe(t);
    });

    const cinematicObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    const cinematicTargets = document.querySelectorAll('.reveal-cinematic, .reveal-line');
    cinematicTargets.forEach(t => cinematicObserver.observe(t));
}

function initCountUpNumbers() {
    const countElements = document.querySelectorAll('.count-up');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = +entry.target.getAttribute('data-target');
                let count = 0;
                const speed = target / 40;

                const update = () => {
                    if (count < target) {
                        count += speed;
                        entry.target.innerText = Math.ceil(count);
                        requestAnimationFrame(update);
                    } else {
                        entry.target.innerText = target;
                    }
                };
                update();
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    countElements.forEach(el => observer.observe(el));
}

// ============================================================================
// 6. TOGGLE GIFT SECTION (CLEAN GLASS), ATTENTION ANIMATION & TRACKING
// ============================================================================
function initGiftButtonAttention() {
    const btn = document.getElementById('btn-clean');
    const content = document.getElementById('clean-gift-content');
    const giftSection =
        (btn && (btn.closest('section') || btn.closest('.gift-section') || btn.parentElement)) ||
        (content && content.parentElement);

    if (!btn || !giftSection) return;

    let periodicTimer = null;
    let isInGiftZone = false;
    let finishingTriggered = false;

    const triggerBlink = (mode = 'normal') => {
        if (content && content.classList.contains('is-open')) return;
        const cls = mode === 'finishing' ? 'gift-btn-finishing' : 'gift-btn-attention';
        btn.classList.remove('gift-btn-attention', 'gift-btn-finishing');
        void btn.offsetWidth;
        btn.classList.add(cls);
    };

    const startPeriodicBlink = () => {
        if (periodicTimer) return;
        periodicTimer = setInterval(() => {
            if (isInGiftZone && (!content || !content.classList.contains('is-open'))) {
                triggerBlink('normal');
            }
        }, CONFIG.giftAttention.periodicIntervalMs);
    };

    const stopPeriodicBlink = () => {
        if (periodicTimer) {
            clearInterval(periodicTimer);
            periodicTimer = null;
        }
    };

    const centerObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    isInGiftZone = true;
                    triggerBlink('normal');
                    startPeriodicBlink();
                } else {
                    isInGiftZone = false;
                    stopPeriodicBlink();
                }
            });
        },
        {
            threshold: 0.45,
            rootMargin: '-20% 0px -20% 0px'
        }
    );

    centerObserver.observe(giftSection);

    window.addEventListener(
        'scroll',
        () => {
            if (content && content.classList.contains('is-open')) {
                stopPeriodicBlink();
                return;
            }
            const rect = giftSection.getBoundingClientRect();
            const viewportH = window.innerHeight || document.documentElement.clientHeight;
            const nearEndOfSection = rect.top < viewportH * 0.15 && rect.bottom > viewportH * 0.25;

            if (nearEndOfSection && !finishingTriggered) {
                finishingTriggered = true;
                triggerBlink('finishing');
            } else if (!nearEndOfSection && rect.bottom > viewportH) {
                finishingTriggered = false;
            }
        },
        { passive: true }
    );
}

async function logGiftOpenClick() {
    if (!STATE.isFirebaseActive || !STATE.db) return;

    const now = Date.now();
    if (now - STATE.lastCopyTime < STATE.copyCooldown) return;
    STATE.lastCopyTime = now;

    const currentGuestName = (DOM.rsvp.name && DOM.rsvp.name.value.trim()) || STATE.guestName || 'Tamu Undangan';

    try {
        await STATE.db.collection(CONFIG.collections.copyLogs).add({
            guestCode: STATE.guestCode || 'tanpa-kode',
            guestName: currentGuestName.slice(0, 60),
            actionType: 'open_gift',
            label: 'Buka Tanda Kasih',
            copiedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (err) {
        console.warn("Log buka tanda kasih gagal dicatat:", err);
    }
}

window.toggleCleanGift = function() {
    const content = document.getElementById('clean-gift-content');
    const btn = document.getElementById('btn-clean');

    if (!content || !btn) return;

    if (content.classList.contains('is-open')) {
        content.classList.remove('is-open');
        btn.classList.remove('is-active');
        btn.textContent = 'Buka Tanda Kasih';
    } else {
        content.classList.add('is-open');
        btn.classList.add('is-active');
        btn.classList.remove('gift-btn-attention', 'gift-btn-finishing');
        btn.textContent = 'Tutup Tanda Kasih ✕';
        logGiftOpenClick();
    }
};

// ============================================================================
// 7. NOTIFICATION, COPY TRACKING & VALIDATION
// ============================================================================
const ToastManager = {
    timeoutId: null,
    show(msg, type = 'success') {
        const toast = DOM.toast.container;
        if (!toast || !DOM.toast.message) return;
        const icon = toast.querySelector('.toast-icon');
        DOM.toast.message.textContent = msg;

        if (type === 'success') {
            if (icon) icon.textContent = '✨';
            toast.classList.remove('error');
        } else {
            if (icon) icon.textContent = '⚠️';
            toast.classList.add('error');
        }

        toast.classList.add('show');

        if (this.timeoutId) clearTimeout(this.timeoutId);
        this.timeoutId = setTimeout(() => {
            toast.classList.remove('show');
        }, CONFIG.toast.duration);
    }
};

async function logGiftCopyClick(btn) {
    if (!STATE.isFirebaseActive || !STATE.db) return;

    const now = Date.now();
    if (now - STATE.lastCopyTime < STATE.copyCooldown) return;
    STATE.lastCopyTime = now;

    const label = btn ? (btn.getAttribute('data-copy-label') || 'Tanda Kasih') : 'Tanda Kasih';
    const currentGuestName = (DOM.rsvp.name && DOM.rsvp.name.value.trim()) || STATE.guestName || 'Tamu Undangan';

    try {
        await STATE.db.collection(CONFIG.collections.copyLogs).add({
            guestCode: STATE.guestCode || 'tanpa-kode',
            guestName: currentGuestName.slice(0, 60),
            actionType: 'copy_gift',
            label: label.slice(0, 80),
            copiedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (err) {
        console.warn("Log salin rekening gagal dicatat:", err);
    }
}

window.copyText = function(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
        const old = btn.innerHTML;
        btn.innerHTML = `<span class="copy-icon">✔</span> Tersalin!`;
        ToastManager.show("Berhasil menyalin ke papan klip.");
        logGiftCopyClick(btn);
        setTimeout(() => {
            btn.innerHTML = old;
        }, 2000);
    }).catch(() => {
        ToastManager.show("Gagal menyalin otomatis. Silakan salin manual.", "error");
    });
};

function validateForm() {
    const nama = DOM.rsvp.name.value.trim();
    const ucapan = DOM.rsvp.wish.value.trim();
    const kehadiran = DOM.rsvp.attendance.value;

    if (!nama || !ucapan) {
        ToastManager.show("Nama dan ucapan tidak boleh kosong!", "error");
        return false;
    }

    if (nama.length > 50) {
        ToastManager.show("Nama terlalu panjang (Maks 50 karakter)", "error");
        return false;
    }

    if (ucapan.length > 500) {
        ToastManager.show("Ucapan terlalu panjang (Maks 500 karakter)", "error");
        return false;
    }

    if (!kehadiran) {
        ToastManager.show("Silakan pilih Konfirmasi Kehadiran!", "error");
        if (DOM.customSelect.selected) {
            DOM.customSelect.selected.style.borderColor = '#7e2a36';
        }
        return false;
    }

    return true;
}

// ============================================================================
// 8. DATABASE INTEGRATION (FIREBASE FIRESTORE) & CUSTOM WISH ORDERING
// ============================================================================
function getWishMillis(val) {
    if (!val) return 0;
    if (typeof val.toMillis === 'function') return val.toMillis();
    const t = new Date(val).getTime();
    return Number.isNaN(t) ? 0 : t;
}

function sortWishesByCustomOrder(rawDocs) {
    const baseSorted = [...rawDocs]
        .sort((a, b) => getWishMillis(b.waktu_submit) - getWishMillis(a.waktu_submit))
        .map((item, idx) => ({
            ...item,
            originalOrder: idx + 1
        }));

    const total = baseSorted.length;
    if (total === 0) return [];

    const slots = new Array(total).fill(null);
    const pinnedItems = [];
    const remainingItems = [];

    baseSorted.forEach(item => {
        const rawPos = Number(item.customOrder);
        if (Number.isInteger(rawPos) && rawPos >= 1) {
            pinnedItems.push({ ...item, targetPos: Math.min(rawPos, total) });
        } else {
            remainingItems.push(item);
        }
    });

    pinnedItems.sort((a, b) => a.targetPos - b.targetPos || a.originalOrder - b.originalOrder);

    pinnedItems.forEach(item => {
        let idx = item.targetPos - 1;
        while (idx < total && slots[idx] !== null) {
            idx++;
        }
        if (idx >= total) {
            idx = slots.findIndex(slot => slot === null);
        }
        if (idx !== -1) {
            slots[idx] = item;
        } else {
            remainingItems.push(item);
        }
    });

    let remCursor = 0;
    for (let i = 0; i < total; i++) {
        if (slots[i] === null && remCursor < remainingItems.length) {
            slots[i] = remainingItems[remCursor++];
        }
    }

    return slots.filter(Boolean);
}

async function initDatabaseAndGuest() {
    if (CONFIG.firebase.apiKey && CONFIG.firebase.projectId && typeof firebase !== 'undefined') {
        try {
            if (!firebase.apps.length) {
                firebase.initializeApp(CONFIG.firebase);
            }
            STATE.db = firebase.firestore();
            STATE.isFirebaseActive = true;

            await resolveGuestFromDatabase();
            initFirebaseRSVP();
            return;
        } catch (err) {
            console.warn("Firebase gagal diinisialisasi, beralih ke localStorage:", err);
        }
    }

    STATE.isFirebaseActive = false;
    resolveGuestFromURLOnly();
    initLocalStorageFallback();
}

function resolveGuestFromURLOnly() {
    const code = getGuestCodeFromURL();
    applyGuestProfile({ code, name: "Tamu Undangan", category: "" });
}

async function syncGuestRSVPStatus(nama, kehadiran) {
    if (!STATE.guestCode || !STATE.isFirebaseActive || !STATE.db) return;

    try {
        const guestRef = STATE.db.collection(CONFIG.collections.guests).doc(STATE.guestCode);
        await guestRef.set({
            rsvpStatus: kehadiran,
            rsvpSubmittedName: nama,
            rsvpUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    } catch (err) {
        console.warn("Sinkronisasi status RSVP ke profil tamu tertunda:", err);
    }
}

function initFirebaseRSVP() {
    STATE.db.collection(CONFIG.collections.rsvp)
        .orderBy("waktu_submit", "desc")
        .onSnapshot((snap) => {
            const visibleDocs = [];
            snap.forEach(doc => {
                const data = doc.data() || {};
                if (data.hiddenOnSite === true) return;
                visibleDocs.push({ id: doc.id, ...data });
            });
            STATE.allWishes = sortWishesByCustomOrder(visibleDocs);
            renderWishes();
        }, (error) => {
            console.error("Firebase Snapshot Error:", error);
        });

    if (!DOM.rsvp.form) return;

    DOM.rsvp.form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const now = Date.now();
        if (now - STATE.lastSubmitTime < STATE.submitCooldown) {
            ToastManager.show("Tunggu sebentar sebelum mengirim pesan lagi.", "error");
            return;
        }

        if (!validateForm()) return;

        const btn = DOM.rsvp.submitBtn;
        const oldText = btn ? btn.innerText : "Kirim Pesan";
        if (btn) {
            btn.innerText = "Mengirim...";
            btn.disabled = true;
        }

        const cleanNama = DOM.rsvp.name.value.trim();
        const cleanKehadiran = DOM.rsvp.attendance.value;
        const cleanUcapan = DOM.rsvp.wish.value.trim();

        const payload = {
            nama: cleanNama,
            kehadiran: cleanKehadiran,
            ucapan: cleanUcapan,
            guestCode: STATE.guestCode || null,
            hiddenOnSite: false,
            customOrder: null,
            adminReply: "",
            adminReaction: "",
            waktu_submit: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            await STATE.db.collection(CONFIG.collections.rsvp).add(payload);
            await syncGuestRSVPStatus(cleanNama, cleanKehadiran);
            STATE.currentWishesPage = 1;
            STATE.lastSubmitTime = Date.now();
            ToastManager.show("Terima kasih! Doa & konfirmasi Anda telah tersimpan.");
            handleResetForm();
        } catch (err) {
            console.error(err);
            ToastManager.show("Gagal mengirim pesan. Cek koneksi Anda.", "error");
        } finally {
            if (btn) {
                btn.innerText = oldText;
                btn.disabled = false;
            }
        }
    });
}

function initLocalStorageFallback() {
    const saved = localStorage.getItem('weddingWishes');
    const parsed = saved ? JSON.parse(saved) : [];
    STATE.allWishes = sortWishesByCustomOrder(parsed.filter(item => item.hiddenOnSite !== true));
    renderWishes();

    if (!DOM.rsvp.form) return;

    DOM.rsvp.form.addEventListener('submit', function(e) {
        e.preventDefault();

        const now = Date.now();
        if (now - STATE.lastSubmitTime < STATE.submitCooldown) {
            ToastManager.show("Tunggu sebentar sebelum mengirim pesan lagi.", "error");
            return;
        }

        if (!validateForm()) return;

        const btn = DOM.rsvp.submitBtn;
        if (btn) {
            btn.innerText = "Menyimpan...";
            btn.disabled = true;
        }

        setTimeout(() => {
            const rawSaved = localStorage.getItem('weddingWishes');
            const currentList = rawSaved ? JSON.parse(rawSaved) : [];
            const newWish = {
                nama: DOM.rsvp.name.value.trim(),
                kehadiran: DOM.rsvp.attendance.value,
                ucapan: DOM.rsvp.wish.value.trim(),
                guestCode: STATE.guestCode || null,
                hiddenOnSite: false,
                customOrder: null,
                adminReply: "",
                adminReaction: "",
                waktu_submit: new Date().toISOString()
            };
            currentList.unshift(newWish);
            localStorage.setItem('weddingWishes', JSON.stringify(currentList));

            STATE.allWishes = sortWishesByCustomOrder(currentList.filter(item => item.hiddenOnSite !== true));
            STATE.currentWishesPage = 1;
            STATE.lastSubmitTime = Date.now();
            renderWishes();
            ToastManager.show("Data tersimpan (Mode Offline).");
            handleResetForm();
            if (btn) {
                btn.innerText = "Kirim Pesan";
                btn.disabled = false;
            }
        }, 800);
    });
}

// ============================================================================
// 9. RENDERING SYSTEM (GUESTBOOK - MAX 5 PER PAGE + LIAT LEBIH BANYAK / SEDIKIT)
// ============================================================================
function initWishesSlideControls() {
    if (!DOM.rsvp.list) return;

    if (DOM.rsvp.btnLoadMore) {
        DOM.rsvp.btnLoadMore.style.display = 'none';
    }

    let navWrap = document.getElementById('wishes-slide-nav');
    if (!navWrap) {
        navWrap = document.createElement('div');
        navWrap.id = 'wishes-slide-nav';
        navWrap.style.cssText = 'display:none; justify-content:center; align-items:center; gap:10px; margin-top:16px; flex-wrap:wrap;';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.id = 'btn-wishes-prev';
        prevBtn.textContent = '← Sebelumnya';
        prevBtn.style.cssText = 'padding:8px 14px; border-radius:20px; border:1px solid var(--bg-dark); background:#fff; color:var(--bg-dark); font-size:0.78rem; font-weight:600; cursor:pointer;';

        const infoSpan = document.createElement('span');
        infoSpan.id = 'wishes-slide-info';
        infoSpan.style.cssText = 'font-size:0.78rem; color:var(--text-dark); width:auto;';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.id = 'btn-wishes-more-less';
        nextBtn.textContent = 'Lihat Lebih Banyak';
        nextBtn.style.cssText = 'padding:8px 16px; border-radius:20px; border:1px solid var(--bg-dark); background:var(--bg-dark); color:#fff; font-size:0.78rem; font-weight:600; cursor:pointer;';

        navWrap.appendChild(prevBtn);
        navWrap.appendChild(infoSpan);
        navWrap.appendChild(nextBtn);

        if (DOM.rsvp.container) {
            DOM.rsvp.container.appendChild(navWrap);
        } else if (DOM.rsvp.list.parentNode) {
            DOM.rsvp.list.insertAdjacentElement('afterend', navWrap);
        }
    }

    DOM.rsvp.navWrap = navWrap;
    DOM.rsvp.btnPrev = document.getElementById('btn-wishes-prev');
    DOM.rsvp.btnNext = document.getElementById('btn-wishes-more-less');
    DOM.rsvp.pageInfo = document.getElementById('wishes-slide-info');

    if (DOM.rsvp.btnPrev && !DOM.rsvp.btnPrev.dataset.bound) {
        DOM.rsvp.btnPrev.dataset.bound = '1';
        DOM.rsvp.btnPrev.addEventListener('click', () => {
            if (STATE.currentWishesPage > 1) {
                STATE.currentWishesPage -= 1;
                renderWishes();
            }
        });
    }

    if (DOM.rsvp.btnNext && !DOM.rsvp.btnNext.dataset.bound) {
        DOM.rsvp.btnNext.dataset.bound = '1';
        DOM.rsvp.btnNext.addEventListener('click', () => {
            const totalPages = Math.max(1, Math.ceil(STATE.allWishes.length / CONFIG.wishes.perPage));
            if (STATE.currentWishesPage >= totalPages) {
                STATE.currentWishesPage = 1;
                renderWishes();
                if (DOM.rsvp.container) {
                    DOM.rsvp.container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            } else {
                STATE.currentWishesPage += 1;
                renderWishes();
            }
        });
    }
}

function renderWishes() {
    initWishesSlideControls();
    if (!DOM.rsvp.list) return;

    const totalItems = STATE.allWishes.length;
    if (DOM.rsvp.container) {
        DOM.rsvp.container.style.display = totalItems > 0 ? 'block' : 'none';
    }
    DOM.rsvp.list.innerHTML = '';

    if (!totalItems) {
        STATE.currentWishesPage = 1;
        if (DOM.rsvp.navWrap) DOM.rsvp.navWrap.style.display = 'none';
        return;
    }

    const perPage = CONFIG.wishes.perPage;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    if (STATE.currentWishesPage > totalPages) {
        STATE.currentWishesPage = totalPages;
    }

    const startIdx = (STATE.currentWishesPage - 1) * perPage;
    const toShow = STATE.allWishes.slice(startIdx, startIdx + perPage);

    toShow.forEach(w => {
        const isHadir = w.kehadiran === 'Hadir';
        const badgeClass = isHadir ? 'badge-hadir' : 'badge-absen';
        const badgeText = isHadir ? '✓ Hadir' : '✕ Berhalangan';

        const itemEl = document.createElement('div');
        itemEl.className = 'wish-item';

        const headerEl = document.createElement('div');
        headerEl.className = 'wish-header';

        const nameEl = document.createElement('span');
        nameEl.className = 'wish-name';
        nameEl.textContent = w.nama || 'Tamu Undangan';

        const badgeEl = document.createElement('span');
        badgeEl.className = `badge ${badgeClass}`;
        badgeEl.textContent = badgeText;

        const textEl = document.createElement('p');
        textEl.className = 'wish-text';
        textEl.textContent = `"${w.ucapan || ''}"`;

        headerEl.appendChild(nameEl);
        headerEl.appendChild(badgeEl);
        itemEl.appendChild(headerEl);
        itemEl.appendChild(textEl);

        if (w.adminReply || w.adminReaction) {
            const replyBox = document.createElement('div');
            replyBox.className = 'admin-reply-box';

            const labelEl = document.createElement('span');
            labelEl.className = 'admin-reply-label';
            labelEl.textContent = w.adminReaction
                ? `Taufik & Rahma ${w.adminReaction}`
                : 'Taufik & Rahma';
            replyBox.appendChild(labelEl);

            if (w.adminReply) {
                const replyText = document.createElement('p');
                replyText.className = 'admin-reply-text';
                replyText.textContent = w.adminReply;
                replyBox.appendChild(replyText);
            }

            itemEl.appendChild(replyBox);
        }

        DOM.rsvp.list.appendChild(itemEl);
    });

    const hasMultiplePages = totalPages > 1;
    const isAtMaxPage = STATE.currentWishesPage >= totalPages;

    if (DOM.rsvp.navWrap) {
        DOM.rsvp.navWrap.style.display = hasMultiplePages ? 'flex' : 'none';
    }
    if (DOM.rsvp.pageInfo) {
        DOM.rsvp.pageInfo.textContent = `Halaman ${STATE.currentWishesPage} dari ${totalPages}`;
    }
    if (DOM.rsvp.btnPrev) {
        DOM.rsvp.btnPrev.disabled = STATE.currentWishesPage <= 1;
        DOM.rsvp.btnPrev.style.opacity = STATE.currentWishesPage <= 1 ? '0.45' : '1';
    }
    if (DOM.rsvp.btnNext) {
        DOM.rsvp.btnNext.disabled = false;
        DOM.rsvp.btnNext.style.opacity = '1';
        DOM.rsvp.btnNext.textContent = isAtMaxPage ? 'Lihat Lebih Sedikit' : 'Lihat Lebih Banyak';
    }
}

function handleResetForm() {
    if (!DOM.rsvp.form) return;
    DOM.rsvp.form.reset();
    if (DOM.rsvp.attendance) DOM.rsvp.attendance.value = "";
    if (DOM.customSelect.text) DOM.customSelect.text.textContent = "Konfirmasi Kehadiran";
    if (DOM.customSelect.selected) DOM.customSelect.selected.style.borderColor = 'var(--bg-dark)';
    if (STATE.guestName && STATE.guestName !== "Tamu Undangan" && DOM.rsvp.name) {
        DOM.rsvp.name.value = STATE.guestName;
    }
}

// START APPLICATION
document.addEventListener('DOMContentLoaded', initApp);
