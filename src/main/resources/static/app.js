const API = '/api';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let docsCache = [];

async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(API + path, { ...options, headers });
    const text = await res.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch (e) {
        data = text;
    }
    if (!res.ok) {
        const message = (data && (data.message || data.error)) || res.statusText;
        throw new Error(message);
    }
    return data;
}

function showLogin() {
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('tab-login').classList.add('active');
    document.getElementById('tab-register').classList.remove('active');
    document.getElementById('auth-error').textContent = '';
}

function showRegister() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('tab-register').classList.add('active');
    document.getElementById('tab-login').classList.remove('active');
    document.getElementById('auth-error').textContent = '';
}

document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errEl = document.getElementById('auth-error');
    errEl.textContent = '';
    try {
        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                username: document.getElementById('login-username').value,
                password: document.getElementById('login-password').value
            })
        });
        token = data.token;
        currentUser = data.user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(currentUser));
        enterApp();
    } catch (e) {
        errEl.textContent = e.message;
    }
});

document.getElementById('register-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errEl = document.getElementById('auth-error');
    errEl.textContent = '';
    try {
        const data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                username: document.getElementById('reg-username').value,
                email: document.getElementById('reg-email').value,
                password: document.getElementById('reg-password').value
            })
        });
        token = data.token;
        currentUser = data.user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(currentUser));
        enterApp();
    } catch (e) {
        errEl.textContent = e.message;
    }
});

function enterApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    document.getElementById('who').textContent = `${currentUser.username} (${currentUser.role})`;
    if (currentUser.role === 'ADMIN') {
        document.getElementById('admin-panel').classList.remove('hidden');
        loadUsers();
    } else {
        document.getElementById('admin-panel').classList.add('hidden');
    }
    resetDocForm();
    loadDocs();
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
    showLogin();
}

async function loadDocs() {
    try {
        const docs = await api('/documents');
        renderDocs(docs);
    } catch (e) {
        document.getElementById('docs').innerHTML = `<p class="error">${e.message}</p>`;
    }
}

async function searchDocs() {
    const q = document.getElementById('search-input').value;
    try {
        const docs = await api('/documents/search?q=' + encodeURIComponent(q));
        renderDocs(docs);
    } catch (e) {
        document.getElementById('docs').innerHTML = `<p class="error">${e.message}</p>`;
    }
}

function renderDocs(docs) {
    docsCache = docs;
    const container = document.getElementById('docs');
    if (!docs.length) {
        container.innerHTML = '<p class="hint">No documents found.</p>';
        return;
    }
    container.innerHTML = docs.map(d => `
        <div class="doc">
            <h3>${d.title}</h3>
            <p>${d.content}</p>
            <small>Owner: ${d.owner ? d.owner.username : 'unknown'} - Document #${d.id} - Updated: ${d.updatedAt}</small>
            <div class="actions">
                <button class="secondary" onclick="editDoc(${d.id})">Edit</button>
                <button class="danger" onclick="deleteDoc(${d.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function editDoc(id) {
    const doc = docsCache.find(d => d.id === id);
    if (!doc) return;
    document.getElementById('doc-id').value = doc.id;
    document.getElementById('doc-title').value = doc.title;
    document.getElementById('doc-content').value = doc.content;
    document.getElementById('doc-form-title').textContent = 'Edit document #' + doc.id;
    document.getElementById('doc-submit').textContent = 'Update document';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetDocForm() {
    document.getElementById('doc-form').reset();
    document.getElementById('doc-id').value = '';
    document.getElementById('doc-form-title').textContent = 'New document';
    document.getElementById('doc-submit').textContent = 'Create document';
}

document.getElementById('doc-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const id = document.getElementById('doc-id').value;
    const payload = {
        title: document.getElementById('doc-title').value,
        content: document.getElementById('doc-content').value
    };
    try {
        if (id) {
            await api('/documents/' + id, { method: 'PUT', body: JSON.stringify(payload) });
        } else {
            await api('/documents', { method: 'POST', body: JSON.stringify(payload) });
        }
        resetDocForm();
        loadDocs();
    } catch (e) {
        alert(e.message);
    }
});

async function deleteDoc(id) {
    if (!confirm('Delete document #' + id + '?')) return;
    try {
        await api('/documents/' + id, { method: 'DELETE' });
        loadDocs();
    } catch (e) {
        alert(e.message);
    }
}

async function loadUsers() {
    try {
        const users = await api('/admin/users');
        document.getElementById('users').innerHTML = `
            <table>
                <thead>
                    <tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Password hash</th></tr>
                </thead>
                <tbody>
                    ${users.map(u => `
                        <tr>
                            <td>${u.id}</td>
                            <td>${u.username}</td>
                            <td>${u.email}</td>
                            <td>${u.role}</td>
                            <td>${u.password}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (e) {
        document.getElementById('users').innerHTML = `<p class="error">${e.message}</p>`;
    }
}

if (token && currentUser) {
    enterApp();
} else {
    showLogin();
}
