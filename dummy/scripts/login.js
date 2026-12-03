
const form               = document.getElementById('form');
const firstnameInput     = document.getElementById('name-input');
const emailInput         = document.getElementById('email-input');
const passwordInput      = document.getElementById('password-input');
const repeatPasswordInput = document.getElementById('repeat-password-input');
const strengthBar        = document.getElementById('strength-bar');

function getGroup(input) {
  return input.closest('.field-group');
}

function showError(input, message) {
  const group = getGroup(input);
  group.classList.remove('correct');
  group.classList.add('incorrect');
  group.querySelector('.error-msg').textContent = message;
}

function showSuccess(input, message = '') {
  const group = getGroup(input);
  group.classList.remove('incorrect');
  group.classList.add('correct');
  group.querySelector('.error-msg').textContent = message;
}

function clearState(input) {
  const group = getGroup(input);
  group.classList.remove('incorrect', 'correct');
  group.querySelector('.error-msg').textContent = '';
}


function getPasswordStrength(pw) {
  if (pw.length < 8) return 'weak';
  if (/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(pw)) return 'strong';
  if (/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(pw)) return 'medium';
  return 'weak';
}

function updateStrengthBar(pw) {
  if (!strengthBar) return;
  const level = pw.length === 0 ? '' : getPasswordStrength(pw);
  strengthBar.className = 'strength-bar ' + level;
}


document.querySelectorAll('.toggle-password').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const isPassword = target.type === 'password';
    target.type = isPassword ? 'text' : 'password';
    btn.querySelector('.eye-open').style.display  = isPassword ? 'none'  : '';
    btn.querySelector('.eye-closed').style.display = isPassword ? ''     : 'none';
  });
});

/* ── Real-time feedback ───────────────────────────────── */

if (passwordInput) {
  passwordInput.addEventListener('input', () => {
    const pw = passwordInput.value;
    updateStrengthBar(pw);

    if (!pw) { clearState(passwordInput); return; }

    const level = getPasswordStrength(pw);
    if (level === 'strong') {
      showSuccess(passwordInput, 'Strong password ✓');
    } else if (level === 'medium') {
      showError(passwordInput, 'Add numbers, symbols & uppercase for a stronger password');
    } else {
      showError(passwordInput, 'Password must be at least 8 characters');
    }

    // Re-validate confirm if already touched
    if (repeatPasswordInput && repeatPasswordInput.value) {
      checkPasswordsMatch();
    }
  });
}

if (repeatPasswordInput) {
  repeatPasswordInput.addEventListener('input', checkPasswordsMatch);
}

function checkPasswordsMatch() {
  if (!repeatPasswordInput.value) { clearState(repeatPasswordInput); return; }
  if (passwordInput.value === repeatPasswordInput.value) {
    showSuccess(repeatPasswordInput, 'Passwords match ✓');
  } else {
    showError(repeatPasswordInput, "Passwords don't match");
  }
}

// Real-time email format check
if (emailInput) {
  emailInput.addEventListener('blur', () => {
    if (!emailInput.value) return;
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value);
    if (valid) {
      showSuccess(emailInput, 'Looks good ✓');
    } else {
      showError(emailInput, 'Enter a valid email address');
    }
  });
}

// Real-time name check
if (firstnameInput) {
  firstnameInput.addEventListener('blur', () => {
    if (!firstnameInput.value.trim()) return;
    if (firstnameInput.value.trim().length < 2) {
      showError(firstnameInput, 'Name is too short');
    } else {
      showSuccess(firstnameInput, '');
    }
  });
}

/* ── Submit ───────────────────────────────────────────── */

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const inputs = [firstnameInput, emailInput, passwordInput, repeatPasswordInput].filter(Boolean);
  inputs.forEach(clearState);

  let hasErrors = false;

  const isSignup = !!firstnameInput;

  if (isSignup) {
    // Name
    if (!firstnameInput.value.trim()) {
      showError(firstnameInput, 'Full name is required'); hasErrors = true;
    } else if (firstnameInput.value.trim().length < 2) {
      showError(firstnameInput, 'Name is too short'); hasErrors = true;
    } else {
      showSuccess(firstnameInput, '');
    }
  }

  // Email
  if (!emailInput.value.trim()) {
    showError(emailInput, 'Email address is required'); hasErrors = true;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
    showError(emailInput, 'Enter a valid email address'); hasErrors = true;
  } else {
    showSuccess(emailInput, '');
  }

  // Password
  if (!passwordInput.value) {
    showError(passwordInput, 'Password is required'); hasErrors = true;
  } else if (passwordInput.value.length < 8) {
    showError(passwordInput, 'At least 8 characters required'); hasErrors = true;
  } else {
    showSuccess(passwordInput, '');
  }

  // Confirm password (signup only)
  if (isSignup && repeatPasswordInput) {
    if (!repeatPasswordInput.value) {
      showError(repeatPasswordInput, 'Please confirm your password'); hasErrors = true;
    } else if (passwordInput.value !== repeatPasswordInput.value) {
      showError(repeatPasswordInput, "Passwords don't match"); hasErrors = true;
    } else {
      showSuccess(repeatPasswordInput, 'Passwords match ✓');
    }
  }

  if (!hasErrors) {
    const btn = form.querySelector('.submit-btn');
    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = 'Creating account…';
    btn.querySelector('.btn-arrow').textContent = '⟳';

    // Simulate async — replace with your actual submission logic
    setTimeout(() => {
      form.submit();
    }, 800);
  }
});
