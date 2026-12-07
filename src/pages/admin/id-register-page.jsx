import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import {
  createIdProfile,
  deleteIdProfile,
  listIdProfiles,
} from '@/services/id-register-service';
import { PortalWidgetsSidebar } from '@/components/common/portal-widgets-sidebar';
import '@/styles/pages/dashboard.css';
import '@/styles/pages/admin-modules.css';

const ROLES = [
  'Administrator',
  'Accounting',
  'Sales',
  'After-Sales',
  'Credit & Collection',
  'Technician',
  'Staff',
];

function generateEmployeeId(existing) {
  let candidate = '';
  do {
    candidate = `LGC-${Date.now().toString().slice(-8)}${Math.floor(
      Math.random() * 90 + 10
    )}`;
  } while (existing.some((p) => p.employeeId === candidate));
  return candidate;
}

export function IdRegisterPage() {
  const [profiles, setProfiles] = useState([]);
  const [employeeId, setEmployeeId] = useState(() => generateEmployeeId([]));
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [photo, setPhoto] = useState('');

  const barcodeSvgRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    listIdProfiles()
      .then((data) => {
        if (active && Array.isArray(data)) {
          setProfiles(data);
          setEmployeeId(generateEmployeeId(data));
        }
      })
      .catch(() => {
        if (active) setProfiles([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (barcodeSvgRef.current && employeeId) {
      try {
        JsBarcode(barcodeSvgRef.current, employeeId, {
          format: 'CODE128',
          width: 1.7,
          height: 44,
          displayValue: true,
          fontSize: 12,
          margin: 4,
        });
      } catch {
        // Ignore barcode render error for invalid characters
      }
    }
  }, [employeeId]);

  function persist(next) {
    try {
      localStorage.setItem(STORAGE_KEYS.ID_REGISTER, JSON.stringify(next));
      setProfiles(next);
      return true;
    } catch {
      window.alert('Unable to save employee ID record. Storage may be full.');
      return false;
    }
  }

  function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      window.alert('Please select a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      window.alert('Image must not exceed 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(600 / img.width, 800 / img.height, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhoto(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function resetForm(nextProfiles = profiles) {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setNickname('');
    setRole(ROLES[0]);
    setPhoto('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setEmployeeId(generateEmployeeId(nextProfiles));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const normEmail = email.trim().toLowerCase();
    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(normEmail)) {
      window.alert('Please enter a valid Gmail address ending in @gmail.com.');
      return;
    }
    if (!/^09\d{9}$/.test(phone.trim())) {
      window.alert(
        'Please enter a valid 11-digit Philippine mobile number starting with 09.'
      );
      return;
    }
    if (profiles.some((p) => String(p.email || '').toLowerCase() === normEmail)) {
      window.alert('This Gmail address is already registered.');
      return;
    }

    const finalId =
      employeeId.trim() || generateEmployeeId(profiles);
    const record = {
      id: window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `profile-${Date.now()}`,
      employeeId: finalId,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normEmail,
      phone: phone.trim(),
      nickname: nickname.trim(),
      role,
      photo,
      dateRegistered: new Date().toISOString(),
    };

    try {
      const saved = await createIdProfile(record);
      const next = [saved, ...profiles];
      setProfiles(next);
      resetForm(next);
      window.alert('Employee ID record saved successfully!');
    } catch {
      window.alert('Unable to save employee ID record.');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this registered employee ID?')) return;
    await deleteIdProfile(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  }

  function handlePrintId(profile) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      JsBarcode(svg, profile.employeeId || 'LGC-0000', {
        format: 'CODE128',
        width: 1.6,
        height: 40,
        displayValue: true,
        fontSize: 12,
      });
    } catch {
      // Fallback
    }
    const win = window.open('', '_blank', 'width=460,height=620');
    if (!win) {
      window.alert('Please allow pop-ups to print the employee ID card.');
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>LGChem ID — ${profile.employeeId}</title>
          <style>
            body { font-family: "Segoe UI", Arial, sans-serif; display: grid; place-items: center; min-height: 100vh; margin: 0; background: #fff4f6; }
            .card { width: 320px; background: #fff; border: 2px solid #d20a2e; border-radius: 16px; overflow: hidden; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,.15); }
            .head { background: linear-gradient(120deg,#8f0621,#d20a2e); color: #fff; padding: 16px; }
            .head h2 { margin: 0; font-size: 16px; }
            .head small { font-size: 10px; opacity: .9; }
            .body { padding: 18px; }
            .photo { width: 110px; height: 110px; border-radius: 50%; object-fit: cover; border: 3px solid #d20a2e; margin-bottom: 10px; }
            .name { font-size: 19px; font-weight: 800; color: #3d1721; margin: 4px 0; }
            .role { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #fbe1e7; color: #a30824; font-size: 12px; font-weight: 700; margin-bottom: 10px; }
            .meta { font-size: 12px; color: #666; margin: 4px 0; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="head">
              <h2>LGChem Trading &amp; Manufacturing</h2>
              <small>OFFICIAL EMPLOYEE IDENTIFICATION</small>
            </div>
            <div class="body">
              ${profile.photo ? `<img class="photo" src="${profile.photo}" alt="Employee">` : ''}
              <div class="name">${profile.firstName} ${profile.lastName}</div>
              <div class="role">${profile.role}</div>
              <div class="meta">${profile.email}</div>
              <div class="meta">${profile.phone}</div>
              <div style="margin-top:12px">${svg.outerHTML}</div>
            </div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  return (
    <div className="dashboard-view admin-module">
      <div className="dv-layout">
        <div className="dv-primary-content">
          <section className="dv-welcome">
            <h1>
              Welcome to <strong>LGChem TRADING &amp; MANUFACTURING</strong>
            </h1>
            <p>Administration — Employee ID Registration &amp; Barcode Generator</p>
          </section>

          <section className="am-card">
            <h3>
              <i className="fa-solid fa-id-card" /> Register Employee ID
            </h3>
            <p className="am-muted">
              Auto-generates a unique CODE128 employee barcode with printable ID
              card output.
            </p>

            <div className="am-id-preview-row">
              <div className="am-photo-box">
                {photo ? (
                  <img src={photo} alt="Employee preview" />
                ) : (
                  <i className="fa-solid fa-user fa-2x" />
                )}
              </div>
              <div className="am-barcode-box">
                <svg ref={barcodeSvgRef} />
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="am-form-grid">
                <div className="am-field">
                  <label htmlFor="idEmpId">Employee ID</label>
                  <input
                    id="idEmpId"
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idRole">Department / Role</label>
                  <select
                    id="idRole"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="am-field">
                  <label htmlFor="idFirst">First Name</label>
                  <input
                    id="idFirst"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idLast">Last Name</label>
                  <input
                    id="idLast"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idEmail">Gmail Address</label>
                  <input
                    id="idEmail"
                    type="email"
                    placeholder="employee@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idPhone">Mobile Number</label>
                  <input
                    id="idPhone"
                    type="tel"
                    placeholder="09XXXXXXXXX"
                    maxLength={11}
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                    }
                    required
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idNick">Nickname</label>
                  <input
                    id="idNick"
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                  />
                </div>
                <div className="am-field">
                  <label htmlFor="idPhoto">Profile Picture (Optional)</label>
                  <input
                    ref={fileInputRef}
                    id="idPhoto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                  />
                </div>
              </div>

              <div className="am-actions">
                <button type="submit" className="am-btn">
                  <i className="fa-solid fa-floppy-disk" /> Save Employee ID
                </button>
                <button
                  type="button"
                  className="am-btn am-btn-soft"
                  onClick={() => resetForm()}
                >
                  <i className="fa-solid fa-rotate" /> New ID
                </button>
              </div>
            </form>
          </section>

          <section className="am-card">
            <h3>
              <i className="fa-solid fa-address-card" /> Registered Information (
              {profiles.length})
            </h3>
            <div className="am-table-wrap">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Employee ID</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="am-empty">
                        No registered employee IDs yet.
                      </td>
                    </tr>
                  ) : (
                    profiles.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.photo ? (
                            <img
                              className="am-record-photo"
                              src={p.photo}
                              alt={p.firstName}
                            />
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <strong>{p.employeeId}</strong>
                        </td>
                        <td>
                          {p.firstName} {p.lastName}
                        </td>
                        <td>{p.email}</td>
                        <td>{p.phone}</td>
                        <td>
                          <span className="am-badge">{p.role}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="am-btn am-btn-soft"
                              onClick={() => handlePrintId(p)}
                            >
                              <i className="fa-solid fa-print" /> Print ID
                            </button>
                            <button
                              type="button"
                              className="am-btn am-btn-danger"
                              onClick={() => handleDelete(p.id)}
                            >
                              <i className="fa-solid fa-trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <PortalWidgetsSidebar />
      </div>
    </div>
  );
}
