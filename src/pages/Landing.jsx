
import React from "react";
import { Link } from "react-router-dom";
import "../styles/landing.css";

function Landing() {
  return (
    <div className="landing-page">

      
      <nav className="landing-navbar">

        <Link to="/" className="landing-logo">
          POSH<span>FLIX</span>
        </Link>

        <div className="landing-nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="landing-nav-buttons">

          <Link to="/login" className="signin-btn">
            Sign In
          </Link>

          <Link to="/signup" className="signup-btn">
            Get Started
          </Link>

        </div>

      </nav>

    
      <section className="landing-hero" id="home">

        <div className="hero-overlay"></div>

        <div className="hero-content">

          <span className="hero-label">
            YOUR WORLD OF ENTERTAINMENT
          </span>

          <h1>
            Unlimited Movies.
            <br />
            <span>Unlimited Entertainment.</span>
          </h1>

          <p>
            Discover thousands of movies, explore amazing stories
            and enjoy your favourite entertainment all in one place.
            Your next favourite movie is waiting for you.
          </p>

          <div className="hero-buttons">

            <Link to="/signup" className="hero-primary-btn">
              Get Started <span>→</span>
            </Link>

            <a href="#features" className="hero-secondary-btn">
              Explore More
            </a>

          </div>

          <div className="hero-info">
            <span>🎬 Movies</span>
            <span>📺 TV Shows</span>
            <span>⭐ Premium Experience</span>
          </div>

        </div>

      </section>

      
      <section className="landing-features" id="features">

        <div className="section-heading">

          <span>WHY POSHFLIX?</span>

          <h2>Entertainment Without Limits</h2>

          <p>
            Everything you love about movies, brought together
            in one place.
          </p>

        </div>

        <div className="features-container">

          <div className="feature-card">

            <div className="feature-icon">🎥</div>

            <h3>Discover Movies</h3>

            <p>
              Explore different genres and discover movies
              you will love.
            </p>

          </div>

          <div className="feature-card">

            <div className="feature-icon">⚡</div>

            <h3>Easy Experience</h3>

            <p>
              Find your favourite entertainment with a simple
              and beautiful interface.
            </p>

          </div>

          <div className="feature-card">

            <div className="feature-icon">📱</div>

            <h3>Watch Anywhere</h3>

            <p>
              Enjoy a responsive experience on your phone,
              tablet and computer.
            </p>

          </div>

        </div>

      </section>

      
      <section className="landing-about" id="about">

        <h2>
          Welcome to <span>POSHFLIX</span>
        </h2>

        <p>
          Your next favourite movie is just one click away.
          Explore, discover and enjoy entertainment with PoshFlix.
        </p>

        <Link to="/signup" className="hero-primary-btn">
          Join PoshFlix Today →
        </Link>

      </section>

      
      <footer className="landing-footer">

        <h2>
          POSH<span>FLIX</span>
        </h2>

        <p>
          © 2026 PoshFlix. All rights reserved.
        </p>

        <div className="footer-links">
          <Link to="/login">Sign In</Link>
          <Link to="/signup">Create Account</Link>
          <a href="#about">About Us</a>
        </div>

      </footer>

    </div>
  );
}

export default Landing;
