/**
 * ============================================================================
 * ADMIN INVITATION PANEL - TAUFIK & RAHMA EDITION
 * ============================================================================
 */

const ADMIN_CONFIG = {
    inviteBaseUrl: "https://taufikrahma.my.id/",
    shortCodeMaxLength: 4,
    wishesPerPage: 2,
    guestScrollThreshold: 5,
    auditScrollThreshold: 5,
    // Disamarkan dengan Base64 agar tidak langsung terbaca teks polos di repo publik
    _u: "YWh0YXN0ZXJpekBnbWFpbC5jb20=",
    _cAudit: "Z2lmdF9jb3B5X2xvZ3M=",
    _cPolicy: "c3lzdGVtX3BvbGljaWVz",
    _dPolicy: "YXVkaXRfdmlld19ydWxl",
    collections: {
        guests: "guests",
        rsvp: "rsvp_tamu",
        openLogs: "invite_open_logs"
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

const WISH_PREV_SNAPSHOT_KEY = "taufikrahma_wish_prev_order_v1";
const OPEN_FILTER_BAR_ID = "open-logs-sort-toolbar";

function _dec(b64) {
    try {
        return atob(b64);
    } catch {
        return "";
    }
}

const PRIMARY_ADMIN_EMAIL = _dec(ADMIN_CONFIG._u).toLowerCase();
const AUDIT_COLLECTION = _dec(ADMIN_CONFIG._cAudit);
const POLICY_COLLECTION = _dec(ADMIN_CONFIG._cPolicy);
const POLICY_DOC_ID = _dec(ADMIN_CONFIG._dPolicy);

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
    previewBox: document.getElementById('generated-link-box'),
    previewGuestLabel: document.getElementById('preview-guest-label'),
    previewLinkUrl: document.getElementById('preview-link-url'),
    btnCopyPreviewLink: document.getElementById('btn-copy-preview-link'),
    btnOpenPreviewLink: document.getElementById('btn-open-preview-link'),

    guestStatusFilters: document.getElementById('guest-status-filters'),
    guestSearchInput: document.getElementById('guest-search-input'),
    guestsTableWrap: document.getElementById('guests-table-wrap'),
    guestsBody: document.getElementById('guests-table-body'),

    openLogsWrap: document.getElementById('open-logs-wrap'),
    openLogsBody: document.getElementById('open-logs-body'),

    copyLogFilters: document.getElementById('copy-log-filters'),
    copyLogSearch: document.getElementById('copy-log-search'),
    copyLogsWrap: document.getElementById('copy-logs-wrap'),
    copyLogsBody: document.getElementById('copy-logs-body'),

    adminWishesList: document.getElementById('admin-wishes-list'),
    wishesPagination: document.getElementById('wishes-pagination'),
    btnWishesPrev: document.getElementById('btn-wishes-prev'),
    btnWishesNext: document.getElementById('btn-wishes-next'),
    wishesPageInfo: document.getElementById('wishes-page-info'),

    statTotalGuests: document.getElementById('stat-total-guests'),
    statHadir: document.getElementById('stat-hadir'),
    statAbsen: document.getElementById('stat-absen'),
    statAuditCard: document.getElementById('stat-audit-card'),
    statCopyCount: document.getElementById('stat-copy-count'),

    auditSection: document.getElementById('audit-section'),
    ownerAccessPanel: document.getElementById('owner-access-panel'),
    toggleAllowOtherAdmins: document.getElementById('toggle-allow-other-admins'),
    allowedViewerEmails: document.getElementById('allowed-viewer-emails'),
    btnSaveAccess: document.getElementById('btn-save-access'),
    accessSaveStatus: document.getElementById('access-save-status'),

    modal: {
        backdrop: document.getElementById('confirm-modal'),
        title: document.getElementById('confirm-modal-title'),
        desc: document.getElementById('confirm-modal-desc'),
        btnCancel: document.getElementById('btn-modal-cancel'),
        btnConfirm: document.getElementById('btn-modal-confirm')
    },
    toast: document.getElementById('admin-toast')
};

let unsubGuests = null;
let unsubRsvp = null;
let unsubOpenLogs = null;
let unsubLogs = null;
let unsubPolicy = null;

let latestGuests = [];
let latestRsvp = [];
let orderedWishes = [];
let latestOpenLogs = [];
let latestCopyLogs = [];

let guestStatusFilter = "all";
let guestSearchQuery = "";
let copyLogFilter = "all";
let copyLogSearchQuery = "";
// "recent" = riwayat terbaru (tanggal & jam) | "most" = paling sering ke paling jarang | "least" = paling jarang ke paling sering
let openViewMode = "recent";

let currentWishesPage = 1;
let currentUserEmail = "";
let currentPolicy = { allowAllAdmins: false, allowedEmails: [] };
let toastTimer = null;
let pendingConfirmAction = null;

function showToast(message, isError = false) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.toggle('error', isError);
    els.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        els.toast.classList.remove('show');
    }, 2800);
}

function openConfirmModal({ title = "Konfirmasi Penghapusan", leadText = "", targetLabel = "", detailText = "", onConfirm }) {
    pendingConfirmAction = onConfirm;
    els.modal.title.textContent = title;
    els.modal.desc.textContent = "";

    if (leadText) {
        els.modal.desc.appendChild(document.createTextNode(`${leadText} `));
    }
    if (targetLabel) {
        const strong = document.createElement('span');
        strong.className = 'modal-highlight';
        strong.textContent = targetLabel;
        els.modal.desc.appendChild(strong);
    }
    if (detailText) {
        els.modal.desc.appendChild(document.createTextNode(` ${detailText}`));
    }

    els.modal.backdrop.classList.add('is-open');
}

function closeConfirmModal() {
    pendingConfirmAction = null;
    els.modal.backdrop.classList.remove('is-open');
}

els.modal.btnCancel.addEventListener('click', closeConfirmModal);
els.modal.backdrop.addEventListener('click', (e) => {
    if (e.target === els.modal.backdrop) closeConfirmModal();
});
els.modal.btnConfirm.addEventListener('click', async () => {
    const action = pendingConfirmAction;
    closeConfirmModal();
    if (typeof action === 'function') {
        await action();
    }
});

function isPrimaryAdmin(email) {
    return Boolean(email) && email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

function canViewAudit(email, policy) {
    if (!email) return false;
    const norm = email.toLowerCase();
    if (norm === PRIMARY_ADMIN_EMAIL) return true;
    if (policy && policy.allowAllAdmins) return true;
    if (policy && Array.isArray(policy.allowedEmails)) {
        return policy.allowedEmails.includes(norm);
    }
    return false;
}

function applyAuditVisibility() {
    const primary = isPrimaryAdmin(currentUserEmail);
    const allowed = canViewAudit(currentUserEmail, currentPolicy);

    if (!allowed && openViewMode !== "recent") {
        openViewMode = "recent";
    }

    if (els.statAuditCard) {
        els.statAuditCard.style.display = allowed ? "block" : "none";
    }
    if (els.auditSection) {
        els.auditSection.style.display = allowed ? "block" : "none";
    }
    if (els.ownerAccessPanel) {
        els.ownerAccessPanel.classList.toggle("show", primary);
    }

    renderOpenLogs(latestOpenLogs);

    if (allowed && !unsubLogs && AUDIT_COLLECTION) {
        unsubLogs = db.collection(AUDIT_COLLECTION)
            .orderBy("copiedAt", "desc")
            .limit(100)
            .onSnapshot(snap => {
                latestCopyLogs = [];
                snap.forEach(doc => latestCopyLogs.push(doc.data()));
                renderCopyLogs(latestCopyLogs);
                renderGuestsTable();
                recalculateStats();
            }, err => {
                if (err && err.code !== "permission-denied") {
                    console.error("Error audit listener:", err);
                }
            });
    } else if (!allowed && typeof unsubLogs === "function") {
        unsubLogs();
        unsubLogs = null;
    }
}

function generateShortCode(length = ADMIN_CONFIG.shortCodeMaxLength) {
    const safeLen = Math.min(Math.max(length, 1), ADMIN_CONFIG.shortCodeMaxLength);
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    const array = new Uint32Array(safeLen);
    crypto.getRandomValues(array);
    let out = "";
    for (let i = 0; i < safeLen; i++) {
        out += chars[array[i] % chars.length];
    }
    return out;
}

function sanitizeCode(raw) {
    return (raw || "")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, ADMIN_CONFIG.shortCodeMaxLength);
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

function showLinkPreview(guestName, code, link) {
    if (!els.previewBox) return;
    els.previewGuestLabel.textContent = `${guestName} (${code})`;
    els.previewLinkUrl.textContent = link;
    if (els.btnOpenPreviewLink) {
        els.btnOpenPreviewLink.href = link;
    }
    if (els.btnCopyPreviewLink) {
        els.btnCopyPreviewLink.onclick = async () => {
            try {
                await navigator.clipboard.writeText(link);
                showToast(`Link untuk "${guestName}" disalin.`);
            } catch {
                showToast("Gagal menyalin link otomatis.", true);
            }
        };
    }
    els.previewBox.classList.add("show");
}

function formatTimestamp(ts) {
    if (!ts) return "-";
    const date = typeof ts.toDate === "function"
        ? ts.toDate()
        : (ts && typeof ts.seconds === "number" ? new Date(ts.seconds * 1000) : new Date(ts));
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getLogMillis(val) {
    if (!val) return 0;
    if (typeof val.toMillis === "function") return val.toMillis();
    if (typeof val.seconds === "number") return val.seconds * 1000;
    const t = new Date(val).getTime();
    return Number.isNaN(t) ? 0 : t;
}

function normalizeAttendanceStatus(rawStatus) {
    if (rawStatus === "Hadir") return "Hadir";
    if (rawStatus === "Berhalangan" || rawStatus === "Tidak Hadir") return "Tidak Hadir";
    return "";
}

function getWishMillis(val) {
    if (!val) return 0;
    if (typeof val.toMillis === "function") return val.toMillis();
    if (val && typeof val.seconds === "number") return val.seconds * 1000;
    const t = new Date(val).getTime();
    return Number.isNaN(t) ? 0 : t;
}

function getBaseChronologicalWishes(rawList) {
    return [...rawList]
        .sort((a, b) => getWishMillis(b.waktu_submit) - getWishMillis(a.waktu_submit))
        .map((item, idx) => ({
            ...item,
            originalOrder: idx + 1
        }));
}

function computeOrderedWishes(rawList) {
    const baseSorted = getBaseChronologicalWishes(rawList);
    if (!baseSorted.length) return [];

    const hasAnyCustom = baseSorted.some(item => {
        const n = Number(item.customOrder);
        return Number.isInteger(n) && n >= 1;
    });

    if (!hasAnyCustom) {
        return baseSorted.map((item, idx) => ({
            ...item,
            displayOrder: idx + 1
        }));
    }

    const freshItems = [];
    const customItems = [];

    baseSorted.forEach(item => {
        const n = Number(item.customOrder);
        if (Number.isInteger(n) && n >= 1) {
            customItems.push(item);
        } else {
            freshItems.push(item);
        }
    });

    customItems.sort((a, b) => Number(a.customOrder) - Number(b.customOrder) || a.originalOrder - b.originalOrder);

    return [...freshItems, ...customItems].map((item, idx) => ({
        ...item,
        displayOrder: idx + 1
    }));
}

function savePreviousOrderSnapshot(currentList) {
    try {
        const ids = currentList.map(item => item.id);
        localStorage.setItem(WISH_PREV_SNAPSHOT_KEY, JSON.stringify(ids));
    } catch (err) {
        console.warn("Gagal menyimpan snapshot urutan sebelumnya:", err);
    }
}

function clearPreviousOrderSnapshot() {
    try {
        localStorage.removeItem(WISH_PREV_SNAPSHOT_KEY);
    } catch {}
}

function buildAutoCustomSequence(currentList) {
    const n = currentList.length;
    if (n <= 1) return [...currentList];

    const rotated = currentList.map((_, idx) => currentList[(idx + Math.max(1, Math.floor(n / 2))) % n]);
    for (let i = rotated.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rotated[i], rotated[j]] = [rotated[j], rotated[i]];
    }

    const sameOrder = rotated.every((item, idx) => currentList[idx] && item.id === currentList[idx].id);
    if (sameOrder && n > 1) {
        [rotated[0], rotated[1]] = [rotated[1], rotated[0]];
    }
    return rotated;
}

async function applyAutoCustomOrder() {
    const currentSeq = computeOrderedWishes(latestRsvp);
    if (currentSeq.length <= 1) return;

    savePreviousOrderSnapshot(currentSeq);

    const nextSeq = buildAutoCustomSequence(currentSeq);
    const batch = db.batch();
    nextSeq.forEach((item, idx) => {
        const ref = db.collection(ADMIN_CONFIG.collections.rsvp).doc(item.id);
        batch.update(ref, { customOrder: idx + 1 });
    });
    await batch.commit();
}

async function restorePreviousOrOriginalOrder() {
    const baseChronological = getBaseChronologicalWishes(latestRsvp);
    if (!baseChronological.length) return;

    const batch = db.batch();
    baseChronological.forEach(item => {
        const ref = db.collection(ADMIN_CONFIG.collections.rsvp).doc(item.id);
        batch.update(ref, { customOrder: null });
    });

    clearPreviousOrderSnapshot();
    await batch.commit();
}

function buildGuestMaps() {
    const rsvpByCode = new Map();
    const rsvpByName = new Set();

    latestRsvp.forEach(item => {
        const normAtt = normalizeAttendanceStatus(item.kehadiran);
        if (item.guestCode && normAtt) {
            rsvpByCode.set(item.guestCode, normAtt);
        }
        if (item.nama) {
            rsvpByName.add(String(item.nama).trim().toLowerCase());
        }
    });

    const openedCodes = new Set();
    latestOpenLogs.forEach(log => {
        if (log.guestCode && log.guestCode !== "tanpa-kode") {
            openedCodes.add(String(log.guestCode).trim());
        }
    });
    latestCopyLogs.forEach(log => {
        if (log.guestCode && log.guestCode !== "tanpa-kode") {
            openedCodes.add(String(log.guestCode).trim());
        }
    });

    return { rsvpByCode, rsvpByName, openedCodes };
}

function resolveGuestState(guest, maps) {
    const { rsvpByCode, rsvpByName, openedCodes } = maps;
    const rsvpStatus = rsvpByCode.get(guest.code) || normalizeAttendanceStatus(guest.rsvpStatus);
    const hasOpenedLog = openedCodes.has(guest.code) || Boolean(guest.openedAt);
    const hasRsvpByName = guest.name ? rsvpByName.has(String(guest.name).trim().toLowerCase()) : false;
    const hasOpened = Boolean(rsvpStatus) || hasOpenedLog || hasRsvpByName;

    if (rsvpStatus === "Hadir") {
        return { label: "Hadir", badgeClass: "badge-hadir", hasOpened: true };
    }
    if (rsvpStatus === "Tidak Hadir") {
        return { label: "Tidak Hadir", badgeClass: "badge-absen", hasOpened: true };
    }
    if (hasOpened) {
        return { label: "Sudah Buka", badgeClass: "badge-hadir", hasOpened: true };
    }
    return { label: "Menunggu", badgeClass: "badge-menunggu", hasOpened: false };
}

function recalculateStats() {
    const maps = buildGuestMaps();
    const totalGuests = latestGuests.length;

    let hadir = 0;
    let tidakHadir = 0;
    let openedCount = 0;

    if (totalGuests > 0) {
        latestGuests.forEach(guest => {
            const state = resolveGuestState(guest, maps);
            if (state.hasOpened) openedCount += 1;
            if (state.label === "Hadir") hadir += 1;
            else if (state.label === "Tidak Hadir") tidakHadir += 1;
        });
    } else {
        latestRsvp.forEach(item => {
            const normAtt = normalizeAttendanceStatus(item.kehadiran);
            if (normAtt === "Hadir") hadir += 1;
            else if (normAtt === "Tidak Hadir") tidakHadir += 1;
        });
        openedCount = Math.max(maps.openedCodes.size, hadir + tidakHadir);
    }

    if (els.statTotalGuests) {
        els.statTotalGuests.textContent = `${totalGuests} (${openedCount} membuka undangan)`;
    }
    if (els.statHadir) {
        els.statHadir.textContent = String(hadir);
    }
    if (els.statAbsen) {
        els.statAbsen.textContent = String(tidakHadir);
    }
}

function initFilterControls() {
    if (els.guestStatusFilters) {
        els.guestStatusFilters.querySelectorAll('.filter-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                els.guestStatusFilters.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                guestStatusFilter = btn.getAttribute('data-filter') || "all";
                renderGuestsTable();
            });
        });
    }

    if (els.guestSearchInput) {
        els.guestSearchInput.addEventListener('input', () => {
            guestSearchQuery = els.guestSearchInput.value.trim().toLowerCase();
            renderGuestsTable();
        });
    }

    if (els.copyLogFilters) {
        els.copyLogFilters.querySelectorAll('.filter-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                els.copyLogFilters.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                copyLogFilter = btn.getAttribute('data-filter') || "all";
                renderCopyLogs(latestCopyLogs);
            });
        });
    }

    if (els.copyLogSearch) {
        els.copyLogSearch.addEventListener('input', () => {
            copyLogSearchQuery = els.copyLogSearch.value.trim().toLowerCase();
            renderCopyLogs(latestCopyLogs);
        });
    }
}

function renderGuestsTable() {
    els.guestsBody.innerHTML = "";

    const maps = buildGuestMaps();
    const filteredGuests = latestGuests.filter(guest => {
        const state = resolveGuestState(guest, maps);
        const matchesStatus = guestStatusFilter === "all" || state.label === guestStatusFilter;
        const haystack = `${guest.name || ""} ${guest.category || ""} ${guest.code || ""}`.toLowerCase();
        const matchesSearch = !guestSearchQuery || haystack.includes(guestSearchQuery);
        return matchesStatus && matchesSearch;
    });

    if (!filteredGuests.length) {
        if (els.guestsTableWrap) els.guestsTableWrap.classList.remove("has-scroll");
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 6;
        td.style.textAlign = "center";
        td.style.color = "#68726c";
        td.textContent = latestGuests.length
            ? "Tidak ada tamu yang cocok dengan filter."
            : "Belum ada tamu terdaftar.";
        tr.appendChild(td);
        els.guestsBody.appendChild(tr);
        return;
    }

    if (els.guestsTableWrap) {
        els.guestsTableWrap.classList.toggle("has-scroll", filteredGuests.length > ADMIN_CONFIG.guestScrollThreshold);
    }

    filteredGuests.forEach((guest, index) => {
        const state = resolveGuestState(guest, maps);
        const tr = document.createElement('tr');

        const tdNo = document.createElement('td');
        tdNo.textContent = String(index + 1);
        tdNo.style.fontWeight = "600";
        tdNo.style.color = "#68726c";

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
        badge.className = `badge ${state.badgeClass}`;
        badge.textContent = state.label;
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
            showLinkPreview(guest.name || "Tamu", guest.code, link);
            navigator.clipboard.writeText(link).then(() => {
                btnCopy.textContent = "Tersalin";
                showToast(`Link undangan ${guest.name} disalin. Periksa sebelum kirim.`);
                setTimeout(() => { btnCopy.textContent = "Salin Link"; }, 1800);
            });
        });

        const btnDelete = document.createElement('button');
        btnDelete.type = "button";
        btnDelete.className = "btn-danger btn-sm";
        btnDelete.textContent = "Hapus";
        btnDelete.addEventListener('click', () => {
            openConfirmModal({
                title: "Hapus Data Tamu",
                leadText: "Tamu",
                targetLabel: `"${guest.name}" (${guest.code})`,
                detailText: "akan dihapus sepenuhnya dan tidak bisa dikembalikan. Lanjutkan?",
                onConfirm: async () => {
                    try {
                        await db.collection(ADMIN_CONFIG.collections.guests).doc(guest.code).delete();
                        showToast(`Tamu "${guest.name}" berhasil dihapus.`);
                    } catch (err) {
                        console.error(err);
                        showToast("Gagal menghapus data tamu.", true);
                    }
                }
            });
        });

        rowDiv.appendChild(btnCopy);
        rowDiv.appendChild(btnDelete);
        tdActions.appendChild(rowDiv);

        tr.appendChild(tdNo);
        tr.appendChild(tdName);
        tr.appendChild(tdCat);
        tr.appendChild(tdCode);
        tr.appendChild(tdStatus);
        tr.appendChild(tdActions);
        els.guestsBody.appendChild(tr);
    });
}

function ensureOpenFilterToolbar() {
    if (!els.openLogsBody || !els.openLogsWrap) return null;
    const sectionEl = els.openLogsBody.closest("section");
    if (!sectionEl) return null;

    let toolbar = document.getElementById(OPEN_FILTER_BAR_ID);
    if (!toolbar) {
        toolbar = document.createElement("div");
        toolbar.id = OPEN_FILTER_BAR_ID;
        toolbar.style.cssText = "display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px;";
        sectionEl.insertBefore(toolbar, els.openLogsWrap);
    }

    // Hanya tampilkan filter urutan sering-ke-jarang untuk admin utama / admin yang diizinkan
    if (!canViewAudit(currentUserEmail, currentPolicy)) {
        toolbar.style.display = "none";
        toolbar.innerHTML = "";
        return toolbar;
    }

    toolbar.style.display = "flex";
    toolbar.innerHTML = "";

    const infoEl = document.createElement("span");
    infoEl.style.cssText = "font-size: 0.76rem; color: #68726c;";
    if (openViewMode === "most") {
        infoEl.textContent = "Urutan: Paling sering buka sampai paling jarang (menampilkan waktu buka terakhir)";
    } else if (openViewMode === "least") {
        infoEl.textContent = "Urutan: Paling jarang buka sampai paling sering (menampilkan waktu buka terakhir)";
    } else {
        infoEl.textContent = "Riwayat pembukaan terbaru beserta tanggal & jam";
    }

    const pillWrap = document.createElement("div");
    pillWrap.className = "filter-pills";

    const modes = [
        { key: "recent", label: "Terbaru (Jam)" },
        { key: "most", label: "Paling Sering → Jarang" },
        { key: "least", label: "Paling Jarang → Sering" }
    ];

    modes.forEach(m => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `filter-pill${openViewMode === m.key ? " active" : ""}`;
        btn.textContent = m.label;
        btn.addEventListener("click", () => {
            openViewMode = m.key;
            renderOpenLogs(latestOpenLogs);
        });
        pillWrap.appendChild(btn);
    });

    toolbar.appendChild(infoEl);
    toolbar.appendChild(pillWrap);
    return toolbar;
}

function renderOpenLogs(logs) {
    ensureOpenFilterToolbar();
    if (!els.openLogsBody) return;
    els.openLogsBody.innerHTML = "";

    if (!logs.length) {
        if (els.openLogsWrap) els.openLogsWrap.classList.remove("has-scroll");
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.style.textAlign = "center";
        td.style.color = "#68726c";
        td.textContent = "Belum ada log pembukaan undangan tercatat.";
        tr.appendChild(td);
        els.openLogsBody.appendChild(tr);
        return;
    }

    const maps = buildGuestMaps();
    const guestByCode = new Map(latestGuests.map(g => [g.code, g]));

    const allowFreqFilter = canViewAudit(currentUserEmail, currentPolicy);
    if (allowFreqFilter && (openViewMode === "most" || openViewMode === "least")) {
        const freqMap = new Map();

        logs.forEach(log => {
            const code = (log.guestCode || "").trim();
            const guestObj = code ? guestByCode.get(code) : null;
            const name = (guestObj && guestObj.name) || log.guestName || "Tamu Undangan";
            const key = code || name.toLowerCase();
            const tsMs = getLogMillis(log.openedAt);

            const current = freqMap.get(key) || {
                key,
                code: code || "-",
                name,
                count: 0,
                latestOpenedAt: log.openedAt,
                latestMillis: 0,
                guestObj
            };

            current.count += 1;
            if (tsMs >= current.latestMillis) {
                current.latestMillis = tsMs;
                current.latestOpenedAt = log.openedAt;
            }
            if (guestObj && guestObj.name) {
                current.name = guestObj.name;
                current.guestObj = guestObj;
            }
            freqMap.set(key, current);
        });

        const sortedGuests = [...freqMap.values()].sort((a, b) => {
            if (openViewMode === "least") {
                return a.count - b.count || b.latestMillis - a.latestMillis || a.name.localeCompare(b.name, "id");
            }
            return b.count - a.count || b.latestMillis - a.latestMillis || a.name.localeCompare(b.name, "id");
        });

        if (els.openLogsWrap) {
            els.openLogsWrap.classList.toggle("has-scroll", sortedGuests.length > ADMIN_CONFIG.auditScrollThreshold);
        }

        sortedGuests.forEach((entry, idx) => {
            const tr = document.createElement('tr');

            const tdTime = document.createElement('td');
            tdTime.textContent = formatTimestamp(entry.latestOpenedAt);

            const tdGuest = document.createElement('td');
            tdGuest.textContent = `#${idx + 1} · ${entry.name}`;

            const tdCode = document.createElement('td');
            const pill = document.createElement('span');
            pill.className = "code-pill";
            pill.textContent = entry.code;
            tdCode.appendChild(pill);

            const tdState = document.createElement('td');
            const badge = document.createElement('span');
            if (entry.guestObj) {
                const st = resolveGuestState(entry.guestObj, maps);
                badge.className = `badge ${st.badgeClass}`;
                badge.textContent = st.label;
            } else {
                const rsvpAtt = maps.rsvpByCode.get(entry.code);
                badge.className = "badge badge-hadir";
                badge.textContent = rsvpAtt || "Sudah Buka";
            }

            const freqPill = document.createElement('span');
            freqPill.className = "code-pill";
            freqPill.style.marginLeft = "6px";
            freqPill.textContent = `${entry.count}x buka`;

            tdState.appendChild(badge);
            tdState.appendChild(freqPill);

            tr.appendChild(tdTime);
            tr.appendChild(tdGuest);
            tr.appendChild(tdCode);
            tr.appendChild(tdState);
            els.openLogsBody.appendChild(tr);
        });
        return;
    }

    if (els.openLogsWrap) {
        els.openLogsWrap.classList.toggle("has-scroll", logs.length > ADMIN_CONFIG.auditScrollThreshold);
    }

    logs.forEach(log => {
        const tr = document.createElement('tr');

        const tdTime = document.createElement('td');
        tdTime.textContent = formatTimestamp(log.openedAt);

        const guestObj = guestByCode.get(log.guestCode);
        const tdGuest = document.createElement('td');
        tdGuest.textContent = (guestObj && guestObj.name) || log.guestName || "Tamu Undangan";

        const tdCode = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = "code-pill";
        pill.textContent = log.guestCode || "-";
        tdCode.appendChild(pill);

        const tdState = document.createElement('td');
        const badge = document.createElement('span');
        if (guestObj) {
            const st = resolveGuestState(guestObj, maps);
            badge.className = `badge ${st.badgeClass}`;
            badge.textContent = st.label;
        } else {
            const rsvpAtt = maps.rsvpByCode.get(log.guestCode);
            badge.className = "badge badge-hadir";
            badge.textContent = rsvpAtt || "Sudah Buka";
        }
        tdState.appendChild(badge);

        tr.appendChild(tdTime);
        tr.appendChild(tdGuest);
        tr.appendChild(tdCode);
        tr.appendChild(tdState);
        els.openLogsBody.appendChild(tr);
    });
}

function updateWishesPaginationUI(totalItems, totalPages) {
    if (!els.wishesPagination) return;
    if (totalItems <= ADMIN_CONFIG.wishesPerPage) {
        els.wishesPagination.style.display = "none";
        return;
    }
    els.wishesPagination.style.display = "flex";
    if (els.wishesPageInfo) {
        els.wishesPageInfo.textContent = `Halaman ${currentWishesPage} dari ${totalPages} (${totalItems} ucapan)`;
    }
    if (els.btnWishesPrev) {
        els.btnWishesPrev.disabled = currentWishesPage <= 1;
    }
    if (els.btnWishesNext) {
        els.btnWishesNext.disabled = currentWishesPage >= totalPages;
    }
}

function renderAdminWishes() {
    if (!els.adminWishesList) return;
    els.adminWishesList.innerHTML = "";

    orderedWishes = computeOrderedWishes(latestRsvp);

    if (!orderedWishes.length) {
        currentWishesPage = 1;
        updateWishesPaginationUI(0, 1);
        const emptyEl = document.createElement('p');
        emptyEl.style.color = "#68726c";
        emptyEl.style.fontSize = "0.85rem";
        emptyEl.textContent = "Belum ada ucapan tamu masuk.";
        els.adminWishesList.appendChild(emptyEl);
        return;
    }

    const hasCustomOrder = latestRsvp.some(w => Number.isInteger(Number(w.customOrder)) && Number(w.customOrder) >= 1);

    const toolbar = document.createElement('div');
    toolbar.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:4px;";

    const orderHint = document.createElement('span');
    orderHint.style.cssText = "font-size:0.76rem; color:#68726c;";
    orderHint.textContent = hasCustomOrder
        ? "Posisi ucapan dikustom otomatis (ucapan baru tetap di paling atas)."
        : "Posisi ucapan mengikuti urutan waktu isi RSVP.";

    const orderBtnGroup = document.createElement('div');
    orderBtnGroup.className = "actions-row";

    const btnAutoCustom = document.createElement('button');
    btnAutoCustom.type = "button";
    btnAutoCustom.className = "btn-accent btn-sm";
    btnAutoCustom.textContent = hasCustomOrder ? "↻ Ubah Posisi Lagi" : "✦ Acak / Custom Posisi";
    btnAutoCustom.disabled = orderedWishes.length <= 1;
    btnAutoCustom.addEventListener('click', async () => {
        btnAutoCustom.disabled = true;
        try {
            await applyAutoCustomOrder();
            showToast("Posisi ucapan diperbarui otomatis.");
        } catch (err) {
            console.error(err);
            showToast("Gagal mengubah posisi ucapan.", true);
            btnAutoCustom.disabled = false;
        }
    });

    const btnRestoreOrder = document.createElement('button');
    btnRestoreOrder.type = "button";
    btnRestoreOrder.className = "btn-secondary btn-sm";
    btnRestoreOrder.textContent = "↩ Kembalikan";
    btnRestoreOrder.disabled = !hasCustomOrder;
    btnRestoreOrder.addEventListener('click', async () => {
        btnRestoreOrder.disabled = true;
        try {
            await restorePreviousOrOriginalOrder();
            showToast("Posisi ucapan dikembalikan sesuai waktu isi RSVP.");
        } catch (err) {
            console.error(err);
            showToast("Gagal mengembalikan posisi ucapan.", true);
            btnRestoreOrder.disabled = false;
        }
    });

    orderBtnGroup.appendChild(btnAutoCustom);
    orderBtnGroup.appendChild(btnRestoreOrder);
    toolbar.appendChild(orderHint);
    toolbar.appendChild(orderBtnGroup);
    els.adminWishesList.appendChild(toolbar);

    const perPage = ADMIN_CONFIG.wishesPerPage;
    const totalPages = Math.max(1, Math.ceil(orderedWishes.length / perPage));
    if (currentWishesPage > totalPages) {
        currentWishesPage = totalPages;
    }

    const startIdx = (currentWishesPage - 1) * perPage;
    const pageItems = orderedWishes.slice(startIdx, startIdx + perPage);
    updateWishesPaginationUI(orderedWishes.length, totalPages);

    const reactions = ["", "🤍", "🙏", "✨", "🥰", "🎉"];

    pageItems.forEach(wish => {
        const isHidden = wish.hiddenOnSite === true;
        const currentPosIdx = orderedWishes.findIndex(item => item.id === wish.id);

        const card = document.createElement('div');
        card.className = `wish-mod-card${isHidden ? " is-hidden-wish" : ""}`;

        const topRow = document.createElement('div');
        topRow.className = "wish-mod-top";

        const titleWrap = document.createElement('div');
        const strongName = document.createElement('strong');
        strongName.textContent = wish.nama || "Tamu Undangan";

        const normAtt = normalizeAttendanceStatus(wish.kehadiran) || wish.kehadiran || "-";
        const statusSpan = document.createElement('span');
        statusSpan.className = `badge ${wish.kehadiran === "Hadir" ? "badge-hadir" : "badge-absen"}`;
        statusSpan.style.marginLeft = "8px";
        statusSpan.textContent = normAtt;

        const visSpan = document.createElement('span');
        visSpan.className = "badge badge-menunggu";
        visSpan.style.marginLeft = "6px";
        visSpan.textContent = isHidden ? "Disembunyikan" : "Tampil di Web";

        const posSpan = document.createElement('span');
        posSpan.className = "code-pill";
        posSpan.style.marginLeft = "6px";
        posSpan.textContent = `Posisi #${currentPosIdx + 1} · Asli #${wish.originalOrder}`;

        titleWrap.appendChild(strongName);
        titleWrap.appendChild(statusSpan);
        titleWrap.appendChild(visSpan);
        titleWrap.appendChild(posSpan);

        const btnGroup = document.createElement('div');
        btnGroup.className = "actions-row";

        const btnEye = document.createElement('button');
        btnEye.type = "button";
        btnEye.className = "btn-secondary btn-sm";
        btnEye.textContent = isHidden ? "🙈 Tersembunyi" : "👁️ Tampil";
        btnEye.addEventListener('click', async () => {
            btnEye.disabled = true;
            try {
                await db.collection(ADMIN_CONFIG.collections.rsvp).doc(wish.id).update({
                    hiddenOnSite: !isHidden
                });
                showToast(!isHidden ? "Ucapan disembunyikan dari website." : "Ucapan ditampilkan kembali di website.");
            } catch (err) {
                console.error(err);
                showToast("Gagal mengubah visibilitas ucapan.", true);
            } finally {
                btnEye.disabled = false;
            }
        });

        const btnDelWish = document.createElement('button');
        btnDelWish.type = "button";
        btnDelWish.className = "btn-danger btn-sm";
        btnDelWish.textContent = "Hapus";
        btnDelWish.addEventListener('click', () => {
            openConfirmModal({
                title: "Hapus Ucapan Permanen",
                leadText: "Ucapan dari",
                targetLabel: `"${wish.nama || "Tamu Undangan"}"`,
                detailText: "akan dihapus sepenuhnya dan tidak bisa dikembalikan. Lanjutkan?",
                onConfirm: async () => {
                    try {
                        await db.collection(ADMIN_CONFIG.collections.rsvp).doc(wish.id).delete();
                        showToast("Ucapan berhasil dihapus dari Firestore.");
                    } catch (err) {
                        console.error(err);
                        showToast("Gagal menghapus ucapan.", true);
                    }
                }
            });
        });

        btnGroup.appendChild(btnEye);
        btnGroup.appendChild(btnDelWish);

        topRow.appendChild(titleWrap);
        topRow.appendChild(btnGroup);

        const wishText = document.createElement('p');
        wishText.className = "wish-mod-text";
        wishText.textContent = `"${wish.ucapan || ""}"`;

        const replyRow = document.createElement('div');
        replyRow.className = "wish-reply-row";

        const selectEmoji = document.createElement('select');
        selectEmoji.style.width = "auto";
        selectEmoji.style.minWidth = "135px";
        reactions.forEach(emoji => {
            const opt = document.createElement('option');
            opt.value = emoji;
            opt.textContent = emoji ? `Reaksi ${emoji}` : "Tanpa Emotikon";
            if ((wish.adminReaction || "") === emoji) opt.selected = true;
            selectEmoji.appendChild(opt);
        });

        const inputReply = document.createElement('input');
        inputReply.type = "text";
        inputReply.placeholder = "Tulis balasan singkat admin...";
        inputReply.value = wish.adminReply || "";
        inputReply.style.flex = "1";
        inputReply.style.minWidth = "200px";

        const btnSaveReply = document.createElement('button');
        btnSaveReply.type = "button";
        btnSaveReply.className = "btn-primary btn-sm";
        btnSaveReply.textContent = "Simpan Respon";
        btnSaveReply.addEventListener('click', async () => {
            btnSaveReply.disabled = true;
            btnSaveReply.textContent = "Menyimpan...";
            try {
                await db.collection(ADMIN_CONFIG.collections.rsvp).doc(wish.id).update({
                    adminReaction: selectEmoji.value,
                    adminReply: inputReply.value.trim().slice(0, 220)
                });
                btnSaveReply.textContent = "Tersimpan";
                showToast("Respon admin tersimpan.");
            } catch (err) {
                console.error(err);
                showToast("Gagal menyimpan respon.", true);
            } finally {
                setTimeout(() => {
                    btnSaveReply.disabled = false;
                    btnSaveReply.textContent = "Simpan Respon";
                }, 1200);
            }
        });

        replyRow.appendChild(selectEmoji);
        replyRow.appendChild(inputReply);
        replyRow.appendChild(btnSaveReply);

        card.appendChild(topRow);
        card.appendChild(wishText);
        card.appendChild(replyRow);
        els.adminWishesList.appendChild(card);
    });
}

if (els.btnWishesPrev) {
    els.btnWishesPrev.addEventListener('click', () => {
        if (currentWishesPage > 1) {
            currentWishesPage -= 1;
            renderAdminWishes();
        }
    });
}

if (els.btnWishesNext) {
    els.btnWishesNext.addEventListener('click', () => {
        const totalPages = Math.max(1, Math.ceil(latestRsvp.length / ADMIN_CONFIG.wishesPerPage));
        if (currentWishesPage < totalPages) {
            currentWishesPage += 1;
            renderAdminWishes();
        }
    });
}

function renderCopyLogs(logs) {
    if (!els.copyLogsBody) return;
    els.copyLogsBody.innerHTML = "";

    const openCount = logs.filter(
        log => log.actionType === "open_gift" || log.label === "Buka Tanda Kasih"
    ).length;
    const copyCount = logs.length - openCount;

    if (els.statCopyCount) {
        els.statCopyCount.textContent = `${copyCount} Salin · ${openCount} Buka`;
    }

    const filteredLogs = logs.filter(log => {
        const isOpenAction = log.actionType === "open_gift" || log.label === "Buka Tanda Kasih";
        const typeKey = isOpenAction ? "open_gift" : "copy_gift";
        const matchesType = copyLogFilter === "all" || typeKey === copyLogFilter;
        const haystack = `${log.guestName || ""} ${log.guestCode || ""} ${log.label || ""}`.toLowerCase();
        const matchesSearch = !copyLogSearchQuery || haystack.includes(copyLogSearchQuery);
        return matchesType && matchesSearch;
    });

    if (els.copyLogsWrap) {
        els.copyLogsWrap.classList.toggle("has-scroll", filteredLogs.length > ADMIN_CONFIG.auditScrollThreshold);
    }

    if (!filteredLogs.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.style.textAlign = "center";
        td.style.color = "#68726c";
        td.textContent = logs.length
            ? "Tidak ada log yang cocok dengan filter."
            : "Belum ada aktivitas buka atau salin tanda kasih.";
        tr.appendChild(td);
        els.copyLogsBody.appendChild(tr);
        return;
    }

    filteredLogs.forEach(log => {
        const isOpenAction = log.actionType === "open_gift" || log.label === "Buka Tanda Kasih";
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
        const actionBadge = document.createElement('span');
        actionBadge.className = `badge ${isOpenAction ? "badge-menunggu" : "badge-hadir"}`;
        actionBadge.style.marginRight = "6px";
        actionBadge.textContent = isOpenAction ? "Buka Panel" : "Salin";

        const itemSpan = document.createElement('span');
        itemSpan.textContent = log.label || (isOpenAction ? "Buka Tanda Kasih" : "Rekening / Alamat");

        tdLabel.appendChild(actionBadge);
        tdLabel.appendChild(itemSpan);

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
            renderOpenLogs(latestOpenLogs);
            recalculateStats();
        }, err => console.error("Error guests listener:", err));

    unsubRsvp = db.collection(ADMIN_CONFIG.collections.rsvp)
        .orderBy("waktu_submit", "desc")
        .onSnapshot(snap => {
            latestRsvp = [];
            snap.forEach(doc => {
                latestRsvp.push({ id: doc.id, ...doc.data() });
            });
            renderGuestsTable();
            renderOpenLogs(latestOpenLogs);
            renderAdminWishes();
            recalculateStats();
        }, err => console.error("Error rsvp listener:", err));

    if (ADMIN_CONFIG.collections.openLogs) {
        unsubOpenLogs = db.collection(ADMIN_CONFIG.collections.openLogs)
            .onSnapshot(snap => {
                latestOpenLogs = [];
                snap.forEach(doc => {
                    latestOpenLogs.push({ id: doc.id, ...doc.data() });
                });
                latestOpenLogs.sort((a, b) => getLogMillis(b.openedAt) - getLogMillis(a.openedAt));
                renderGuestsTable();
                renderOpenLogs(latestOpenLogs);
                recalculateStats();
            }, err => {
                if (err && err.code !== "permission-denied") {
                    console.error("Error open logs listener:", err);
                }
            });
    }

    if (POLICY_COLLECTION && POLICY_DOC_ID) {
        unsubPolicy = db.collection(POLICY_COLLECTION).doc(POLICY_DOC_ID)
            .onSnapshot(doc => {
                const data = doc.exists ? doc.data() : {};
                currentPolicy = {
                    allowAllAdmins: Boolean(data.allowAllAdmins),
                    allowedEmails: Array.isArray(data.allowedEmails)
                        ? data.allowedEmails.map(e => String(e).trim().toLowerCase()).filter(Boolean)
                        : []
                };
                if (els.toggleAllowOtherAdmins) {
                    els.toggleAllowOtherAdmins.checked = currentPolicy.allowAllAdmins;
                }
                if (els.allowedViewerEmails) {
                    els.allowedViewerEmails.value = currentPolicy.allowedEmails.join(", ");
                }
                applyAuditVisibility();
            }, err => {
                if (err && err.code !== "permission-denied") {
                    console.error("Error policy listener:", err);
                }
                applyAuditVisibility();
            });
    } else {
        applyAuditVisibility();
    }
}

function stopListeners() {
    if (typeof unsubGuests === "function") unsubGuests();
    if (typeof unsubRsvp === "function") unsubRsvp();
    if (typeof unsubOpenLogs === "function") unsubOpenLogs();
    if (typeof unsubLogs === "function") unsubLogs();
    if (typeof unsubPolicy === "function") unsubPolicy();
    unsubGuests = null;
    unsubRsvp = null;
    unsubOpenLogs = null;
    unsubLogs = null;
    unsubPolicy = null;
}

if (els.btnSaveAccess) {
    els.btnSaveAccess.addEventListener('click', async () => {
        if (!isPrimaryAdmin(currentUserEmail)) return;
        const allowAllAdmins = Boolean(els.toggleAllowOtherAdmins && els.toggleAllowOtherAdmins.checked);
        const rawEmails = els.allowedViewerEmails ? els.allowedViewerEmails.value : "";
        const allowedEmails = rawEmails
            .split(",")
            .map(item => item.trim().toLowerCase())
            .filter(item => item && item.includes("@") && item !== PRIMARY_ADMIN_EMAIL);

        els.btnSaveAccess.disabled = true;
        if (els.accessSaveStatus) {
            els.accessSaveStatus.textContent = "";
            els.accessSaveStatus.classList.remove("msg-error");
        }

        try {
            await db.collection(POLICY_COLLECTION).doc(POLICY_DOC_ID).set({
                allowAllAdmins,
                allowedEmails,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });

            if (els.accessSaveStatus) {
                els.accessSaveStatus.textContent = "Pengaturan akses berhasil disimpan.";
            }
            showToast("Pengaturan hak akses tersimpan.");
        } catch (err) {
            console.error(err);
            if (els.accessSaveStatus) {
                els.accessSaveStatus.textContent = "Gagal menyimpan pengaturan akses.";
                els.accessSaveStatus.classList.add("msg-error");
            }
            showToast("Gagal menyimpan pengaturan akses.", true);
        } finally {
            els.btnSaveAccess.disabled = false;
        }
    });
}

els.newCode.addEventListener('input', () => {
    const cleaned = sanitizeCode(els.newCode.value);
    if (els.newCode.value !== cleaned) {
        els.newCode.value = cleaned;
    }
});

els.btnRandomCode.addEventListener('click', () => {
    els.newCode.value = generateShortCode(ADMIN_CONFIG.shortCodeMaxLength);
});

els.addGuestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.newName.value.trim();
    const category = els.newCategory.value.trim();
    const code = sanitizeCode(els.newCode.value) || generateShortCode(ADMIN_CONFIG.shortCodeMaxLength);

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
        showLinkPreview(name, code, link);

        try {
            await navigator.clipboard.writeText(link);
            setFormStatus(`Tamu "${name}" tersimpan (kode ${code}). Periksa link di bawah lalu bagikan.`);
            showToast(`Link "${name}" disalin. Periksa sebelum dikirim.`);
        } catch {
            setFormStatus(`Tamu "${name}" tersimpan (kode ${code}). Periksa link di bawah lalu bagikan.`);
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

initFilterControls();

auth.onAuthStateChanged(user => {
    if (user) {
        currentUserEmail = (user.email || "").toLowerCase();
        els.loginSection.style.display = "none";
        els.dashboardSection.style.display = "flex";
        els.sessionBar.style.display = "flex";
        els.emailLabel.textContent = user.email || "Admin";
        startListeners();
    } else {
        currentUserEmail = "";
        currentPolicy = { allowAllAdmins: false, allowedEmails: [] };
        currentWishesPage = 1;
        stopListeners();
        els.loginSection.style.display = "block";
        els.dashboardSection.style.display = "none";
        els.sessionBar.style.display = "none";
        els.emailLabel.textContent = "";
    }
});
