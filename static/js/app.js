const API_URL = '/api';

// DOM Elements
const formCreateVault = document.getElementById('formCreateVault');
const formAccessVault = document.getElementById('formAccessVault');
const miniDropZone = document.getElementById('miniDropZone');
const reqFilesInput = document.getElementById('regFiles');
const miniUploadText = document.getElementById('miniUploadText');

// Mini Upload Zone Drag/Drop handling
if (miniDropZone && reqFilesInput) {
    const preventDefaults = (e) => { e.preventDefault(); e.stopPropagation(); };
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        miniDropZone.addEventListener(eventName, preventDefaults, false);
    });
    ['dragenter', 'dragover'].forEach(eventName => {
        miniDropZone.addEventListener(eventName, () => miniDropZone.classList.add('dragover'), false);
    });
    ['dragleave', 'drop'].forEach(eventName => {
        miniDropZone.addEventListener(eventName, () => miniDropZone.classList.remove('dragover'), false);
    });
    
    miniDropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        reqFilesInput.files = dt.files;
        updateMiniUploadText();
    }, false);
    
    reqFilesInput.addEventListener('change', updateMiniUploadText);
    
    function updateMiniUploadText() {
        const count = reqFilesInput.files.length;
        if (count > 0) {
            miniUploadText.innerHTML = `<span style="color: var(--primary)">${count} file(s) selected Ready to vault!</span>`;
        } else {
            miniUploadText.textContent = 'Click or Drop files here';
        }
    }
}

// Check Auth state
function checkAuth() {
    const token = localStorage.getItem('token');
    const path = window.location.pathname;

    if (token && path === '/') {
        window.location.href = '/dashboard';
    } else if (!token && path === '/dashboard') {
        window.location.href = '/';
    }
}

// Show/hide password buttons
document.querySelectorAll('.toggle-password').forEach((btn) => {
    btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
    });
});

// Simple password strength hint on Create Vault
const regPasswordInput = document.getElementById('regPassword');
const regStrength = document.getElementById('regPasswordStrength');
if (regPasswordInput && regStrength) {
    regPasswordInput.addEventListener('input', () => {
        const v = regPasswordInput.value;
        if (!v) { regStrength.textContent = ''; return; }
        if (v.length < 6) regStrength.textContent = 'Password strength: Weak — use at least 6 characters.';
        else if (v.length < 10) regStrength.textContent = 'Password strength: Medium.';
        else regStrength.textContent = 'Password strength: Strong.';
    });
}

// Clear a stale error as soon as the user starts typing again
['loginUsername', 'loginPassword'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
        const e = document.getElementById('loginError');
        if (e) e.textContent = '';
    });
});
['regUsername', 'regPassword', 'regPasswordConfirm'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
        const e = document.getElementById('regError');
        if (e) e.textContent = '';
    });
});

// Access Vault
if (formAccessVault) {
    formAccessVault.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        const errDiv = document.getElementById('loginError');

        try {
            const res = await fetch(`${API_URL}/access_vault`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            let data;
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                data = await res.json();
            } else {
                const text = await res.text();
                data = { error: `Server error (${res.status})` };
            }

            if (res.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('username', data.user.username);
                window.location.href = '/dashboard';
            } else {
                errDiv.textContent = data.error || 'Access Denied: Incorrect Vault Name or Password';
            }
        } catch (err) {
            errDiv.textContent = 'Connection error: ' + err.message;
        }
    });
}

// Create Vault
if (formCreateVault) {
    formCreateVault.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value;
        const password = document.getElementById('regPassword').value;
        const confirmEl = document.getElementById('regPasswordConfirm');
        const confirmPassword = confirmEl ? confirmEl.value : password;
        const btnCreate = document.getElementById('btnCreate');
        const errDiv = document.getElementById('regError');
        const successDiv = document.getElementById('regSuccess');
        
        errDiv.textContent = '';
        successDiv.textContent = '';
        if (password !== confirmPassword) {
            errDiv.textContent = 'Passwords do not match. Please type the same password again.';
            return;
        }
        if (password.length < 4) {
            errDiv.textContent = 'Please use a password of at least 4 characters.';
            return;
        }
        btnCreate.disabled = true;
        btnCreate.textContent = 'Creating Vault & Uploading...';

        try {
            const formData = new FormData();
            formData.append('username', username);
            formData.append('password', password);
            
            if (reqFilesInput && reqFilesInput.files.length > 0) {
                for (let i = 0; i < reqFilesInput.files.length; i++) {
                    formData.append('files', reqFilesInput.files[i]);
                }
            }

            const res = await fetch(`${API_URL}/create_vault`, {
                method: 'POST',
                body: formData
            });
            
            // Safely parse response — Flask may return HTML on errors like 413
            let data;
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                data = await res.json();
            } else {
                const text = await res.text();
                data = { error: `Server error (${res.status}): ${text.substring(0, 100)}` };
            }

            if (res.ok) {
                successDiv.textContent = data.message;
                localStorage.setItem('token', data.token);
                localStorage.setItem('username', data.user.username);
                setTimeout(() => {
                    window.location.href = '/dashboard';
                }, 1500);
            } else {
                errDiv.textContent = data.error || 'Vault creation failed';
                btnCreate.disabled = false;
                btnCreate.textContent = 'Create Vault & Upload';
            }
        } catch (err) {
            errDiv.textContent = 'Connection error: ' + err.message;
            btnCreate.disabled = false;
            btnCreate.textContent = 'Create Vault & Upload';
        }
    });
}

// Logout
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = '/';
    });
}

// Load Footer Promotion
async function loadPromotion() {
    try {
        const res = await fetch(`${API_URL}/promotion`);
        const data = await res.json();
        
        if (data.image_url && data.link_url) {
            const promoImg = document.getElementById('promoImg');
            const promoLink = document.getElementById('promoLink');
            if (promoImg && promoLink) {
                promoImg.src = data.image_url;
                promoImg.style.display = 'block';
                promoLink.href = data.link_url;
            }
        }
    } catch (e) {
        console.error('Failed to load promotions');
    }
}

// Init
checkAuth();
loadPromotion();

// ==========================================
// QUICK SHARE (Send-Anywhere Style)
// ==========================================

const quickSendDropZone = document.getElementById('quickSendDropZone');
const quickSendFile = document.getElementById('quickSendFile');
const quickSendText = document.getElementById('quickSendText');
const formQuickSend = document.getElementById('formQuickSend');
const formQuickReceive = document.getElementById('formQuickReceive');

// Quick Send Drag/Drop
if (quickSendDropZone && quickSendFile) {
    const preventDefaults = (e) => { e.preventDefault(); e.stopPropagation(); };
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        quickSendDropZone.addEventListener(eventName, preventDefaults, false);
    });
    ['dragenter', 'dragover'].forEach(eventName => {
        quickSendDropZone.addEventListener(eventName, () => quickSendDropZone.classList.add('dragover'), false);
    });
    ['dragleave', 'drop'].forEach(eventName => {
        quickSendDropZone.addEventListener(eventName, () => quickSendDropZone.classList.remove('dragover'), false);
    });
    
    quickSendDropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        quickSendFile.files = dt.files;
        updateQuickSendText();
    }, false);
    
    quickSendFile.addEventListener('change', updateQuickSendText);
    
    function updateQuickSendText() {
        const btnSend = document.getElementById('btnQuickSend');
        const errDiv = document.getElementById('quickSendError');
        if (errDiv) errDiv.textContent = '';
        if (quickSendFile.files.length > 0) {
            quickSendText.innerHTML = `<span style="color: var(--primary); font-weight: bold;">${quickSendFile.files[0].name}</span> selected`;
            if (btnSend) { btnSend.disabled = false; btnSend.textContent = 'Get 6-Digit Key'; }
        } else {
            quickSendText.textContent = 'Click or Drop file here';
            if (btnSend) { btnSend.disabled = true; btnSend.textContent = 'Choose a file first'; }
        }
    }
}

// Quick Send Form Submit
if (formQuickSend) {
    formQuickSend.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errDiv = document.getElementById('quickSendError');
        const btnSend = document.getElementById('btnQuickSend');
        const resultArea = document.getElementById('quickSendArea');
        const resultKey = document.getElementById('quickSendResultKey');
        
        errDiv.textContent = '';
        resultArea.classList.add('hidden');
        
        if (!quickSendFile.files || quickSendFile.files.length === 0) {
            errDiv.textContent = 'Please choose a file first.';
            return;
        }

        btnSend.disabled = true;
        btnSend.textContent = 'Uploading...';

        try {
            const formData = new FormData();
            formData.append('file', quickSendFile.files[0]);

            const res = await fetch(`${API_URL}/quick_share/send`, {
                method: 'POST',
                body: formData
            });
            
            let data;
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                data = await res.json();
            } else {
                const text = await res.text();
                data = { error: `Server error (${res.status})` };
            }

            if (res.ok) {
                resultKey.textContent = data.share_key;
                resultArea.classList.remove('hidden');
                
                formQuickSend.reset();
                if(quickSendText) quickSendText.textContent = 'Click or Drop file here';
                
                btnSend.disabled = true;
                btnSend.textContent = 'Choose a file first';
            } else {
                errDiv.textContent = data.error || 'Upload failed';
                btnSend.disabled = false;
                btnSend.textContent = 'Get 6-Digit Key';
            }
        } catch (err) {
            errDiv.textContent = 'Connection error: ' + err.message;
            btnSend.disabled = false;
            btnSend.textContent = 'Get 6-Digit Key';
        }
    });
}

// Quick Receive Form Submit
if (formQuickReceive) {
    // Auto-format receiver key
    const receiveInput = document.getElementById('receiveKey');
    if(receiveInput) {
        receiveInput.addEventListener('input', (e) => {
            // Keep only numbers
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });
    }

    formQuickReceive.addEventListener('submit', async (e) => {
        e.preventDefault();
        const key = receiveInput.value.trim();
        const errDiv = document.getElementById('receiveError');
        const successDiv = document.getElementById('receiveSuccess');
        const btnReceive = document.getElementById('btnReceive');
        
        errDiv.textContent = '';
        successDiv.textContent = '';

        if (key.length !== 6) {
            errDiv.textContent = 'Please enter a valid 6-digit key.';
            return;
        }

        btnReceive.disabled = true;
        btnReceive.textContent = 'Checking...';

        try {
            const res = await fetch(`${API_URL}/quick_share/receive/${key}`);
            
            let data;
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                data = await res.json();
            } else {
                data = { error: `Server error (${res.status})` };
            }

            if (res.ok) {
                successDiv.textContent = `Found file: ${data.original_filename}. Downloading...`;
                window.location.href = `/api/quick_share/download/${key}`;
                
                setTimeout(() => {
                    btnReceive.disabled = false;
                    btnReceive.textContent = 'Download Another File';
                    formQuickReceive.reset();
                    successDiv.textContent = '';
                }, 2000);
            } else {
                errDiv.textContent = data.error || 'Invalid key or file expired.';
                btnReceive.disabled = false;
                btnReceive.textContent = 'Download File';
            }
        } catch (err) {
            errDiv.textContent = 'Connection error: ' + err.message;
            btnReceive.disabled = false;
            btnReceive.textContent = 'Download File';
        }
    });
}

// --- Scroll animation: progress bar, reveal on scroll, count-up numbers ---
(function () {
    var bar = document.getElementById('scrollProgress');
    if (bar) {
        window.addEventListener('scroll', function () {
            var h = document.documentElement;
            var max = h.scrollHeight - h.clientHeight;
            bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
        }, { passive: true });
    }

    function countUp(el) {
        if (el.dataset.done) return;
        el.dataset.done = '1';
        var target = parseInt(el.dataset.target, 10) || 0;
        var start = null;
        function tick(now) {
            if (!start) start = now;
            var p = Math.min((now - start) / 1000, 1);
            el.textContent = Math.round(target * p);
            if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    var reveals = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        reveals.forEach(function (el) { el.classList.add('visible'); });
        document.querySelectorAll('.count').forEach(countUp);
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            e.target.classList.add('visible');
            e.target.querySelectorAll('.count').forEach(countUp);
            io.unobserve(e.target);
        });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
    // Counters outside .reveal (e.g. in the header area) still animate when seen
    document.querySelectorAll('.count').forEach(function (el) {
        if (!el.closest('.reveal')) {
            var io2 = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) { countUp(el); io2.disconnect(); }
                });
            }, { threshold: 0.5 });
            io2.observe(el);
        }
    });
})();
