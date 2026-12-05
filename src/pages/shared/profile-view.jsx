import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS } from '@/utils/storage-keys';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/profile.css';

function loadSavedProfile(defaultRole) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_PROFILE);
    if (!raw) {
      return {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        username: '',
        role: defaultRole,
        profileImage: '',
      };
    }
    const parsed = JSON.parse(raw);
    return {
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      username: typeof parsed.username === 'string' ? parsed.username : '',
      role: defaultRole,
      profileImage:
        typeof parsed.profileImage === 'string' ? parsed.profileImage : '',
    };
  } catch {
    return {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      username: '',
      role: defaultRole,
      profileImage: '',
    };
  }
}

export function ProfileView({ roleLabel = 'Administrator' }) {
  const [profile, setProfile] = useState(() => loadSavedProfile(roleLabel));
  const [toast, setToast] = useState({ message: '', isError: false });
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraStatus, setCameraStatus] = useState(
    'Allow camera access to take your profile picture.'
  );

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(
      () => setToast({ message: '', isError: false }),
      3000
    );
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [stopCamera]);

  async function handleOpenCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast(
        'Camera access requires HTTPS or localhost and a supported browser.',
        true
      );
      return;
    }
    setCameraOpen(true);
    setCameraReady(false);
    setCameraStatus('Requesting camera permission...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
      setCameraStatus(
        'Position your face in the frame, then select Capture Photo.'
      );
    } catch (error) {
      setCameraStatus(
        error.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings.'
          : 'Unable to start the camera. Check that it is connected and not in use.'
      );
      showToast('Unable to access camera.', true);
    }
  }

  function handleCapturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      showToast('Camera is not ready yet. Please try again.', true);
      return;
    }
    const canvas = document.createElement('canvas');
    const scale = Math.min(
      1,
      900 / Math.max(video.videoWidth, video.videoHeight)
    );
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setProfile((prev) => ({ ...prev, profileImage: dataUrl }));
    stopCamera();
    showToast('Photo captured. Select Save Changes to keep it.');
  }

  function handleFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please choose a JPG, PNG, or WEBP image.', true);
      event.target.value = '';
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Image must be 3 MB or smaller.', true);
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((prev) => ({ ...prev, profileImage: reader.result }));
        showToast('Profile picture preview updated. Save Changes to keep it.');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!/^09\d{9}$/.test(profile.phone.trim())) {
      showToast('Enter exactly 11 digits beginning with 09.', true);
      return;
    }
    try {
      localStorage.setItem(
        STORAGE_KEYS.ADMIN_PROFILE,
        JSON.stringify({ ...profile, role: roleLabel })
      );
      showToast('Profile information saved successfully.');
    } catch {
      showToast('Unable to save. Browser storage may be full.', true);
    }
  }

  function handleClear() {
    if (
      !window.confirm(
        'Clear all profile fields? This will not delete the saved profile until you save the blank form.'
      )
    ) {
      return;
    }
    setProfile({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      username: '',
      role: roleLabel,
      profileImage: '',
    });
    showToast('Profile fields cleared. Save changes to store the cleared profile.');
  }

  const displayName =
    [profile.firstName.trim(), profile.lastName.trim()]
      .filter(Boolean)
      .join(' ') ||
    profile.username.trim() ||
    'User';

  return (
    <div className="dashboard-view profile-view">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGChem TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>{roleLabel} — Account Profile</p>
          </section>

          <h2 className="pv-section-title">
            <i className="fa-solid fa-user-circle" /> User Profile
          </h2>

          <article className="pv-card">
            <div className="pv-header">
              <div className="pv-avatar-wrap">
                <div
                  className="pv-avatar"
                  title="Click to upload profile picture"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {profile.profileImage ? (
                    <img src={profile.profileImage} alt="Profile" />
                  ) : (
                    <i className="fa-solid fa-user" />
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={handleFileUpload}
                />
                <div className="pv-photo-actions">
                  <button
                    type="button"
                    className="pv-photo-btn"
                    onClick={handleOpenCamera}
                  >
                    <i className="fa-solid fa-camera" /> Take Photo
                  </button>
                  <button
                    type="button"
                    className="pv-photo-btn secondary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <i className="fa-solid fa-upload" /> Upload
                  </button>
                </div>
              </div>

              <div className="pv-heading">
                <h2>{displayName}</h2>
                <p className="pv-muted">LGChem Management System</p>
                <span className="pv-badge">
                  <i className="fa-solid fa-circle-check" /> Active Account
                </span>
              </div>
            </div>
          </article>

          <article className="pv-card">
            <h3 style={{ margin: '0 0 4px', color: 'var(--color-primary-dark)' }}>
              <i className="fa-solid fa-user" /> Personal Information
            </h3>
            <p className="pv-muted">Manage your personal account information.</p>

            <form onSubmit={handleSubmit}>
              <div className="pv-grid">
                <div className="pv-field">
                  <label htmlFor="pvFirstName">First Name</label>
                  <input
                    id="pvFirstName"
                    type="text"
                    placeholder="Enter First Name"
                    autoComplete="given-name"
                    value={profile.firstName}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, firstName: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="pv-field">
                  <label htmlFor="pvLastName">Last Name</label>
                  <input
                    id="pvLastName"
                    type="text"
                    placeholder="Enter Last Name"
                    autoComplete="family-name"
                    value={profile.lastName}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, lastName: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="pv-field">
                  <label htmlFor="pvEmail">Email Address</label>
                  <input
                    id="pvEmail"
                    type="email"
                    placeholder="Enter Email Address"
                    autoComplete="email"
                    value={profile.email}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, email: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="pv-field">
                  <label htmlFor="pvPhone">Contact Number</label>
                  <input
                    id="pvPhone"
                    type="tel"
                    placeholder="09XXXXXXXXX"
                    maxLength={11}
                    minLength={11}
                    pattern="09[0-9]{9}"
                    inputMode="numeric"
                    value={profile.phone}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 11),
                      }))
                    }
                    required
                  />
                  <span className="pv-help">
                    Enter 11 digits starting with 09.
                  </span>
                </div>
                <div className="pv-field">
                  <label htmlFor="pvUsername">Username</label>
                  <input
                    id="pvUsername"
                    type="text"
                    placeholder="Enter Username"
                    autoComplete="username"
                    value={profile.username}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, username: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="pv-field">
                  <label htmlFor="pvRole">Account Role</label>
                  <input
                    id="pvRole"
                    type="text"
                    value={roleLabel}
                    disabled
                  />
                </div>
              </div>

              <div className="pv-actions">
                <button
                  type="button"
                  className="pv-btn pv-btn-clear"
                  onClick={handleClear}
                >
                  <i className="fa-solid fa-eraser" /> Clear
                </button>
                <button type="submit" className="pv-btn pv-btn-save">
                  <i className="fa-solid fa-floppy-disk" /> Save Changes
                </button>
              </div>
            </form>
          </article>
        </div>

        <PortalWidgetsSidebar />
      </div>

      {cameraOpen && (
        <div
          className="pv-camera-modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) stopCamera();
          }}
        >
          <div className="pv-camera-dialog">
            <h3 style={{ margin: 0, color: 'var(--color-primary-dark)' }}>
              <i className="fa-solid fa-camera" /> Take Profile Photo
            </h3>
            <video
              ref={videoRef}
              className="pv-camera-video"
              autoPlay
              playsInline
              muted
            />
            <p className="pv-muted">{cameraStatus}</p>
            <div className="pv-camera-actions">
              <button
                type="button"
                className="pv-photo-btn secondary"
                onClick={stopCamera}
              >
                Cancel
              </button>
              <button
                type="button"
                className="pv-photo-btn"
                disabled={!cameraReady}
                onClick={handleCapturePhoto}
              >
                <i className="fa-solid fa-camera" /> Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {toast.message && (
        <div
          className="pv-toast"
          role="status"
          aria-live="polite"
          style={{ background: toast.isError ? '#b42318' : '#198754' }}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
