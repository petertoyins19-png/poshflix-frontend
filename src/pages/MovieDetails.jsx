
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "../styles/details.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const IMAGE_URL = "https://image.tmdb.org/t/p/";

function Details() {
  const { id } = useParams();

  const [movie, setMovie] = useState(null);
  const [providers, setProviders] = useState([]);
  const [watchLink, setWatchLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function getDetails() {
      try {
        setLoading(true);
        setError("");

        if (!API_KEY) {
          throw new Error("TMDB API key is missing. Check your client .env file.");
        }

        const response = await fetch(
          `https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}`
        );

        if (!response.ok) {
          throw new Error("Could not load movie details. Check your API key.");
        }

        const data = await response.json();
        setMovie(data);

        const providerResponse = await fetch(
          `https://api.themoviedb.org/3/movie/${id}/watch/providers?api_key=${API_KEY}`
        );

        if (providerResponse.ok) {
          const providerData = await providerResponse.json();
          const nigeria = providerData.results?.NG;

          setWatchLink(nigeria?.link || "");

          const available = [
            ...(nigeria?.flatrate || []),
            ...(nigeria?.rent || []),
            ...(nigeria?.buy || [])
          ];

          setProviders(
            [...new Map(available.map(p => [p.provider_id, p])).values()]
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    getDetails();
  }, [id]);

  if (loading) {
    return <div className="details-message">Loading movie details...</div>;
  }

  if (error || !movie) {
    return (
      <div className="details-message">
        <h2>{error || "Movie not found."}</h2>
        <Link to="/movies">Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="details-page">
      <div
        className="details-background"
        style={{
          backgroundImage: movie.backdrop_path
            ? `linear-gradient(to right, #080808 15%, rgba(8,8,8,.8)), url(${IMAGE_URL}original${movie.backdrop_path})`
            : "linear-gradient(to right, #080808, #222)"
        }}
      />

      <nav className="details-navbar">
        <Link to="/" className="details-logo">
          POSH<span>FLIX</span>
        </Link>
        <Link to="/movies" className="back-home">
          ← Back to Home
        </Link>
      </nav>

      <section className="details-content">
        <div className="details-poster">
          <img
            src={
              movie.poster_path
                ? `${IMAGE_URL}w500${movie.poster_path}`
                : "https://placehold.co/500x750/181818/ffffff?text=No+Poster"
            }
            alt={movie.title}
          />
        </div>

        <div className="details-information">
          <span className="details-label">POSHFLIX DETAILS</span>

          <h1>{movie.title}</h1>

          <div className="details-meta">
            <span>{movie.release_date?.slice(0, 4) || "Unknown"}</span>
            <span>•</span>
            <span>{movie.genres?.map(g => g.name).join(" / ") || "Movie"}</span>
            <span>•</span>
            <span>⭐ {movie.vote_average?.toFixed(1) || "N/A"}</span>
          </div>

          <h2>Overview</h2>
          <p className="details-description">
            {movie.overview || "No description available."}
          </p>

          <div className="details-extra">
            <p><strong>Status:</strong> {movie.status || "Unknown"}</p>
            <p><strong>Runtime:</strong> {movie.runtime || "Unknown"} minutes</p>
            <p><strong>Release date:</strong> {movie.release_date || "Unknown"}</p>
          </div>

          <h2>Where to Watch in Nigeria</h2>

          {providers.length > 0 ? (
            <>
              <p>Available viewing services:</p>
              <div className="details-extra">
                {providers.map(provider => (
                  <p key={provider.provider_id}>
                    {provider.provider_name}
                  </p>
                ))}
              </div>

              {watchLink && (
                <a
                  href={watchLink}
                  target="_blank"
                  rel="noreferrer"
                  className="details-watch-btn"
                >
                  View Watching Options ↗
                </a>
              )}
            </>
          ) : (
            <p>No streaming providers are currently listed for Nigeria.</p>
          )}

          <Link to="/movies" className="details-back-btn">
            Browse More Movies
          </Link>
        </div>
      </section>
    </div>
  );
}

export default Details;
