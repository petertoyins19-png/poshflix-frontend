
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/home.css";

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY;
const IMAGE_BASE = "https://image.tmdb.org/t/p/";

const categories = [
  { name: "Action", icon: "🎬", id: 28 },
  { name: "Comedy", icon: "😂", id: 35 },
  { name: "Horror", icon: "👻", id: 27 },
  { name: "Romance", icon: "❤️", id: 10749 },
  { name: "Sci-Fi", icon: "🚀", id: 878 },
  { name: "Thriller", icon: "🔍", id: 53 },
];

function formatMovie(movie) {
  return {
    id: movie.id,
    title: movie.title || movie.original_title || "Untitled Movie",
    year: movie.release_date
      ? movie.release_date.substring(0, 4)
      : "Unknown",
    image: movie.poster_path
      ? `${IMAGE_BASE}w500${movie.poster_path}`
      : "https://placehold.co/500x750/181818/ffffff?text=No+Poster",
    backdrop: movie.backdrop_path
      ? `${IMAGE_BASE}original${movie.backdrop_path}`
      : "",
    rating: movie.vote_average
      ? movie.vote_average.toFixed(1)
      : "Not rated",
    overview: movie.overview || "No description available.",
  };
}

async function tmdbRequest(endpoint) {
  if (!TMDB_KEY) {
    throw new Error(
      "TMDB API key is missing. Please add it to your client .env file."
    );
  }

  const separator = endpoint.includes("?") ? "&" : "?";
  const response = await fetch(
    `https://api.themoviedb.org/3${endpoint}${separator}api_key=${TMDB_KEY}`
  );

  if (!response.ok) {
    throw new Error("Unable to load movies from TMDB.");
  }

  return response.json();
}

// Search Internet Archive for movies with video files
// and recognizable public-domain or Creative Commons rights notices.
async function loadPlayableArchiveMovies() {
  const query = "mediatype:movies AND year:[1900 TO 1970]";

  const searchUrl =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}` +
    "&fl[]=identifier,title,year&rows=60&page=1&output=json";

  const response = await fetch(searchUrl);

  if (!response.ok) {
    throw new Error("Could not search Internet Archive.");
  }

  const searchData = await response.json();
  const records = searchData.response?.docs || [];

  const excludedWords = [
    "graphics",
    "software",
    "tutorial",
    "demo",
    "sample",
    "template",
    "game",
    "music video",
    "trailer",
    "soundtrack",
    "animation test",
  ];

  const checkedMovies = await Promise.all(
    records.slice(0, 30).map(async (record) => {
      try {
        if (!record.identifier) return null;

        const metadataResponse = await fetch(
          `https://archive.org/metadata/${encodeURIComponent(record.identifier)}`
        );

        if (!metadataResponse.ok) return null;

        const metadata = await metadataResponse.json();
        const itemMetadata = metadata.metadata || {};

        const title = itemMetadata.title || record.title || "Untitled Movie";
        const lowerTitle = title.toLowerCase();

        if (excludedWords.some((word) => lowerTitle.includes(word))) {
          return null;
        }

        const licenseUrl = String(itemMetadata.licenseurl || "");
        const rightsText = String(itemMetadata.rights || "");
        const licenseText = `${licenseUrl} ${rightsText}`.toLowerCase();

        const hasRecognizedLicense =
          /creativecommons\.org\/(licenses|publicdomain)\//i.test(licenseUrl) ||
          /public domain|creative commons/i.test(rightsText);

        if (!hasRecognizedLicense) return null;

        const videoFile = (metadata.files || []).find((file) => {
          const name = file.name?.toLowerCase() || "";

          return (
            name.endsWith(".mp4") &&
            Number(file.size) > 0
          );
        });

        if (!videoFile) return null;

        return {
          id: record.identifier,
          title,
          year: record.year || itemMetadata.year || "",
          file: videoFile.name,
          license: licenseText.trim(),
          poster: `https://archive.org/services/img/${encodeURIComponent(
            record.identifier
          )}`,
        };
      } catch (error) {
        console.warn(
          `Could not check Internet Archive item ${record.identifier}:`,
          error
        );
        return null;
      }
    })
  );

  return checkedMovies.filter(Boolean);
}

function Home() {
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [archiveMovies, setArchiveMovies] = useState([]);
  const [archiveLoading, setArchiveLoading] = useState(true);
  const [archiveError, setArchiveError] = useState("");

  const [savedMovies, setSavedMovies] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("poshflixMyList")) || [];
    } catch {
      return [];
    }
  });

  const [showMyList, setShowMyList] = useState(false);

  useEffect(() => {
    localStorage.setItem(
      "poshflixMyList",
      JSON.stringify(savedMovies)
    );
  }, [savedMovies]);

  function toggleMyList(movie) {
    setSavedMovies((previous) => {
      const exists = previous.some((item) => item.id === movie.id);

      if (exists) {
        return previous.filter((item) => item.id !== movie.id);
      }

      return [...previous, movie];
    });
  }

  async function loadHomeMovies() {
    try {
      setLoading(true);
      setError("");

      const data = await tmdbRequest("/trending/movie/week");
      setMovies((data.results || []).map(formatMovie));
    } catch (err) {
      console.error("Homepage movie error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHomeMovies();

    let cancelled = false;

    async function loadArchiveSection() {
      try {
        setArchiveLoading(true);
        setArchiveError("");

        const results = await loadPlayableArchiveMovies();

        if (!cancelled) {
          setArchiveMovies(results);
        }
      } catch (err) {
        console.error("Internet Archive movie error:", err);

        if (!cancelled) {
          setArchiveError(
            err.message || "Could not load Archive movies."
          );
        }
      } finally {
        if (!cancelled) {
          setArchiveLoading(false);
        }
      }
    }

    loadArchiveSection();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSearch(e) {
    e.preventDefault();

    const query = search.trim();
    if (!query) return;

    try {
      setLoading(true);
      setError("");
      setShowMyList(false);
      setSelectedCategory("");
      setSearchQuery(query);

      const data = await tmdbRequest(
        `/search/movie?query=${encodeURIComponent(query)}&include_adult=false`
      );

      setSearchResults((data.results || []).map(formatMovie));

      if (!data.results?.length) {
        setError("No movies found. Try another movie title.");
      }
    } catch (err) {
      console.error("Movie search error:", err);
      setError(err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleCategory(category) {
    try {
      setLoading(true);
      setError("");
      setSearch("");
      setSearchQuery("");
      setShowMyList(false);
      setSelectedCategory(category.name);

      const data = await tmdbRequest(
        `/discover/movie?with_genres=${category.id}&sort_by=popularity.desc`
      );

      setSearchResults((data.results || []).map(formatMovie));

      if (!data.results?.length) {
        setError("No movies found in this category.");
      }
    } catch (err) {
      console.error("Category error:", err);
      setError(err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function showNowPlaying() {
    try {
      setLoading(true);
      setError("");
      setShowMyList(false);
      setSearchResults(null);
      setSearchQuery("");
      setSelectedCategory("Latest Releases");

      const data = await tmdbRequest("/movie/now_playing");
      setSearchResults((data.results || []).map(formatMovie));
    } catch (err) {
      setError(err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }

  function clearSearch() {
    setSearch("");
    setSearchQuery("");
    setSearchResults(null);
    setSelectedCategory("");
    setShowMyList(false);
    setError("");
  }

  function openMyList() {
    setShowMyList(true);
    setSearchResults(null);
    setSearchQuery("");
    setSelectedCategory("");
    setError("");
  }

  const displayedMovies = showMyList
    ? savedMovies
    : searchResults ?? movies;

  const featuredMovie = movies[0];

  const sectionTitle = showMyList
    ? "My List"
    : searchQuery
    ? `Results for "${searchQuery}"`
    : selectedCategory
    ? `${selectedCategory} Movies`
    : "Trending Movies";

  const showArchiveSection =
    !showMyList && !searchQuery && !selectedCategory;

  return (
    <div className="home-page">
      <nav className="home-navbar">
        <Link to="/" className="home-logo">
          POSH<span>FLIX</span>
        </Link>

        <div className="home-nav-links">
          <Link to="/">Home</Link>

          <a
            href="#trending"
            onClick={() => setShowMyList(false)}
          >
            Movies
          </a>

          <a
            href="#categories"
            onClick={() => setShowMyList(false)}
          >
            Categories
          </a>

          <a href="#my-list" onClick={openMyList}>
            My List ({savedMovies.length})
          </a>
        </div>

        <div className="home-nav-right">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="search"
              placeholder="Search movies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button type="submit" className="search-btn">
              Search
            </button>
          </form>

          <Link to="/login" className="home-profile">
            Sign In
          </Link>
        </div>
      </nav>

      {!showMyList && (
        <section
          className="featured-movie"
          style={{
            backgroundImage: featuredMovie?.backdrop
              ? `linear-gradient(to right, rgba(0,0,0,0.95), rgba(0,0,0,0.65), rgba(0,0,0,0.25)), url("${featuredMovie.backdrop}")`
              : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="featured-overlay"></div>

          <div className="featured-content">
            <span className="featured-label">
              POSHFLIX TRENDING
            </span>

            <h1>
              {featuredMovie?.title || "DISCOVER MOVIES"}
            </h1>

            <p>
              {featuredMovie?.overview ||
                "Discover trending movies, new releases and entertainment across different genres."}
            </p>

            <div className="featured-buttons">
              {featuredMovie ? (
                <Link
                  to={`/details/${featuredMovie.id}`}
                  className="featured-watch-link"
                >
                  ▶ View Movie
                </Link>
              ) : (
                <button disabled>
                  {loading ? "Loading Movies..." : "Unavailable"}
                </button>
              )}

              <a href="#trending" className="more-info">
                Explore Movies
              </a>
            </div>
          </div>
        </section>
      )}

      {!showMyList && (
        <section className="category-section" id="categories">
          <h2>Explore Categories</h2>

          <div className="category-grid">
            {categories.map((category) => (
              <button
                type="button"
                key={category.name}
                onClick={() => handleCategory(category)}
                className="category-button"
                aria-pressed={selectedCategory === category.name}
                disabled={loading}
                style={{
                  background:
                    selectedCategory === category.name
                      ? "#e50914"
                      : "#1b1b1b",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  padding: "25px 15px",
                  fontSize: "20px",
                  cursor: loading ? "not-allowed" : "pointer",
                  transition: "0.3s",
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {category.icon} {category.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="search-btn"
            onClick={showNowPlaying}
            disabled={loading}
            style={{ marginTop: "20px" }}
          >
            Latest Releases
          </button>
        </section>
      )}

      {showArchiveSection && (
        <section
          className="movie-section archive-movie-section"
          id="watch-free"
        >
          <div className="movie-section-heading">
            <div>
              <h2>Watch Free Movies</h2>

              <p style={{ color: "#aaa", marginTop: "6px" }}>
                Internet Archive titles with a listed public-domain
                or Creative Commons rights notice and an MP4 file.
              </p>
            </div>

            <span>
              {archiveLoading
                ? "Checking video files..."
                : `${archiveMovies.length} playable candidates`}
            </span>
          </div>

          {archiveLoading && (
            <p>Checking movie files and rights information...</p>
          )}

          {archiveError && (
            <div className="no-results">
              <p>{archiveError}</p>
            </div>
          )}

          {!archiveLoading &&
            !archiveError &&
            archiveMovies.length > 0 && (
              <div className="movie-grid">
                {archiveMovies.map((movie) => (
                  <div className="movie-card" key={movie.id}>
                    <Link
                      to={`/watch/ia-${movie.id}?file=${encodeURIComponent(
                        movie.file
                      )}`}
                      style={{
                        textDecoration: "none",
                        color: "inherit",
                      }}
                    >
                      <img
                        src={movie.poster}
                        alt={movie.title}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.src =
                            "https://placehold.co/500x750/181818/ffffff?text=Archive+Movie";
                        }}
                      />

                      <div className="movie-card-info">
                        <h3>{movie.title}</h3>

                        <p>
                          {movie.year || "Year unavailable"}
                        </p>

                        <span>▶ Play Movie</span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}

          {!archiveLoading &&
            !archiveError &&
            archiveMovies.length === 0 && (
              <div className="no-results">
                <h3>No matching Archive movies found</h3>

                <p>
                  Internet Archive did not return any MP4 titles
                  with a recognizable public-domain or Creative
                  Commons rights notice in this search. This does
                  not mean there are no available films; the records
                  may have incomplete license metadata.
                </p>
              </div>
            )}

          <p
            style={{
              color: "#888",
              fontSize: "12px",
              lineHeight: 1.5,
              marginTop: "18px",
            }}
          >
            Playback depends on the file being available and
            supported by your browser. A rights label should still
            be checked against the individual item's license terms
            before reuse or redistribution.
          </p>
        </section>
      )}

      <section className="movie-section" id="trending">
        <div className="movie-section-heading">
          <h2>{sectionTitle}</h2>

          <span>
            {loading
              ? "Loading..."
              : `${displayedMovies.length} movies found`}
          </span>
        </div>

        {(searchQuery || selectedCategory || showMyList) && (
          <button
            type="button"
            onClick={clearSearch}
            className="search-btn"
            style={{ marginBottom: "20px" }}
          >
            ← Back to Trending Movies
          </button>
        )}

        {loading && (
          <p>Discovering movies for you...</p>
        )}

        {error && (
          <div className="no-results">
            <h2>Movies Unavailable</h2>
            <p>{error}</p>

            <button
              type="button"
              className="search-btn"
              onClick={clearSearch}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && displayedMovies.length > 0 && (
          <div className="movie-grid">
            {displayedMovies.map((movie) => {
              const isSaved = savedMovies.some(
                (item) => item.id === movie.id
              );

              return (
                <div key={movie.id} className="movie-card">
                  <Link
                    to={`/details/${movie.id}`}
                    style={{
                      textDecoration: "none",
                      color: "inherit",
                    }}
                  >
                    <img
                      src={movie.image}
                      alt={movie.title}
                      loading="lazy"
                    />

                    <div className="movie-card-info">
                      <h3>{movie.title}</h3>

                      <p>
                        {movie.year} • ⭐ {movie.rating}
                      </p>

                      <span>View Details</span>
                    </div>
                  </Link>

                  <button
                    type="button"
                    className="search-btn"
                    style={{
                      width: "100%",
                      borderRadius: "0",
                      background: isSaved ? "#333" : "#e50914",
                    }}
                    onClick={() => toggleMyList(movie)}
                  >
                    {isSaved
                      ? "✓ Remove from My List"
                      : "+ Add to My List"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {!loading && !error && displayedMovies.length === 0 && (
          <div className="no-results">
            <h2>
              {showMyList ? "Your List Is Empty" : "No Movies Found"}
            </h2>

            <p>
              {showMyList
                ? "Browse movies and click Add to My List to save your favourites."
                : "Try another search or category."}
            </p>
          </div>
        )}
      </section>

      <footer className="home-footer">
        <h2>
          POSH<span>FLIX</span>
        </h2>

        <p>© 2026 PoshFlix. All rights reserved.</p>

        <p>
          This product uses the TMDB API but is not endorsed
          or certified by TMDB.
        </p>
      </footer>
    </div>
  );
}

export default Home;
