import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '@/styles/pages/auth-verification.css';

/*
  FRONT-END DEMO ONLY.
  Generates a temporary 6-digit OTP in the browser for UI testing.
  Replace with server-side OTP generation, hashing, expiry, and email/SMS delivery.
*/
function createDemoCode() {
  const randomArray = new Uint32Array(1);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(randomArray);
    return String(100000 + (randomArray[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

function readDestination() {
  try {
    return (
      sessionStorage.getItem('verificationDestination') ||
      sessionStorage.getItem('signupEmail') ||
      'Your registered contact information'
    );
  } catch {
    return 'Your registered contact information';
  }
}

export function VerificationPage() {
  const navigate = useNavigate();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [invalidFlags, setInvalidFlags] = useState([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [activeCode, setActiveCode] = useState('');
  const [demoCodeDisplay, setDemoCodeDisplay] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [status, setStatus] = useState({ text: '', type: '' });
  const [destination] = useState(readDestination);

  const inputRefs = useRef([]);
  const year = new Date().getFullYear();

  const generateCode = useCallback(() => {
    const code = createDemoCode();
    setActiveCode(code);
    setDemoCodeDisplay(code);
    setExpiresAt(Date.now() + 5 * 60 * 1000);
    setDigits(['', '', '', '', '', '']);
    setInvalidFlags([false, false, false, false, false, false]);
    setCountdown(30);
    setStatus({
      text: 'A demo verification code has been generated in this browser. No email or SMS was sent.',
      type: 'success',
    });
    window.setTimeout(() => inputRefs.current[0]?.focus(), 0);
  }, []);

  useEffect(() => {
    generateCode();
  }, [generateCode]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  function handleDigitChange(index, rawValue) {
    const cleaned = rawValue.replace(/\D/g, '').slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    setInvalidFlags((prev) => {
      const next = [...prev];
      next[index] = false;
      return next;
    });
    setStatus({ text: '', type: '' });

    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    event.preventDefault();
    const pasted = (event.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, 6);

    const nextDigits = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
    setDigits(nextDigits);
    setInvalidFlags([false, false, false, false, false, false]);
    setStatus({ text: '', type: '' });

    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const entered = digits.join('');

    if (!/^\d{6}$/.test(entered)) {
      setInvalidFlags(digits.map((d) => !d));
      setStatus({
        text: 'Please enter all 6 digits before continuing.',
        type: 'error',
      });
      const firstEmpty = digits.findIndex((d) => !d);
      if (firstEmpty >= 0) inputRefs.current[firstEmpty]?.focus();
      return;
    }

    if (!activeCode) {
      setStatus({
        text: 'Please request a verification code first.',
        type: 'error',
      });
      return;
    }

    if (Date.now() > expiresAt) {
      setActiveCode('');
      setStatus({
        text: 'This demo code has expired. Please request a new code.',
        type: 'error',
      });
      return;
    }

    if (entered !== activeCode) {
      setInvalidFlags([true, true, true, true, true, true]);
      setStatus({
        text: 'The code you entered is incorrect. Please try again.',
        type: 'error',
      });
      return;
    }

    setActiveCode('');
    setCountdown(0);
    setInvalidFlags([false, false, false, false, false, false]);
    setStatus({
      text: 'Demo verification successful! Redirecting you to sign in...',
      type: 'success',
    });

    window.setTimeout(() => {
      navigate('/login');
    }, 1200);
  }

  return (
    <div className="auth-verify-page">
      <header className="av-topbar">
        <Link to="/" className="av-brand">
          <img
            src="/images/brand/company-logo.jpg"
            alt="LGChem Trading & Manufacturing Logo"
          />
          <div className="av-brand-copy">
            <strong>
              LGCHEM TRADING &amp;
              <br />
              MANUFACTURING
            </strong>
            <span>FIRE SAFETY SOLUTIONS</span>
          </div>
        </Link>
        <div className="av-secure" aria-label="Secure verification">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          SECURE VERIFICATION
        </div>
      </header>

      <div className="av-banner">
        <img
          src="/images/brand/company-banner.png"
          alt="LGChem Fire Safety Banner"
        />
      </div>

      <main className="av-main">
        <section className="av-card" aria-labelledby="page-title">
          <div className="av-emblem">
            <img
              src="/images/brand/company-logo.jpg"
              alt="LGChem Emblem"
            />
          </div>
          <p className="av-eyebrow">Account security</p>
          <h1 id="page-title">Verify your account</h1>
          <p className="av-intro">
            Enter the 6-digit verification code associated with your registered
            email address or mobile number.
          </p>

          <div className="av-destination">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <span id="destinationText">{destination}</span>
          </div>

          <form id="verifyForm" onSubmit={handleSubmit} noValidate>
            <div
              className="av-otp"
              role="group"
              aria-label="Six-digit verification code"
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : undefined}
                  maxLength={1}
                  aria-label={`Digit ${index + 1}`}
                  value={digit}
                  className={[
                    digit ? 'filled' : '',
                    invalidFlags[index] ? 'invalid' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  required
                />
              ))}
            </div>

            <p className="av-hint">
              The code is 6 digits. Do not share it with anyone.
            </p>

            <button className="av-primary" id="verifyBtn" type="submit">
              Verify code <span aria-hidden="true">→</span>
            </button>
          </form>

          {status.text && (
            <div
              className={`av-status ${status.type}`}
              id="status"
              role="status"
              aria-live="polite"
            >
              {status.text}
            </div>
          )}

          {demoCodeDisplay && (
            <div className="av-demo-note" id="demoNote">
              <strong>Development / demo mode</strong>
              This sample page does not send email or SMS. Use the code below
              only to test the interface.
              <div
                className="av-demo-code"
                id="demoCode"
                aria-label="Demo verification code"
              >
                {demoCodeDisplay}
              </div>
            </div>
          )}

          <p className="av-resend-row">
            Didn&apos;t receive a code?{' '}
            <button
              type="button"
              className="av-text-button"
              id="resendBtn"
              disabled={countdown > 0}
              onClick={generateCode}
            >
              Resend code
            </button>
            <span id="timer" aria-live="polite">
              {countdown > 0 ? ` (available in ${countdown}s)` : ''}
            </span>
          </p>

          <Link className="av-back" to="/login" id="backLink">
            <span aria-hidden="true">←</span> Back to sign in
          </Link>
        </section>
      </main>

      <footer className="av-footer">
        <strong>LGChem Trading &amp; Manufacturing</strong>
        <br />
        Your Partner in Fire Safety Solutions
        <br />© <span>{year}</span> All rights reserved.
      </footer>
    </div>
  );
}
