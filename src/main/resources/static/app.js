const API = '/api';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let docsCache = [];

const byId = id => document.getElementById(id);

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

function clear(node) {
    while (node.firstChild) {
        node.removeChild(node.firstChild);
    }
}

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
    byId('login-form').classList.remove('hidden');
    byId('register-form').classList.add('hidden');
    byId('tab-login').classList.add('active');
    byId('tab-register').classList.remove('active');
    byId('auth-error').textContent = '';
}

function showRegister() {
    byId('login-form').classList.add('hidden');
    byId('register-form').classList.remove('hidden');
    byId('tab-register').classList.add('active');
    byId('tab-login').classList.remove('active');
    byId('auth-error').textContent = '';
}

function saveSession(data) {
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    enterApp();
}

byId('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    byId('auth-error').textContent = '';
    try {
        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                username: byId('login-username').value,
                password: byId('login-password').value
            })
        });
        saveSession(data);
    } catch (e) {
        byId('auth-error').textContent = e.message;
    }
});

byId('register-form').addEventListener('submit', async event => {
    event.preventDefault();
    byId('auth-error').textContent = '';
    try {
        const data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                username: byId('reg-username').value,
                email: byId('reg-email').value,
                password: byId('reg-password').value
            })
        });
        saveSession(data);
    } catch (e) {
        byId('auth-error').textContent = e.message;
    }
});

function enterApp() {
    byId('auth-view').classList.add('hidden');
    byId('app-view').classList.remove('hidden');
    byId('who').textContent = `${currentUser.username} (${currentUser.role})`;
    if (currentUser.role === 'ADMIN') {
        byId('admin-panel').classList.remove('hidden');
        loadUsers();
    } else {
        byId('admin-panel').classList.add('hidden');
        clear(byId('users'));
    }
    resetDocForm();
    loadDocs();
}

function logout() {
    token = null;
    currentUser = null;
    docsCache = [];
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    byId('app-view').classList.add('hidden');
    byId('auth-view').classList.remove('hidden');
    clear(byId('docs'));
    showLogin();
}

function renderMessage(containerId, message, isError = false) {
    const container = byId(containerId);
    clear(container);
    container.appendChild(el('p', isError ? 'error' : 'hint', message));
}

async function loadDocs() {
    try {
        const docs = await api('/documents');
        renderDocs(docs);
    } catch (e) {
        renderMessage('docs', e.message, true);
    }
}

async function searchDocs() {
    const q = byId('search-input').value;
    try {
        const docs = await api('/documents/search?q=' + encodeURIComponent(q));
        renderDocs(docs);
    } catch (e) {
        renderMessage('docs', e.message, true);
    }
}

function renderDocs(docs) {
    docsCache = docs;
    const container = byId('docs');
    clear(container);
    if (!docs.length) {
        container.appendChild(el('p', 'hint', 'No documents found.'));
        return;
    }
    for (const d of docs) {
        const card = el('div', 'doc');
        card.appendChild(el('h3', '', d.title || ''));
        card.appendChild(el('p', '', d.content || ''));

        const ownerName = d.owner ? d.owner.username : 'unknown';
        card.appendChild(el('small', '', `Owner: ${ownerName} - Document #${d.id} - Updated: ${d.updatedAt}`));

        const actions = el('div', 'actions');
        const editButton = el('button', 'secondary', 'Edit');
        editButton.type = 'button';
        editButton.addEventListener('click', () => editDoc(d.id));
        const deleteButton = el('button', 'danger', 'Delete');
        deleteButton.type = 'button';
        deleteButton.addEventListener('click', () => deleteDoc(d.id));
        actions.appendChild(editButton);
        actions.appendChild(deleteButton);
        card.appendChild(actions);
        container.appendChild(card);
    }
}

function editDoc(id) {
    const doc = docsCache.find(d => d.id === id);
    if (!doc) {
        return;
    }
    byId('doc-id').value = doc.id;
    byId('doc-title').value = doc.title || '';
    byId('doc-content').value = doc.content || '';
    byId('doc-form-title').textContent = 'Edit document #' + doc.id;
    byId('doc-submit').textContent = 'Update document';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetDocForm() {
    byId('doc-form').reset();
    byId('doc-id').value = '';
    byId('doc-form-title').textContent = 'New document';
    byId('doc-submit').textContent = 'Create document';
}

byId('doc-form').addEventListener('submit', async event => {
    event.preventDefault();
    const id = byId('doc-id').value;
    const payload = {
        title: byId('doc-title').value,
        content: byId('doc-content').value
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
    if (!confirm('Delete document #' + id + '?')) {
        return;
    }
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
        const container = byId('users');
        clear(container);
        const table = el('table');
        const thead = el('thead');
        const headerRow = el('tr');
        for (const label of ['ID', 'Username', 'Email', 'Role']) {
            headerRow.appendChild(el('th', '', label));
        }
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = el('tbody');
        for (const u of users) {
            const row = el('tr');
            row.appendChild(el('td', '', String(u.id)));
            row.appendChild(el('td', '', u.username || ''));
            row.appendChild(el('td', '', u.email || ''));
            row.appendChild(el('td', '', u.role || ''));
            tbody.appendChild(row);
        }
        table.appendChild(tbody);
        container.appendChild(table);
    } catch (e) {
        renderMessage('users', e.message, true);
    }
}

byId('tab-login').addEventListener('click', showLogin);
byId('tab-register').addEventListener('click', showRegister);
byId('logout-btn').addEventListener('click', logout);
byId('doc-cancel').addEventListener('click', resetDocForm);
byId('search-btn').addEventListener('click', searchDocs);
byId('reset-search-btn').addEventListener('click', loadDocs);
byId('search-input').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();
        searchDocs();
    }
});

if (token && currentUser) {
    enterApp();
} else {
    showLogin();
}
