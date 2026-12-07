
import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import "../styles/watch.css";

function Watch() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const selectedFile = searchParams.get("file");

  const [movie, setMovie] = useState(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMovie() {
      setLoading(true);
      setError("");
      setMovie(null);
      setVideoUrl("");

      if (!id || !id.startsWith("ia-")) {
        setError("This movie does not have a playable video source.");
        setLoading(false);
        return;
      }

      const identifier = id.replace(/^ia-/, "");

      try {
        const response = await fetch(
          `https://archive.org/metadata/${encodeURIComponent(identifier)}`
        );

        if (!response.ok) {
          throw new Error("Could not load movie information.");
        }

        const data = await response.json();

        const files = (data.files || []).filter((file) => {
          return (
            file.name?.toLowerCase().endsWith(".mp4") &&
            Number(file.size) > 0
          );
        });

        let videoFile = null;

        if (selectedFile) {
          videoFile = files.find(
            (file) => file.name === selectedFile
          );
        }

        if (!videoFile) {
          videoFile = files[0];
        }

        if (!videoFile) {
          throw new Error("No playable MP4 video was found.");
        }

        const url =
          `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(videoFile.name)}`;

        if (!cancelled) {
          setMovie({
            title: data.metadata?.title || identifier,
          });

          setVideoUrl(url);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong loading this movie.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMovie();

    return () => {
      cancelled = true;
    };
  }, [id, selectedFile]);

  return (
    <div className="watch-page">
      <div className="watch-header">
        <Link to="/movies" className="watch-back">
          ← Back to Movies
        </Link>

        <h1>POSH<span>FLIX</span></h1>
      </div>

      <div className="watch-container">
        {loading && <p>Loading movie...</p>}

        {error && (
          <div className="watch-error">
            <h2>Unable to Play Movie</h2>
            <p>{error}</p>
            <Link to="/movies">Return to Movies</Link>
          </div>
        )}

        {!loading && movie && videoUrl && (
          <>
            <h2>{movie.title}</h2>

            <video
              key={videoUrl}
              className="movie-player"
              controls
              autoPlay
              playsInline
              preload="metadata"
              onError={() =>
                setError("The video could not play. This file may be unavailable or unsupported.")
              }
            >
              <source src={videoUrl} type="video/mp4" />
              Your browser does not support video playback.
            </video>
          </>
        )}
      </div>
    </div>
  );
}

export default Watch;
