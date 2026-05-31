// Get the current page form
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const loginErrorMsg = loginForm ? document.getElementById('error-message') : null;
const signupErrorMsg = signupForm ? document.getElementById('error-message') : null;
const signupSuccessMsg = signupForm ? document.getElementById('success-message') : null;

function showError(message, form) {
  if (form === 'login' && loginErrorMsg) {
    loginErrorMsg.textContent = message;
    loginErrorMsg.classList.add('show');
    setTimeout(() => loginErrorMsg.classList.remove('show'), 5000);
  } else if (form === 'signup' && signupErrorMsg) {
    signupErrorMsg.textContent = message;
    signupErrorMsg.classList.add('show');
    setTimeout(() => signupErrorMsg.classList.remove('show'), 5000);
  }
}

function showSuccess(message, form) {
  if (form === 'signup' && signupSuccessMsg) {
    signupSuccessMsg.textContent = message;
    signupSuccessMsg.classList.add('show');
    setTimeout(() => {
      signupSuccessMsg.classList.remove('show');
      window.location.href = 'login.html';
    }, 2000);
  }
}

// Login Form Handler
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      showError('Please fill in all fields', 'login');
      return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        showError(data.error || 'Login failed', 'login');
        return;
      }

      // Store token and user info
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      // Redirect to dashboard
      window.location.href = 'index.html';
    } catch (error) {
      showError('An error occurred. Please try again.', 'login');
      console.error('Login error:', error);
    }
  });
}

// Signup Form Handler
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validation
    if (!name || !email || !phone || !password || !confirmPassword) {
      showError('Please fill in all fields', 'signup');
      return;
    }

    if (password.length < 6) {
      showError('Password must be at least 6 characters', 'signup');
      return;
    }

    if (password !== confirmPassword) {
      showError('Passwords do not match', 'signup');
      return;
    }

    if (phone.length < 10) {
      showError('Please enter a valid phone number', 'signup');
      return;
    }

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        showError(data.error || 'Signup failed', 'signup');
        return;
      }

      signupForm.reset();
      showSuccess('Account created successfully! Redirecting to login...', 'signup');
    } catch (error) {
      showError('An error occurred. Please try again.', 'signup');
      console.error('Signup error:', error);
    }
  });
}

// Check if user is logged in when accessing protected pages
function checkAuth() {
  const token = localStorage.getItem('token');
  const currentPage = window.location.pathname;

  // If on a protected page and not logged in, redirect to login
  if (!token && (currentPage.includes('index.html') || currentPage === '/')) {
    window.location.href = 'login.html';
  }

  // If logged in and on auth pages, redirect to dashboard
  if (token && (currentPage.includes('login.html') || currentPage.includes('signup.html'))) {
    window.location.href = 'index.html';
  }
}

// Run auth check on page load
document.addEventListener('DOMContentLoaded', checkAuth);

// Logout function for use in dashboard
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}
