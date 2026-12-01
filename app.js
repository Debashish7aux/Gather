const STORAGE_KEYS = {
  USERS: "gather_users_v1",
  SESSION: "gather_session_v1",
  POSTS: "gather_posts_v1",
};

const MAX_FLASH_SECONDS = 20;
const MAX_MEDIA_BYTES = 12 * 1024 * 1024; // 12 MB client-side guard for localStorage

const SEED_USERS = [
  {
    id: "u_maya",
    name: "Maya Lin",
    handle: "mayalin",
    email: "maya@gather.app",
    password: "password123",
    friends: ["u_leo", "u_sofia"],
  },
  {
    id: "u_leo",
    name: "Leo Vance",
    handle: "leovance",
    email: "leo@gather.app",
    password: "password123",
    friends: ["u_maya"],
  },
  {
    id: "u_sofia",
    name: "Sofia Chen",
    handle: "sofiachen",
    email: "sofia@gather.app",
    password: "password123",
    friends: ["u_maya"],
  },
];

const SEED_POSTS = [
  {
    id: "p_1",
    authorId: "u_maya",
    text: "Morning espresso & framing a new layout for Gather. Fast posts, real friends, and snappy 20s Flash clips.",
    photoUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
    flashVideoUrl: null,
    flashDuration: null,
    visibility: "public",
    createdAt: Date.now() - 1000 * 60 * 35,
    likes: ["u_leo"],
    comments: [
      { id: "c_1", authorId: "u_leo", text: "Clean vibe! Loving the mix of feed and Flash.", createdAt: Date.now() - 1000 * 60 * 20 },
    ],
  },
  {
    id: "p_2",
    authorId: "u_leo",
    text: "Remember: Flash videos on Gather are capped at 20 seconds so every clip stays punchy.",
    photoUrl: null,
    flashVideoUrl: null,
    flashDuration: null,
    visibility: "public",
    createdAt: Date.now() - 1000 * 60 * 12,
    likes: ["u_maya", "u_sofia"],
    comments: [],
  },
];

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function initStore() {
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    saveJSON(STORAGE_KEYS.USERS, SEED_USERS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.POSTS)) {
    saveJSON(STORAGE_KEYS.POSTS, SEED_POSTS);
  }
}

initStore();

// App State
let state = {
  users: loadJSON(STORAGE_KEYS.USERS, SEED_USERS),
  posts: loadJSON(STORAGE_KEYS.POSTS, SEED_POSTS),
  currentUserId: loadJSON(STORAGE_KEYS.SESSION, null),
  activeTab: "feed",
  feedFilter: "all",
  searchQuery: "",
  draftPhotoUrl: null,
  draftFlashUrl: null,
  draftFlashDuration: null,
};

function persistAll() {
  saveJSON(STORAGE_KEYS.USERS, state.users);
  saveJSON(STORAGE_KEYS.POSTS, state.posts);
  saveJSON(STORAGE_KEYS.SESSION, state.currentUserId);
}

function getCurrentUser() {
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

function getUserById(id) {
  return state.users.find((u) => u.id === id) || { name: "Unknown", handle: "user" };
}

function getInitials(name) {
  return (name || "G")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatTime(ts) {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.floor(diffHr / 24)}d`;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// DOM Elements
const authView = document.getElementById("authView");
const appView = document.getElementById("appView");
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginError = document.getElementById("loginError");
const signupError = document.getElementById("signupError");
const demoLoginBtn = document.getElementById("demoLoginBtn");

const postTextInput = document.getElementById("postTextInput");
const charCounter = document.getElementById("charCounter");
const photoInput = document.getElementById("photoInput");
const flashVideoInput = document.getElementById("flashVideoInput");
const composerError = document.getElementById("composerError");
const mediaPreview = document.getElementById("mediaPreview");
const postVisibility = document.getElementById("postVisibility");
const publishPostBtn = document.getElementById("publishPostBtn");

const feedContainer = document.getElementById("feedContainer");
const flashContainer = document.getElementById("flashContainer");
const friendsContainer = document.getElementById("friendsContainer");
const profileContainer = document.getElementById("profileContainer");
const inlineComposer = document.getElementById("inlineComposer");
const feedFilterBar = document.getElementById("feedFilterBar");
const pageTitle = document.getElementById("pageTitle");
const searchInput = document.getElementById("searchInput");

// Auth Switchers
tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabSignup.classList.remove("active");
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  loginError.textContent = "";
});

tabSignup.addEventListener("click", () => {
  tabSignup.classList.add("active");
  tabLogin.classList.remove("active");
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  signupError.textContent = "";
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  const user = state.users.find(
    (u) => u.email.toLowerCase() === email && u.password === password
  );
  if (!user) {
    loginError.textContent = "Invalid email or password.";
    return;
  }
  loginError.textContent = "";
  state.currentUserId = user.id;
  persistAll();
  renderApp();
});

demoLoginBtn.addEventListener("click", () => {
  state.currentUserId = "u_maya";
  persistAll();
  renderApp();
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const rawHandle = document.getElementById("signupHandle").value.trim().replace(/^@+/, "");
  const handle = rawHandle.toLowerCase().replace(/[^a-z0-9_]/g, "");
  const email = document.getElementById("signupEmail").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value;

  if (!handle || handle.length < 3) {
    signupError.textContent = "Handle must be at least 3 letters/numbers/underscores.";
    return;
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    signupError.textContent = "An account with that email already exists.";
    return;
  }
  if (state.users.some((u) => u.handle === handle)) {
    signupError.textContent = "That @handle is already taken.";
    return;
  }

  const newUser = {
    id: `u_${Date.now()}`,
    name,
    handle,
    email,
    password,
    friends: ["u_maya"], // Welcome starter friend
  };

  // Mutual friendship with Maya so new accounts start with a friend
  state.users.push(newUser);
  const maya = state.users.find((u) => u.id === "u_maya");
  if (maya && !maya.friends.includes(newUser.id)) {
    maya.friends.push(newUser.id);
  }

  state.currentUserId = newUser.id;
  signupError.textContent = "";
  signupForm.reset();
  persistAll();
  renderApp();
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  state.currentUserId = null;
  clearDraftMedia();
  persistAll();
  renderApp();
});

// Composer & 20s Flash Validation
postTextInput.addEventListener("input", () => {
  const remaining = 280 - postTextInput.value.length;
  charCounter.textContent = String(remaining);
});

document.getElementById("openComposerBtn").addEventListener("click", () => {
  switchTab("feed");
  postTextInput.focus();
});

function clearDraftMedia() {
  state.draftPhotoUrl = null;
  state.draftFlashUrl = null;
  state.draftFlashDuration = null;
  photoInput.value = "";
  flashVideoInput.value = "";
  composerError.textContent = "";
  mediaPreview.innerHTML = "";
  mediaPreview.classList.add("hidden");
}

function renderDraftPreview() {
  mediaPreview.innerHTML = "";
  if (state.draftPhotoUrl) {
    mediaPreview.classList.remove("hidden");
    mediaPreview.innerHTML = `
      <img src="${state.draftPhotoUrl}" alt="Selected photo preview" />
      <button type="button" class="remove-media-btn" id="removeMediaBtn">Remove</button>
    `;
  } else if (state.draftFlashUrl) {
    mediaPreview.classList.remove("hidden");
    mediaPreview.innerHTML = `
      <video src="${state.draftFlashUrl}" controls playsinline></video>
      <button type="button" class="remove-media-btn" id="removeMediaBtn">Remove (${state.draftFlashDuration.toFixed(1)}s)</button>
    `;
  } else {
    mediaPreview.classList.add("hidden");
  }

  const removeBtn = document.getElementById("removeMediaBtn");
  if (removeBtn) {
    removeBtn.addEventListener("click", clearDraftMedia);
  }
}

photoInput.addEventListener("change", () => {
  composerError.textContent = "";
  const file = photoInput.files?.[0];
  if (!file) return;
  if (file.size > MAX_MEDIA_BYTES) {
    composerError.textContent = "Photo must be 12 MB or smaller.";
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.draftFlashUrl = null;
    state.draftFlashDuration = null;
    state.draftPhotoUrl = reader.result;
    renderDraftPreview();
  };
  reader.readAsDataURL(file);
});

flashVideoInput.addEventListener("change", () => {
  composerError.textContent = "";
  const file = flashVideoInput.files?.[0];
  if (!file) return;

  if (file.size > MAX_MEDIA_BYTES) {
    composerError.textContent = "Flash video must be 12 MB or smaller.";
    flashVideoInput.value = "";
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const tempVideo = document.createElement("video");
  tempVideo.preload = "metadata";
  tempVideo.src = objectUrl;

  tempVideo.onloadedmetadata = () => {
    const duration = tempVideo.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      URL.revokeObjectURL(objectUrl);
      composerError.textContent = "Could not read video duration.";
      flashVideoInput.value = "";
      return;
    }

    if (duration > MAX_FLASH_SECONDS) {
      URL.revokeObjectURL(objectUrl);
      composerError.textContent = `Flash videos must be 20 seconds or less. Selected clip is ${duration.toFixed(1)}s.`;
      flashVideoInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      URL.revokeObjectURL(objectUrl);
      state.draftPhotoUrl = null;
      state.draftFlashUrl = reader.result;
      state.draftFlashDuration = Number(duration.toFixed(1));
      renderDraftPreview();
    };
    reader.readAsDataURL(file);
  };

  tempVideo.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    composerError.textContent = "Unsupported video file.";
    flashVideoInput.value = "";
  };
});

publishPostBtn.addEventListener("click", () => {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const text = postTextInput.value.trim();
  if (!text && !state.draftPhotoUrl && !state.draftFlashUrl) {
    composerError.textContent = "Write something or attach a photo / 20s Flash video.";
    return;
  }

  const newPost = {
    id: `p_${Date.now()}`,
    authorId: currentUser.id,
    text,
    photoUrl: state.draftPhotoUrl,
    flashVideoUrl: state.draftFlashUrl,
    flashDuration: state.draftFlashDuration,
    visibility: postVisibility.value,
    createdAt: Date.now(),
    likes: [],
    comments: [],
  };

  state.posts.unshift(newPost);
  postTextInput.value = "";
  charCounter.textContent = "280";
  clearDraftMedia();
  persistAll();
  renderMainContent();
});

// Friend Toggle
function toggleFriend(targetUserId) {
  const me = getCurrentUser();
  if (!me || me.id === targetUserId) return;

  const isFriend = me.friends.includes(targetUserId);
  if (isFriend) {
    me.friends = me.friends.filter((id) => id !== targetUserId);
  } else {
    me.friends.push(targetUserId);
  }

  persistAll();
  renderApp();
}

// Post Interactions (Like & Comment)
function toggleLike(postId) {
  const me = getCurrentUser();
  if (!me) return;
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;

  if (post.likes.includes(me.id)) {
    post.likes = post.likes.filter((id) => id !== me.id);
  } else {
    post.likes.push(me.id);
  }
  persistAll();
  renderMainContent();
}

function addComment(postId, text) {
  const me = getCurrentUser();
  if (!me || !text.trim()) return;
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;

  post.comments.push({
    id: `c_${Date.now()}`,
    authorId: me.id,
    text: text.trim(),
    createdAt: Date.now(),
  });
  persistAll();
  renderMainContent();
}

// Navigation & Filters
function switchTab(tab) {
  state.activeTab = tab;

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  document.querySelectorAll(".mobile-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  renderMainContent();
}

document.querySelectorAll(".nav-item, .mobile-nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

document.querySelectorAll(".seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.feedFilter = btn.dataset.filter;
    document.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === state.feedFilter);
    });
    renderFeed();
  });
});

searchInput.addEventListener("input", () => {
  state.searchQuery = searchInput.value.trim().toLowerCase();
  renderMainContent();
});

// Visibility Helper
function canViewPost(post, me) {
  if (post.authorId === me.id) return true;
  if (post.visibility === "public") return true;
  return me.friends.includes(post.authorId);
}

function matchesSearch(post) {
  if (!state.searchQuery) return true;
  const author = getUserById(post.authorId);
  return (
    post.text.toLowerCase().includes(state.searchQuery) ||
    author.name.toLowerCase().includes(state.searchQuery) ||
    author.handle.toLowerCase().includes(state.searchQuery)
  );
}

// Rendering
function renderPostCard(post, me) {
  const author = getUserById(post.authorId);
  const liked = post.likes.includes(me.id);
  const isFlash = Boolean(post.flashVideoUrl);

  const mediaHTML = post.flashVideoUrl
    ? `<div class="post-media"><video src="${post.flashVideoUrl}" controls loop playsinline></video></div>`
    : post.photoUrl
    ? `<div class="post-media"><img src="${post.photoUrl}" alt="Post attachment" /></div>`
    : "";

  const commentsHTML = post.comments
    .map((c) => {
      const cAuthor = getUserById(c.authorId);
      return `<div class="comment-item"><strong>${escapeHTML(cAuthor.name)}</strong> <span class="post-time">@${escapeHTML(cAuthor.handle)}</span>: ${escapeHTML(c.text)}</div>`;
    })
    .join("");

  return `
    <article class="post-card" data-post-id="${post.id}">
      <div class="post-header">
        <div class="post-author-wrap">
          <div class="avatar">${escapeHTML(getInitials(author.name))}</div>
          <div>
            <span class="post-author-name">${escapeHTML(author.name)}</span>
            <span class="post-handle">@${escapeHTML(author.handle)}</span>
            <span class="post-time">· ${formatTime(post.createdAt)}</span>
          </div>
        </div>
        <div>
          ${isFlash ? `<span class="tag-chip flash">Flash ${post.flashDuration}s</span>` : ""}
          ${post.visibility === "friends" ? `<span class="tag-chip">Friends</span>` : ""}
        </div>
      </div>

      ${post.text ? `<p class="post-text">${escapeHTML(post.text)}</p>` : ""}
      ${mediaHTML}

      <div class="post-actions">
        <button type="button" class="action-btn like-btn ${liked ? "liked" : ""}" data-like="${post.id}">
          ${liked ? "♥" : "♡"} ${post.likes.length}
        </button>
        <span class="post-time">💬 ${post.comments.length}</span>
      </div>

      <div class="comments-box">
        ${commentsHTML}
        <form class="comment-form" data-comment-form="${post.id}">
          <input type="text" placeholder="Add a reply..." maxlength="180" required />
          <button type="submit" class="btn btn-ghost btn-sm">Reply</button>
        </form>
      </div>
    </article>
  `;
}

function bindPostEvents(container) {
  container.querySelectorAll("[data-like]").forEach((btn) => {
    btn.addEventListener("click", () => toggleLike(btn.dataset.like));
  });

  container.querySelectorAll("[data-comment-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("input");
      addComment(form.dataset.commentForm, input.value);
      input.value = "";
    });
  });
}

function renderFeed() {
  const me = getCurrentUser();
  if (!me) return;

  const visiblePosts = state.posts.filter((p) => {
    if (!canViewPost(p, me)) return false;
    if (!matchesSearch(p)) return false;
    if (state.feedFilter === "friends") {
      return me.friends.includes(p.authorId) || p.authorId === me.id;
    }
    if (state.feedFilter === "flash") {
      return Boolean(p.flashVideoUrl);
    }
    return true;
  });

  if (visiblePosts.length === 0) {
    feedContainer.innerHTML = `<div class="empty-state">No posts match this view yet. Share something above or add more friends!</div>`;
    return;
  }

  feedContainer.innerHTML = visiblePosts.map((p) => renderPostCard(p, me)).join("");
  bindPostEvents(feedContainer);
}

function renderFlashTab() {
  const me = getCurrentUser();
  if (!me) return;

  const flashPosts = state.posts.filter(
    (p) => Boolean(p.flashVideoUrl) && canViewPost(p, me) && matchesSearch(p)
  );

  if (flashPosts.length === 0) {
    flashContainer.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        No 20-second Flash videos here yet. Click <strong>Flash Video (≤ 20s)</strong> in the composer to upload one!
      </div>
    `;
    return;
  }

  flashContainer.innerHTML = flashPosts
    .map((post) => {
      const author = getUserById(post.authorId);
      return `
        <article class="flash-card">
          <video src="${post.flashVideoUrl}" controls autoplay loop muted playsinline></video>
          <div class="flash-card-meta">
            <div><strong>${escapeHTML(author.name)}</strong> <span class="post-handle">@${escapeHTML(author.handle)}</span></div>
            <div class="post-time">Flash · ${post.flashDuration}s / 20s max</div>
            ${post.text ? `<p style="margin:6px 0 0;font-size:0.88rem;">${escapeHTML(post.text)}</p>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderFriendsTab() {
  const me = getCurrentUser();
  if (!me) return;

  const friends = state.users.filter((u) => me.friends.includes(u.id));
  const others = state.users.filter(
    (u) =>
      u.id !== me.id &&
      !me.friends.includes(u.id) &&
      (!state.searchQuery ||
        u.name.toLowerCase().includes(state.searchQuery) ||
        u.handle.toLowerCase().includes(state.searchQuery))
  );

  const friendsHTML = friends.length
    ? friends
        .map(
          (u) => `
          <div class="person-card">
            <div class="post-author-wrap">
              <div class="avatar">${escapeHTML(getInitials(u.name))}</div>
              <div>
                <div class="post-author-name">${escapeHTML(u.name)}</div>
                <div class="post-handle">@${escapeHTML(u.handle)}</div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-friend-toggle="${u.id}">Remove Friend</button>
          </div>
        `
        )
        .join("")
    : `<p class="post-time">You haven't added any friends yet.</p>`;

  const discoverHTML = others.length
    ? others
        .map(
          (u) => `
          <div class="person-card">
            <div class="post-author-wrap">
              <div class="avatar">${escapeHTML(getInitials(u.name))}</div>
              <div>
                <div class="post-author-name">${escapeHTML(u.name)}</div>
                <div class="post-handle">@${escapeHTML(u.handle)}</div>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-friend-toggle="${u.id}">+ Add Friend</button>
          </div>
        `
        )
        .join("")
    : `<p class="post-time">No more people to discover right now.</p>`;

  friendsContainer.innerHTML = `
    <div class="section-block">
      <h2>Your Friends (${friends.length})</h2>
      ${friendsHTML}
    </div>
    <div class="section-block">
      <h2>Discover People</h2>
      ${discoverHTML}
    </div>
  `;

  friendsContainer.querySelectorAll("[data-friend-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFriend(btn.dataset.friendToggle));
  });
}

function renderProfileTab() {
  const me = getCurrentUser();
  if (!me) return;

  const myPosts = state.posts.filter((p) => p.authorId === me.id);
  const myFlashCount = myPosts.filter((p) => Boolean(p.flashVideoUrl)).length;

  profileContainer.innerHTML = `
    <div class="profile-banner">
      <div class="avatar avatar-lg">${escapeHTML(getInitials(me.name))}</div>
      <div>
        <h2 style="margin:0;">${escapeHTML(me.name)}</h2>
        <div class="post-handle">@${escapeHTML(me.handle)} · ${escapeHTML(me.email)}</div>
        <div class="profile-stats">
          <span><strong>${myPosts.length}</strong> Posts</span>
          <span><strong>${myFlashCount}</strong> Flash Clips</span>
          <span><strong>${me.friends.length}</strong> Friends</span>
        </div>
      </div>
    </div>
    <h3 style="margin:0 0 10px;">Your Posts</h3>
    <div id="profilePostsList">
      ${
        myPosts.length
          ? myPosts.map((p) => renderPostCard(p, me)).join("")
          : `<div class="empty-state">You haven't posted yet.</div>`
      }
    </div>
  `;

  bindPostEvents(profileContainer);
}

function renderSidebarFriends() {
  const me = getCurrentUser();
  if (!me) return;

  const container = document.getElementById("suggestedFriendsList");
  const candidates = state.users.filter((u) => u.id !== me.id);

  container.innerHTML = candidates
    .map((u) => {
      const isFriend = me.friends.includes(u.id);
      return `
        <div class="person-card" style="margin-bottom:0;padding:8px 10px;">
          <div class="post-author-wrap">
            <div class="avatar" style="width:34px;height:34px;font-size:0.82rem;">${escapeHTML(getInitials(u.name))}</div>
            <div style="min-width:0;">
              <div class="user-mini-name">${escapeHTML(u.name)}</div>
              <div class="user-mini-handle">@${escapeHTML(u.handle)}</div>
            </div>
          </div>
          <button type="button" class="btn ${isFriend ? "btn-ghost" : "btn-secondary"} btn-sm" data-friend-toggle="${u.id}">
            ${isFriend ? "Friends" : "Add"}
          </button>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-friend-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFriend(btn.dataset.friendToggle));
  });
}

function renderMainContent() {
  const me = getCurrentUser();
  if (!me) return;

  feedContainer.classList.add("hidden");
  flashContainer.classList.add("hidden");
  friendsContainer.classList.add("hidden");
  profileContainer.classList.add("hidden");

  const showFeedControls = state.activeTab === "feed";
  inlineComposer.classList.toggle("hidden", !showFeedControls);
  feedFilterBar.classList.toggle("hidden", !showFeedControls);

  if (state.activeTab === "feed") {
    pageTitle.textContent = "Home Feed";
    feedContainer.classList.remove("hidden");
    renderFeed();
  } else if (state.activeTab === "flash") {
    pageTitle.textContent = "Flash · 20s Videos";
    flashContainer.classList.remove("hidden");
    renderFlashTab();
  } else if (state.activeTab === "friends") {
    pageTitle.textContent = "Friends";
    friendsContainer.classList.remove("hidden");
    renderFriendsTab();
  } else if (state.activeTab === "profile") {
    pageTitle.textContent = "Profile";
    profileContainer.classList.remove("hidden");
    renderProfileTab();
  }
}

function renderApp() {
  const me = getCurrentUser();
  if (!me) {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    return;
  }

  authView.classList.add("hidden");
  appView.classList.remove("hidden");

  document.getElementById("friendCountBadge").textContent = String(me.friends.length);
  document.getElementById("composerAvatar").textContent = getInitials(me.name);
  document.getElementById("currentUserMini").innerHTML = `
    <div class="avatar">${escapeHTML(getInitials(me.name))}</div>
    <div class="user-mini-text">
      <div class="user-mini-name">${escapeHTML(me.name)}</div>
      <div class="user-mini-handle">@${escapeHTML(me.handle)}</div>
    </div>
  `;

  renderSidebarFriends();
  renderMainContent();
}

// Initial Render
renderApp();
