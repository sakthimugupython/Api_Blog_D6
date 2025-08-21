// main.js for Blog Application UI
const API_BASE = '/api';
let authToken = localStorage.getItem('token') || null;
let username = localStorage.getItem('username') || null;

function showAlert(message, type = 'success') {
    document.getElementById('alerts').innerHTML = `<div class="alert alert-${type}" role="alert">${message}</div>`;
    setTimeout(() => { document.getElementById('alerts').innerHTML = ''; }, 3000);
}

function showSection(sectionId) {
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('blog-app').style.display = 'block';
    if (sectionId) document.getElementById(sectionId).style.display = 'block';
}

function setAuthUI(loggedIn) {
    document.getElementById('register-link').style.display = loggedIn ? 'none' : 'inline';
    document.getElementById('login-link').style.display = loggedIn ? 'none' : 'inline';
    document.getElementById('logout-link').style.display = loggedIn ? 'inline' : 'none';
    document.getElementById('post-form-container').style.display = loggedIn ? 'block' : 'none';
}

function handleRegister(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    fetch(`${API_BASE}/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(json => {
        if (json.token) {
            localStorage.setItem('token', json.token);
            localStorage.setItem('username', json.username);
            authToken = json.token;
            username = json.username;
            setAuthUI(true);
            showAlert('Registered and logged in!', 'success');
            showSection();
            loadPosts();
        } else {
            let err = json.error;
            if (typeof err === 'object') {
                err = Object.entries(err).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('<br>');
            }
            showAlert(err || 'Registration failed', 'danger');
        }
    });
}

function handleLogin(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    fetch(`${API_BASE}/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(json => {
        if (json.token) {
            localStorage.setItem('token', json.token);
            localStorage.setItem('username', json.username);
            authToken = json.token;
            username = json.username;
            setAuthUI(true);
            showAlert('Logged in!', 'success');
            showSection();
            loadPosts();
        } else {
            showAlert(json.error || 'Login failed', 'danger');
        }
    });
}

function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    authToken = null;
    username = null;
    setAuthUI(false);
    showAlert('Logged out!', 'info');
    loadPosts();
}

document.getElementById('register-link').onclick = () => {
    showSection('register-form');
    document.getElementById('blog-app').style.display = 'none';
};
document.getElementById('login-link').onclick = () => {
    showSection('login-form');
    document.getElementById('blog-app').style.display = 'none';
};
document.getElementById('logout-link').onclick = handleLogout;
document.getElementById('form-register').onsubmit = handleRegister;
document.getElementById('form-login').onsubmit = handleLogin;

function loadPosts() {
    fetch(`${API_BASE}/posts/`)
        .then(res => res.json())
        .then(posts => {
            let html = '';
            posts.forEach(post => {
                html += `<div class="card post"><div class="card-body">
                    <h5 class="card-title">${post.title}</h5>
                    <h6 class="card-subtitle mb-2 text-muted">by ${post.author} on ${new Date(post.created_at).toLocaleString()}</h6>
                    <p class="card-text">${post.content}</p>
                    ${authToken && username === post.author ? `<button class="btn btn-sm btn-danger" onclick="deletePost(${post.id})">Delete</button>` : ''}
                    <div class="comments" id="comments-for-${post.id}"></div>
                    <form class="form-comment" data-post="${post.id}">
                        <div class="input-group mt-2">
                            <input type="text" class="form-control" placeholder="Add a comment..." name="content" required>
                            <button class="btn btn-outline-secondary" type="submit">Comment</button>
                        </div>
                    </form>
                </div></div>`;
            });
            document.getElementById('posts').innerHTML = html;
            document.querySelectorAll('.form-comment').forEach(form => {
                form.onsubmit = handleComment;
                loadComments(form.dataset.post);
            });
        });
}

function handlePost(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    fetch(`${API_BASE}/posts/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Token ${authToken}`
        },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(json => {
        if (json.id) {
            showAlert('Post created!', 'success');
            loadPosts();
            e.target.reset();
        } else {
            showAlert(json.detail || 'Error creating post', 'danger');
        }
    });
}

document.getElementById('form-post').onsubmit = handlePost;

function deletePost(postId) {
    if (!confirm('Delete this post?')) return;
    fetch(`${API_BASE}/posts/${postId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Token ${authToken}` }
    })
    .then(res => {
        if (res.status === 204) {
            showAlert('Post deleted!', 'info');
            loadPosts();
        } else {
            showAlert('Failed to delete post', 'danger');
        }
    });
}

function handleComment(e) {
    e.preventDefault();
    const postId = e.target.dataset.post;
    const data = Object.fromEntries(new FormData(e.target));
    data.post = postId;
    fetch(`${API_BASE}/comments/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Token ${authToken}`
        },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(json => {
        if (json.id) {
            showAlert('Comment added!', 'success');
            loadComments(postId);
            e.target.reset();
        } else {
            showAlert(json.detail || 'Error adding comment', 'danger');
        }
    });
}

function loadComments(postId) {
    fetch(`${API_BASE}/comments/?post=${postId}`)
        .then(res => res.json())
        .then(comments => {
            let html = '';
            comments.filter(c => c.post == postId).forEach(comment => {
                html += `<div class="comment"><b>${comment.author}</b>: ${comment.content} <span class="text-muted">(${new Date(comment.created_at).toLocaleString()})</span></div>`;
            });
            document.getElementById(`comments-for-${postId}`).innerHTML = html;
        });
}

// On load
setAuthUI(!!authToken);
showSection();
loadPosts();
