/*
      FRONT-END DEMO ONLY.

      This page generates a temporary code in the browser for interface testing.
      It does NOT send a real email/SMS and is NOT secure account verification.

      For production, generate and validate OTPs on the server, store only a
      secure hash, enforce expiry and attempt limits, and deliver through a
      verified email/SMS provider. Never trust a client-side OTP check.
    */

    (() => {
      "use strict";

      const fields = Array.from(document.querySelectorAll(".otp input"));
      const form = document.getElementById("verifyForm");
      const statusBox = document.getElementById("status");
      const demoNote = document.getElementById("demoNote");
      const demoCodeText = document.getElementById("demoCode");
      const resendBtn = document.getElementById("resendBtn");
      const timerText = document.getElementById("timer");
      const verifyBtn = document.getElementById("verifyBtn");
      const destinationText = document.getElementById("destinationText");

      let activeCode = "";
      let countdown = 0;
      let countdownInterval = null;
      let codeExpiresAt = 0;

      // Optional: set this text from your account flow before opening this page.
      // Example: sessionStorage.setItem("verificationDestination", "r***@example.com");
      try {
        const savedDestination = sessionStorage.getItem("verificationDestination");
        if (savedDestination) destinationText.textContent = savedDestination;
      } catch (error) {
        // Storage may be unavailable; the default label remains visible.
      }

      function showStatus(message, type) {
        statusBox.textContent = message;
        statusBox.className = "status show " + type;
      }

      function clearStatus() {
        statusBox.textContent = "";
        statusBox.className = "status";
      }

      function clearCode() {
        fields.forEach((input) => {
          input.value = "";
          input.classList.remove("filled", "invalid");
        });
        fields[0].focus();
      }

      function updateTimer() {
        timerText.textContent = countdown > 0
          ? ` (available in ${countdown}s)`
          : "";
      }

      function startCountdown() {
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }

        countdown = 30;
        resendBtn.disabled = true;
        updateTimer();

        countdownInterval = window.setInterval(() => {
          countdown = Math.max(0, countdown - 1);
          updateTimer();

          if (countdown === 0) {
            clearInterval(countdownInterval);
            countdownInterval = null;
            resendBtn.disabled = false;
          }
        }, 1000);
      }

      function generateDemoCode() {
        // Web Crypto is preferred over Math.random for the demo code.
        const randomArray = new Uint32Array(1);
        if (window.crypto && window.crypto.getRandomValues) {
          window.crypto.getRandomValues(randomArray);
          activeCode = String(100000 + (randomArray[0] % 900000));
        } else {
          activeCode = String(Math.floor(100000 + Math.random() * 900000));
        }

        codeExpiresAt = Date.now() + 5 * 60 * 1000;
        demoCodeText.textContent = activeCode;
        demoNote.classList.add("show");
        clearCode();
        clearStatus();
        startCountdown();
        showStatus("A demo verification code has been generated in this browser. No email or SMS was sent.", "success");
      }

      fields.forEach((field, index) => {
        field.addEventListener("input", () => {
          const digits = field.value.replace(/\D/g, "");
          field.value = digits.slice(-1);
          field.classList.toggle("filled", field.value.length > 0);
          field.classList.remove("invalid");
          clearStatus();

          if (field.value && index < fields.length - 1) {
            fields[index + 1].focus();
          }
        });

        field.addEventListener("keydown", (event) => {
          if (event.key === "Backspace" && !field.value && index > 0) {
            fields[index - 1].focus();
          } else if (event.key === "ArrowLeft" && index > 0) {
            fields[index - 1].focus();
          } else if (event.key === "ArrowRight" && index < fields.length - 1) {
            fields[index + 1].focus();
          }
        });

        field.addEventListener("paste", (event) => {
          event.preventDefault();
          const pastedText = event.clipboardData
            ? event.clipboardData.getData("text")
            : "";
          const pastedDigits = pastedText.replace(/\D/g, "").slice(0, fields.length);

          fields.forEach((input, digitIndex) => {
            input.value = pastedDigits[digitIndex] || "";
            input.classList.toggle("filled", Boolean(input.value));
            input.classList.remove("invalid");
          });

          const focusIndex = Math.min(pastedDigits.length, fields.length - 1);
          fields[focusIndex].focus();
          clearStatus();
        });
      });

      form.addEventListener("submit", (event) => {
        event.preventDefault();

        const enteredCode = fields.map((field) => field.value).join("");

        if (!/^\d{6}$/.test(enteredCode)) {
          fields.forEach((field) => {
            field.classList.toggle("invalid", !field.value);
          });
          showStatus("Please enter all 6 digits before continuing.", "error");
          const firstEmpty = fields.find((field) => !field.value);
          if (firstEmpty) firstEmpty.focus();
          return;
        }

        if (!activeCode) {
          showStatus("Please request a verification code first.", "error");
          return;
        }

        if (Date.now() > codeExpiresAt) {
          activeCode = "";
          showStatus("This demo code has expired. Please request a new code.", "error");
          return;
        }

        if (enteredCode !== activeCode) {
          fields.forEach((field) => field.classList.add("invalid"));
          showStatus("The code you entered is incorrect. Please try again.", "error");
          return;
        }

        activeCode = "";
        if (countdownInterval) {
          clearInterval(countdownInterval);
          countdownInterval = null;
        }
        resendBtn.disabled = false;
        timerText.textContent = "";
        fields.forEach((field) => field.classList.remove("invalid"));
        showStatus("Demo verification successful. Connect this page to your secure server to verify real accounts.", "success");
      });

      resendBtn.addEventListener("click", () => {
        if (resendBtn.disabled) return;
        generateDemoCode();
      });

      document.getElementById("year").textContent = new Date().getFullYear();

      // Start a demo code automatically so the page can be tested immediately.
      generateDemoCode();
    })();

document.addEventListener("DOMContentLoaded", () => {

    const signupForm = document.getElementById("signupForm");

    if (!signupForm) return;

    signupForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        if (!signupForm.checkValidity()) {
            signupForm.reportValidity();
            return;
        }

        const password = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        const button = signupForm.querySelector('button[type="submit"]');

        button.disabled = true;
        button.textContent = "SENDING VERIFICATION CODE...";

        const formData = {
            fullName: document.getElementById("fullName").value.trim(),
            username: document.getElementById("newUsername").value.trim(),
            email: document.getElementById("newEmail").value.trim(),
            password: password
        };

        try {

            const response = await fetch("register.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Registration failed.");
            }

            alert("A verification code has been sent to your Gmail!");

            window.location.href = "verification.html";

        } catch (error) {

            alert(error.message);

            button.disabled = false;
            button.textContent = "CREATE ACCOUNT";

        }

    });

});

const verifyForm = document.getElementById("verifyForm");

if (verifyForm) {

    verifyForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const verifyBtn = document.getElementById("verifyBtn");

        verifyBtn.disabled = true;
        verifyBtn.textContent = "VERIFYING...";

        try {

            const response = await fetch("verify.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    code: document.getElementById("verificationCode").value.trim()
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Invalid verification code.");
            }

            alert("Email successfully verified! Your account has been created.");

            // Redirect to login page
            window.location.href =
                "login.html";

        } catch (error) {

            alert(error.message);

            verifyBtn.disabled = false;
            verifyBtn.innerHTML = 'Verify code <span aria-hidden="true">→</span>';

        }

    });

}
