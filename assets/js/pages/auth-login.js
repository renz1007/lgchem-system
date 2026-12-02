/*
  DEMO AUTHENTICATION ONLY.
  Accounts are stored in this browser using localStorage.
  This is not secure for a production business system. Use server-side
  authentication and securely hashed passwords for a live deployment.
*/

"use strict";

const ACCOUNTS = {
  admin: {
    username: "admin",
    password: "admin123",
    role: "admin",
    destination: "../admin/index.html"
  },
  sales: {
    username: "sales",
    password: "sales123",
    role: "sales",
    destination: "../sales/index.html"
  },
  accounting: {
    username: "accounting",
    password: "accounting123",
    role: "accounting",
    destination: "../accounting/index.html"
  },
  customer: {
    username: "customer",
    password: "customer123",
    role: "customer",
    destination: "../customer/index.html"
  },
  credit: {
    username: "credit",
    password: "credit123",
    role: "credit",
    destination: "../credit-collection/index.html"
  },
  aftersales: {
    username: "aftersales",
    password: "aftersales123",
    role: "aftersales",
    destination: "../after-sales/index.html"
  }
};

const STORAGE_KEY = "lgchem_accounts";
const SESSION_KEY = "lgchem_current_user";
const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", () => {
  $("year").textContent = new Date().getFullYear();

  $("loginTab").addEventListener("click", () => setMode("login"));
  $("signupTab").addEventListener("click", () => setMode("signup"));

  document.querySelectorAll(".showpass").forEach((button) => {
    button.addEventListener("click", () => {
      togglePassword(button.dataset.target, button);
    });
  });

  $("signupForm").addEventListener("submit", registerAccount);
  $("loginForm").addEventListener("submit", loginAccount);
});

function setMode(mode) {
  const isLogin = mode === "login";

  $("loginForm").classList.toggle("hidden", !isLogin);
  $("signupForm").classList.toggle("hidden", isLogin);
  $("loginTab").classList.toggle("active", isLogin);
  $("signupTab").classList.toggle("active", !isLogin);

  $("heading").textContent = isLogin ? "Welcome back" : "Create your account";
  $("subheading").textContent = isLogin
    ? "Sign in to continue to the LG CHEM Management System."
    : "Register an account to request access to the system.";

  clearMessage();
}

function showMessage(message, type = "error") {
  const messageBox = $("message");
  messageBox.textContent = message;
  messageBox.className = `notice ${type}`;
}

function clearMessage() {
  const messageBox = $("message");
  messageBox.textContent = "";
  messageBox.className = "notice";
}

function togglePassword(id, button) {
  const field = $(id);
  if (!field) return;

  const reveal = field.type === "password";
  field.type = reveal ? "text" : "password";
  button.textContent = reveal ? "HIDE" : "SHOW";
  button.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
}

function resetPasswordVisibility(form) {
  form.querySelectorAll('input[type="text"][data-password-field="true"]').forEach((field) => {
    field.type = "password";
  });

  form.querySelectorAll(".showpass").forEach((button) => {
    button.textContent = "SHOW";
    button.setAttribute("aria-label", "Show password");
  });
}

function getAccounts() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const accounts = stored ? JSON.parse(stored) : [];
    return Array.isArray(accounts) ? accounts : [];
  } catch (error) {
    console.error("Unable to read saved accounts:", error);
    showMessage("Unable to access saved accounts. Check your browser storage.");
    return [];
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    return true;
  } catch (error) {
    console.error("Unable to save account:", error);
    showMessage("Unable to save your account. Check your browser storage settings.");
    return false;
  }
}

function startSession(account) {
  const sessionUser = {
    name: account.name || account.username,
    username: account.username,
    role: account.role
  };

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return true;
  } catch (error) {
    console.error("Unable to create session:", error);
    showMessage("Login succeeded, but a browser session could not be created.");
    return false;
  }
}

function redirectToDashboard(destination) {
  if (!destination) {
    showMessage(
      "Your account is verified, but no dashboard has been assigned. Contact the administrator.",
      "success"
    );
    return;
  }

  // Dashboard paths are relative to this login page and must exist in the project.
  window.location.assign(destination);
}

function registerAccount(event) {
  event.preventDefault();
  clearMessage();

  const name = $("fullName").value.trim();
  const username = $("newUsername").value.trim();
  const email = $("newEmail").value.trim().toLowerCase();
  const password = $("newPassword").value;
  const confirmPassword = $("confirmPassword").value;

  if (!name || !username || !email || !password || !confirmPassword) {
    showMessage("Please complete all required fields.");
    return;
  }

  if (username.length < 3) {
    showMessage("Username must contain at least 3 characters.");
    return;
  }

  if (password.length < 8) {
    showMessage("Password must contain at least 8 characters.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("The passwords do not match.");
    $("confirmPassword").focus();
    return;
  }

  const reservedUsername = Object.values(ACCOUNTS).some(
    (account) => account.username.toLowerCase() === username.toLowerCase()
  );

  const accounts = getAccounts();
  const duplicate = accounts.some((account) =>
    String(account.username || "").toLowerCase() === username.toLowerCase() ||
    String(account.email || "").toLowerCase() === email
  );

  if (reservedUsername || duplicate) {
    showMessage("That username or email is already registered.");
    return;
  }

  accounts.push({
    name,
    username,
    email,
    password,
    role: "user"
  });

  if (!saveAccounts(accounts)) return;

  $("signupForm").reset();
  resetPasswordVisibility($("signupForm"));
  showMessage("Account created successfully. You can now log in.", "success");

  window.setTimeout(() => setMode("login"), 1200);
}

function loginAccount(event) {
  event.preventDefault();
  clearMessage();

  const identity = $("loginUsername").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  if (!identity || !password) {
    showMessage("Please enter your username/email and password.");
    return;
  }

  const staffAccount = Object.values(ACCOUNTS).find((account) =>
    account.username.toLowerCase() === identity &&
    account.password === password
  );

  if (staffAccount) {
    if (!startSession(staffAccount)) return;

    showMessage(
      `Login successful. Redirecting to the ${staffAccount.role} dashboard...`,
      "success"
    );

    window.setTimeout(() => {
      redirectToDashboard(staffAccount.destination);
    }, 700);
    return;
  }

  const registeredAccount = getAccounts().find((account) => {
    const usernameMatches =
      String(account.username || "").toLowerCase() === identity;
    const emailMatches =
      String(account.email || "").toLowerCase() === identity;

    return (usernameMatches || emailMatches) && account.password === password;
  });

  if (!registeredAccount) {
    showMessage("Invalid username/email or password.");
    return;
  }

  if (!startSession(registeredAccount)) return;

  $("loginForm").reset();
  resetPasswordVisibility($("loginForm"));

  showMessage(
    `Login successful. Welcome, ${registeredAccount.name || registeredAccount.username}!`,
    "success"
  );

  if (registeredAccount.role === "user") {
    window.setTimeout(() => {
      showMessage(
        "Your account is verified. Please contact the administrator for dashboard access.",
        "success"
      );
    }, 900);
  }
}

document.addEventListener("DOMContentLoaded", function () {

    const signupForm = document.getElementById("signupForm");

    if (!signupForm) return;

    signupForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const username = document.getElementById("newUsername").value.trim();
        const email = document.getElementById("newEmail").value.trim();
        const password = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (!signupForm.checkValidity()) {
            signupForm.reportValidity();
            return;
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            document.getElementById("confirmPassword").focus();
            return;
        }

        if (password.length < 8) {
            alert("Password must contain at least 8 characters.");
            return;
        }

        // Save temporary signup information
        // Replace this with secure server-side account creation.
        sessionStorage.setItem("signupFullName", fullName);
        sessionStorage.setItem("signupUsername", username);
        sessionStorage.setItem("signupEmail", email);

        // Redirect to verification page
        window.location.href = "verification.html";

    });

});
