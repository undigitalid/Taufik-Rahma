const ADMIN_CONFIG = {
    inviteBaseUrl: "https://taufikrahma.my.id/",
    collections: {
        guests: "guests",
        rsvp: "rsvp_tamu",
        copyLogs: "gift_copy_logs"
    },
    firebase: {
        apiKey: "AIzaSyDe3cTG3Dtu3-068pP_4bztkMiCkxD5xgw",
        authDomain: "taufik---rahma.firebaseapp.com",
        projectId: "taufik---rahma",
        storageBucket: "taufik---rahma.firebasestorage.app",
        messagingSenderId: "164240300823",
        appId: "1:164240300823:web:f7d6e7bf97b57259aa3552"
    }
};

if (!firebase.apps.length) {
    firebase.initializeApp(ADMIN_CONFIG.firebase);
}

const auth = firebase.auth();
const db = firebase.firestore();

const els = {
    loginSection: document.getElementById('login-section'),
    dashboardSection: document.getElementById('dashboard-section'),
    sessionBar: document.getElementById('admin-session-bar'),
    emailLabel: document.getElementById('admin-email-label'),
    btnLogout: document.getElementById('btn-logout'),
    loginForm: document.getElementById('login-form'),
    loginEmail: document.getElementById('admin-email'),
    loginPassword: document.getElementById('admin-password'),
    loginError: document.getElementById('login-error'),
    addGuestForm: document.getElementById('add-guest-form'),
    newName: document.getElementById('new-guest-name'),
    newCategory: document.getElementById('new-guest-category'),
    newCode: document.getElementById('new-guest-code'),
    btnRandomCode: document.getElementById('btn-random-code'),
    guestFormStatus: document.getElementById('guest-form-status'),
    guestsBody: document.getElementById('guests-table-body'),
    copyLogsBody: document.getElementById('copy-logs-body'),
    statTotalGuests: document.getElementById('stat-total-guests'),
    statHadir: document.getElementById('stat-hadir'),
    statAbsen: document.getElementById('stat-absen'),
    statCopyCount: document.getElementById('stat-copy-count')
};

let unsubGuests = null;
let unsubRsvp = null;
let unsubLogs = null;
let latestGuests = [];
let latestRsvp = [];

function generateShortCode(length = 5) {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    const array = new Uint32Array(length);
    crypto.getRandomValues(array);
    let out = "";
    for (let i = 0; i < length; i++) {
        out += chars[array[i] % chars.length];
    }
    return out;
}

function sanitizeCode(raw) {
    return (raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20);
}

function buildInviteLink(code) {
    const url = new URL(ADMIN_CONFIG.inviteBaseUrl);
    url.searchParams.set("g", code);
    return url.toString();
}

function setFormStatus(msg, isError = false) {
    els.guestFormStatus.textContent = msg;
    els.guestFormStatus.classList.toggle('msg-error', isError);
}

function formatTimestamp(ts) {
    if (!ts) return "-";
    const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function recalculateStats() {
    els.statTotalGuests.textContent = String(latestGuests.length);

    let hadir = 0;
    let absen = 0;

    // Gabungkan status dari koleksi guests & rsvp_tamu (utamakan rsvp_tamu jika ada)
    const rsvpByCode = new Map();
    latestRsvp.forEach(item => {
        if (item.guestCode) {
            rsvpByCode.set(item.guestCode, item.kehadiran);
        }
    });

    if (latestGuests.length > 0) {
        latestGuests.forEach(g => {
            const status = rsvpByCode.get(g.code) || g.rsvpStatus;
            if (status === "Hadir") hadir += 1;
            else if (status === "Berhalangan") absen += 1;
        });
    } else {
        latestRsvp.forEach(item => {
            if (item.kehadiran === "Hadir") hadir += 1;
            else if (item.kehadiran === "Berhalangan") absen += 1;
        });
    }

    els.statHadir.textContent = String(hadir);
    els.statAbsen.textContent = String(absen);
}

function renderGuestsTable() {
    els.guestsBody.innerHTML = "";

    if (!latestGuests.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.style.textAlign = "center";
        td.style.color = "#6c7570";
        td.textContent = "Belum ada tamu terdaftar.";
        tr.appendChild(td);
        els.guestsBody.appendChild(tr);
        return;
    }

    const rsvpByCode = new Map();
    latestRsvp.forEach(item => {
        if (item.guestCode) {
            rsvpByCode.set(item.guestCode, item.kehadiran);
        }
    });

    latestGuests.forEach(guest => {
        const status = rsvpByCode.get(guest.code) || guest.rsvpStatus || "Menunggu";
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.textContent = guest.name || "-";

        const tdCat = document.createElement('td');
        tdCat.textContent = guest.category || "-";

        const tdCode = document.createElement('td');
        const codeSpan = document.createElement('span');
        codeSpan.className = "code-pill";
        codeSpan.textContent = guest.code;
        tdCode.appendChild(codeSpan);

        const tdStatus = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = "badge";
        if (status === "Hadir") {
            badge.classList.add("badge-hadir");
            badge.textContent = "Hadir";
        } else if (status === "Berhalangan") {
            badge.classList.add("badge-absen");
            badge.textContent = "Berhalangan";
        } else {
            badge.classList.add("badge-menunggu");
            badge.textContent = "Menunggu";
        }
        tdStatus.appendChild(badge);

        const tdActions = document.createElement('td');
        const rowDiv = document.createElement('div');
        rowDiv.className = "actions-row";

        const btnCopy = document.createElement('button');
        btnCopy.type = "button";
        btnCopy.className = "btn-accent btn-sm";
        btnCopy.textContent = "Salin Link";
        btnCopy.addEventListener('click', () => {
            const link = buildInviteLink(guest.code);
            navigator.clipboard.writeText(link).then(() => {
                btnCopy.textContent = "Tersalin";
                setTimeout(() => { btnCopy.textContent = "Salin Link"; }, 1800);
            });
        });

        const btnDelete = document.createElement('button');
        btnDelete.type = "button";
        btnDelete.className = "btn-danger btn-sm";
        btnDelete.textContent = "Hapus";
        btnDelete.addEventListener('click', async () => {
            if (!confirm(`Hapus tamu "${guest.name}" (${guest.code})?`)) return;
            await db.collection(ADMIN_CONFIG.collections.guests).doc(guest.code).delete();
        });

        rowDiv.appendChild(btnCopy);
        rowDiv.appendChild(btnDelete);
        tdActions.appendChild(rowDiv);

        tr.appendChild(tdName);
        tr.appendChild(tdCat);
        tr.appendChild(tdCode);
        tr.appendChild(tdStatus);
        tr.appendChild(tdActions);
        els.guestsBody.appendChild(tr);
    });
}

function renderCopyLogs(logs) {
    els.copyLogsBody.innerHTML = "";
    els.statCopyCount.textContent = String(logs.length);

    if (!logs.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.style.textAlign = "center";
        td.style.color = "#6c7570";
        td.textContent = "Belum ada aktivitas salin rekening.";
        tr.appendChild(td);
        els.copyLogsBody.appendChild(tr);
        return;
    }

    logs.forEach(log => {
        const tr = document.createElement('tr');

        const tdTime = document.createElement('td');
        tdTime.textContent = formatTimestamp(log.copiedAt);

        const tdGuest = document.createElement('td');
        tdGuest.textContent = log.guestName || "Tamu Undangan";

        const tdCode = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = "code-pill";
        pill.textContent = log.guestCode || "-";
        tdCode.appendChild(pill);

        const tdLabel = document.createElement('td');
        tdLabel.textContent = log.label || "-";

        tr.appendChild(tdTime);
        tr.appendChild(tdGuest);
        tr.appendChild(tdCode);
        tr.appendChild(tdLabel);
        els.copyLogsBody.appendChild(tr);
    });
}

function startListeners() {
    stopListeners();

    unsubGuests = db.collection(ADMIN_CONFIG.collections.guests)
        .orderBy("createdAt", "desc")
        .onSnapshot(snap => {
            latestGuests = [];
            snap.forEach(doc => {
                latestGuests.push({ code: doc.id, ...doc.data() });
            });
            renderGuestsTable();
            recalculateStats();
        }, err => console.error("Error guests listener:", err));

    unsubRsvp = db.collection(ADMIN_CONFIG.collections.rsvp)
        .orderBy("waktu_submit", "desc")
        .onSnapshot(snap => {
            latestRsvp = [];
            snap.forEach(doc => latestRsvp.push(doc.data()));
            renderGuestsTable();
            recalculateStats();
        }, err => console.error("Error rsvp listener:", err));

    unsubLogs = db.collection(ADMIN_CONFIG.collections.copyLogs)
        .orderBy("copiedAt", "desc")
        .limit(100)
        .onSnapshot(snap => {
            const logs = [];
            snap.forEach(doc => logs.push(doc.data()));
            renderCopyLogs(logs);
        }, err => console.error("Error copy logs listener:", err));
}

function stopListeners() {
    if (typeof unsubGuests === "function") unsubGuests();
    if (typeof unsubRsvp === "function") unsubRsvp();
    if (typeof unsubLogs === "function") unsubLogs();
    unsubGuests = null;
    unsubRsvp = null;
    unsubLogs = null;
}

els.btnRandomCode.addEventListener('click', () => {
    els.newCode.value = generateShortCode(5);
});

els.addGuestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.newName.value.trim();
    const category = els.newCategory.value.trim();
    const code = sanitizeCode(els.newCode.value) || generateShortCode(5);

    if (!name) {
        setFormStatus("Nama tamu wajib diisi.", true);
        return;
    }

    try {
        const docRef = db.collection(ADMIN_CONFIG.collections.guests).doc(code);
        await docRef.set({
            name,
            category,
            rsvpStatus: "Menunggu",
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        const link = buildInviteLink(code);
        try {
            await navigator.clipboard.writeText(link);
            setFormStatus(`Tamu "${name}" disimpan. Link tersalin: ${link}`);
        } catch {
            setFormStatus(`Tamu "${name}" disimpan. Link: ${link}`);
        }

        els.newName.value = "";
        els.newCategory.value = "";
        els.newCode.value = "";
    } catch (err) {
        console.error(err);
        setFormStatus("Gagal menyimpan tamu. Pastikan aturan Firestore mengizinkan admin.", true);
    }
});

els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.loginError.textContent = "";
    try {
        await auth.signInWithEmailAndPassword(
            els.loginEmail.value.trim(),
            els.loginPassword.value
        );
    } catch (err) {
        console.error(err);
        els.loginError.textContent = "Email atau kata sandi salah.";
    }
});

els.btnLogout.addEventListener('click', async () => {
    await auth.signOut();
});

auth.onAuthStateChanged(user => {
    if (user) {
        els.loginSection.style.display = "none";
        els.dashboardSection.style.display = "block";
        els.sessionBar.style.display = "flex";
        els.emailLabel.textContent = user.email || "Admin";
        startListeners();
    } else {
        stopListeners();
        els.loginSection.style.display = "block";
        els.dashboardSection.style.display = "none";
        els.sessionBar.style.display = "none";
        els.emailLabel.textContent = "";
    }
});