import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  createUserWithEmailAndPassword,
} from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAAiBhRvMywQ65Ev8Bjk50AqUtICAxF1y8',
  authDomain: 'myeventscape-31926.firebaseapp.com',
  projectId: 'myeventscape-31926',
  storageBucket: 'myeventscape-31926.firebasestorage.app',
  messagingSenderId: '547409942917',
  appId: '1:547409942917:web:60b2b0ab7bff8d5d100cec',
  measurementId: 'G-9DLLK5MB9F',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

function setAuthUid(uid) {
  const current = localStorage.getItem('myeventscape_uid');
  if (current !== uid) {
    localStorage.setItem('myeventscape_uid', uid);
    const alreadyReloaded = sessionStorage.getItem('myeventscape_uid_reloaded');
    if (!alreadyReloaded) {
      sessionStorage.setItem('myeventscape_uid_reloaded', '1');
      window.location.reload();
    }
  }
  window.__AUTH_UID = uid;
}

export function initLogin({ formSelector = '#login-form', signupSelector = '#signup-form', redirectTo = 'dashboards.html' } = {}) {
  const form = document.querySelector(formSelector);
  const signupForm = document.querySelector(signupSelector);
  const statusEl = document.querySelector('[data-auth-status]');
  const googleBtn = document.querySelector('[data-google-login]');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const email = (data.get('email') || '').toString().trim();
    const password = (data.get('password') || '').toString().trim();
    if (!email || !password) return;
    if (statusEl) statusEl.textContent = 'Signing in...';
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setAuthUid(auth.currentUser?.uid || 'unknown');
      window.location.href = redirectTo;
    } catch (error) {
      if (statusEl) statusEl.textContent = 'Login failed. Check your credentials and try again.';
      console.error(error);
    }
  });

  if (signupForm) {
    signupForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(signupForm);
      const email = (data.get('email') || '').toString().trim();
      const password = (data.get('password') || '').toString().trim();
      const confirm = (data.get('confirm') || '').toString().trim();
      if (confirm && password !== confirm) {
        if (statusEl) statusEl.textContent = 'Passwords do not match.';
        return;
      }
      if (!email || !password) return;
      if (statusEl) statusEl.textContent = 'Creating account...';
      const profilePayload = {
        name: (data.get('name') || '').toString().trim(),
        org: (data.get('org') || '').toString().trim(),
        role: (data.get('role') || '').toString().trim(),
        email,
        phone: (data.get('phone') || '').toString().trim(),
        bio: (data.get('bio') || '').toString().trim(),
        photo: '',
      };
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      const uid = auth.currentUser?.uid || 'unknown';
      if (uid !== 'unknown') {
        try {
          localStorage.setItem(`myeventscape_profile_${uid}`, JSON.stringify(profilePayload));
        } catch (storageError) {
          console.warn('Failed to save profile', storageError);
        }
      }
      setAuthUid(uid);
      window.location.href = redirectTo;
      } catch (error) {
        const code = error?.code || 'auth/error';
        if (statusEl) statusEl.textContent = `Sign up failed (${code}).`;
        console.error(error);
      }
    });
  }

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      if (statusEl) statusEl.textContent = 'Signing in with Google...';
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      setAuthUid(auth.currentUser?.uid || 'unknown');
      window.location.href = redirectTo;
      } catch (error) {
        const code = error?.code || 'auth/error';
        if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          if (statusEl) statusEl.textContent = 'Popup blocked. Redirecting to Google sign-in...';
          try {
            const provider = new GoogleAuthProvider();
            await signInWithRedirect(auth, provider);
            return;
          } catch (redirectError) {
            const redirectCode = redirectError?.code || 'auth/error';
            if (statusEl) statusEl.textContent = `Google sign-in failed (${redirectCode}).`;
            console.error(redirectError);
            return;
          }
        }
        if (statusEl) statusEl.textContent = `Google sign-in failed (${code}).`;
        console.error(error);
      }
    });
  }
}

export function wireLogout() {
  document.querySelectorAll('[data-logout]').forEach((link) => {
    link.addEventListener('click', async (event) => {
      event.preventDefault();
      localStorage.clear();
      sessionStorage.clear();
      try {
        await signOut(auth);
      } catch (error) {
        console.error(error);
      }
      const target = link.getAttribute('href') || 'create-event.html';
      window.location.href = target;
    });
  });
}

export function initPrivate({ redirectTo = 'create-event.html' } = {}) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = redirectTo;
      return;
    }
    setAuthUid(user.uid);
    wireLogout();
  });
}
