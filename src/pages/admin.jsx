
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";

import { auth } from "../firebase";
import "../styles/admin.css";

const API_URL = "http://localhost:5005/api/v1/movies";

const emptyForm = {
  title: "",
  posterUrl: "",
  overview: "",
  year: "",
  category: "Action",
  featured: false,
  visible: true,
};

function Admin() {
  const navigate = useNavigate();

  const [movies, setMovies] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Get Firebase token for secure admin requests
  async function getAuthHeaders(json = false) {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Please sign in again.");
    }

    const token = await user.getIdToken();

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    if (json) {
      headers["Content-Type"] = "application/json";
    }

    return headers;
  }

  // Load movies from MongoDB
  async function loadMovies() {
    try {
      setLoading(true);
      setError("");

      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/admin`, {
        method: "GET",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load movies.");
      }

      setMovies(
        data.map((movie) => ({
          ...movie,
          id: movie._id,
        }))
      );
    } catch (err) {
      console.error("Load movies error:", err);
      setError(err.message || "Could not load movies.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!auth.currentUser) {
      navigate("/login", { replace: true });
      return;
    }

    if (
      auth.currentUser.email !== "petertoyins19@gmail.com"
    ) {
      navigate("/movies", { replace: true });
      return;
    }

    loadMovies();
  }, [navigate]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Add or update movie in MongoDB
  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.title.trim() || !form.posterUrl.trim()) {
      alert("Please enter the movie title and poster URL.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const headers = await getAuthHeaders(true);

      const movieData = {
        title: form.title.trim(),
        posterUrl: form.posterUrl.trim(),
        overview: form.overview.trim(),
        year: form.year.trim(),
        category: form.category,
        featured: form.featured,
        visible: form.visible,
      };

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers,
        body: JSON.stringify(movieData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save movie.");
      }

      alert(
        editingId
          ? "Movie updated successfully!"
          : "Movie added successfully!"
      );

      setForm(emptyForm);
      setEditingId(null);

      await loadMovies();
    } catch (err) {
      console.error("Save movie error:", err);
      setError(err.message || "Could not save movie.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(movie) {
    setEditingId(movie.id);

    setForm({
      title: movie.title || "",
      posterUrl: movie.posterUrl || "",
      overview: movie.overview || "",
      year: movie.year || "",
      category: movie.category || "Action",
      featured: Boolean(movie.featured),
      visible: movie.visible !== false,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
  }

  // Delete movie from MongoDB
  async function handleDelete(movie) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${movie.title}"?`
    );

    if (!confirmed) return;

    try {
      const headers = await getAuthHeaders();

      const response = await fetch(`${API_URL}/${movie.id}`, {
        method: "DELETE",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete movie.");
      }

      setMovies((previous) =>
        previous.filter((item) => item.id !== movie.id)
      );

      if (editingId === movie.id) {
        cancelEditing();
      }

      alert("Movie deleted successfully!");
    } catch (err) {
      console.error("Delete movie error:", err);
      alert(err.message || "Could not delete movie.");
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      alert("Unable to sign out.");
    }
  }

  const visibleCount = movies.filter(
    (movie) => movie.visible !== false
  ).length;

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <h2 className="admin-logo">
          POSH<span>FLIX</span>
        </h2>

        <p className="admin-label">ADMIN PANEL</p>

        <nav>
          <a href="#dashboard" className="active">Dashboard</a>
          <a href="#movie-form">Add Movie</a>
          <a href="#movie-list">Manage Movies</a>
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Sign Out
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <p>POSHFLIX MANAGEMENT</p>
            <h1>Admin Dashboard</h1>
          </div>

          <div className="admin-profile">
            <span className="admin-avatar">P</span>
            <div>
              <strong>Owner</strong>
              <small>petertoyins19@gmail.com</small>
            </div>
          </div>
        </header>

        <section className="admin-welcome" id="dashboard">
          <h2>Welcome to POSHFLIX Admin</h2>
          <p>
            Manage your movie catalogue and control what appears
            on your movie website.
          </p>
        </section>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Movies</span>
            <h2>{movies.length}</h2>
          </div>

          <div className="admin-stat-card">
            <span>Visible Movies</span>
            <h2>{visibleCount}</h2>
          </div>

          <div className="admin-stat-card">
            <span>Website Status</span>
            <h2 className="status-online">Online</h2>
          </div>
        </section>

        <section className="admin-section admin-form-section" id="movie-form">
          <div>
            <h2>{editingId ? "Edit Movie" : "Add New Movie"}</h2>
            <p>Enter the movie information below.</p>
          </div>

          <form className="admin-movie-form" onSubmit={handleSubmit}>
            <label>Movie Title *</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter movie title"
              required
            />

            <label>Poster Image URL *</label>
            <input
              name="posterUrl"
              type="url"
              value={form.posterUrl}
              onChange={handleChange}
              placeholder="https://example.com/poster.jpg"
              required
            />

            {form.posterUrl && (
              <div className="admin-poster-preview">
                <img
                  src={form.posterUrl}
                  alt="Movie poster preview"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            <label>Movie Description</label>
            <textarea
              name="overview"
              value={form.overview}
              onChange={handleChange}
              placeholder="Write a short description..."
              rows="4"
            />

            <label>Release Year</label>
            <input
              name="year"
              value={form.year}
              onChange={handleChange}
              placeholder="2026"
              maxLength="4"
            />

            <label>Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              <option>Action</option>
              <option>Comedy</option>
              <option>Horror</option>
              <option>Romance</option>
              <option>Sci-Fi</option>
              <option>Thriller</option>
              <option>Drama</option>
              <option>Adventure</option>
              <option>Documentary</option>
            </select>

            <label className="admin-check">
              <input
                type="checkbox"
                name="featured"
                checked={form.featured}
                onChange={handleChange}
              />
              Feature this movie
            </label>

            <label className="admin-check">
              <input
                type="checkbox"
                name="visible"
                checked={form.visible}
                onChange={handleChange}
              />
              Show this movie on the website
            </label>

            <div className="admin-form-buttons">
              <button
                type="submit"
                className="admin-action"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Movie"
                  : "Add Movie"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="admin-cancel"
                  onClick={cancelEditing}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {error && (
          <div className="admin-error">
            {error}
          </div>
        )}

        <section className="admin-section admin-movie-list" id="movie-list">
          <div>
            <h2>Manage Movies</h2>
            <p>Edit or delete movies in your catalogue.</p>
          </div>

          <button
            className="admin-action"
            onClick={loadMovies}
            disabled={loading}
          >
            Refresh
          </button>

          {loading ? (
            <p>Loading movies...</p>
          ) : movies.length === 0 ? (
            <p>No movies added yet. Use the form above to add your first movie.</p>
          ) : (
            <div className="admin-movie-grid">
              {movies.map((movie) => (
                <div className="admin-movie-card" key={movie.id}>
                  <img
                    src={movie.posterUrl}
                    alt={movie.title}
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://placehold.co/300x450/181818/ffffff?text=No+Poster";
                    }}
                  />

                  <div className="admin-movie-info">
                    <h3>{movie.title}</h3>
                    <p>
                      {movie.year || "Year unknown"} • {movie.category}
                    </p>

                    <p>
                      {movie.visible === false ? "Hidden" : "Visible"}
                      {movie.featured ? " • Featured" : ""}
                    </p>

                    <div className="admin-movie-buttons">
                      <button
                        className="admin-edit"
                        onClick={() => startEditing(movie)}
                      >
                        Edit
                      </button>

                      <button
                        className="admin-delete"
                        onClick={() => handleDelete(movie)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <Link to="/movies" className="admin-action">
          Visit POSHFLIX Website
        </Link>
      </main>
    </div>
  );
}

export default Admin;
