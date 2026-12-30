import { useCallback, useEffect, useMemo, useState } from "react";
import api, {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler
} from "./api.js";

const emptyForm = { name: "", email: "", course: "", year: "1", phone: "" };
const emptyAuthForm = { name: "", email: "", password: "" };

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()));
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSignOut = useCallback((message = "") => {
    clearStoredToken();
    setUser(null);
    setStudents([]);
    setForm(emptyForm);
    setEditingId(null);
    setSearch("");
    setAuthForm(emptyAuthForm);
    setNotice("");
    setError(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      handleSignOut(message);
    });
    return () => setUnauthorizedHandler(null);
  }, [handleSignOut]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) {
          clearStoredToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => { active = false; };
  }, []);

  const loadStudents = useCallback(async (term = "") => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/students", { params: term ? { search: term } : {} });
      setStudents(data);
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(err.response?.data?.message || "Unable to load students. Check the API URL and backend.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const delay = search ? 300 : 0;
    const timer = setTimeout(() => loadStudents(search), delay);
    return () => clearTimeout(timer);
  }, [user, search, loadStudents]);

  const total = useMemo(() => students.length, [students]);

  function handleAuthChange(event) {
    setAuthForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function switchAuthMode(mode) {
    setAuthMode(mode);
    setError("");
    setNotice("");
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    setAuthSubmitting(true);
    setError("");
    setNotice("");
    try {
      const endpoint = authMode === "register" ? "/auth/register" : "/auth/login";
      const payload = authMode === "register"
        ? { name: authForm.name.trim(), email: authForm.email.trim(), password: authForm.password }
        : { email: authForm.email.trim(), password: authForm.password };
      const { data } = await api.post(endpoint, payload);
      setStoredToken(data.token);
      setUser(data.user);
      setAuthForm(emptyAuthForm);
      setNotice(authMode === "register" ? "Account created and signed in." : "Signed in successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed. Please try again.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function startEdit(student) {
    setEditingId(student._id);
    setForm({
      name: student.name, email: student.email, course: student.course,
      year: String(student.year), phone: student.phone || ""
    });
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const payload = { ...form, year: Number(form.year) };
      if (editingId) {
        await api.put(`/students/${editingId}`, payload);
        setNotice("Student updated successfully.");
      } else {
        await api.post("/students", payload);
        setNotice("Student added successfully.");
      }
      resetForm();
      await loadStudents(search);
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(err.response?.data?.message || "Unable to save student.");
      }
    } finally { setSaving(false); }
  }

  async function deleteStudent(student) {
    if (!window.confirm(`Delete ${student.name}? This cannot be undone.`)) return;
    setError(""); setNotice("");
    try {
      await api.delete(`/students/${student._id}`);
      setNotice("Student deleted successfully.");
      await loadStudents(search);
      if (editingId === student._id) resetForm();
    } catch (err) {
      if (err.response?.status !== 401) {
        setError(err.response?.data?.message || "Unable to delete student.");
      }
    }
  }

  if (authChecking) {
    return (
      <main className="page auth-page">
        <section className="panel auth-panel">
          <p className="empty">Checking your session...</p>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="page auth-page">
        <section className="panel auth-panel">
          <p className="eyebrow">MERN STACK • JWT AUTHENTICATION</p>
          <h1>Student Management</h1>
          <p className="subtitle">
            {authMode === "register"
              ? "Create an account to manage student records."
              : "Sign in to view and manage student records."}
          </p>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === "login"}
              className={`auth-tab ${authMode === "login" ? "active" : ""}`}
              onClick={() => switchAuthMode("login")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === "register"}
              className={`auth-tab ${authMode === "register" ? "active" : ""}`}
              onClick={() => switchAuthMode("register")}
            >
              Create account
            </button>
          </div>

          {error && <div className="alert error" role="alert">{error}</div>}
          {notice && <div className="alert success" role="status">{notice}</div>}

          <form onSubmit={handleAuthSubmit} className="auth-form">
            {authMode === "register" && (
              <label>
                Full name
                <input
                  name="name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  minLength="2"
                  maxLength="80"
                  required
                  autoComplete="name"
                  placeholder="e.g. Ananya Rao"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                value={authForm.email}
                onChange={handleAuthChange}
                maxLength="120"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                value={authForm.password}
                onChange={handleAuthChange}
                minLength="6"
                maxLength="128"
                required
                autoComplete={authMode === "register" ? "new-password" : "current-password"}
                placeholder={authMode === "register" ? "At least 6 characters" : "Enter your password"}
              />
            </label>
            <button className="button primary full-width" disabled={authSubmitting}>
              {authSubmitting
                ? (authMode === "register" ? "Creating account..." : "Signing in...")
                : (authMode === "register" ? "Create account" : "Sign in")}
            </button>
          </form>
        </section>
        <footer>Student Management System · React · Express · MongoDB · JWT</footer>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">MERN STACK • CRUD PROJECT</p>
          <h1>Student Management</h1>
          <p className="subtitle">Create, view, update and delete student records.</p>
        </div>
        <div className="hero-side">
          <div className="user-bar">
            <div className="user-meta">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button className="button secondary small" type="button" onClick={() => handleSignOut("")}>
              Sign out
            </button>
          </div>
          <div className="total"><strong>{total}</strong><span>Students shown</span></div>
        </div>
      </header>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      <section className="panel">
        <div className="section-heading"><div><p className="eyebrow">STUDENT DETAILS</p>
          <h2>{editingId ? "Update student" : "Add a student"}</h2></div>
          {editingId && <button className="button secondary" type="button" onClick={resetForm}>Cancel edit</button>}
        </div>
        <form onSubmit={handleSubmit} className="form-grid">
          <label>Full name<input name="name" value={form.name} onChange={handleChange} minLength="2" maxLength="80" required placeholder="e.g. Ananya Rao" /></label>
          <label>Email address<input name="email" type="email" value={form.email} onChange={handleChange} maxLength="120" required placeholder="student@example.com" /></label>
          <label>Course<input name="course" value={form.course} onChange={handleChange} maxLength="80" required placeholder="e.g. Information Technology" /></label>
          <label>Year of study<select name="year" value={form.year} onChange={handleChange} required>
            {[1, 2, 3, 4, 5, 6].map((year) => <option key={year} value={year}>Year {year}</option>)}
          </select></label>
          <label>Phone number <span className="muted">(optional)</span><input name="phone" value={form.phone} onChange={handleChange} maxLength="20" placeholder="e.g. 9876543210" /></label>
          <div className="form-actions"><button className="button primary" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add student"}</button>
            <button className="button secondary" type="button" onClick={resetForm}>Clear</button></div>
        </form>
      </section>

      <section className="panel">
        <div className="section-heading list-heading"><div><p className="eyebrow">RECORDS</p><h2>Student list</h2></div>
          <input className="search" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or course..." />
        </div>
        {loading ? <p className="empty">Loading student records...</p> :
          students.length === 0 ? <p className="empty">No students found. Add a student using the form above.</p> :
          <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Course</th><th>Year</th><th>Phone</th><th>Actions</th></tr></thead>
            <tbody>{students.map((student) => <tr key={student._id}>
              <td data-label="Name"><strong>{student.name}</strong></td><td data-label="Email">{student.email}</td>
              <td data-label="Course">{student.course}</td><td data-label="Year">Year {student.year}</td>
              <td data-label="Phone">{student.phone || "—"}</td>
              <td data-label="Actions"><div className="actions"><button className="button small secondary" onClick={() => startEdit(student)}>Edit</button>
                <button className="button small danger" onClick={() => deleteStudent(student)}>Delete</button></div></td>
            </tr>)}</tbody></table></div>}
      </section>
      <footer>Student Management System · React · Express · MongoDB · JWT</footer>
    </main>
  );
}
