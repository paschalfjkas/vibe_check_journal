document.addEventListener('DOMContentLoaded', () => {
    // --- Journal Elements ---
    const journalInput = document.getElementById('journal-input');
    const charCount = document.getElementById('char-count');
    const analyzeBtn = document.getElementById('analyze-btn');
    const journalCard = document.querySelector('.journal-card');
    const loadingState = document.getElementById('loading-state');
    const resultsCard = document.getElementById('results-card');
    const resetBtn = document.getElementById('reset-btn');
    const journalView = document.getElementById('journal-view');
    const historyView = document.getElementById('history-view');
    const backToJournalBtn = document.getElementById('back-to-journal-btn');

    // --- Auth Elements ---
    const authControls = document.getElementById('auth-controls');
    const userControls = document.getElementById('user-controls');
    const userEmailDisplay = document.getElementById('user-email-display');
    const navLoginBtn = document.getElementById('nav-login-btn');
    const navRegisterBtn = document.getElementById('nav-register-btn');
    const navLogoutBtn = document.getElementById('nav-logout-btn');
    const navHistoryBtn = document.getElementById('nav-history-btn');
    
    // --- Modal Elements ---
    const authModal = document.getElementById('auth-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const authForm = document.getElementById('auth-form');
    const authModalTitle = document.getElementById('auth-modal-title');
    const authSubmitBtn = document.getElementById('auth-submit-btn');
    const authSwitchLink = document.getElementById('auth-switch-link');
    const authSwitchText = document.getElementById('auth-switch-text');
    const authError = document.getElementById('auth-error');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('password');

    let isLoginMode = true;

    // --- Init ---
    checkAuthStatus();

    // --- Password Toggle Logic ---
    togglePasswordBtn.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        togglePasswordBtn.textContent = type === 'password' ? '👁️' : '🙈';
    });

    // --- Auth State Management ---
    async function checkAuthStatus() {
        try {
            const res = await fetch('/api/me');
            const data = await res.json();
            if (data.user) {
                authControls.classList.add('hidden');
                userControls.classList.remove('hidden');
                userEmailDisplay.textContent = data.user.email;
            } else {
                authControls.classList.remove('hidden');
                userControls.classList.add('hidden');
            }
        } catch (e) {
            console.error("Auth check failed", e);
        }
    }

    // --- Modal Logic ---
    function openModal(loginMode) {
        isLoginMode = loginMode;
        authError.classList.add('hidden');
        authModal.classList.remove('hidden');
        if (isLoginMode) {
            authModalTitle.textContent = "Login";
            authSubmitBtn.textContent = "Login";
            authSwitchText.textContent = "Don't have an account?";
            authSwitchLink.textContent = "Sign Up";
        } else {
            authModalTitle.textContent = "Sign Up";
            authSubmitBtn.textContent = "Sign Up";
            authSwitchText.textContent = "Already have an account?";
            authSwitchLink.textContent = "Login";
        }
    }

    navLoginBtn.addEventListener('click', () => openModal(true));
    navRegisterBtn.addEventListener('click', () => openModal(false));
    closeModalBtn.addEventListener('click', () => authModal.classList.add('hidden'));

    authSwitchLink.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(!isLoginMode);
    });

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const endpoint = isLoginMode ? '/api/login' : '/api/register';

        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent = "Processing...";
        authError.classList.add('hidden');

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                authModal.classList.add('hidden');
                authForm.reset();
                checkAuthStatus();
            } else {
                authError.textContent = data.error || "An error occurred.";
                authError.classList.remove('hidden');
            }
        } catch (err) {
            authError.textContent = "Network error.";
            authError.classList.remove('hidden');
        } finally {
            authSubmitBtn.disabled = false;
            authSubmitBtn.textContent = isLoginMode ? "Login" : "Sign Up";
        }
    });

    navLogoutBtn.addEventListener('click', async () => {
        await fetch('/api/logout', { method: 'POST' });
        checkAuthStatus();
        showJournalView();
    });

    // --- Forgot Password Logic ---
    const forgotPasswordLink = document.getElementById('forgot-password-link');
    const forgotModal = document.getElementById('forgot-modal');
    const closeForgotModalBtn = document.getElementById('close-forgot-modal-btn');
    const forgotForm = document.getElementById('forgot-form');
    const forgotError = document.getElementById('forgot-error');
    const forgotSuccess = document.getElementById('forgot-success');
    const forgotSubmitBtn = document.getElementById('forgot-submit-btn');
    const toggleNewPasswordBtn = document.getElementById('toggle-new-password');
    const newPasswordInput = document.getElementById('new-password');

    forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        authModal.classList.add('hidden');
        forgotModal.classList.remove('hidden');
        forgotError.classList.add('hidden');
        forgotSuccess.classList.add('hidden');
        forgotForm.reset();
    });

    closeForgotModalBtn.addEventListener('click', () => {
        forgotModal.classList.add('hidden');
    });

    toggleNewPasswordBtn.addEventListener('click', () => {
        const type = newPasswordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        newPasswordInput.setAttribute('type', type);
        toggleNewPasswordBtn.textContent = type === 'password' ? '👁️' : '🙈';
    });

    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value;
        const newPassword = newPasswordInput.value;

        forgotSubmitBtn.disabled = true;
        forgotSubmitBtn.textContent = "Resetting...";
        forgotError.classList.add('hidden');
        forgotSuccess.classList.add('hidden');

        try {
            const res = await fetch('/api/reset_password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, new_password: newPassword })
            });
            const data = await res.json();
            
            if (res.ok) {
                forgotSuccess.textContent = data.message;
                forgotSuccess.classList.remove('hidden');
                setTimeout(() => {
                    forgotModal.classList.add('hidden');
                    openModal(true); // Open login modal
                }, 2000);
            } else {
                forgotError.textContent = data.error || "An error occurred.";
                forgotError.classList.remove('hidden');
            }
        } catch (err) {
            forgotError.textContent = "Network error.";
            forgotError.classList.remove('hidden');
        } finally {
            forgotSubmitBtn.disabled = false;
            forgotSubmitBtn.textContent = "Reset Password";
        }
    });

    // --- History Logic ---
    navHistoryBtn.addEventListener('click', async () => {
        journalView.classList.add('hidden');
        historyView.classList.remove('hidden');
        const container = document.getElementById('history-container');
        container.innerHTML = '<div class="spinner" style="margin: 2rem auto;"></div>';
        
        try {
            const res = await fetch('/api/entries');
            const data = await res.json();
            container.innerHTML = '';
            
            if (!data.entries || data.entries.length === 0) {
                container.innerHTML = '<p style="text-align:center; color: var(--text-secondary);">No entries yet. Time to start journaling!</p>';
                return;
            }
            
            data.entries.forEach(entry => {
                const date = new Date(entry.timestamp).toLocaleDateString(undefined, {
                    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute:'2-digit'
                });
                const card = document.createElement('div');
                card.className = 'history-item glass';
                card.innerHTML = `
                    <div class="history-header">
                        <span class="history-mood">${entry.emoji} ${entry.mood}</span>
                        <span class="history-date">${date}</span>
                    </div>
                    <p class="history-text">"${entry.text}"</p>
                    <div class="quote-section" style="margin-bottom: 1rem; padding: 1rem; border-left: 3px solid var(--accent-color);">
                        <i>${entry.quote}</i>
                    </div>
                    <p class="history-advice"><strong>AI Reflection:</strong> ${entry.advice}</p>
                `;
                container.appendChild(card);
            });
        } catch (err) {
            container.innerHTML = '<p class="error-text">Failed to load history.</p>';
        }
    });

    function showJournalView() {
        historyView.classList.add('hidden');
        journalView.classList.remove('hidden');
    }

    backToJournalBtn.addEventListener('click', showJournalView);

    // --- Journal Logic ---
    journalInput.addEventListener('input', () => {
        const count = journalInput.value.length;
        charCount.textContent = `${count} chars`;
    });

    analyzeBtn.addEventListener('click', async () => {
        const entryText = journalInput.value.trim();
        if (!entryText) {
            alert('Please write something before reflecting!');
            return;
        }

        journalCard.classList.add('hidden');
        loadingState.classList.remove('hidden');

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ entry: entryText })
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            
            document.getElementById('mood-emoji').textContent = data.emoji;
            document.getElementById('mood-text').textContent = data.mood;
            document.getElementById('quote-text').textContent = `"${data.quote}"`;
            document.getElementById('advice-text').textContent = data.advice;

            loadingState.classList.add('hidden');
            resultsCard.classList.remove('hidden');

        } catch (error) {
            console.error('Error analyzing journal:', error);
            alert('Something went wrong. Please try again.');
            
            loadingState.classList.add('hidden');
            journalCard.classList.remove('hidden');
        }
    });

    resetBtn.addEventListener('click', () => {
        journalInput.value = '';
        charCount.textContent = '0 chars';
        resultsCard.classList.add('hidden');
        journalCard.classList.remove('hidden');
        journalInput.focus();
    });
});
