import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Webcam from 'react-webcam';
import './App.css';

const API = 'https://smartview-backend.onrender.com/api/v1';

function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [movies, setMovies] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraMode, setCameraMode] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [message, setMessage] = useState('');
  const [activeProfile, setActiveProfile] = useState(null);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [search, setSearch] = useState('');
  const webcamRef = useRef(null);

  const loadContents = async () => {
    try {
      const res = await axios.get(`${API}/contents`);
      setMovies(res.data);
    } catch (err) {
      console.log(err);
      setMessage('Could not load movies.');
    }
  };

  const loadProfiles = async () => {
    try {
      const res = await axios.get(`${API}/profiles?user_id=1`);
      setProfiles(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    if (currentPage === 'home') {
      loadContents();
      loadProfiles();
    }
  }, [currentPage]);

  const searchMovies = async (text) => {
    setSearch(text);

    if (text.trim() === '') {
      setSearchResults([]);
      return;
    }

    try {
      const res = await axios.get(`${API}/search?query=${encodeURIComponent(text)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.log(err);
      setSearchResults([]);
    }
  };

  const loadRecommendations = async (profileId) => {
    try {
      const res = await axios.post(`${API}/profiles/recommendations`, {
        profile_id: profileId
      });
      setRecommendations(res.data.recommendations || []);
    } catch (err) {
      console.log(err);
    }
  };

  const handleLogin = () => {
    setError('');
    setCurrentPage('home');
  };

  const handleSignup = async () => {
    try {
      await axios.post(`${API}/users`, {
        user: { name, email, password, password_confirmation: password }
      });
      setError('');
      setCurrentPage('home');
    } catch (err) {
      console.log(err);
      setError('Signup failed. Try again.');
    }
  };
  const captureAndRegister = async () => {
    if (!webcamRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();

    if (!imageSrc) {
      setMessage('Camera image not captured.');
      return;
    }

    const base64Image = imageSrc.split(',')[1];

    try {
      await axios.post(`${API}/profiles/${selectedProfile}/register_face`, {
        image: base64Image
      });
      setMessage('Face registered successfully!');
      setShowCamera(false);
    } catch (err) {
      console.log(err);
      setMessage('Failed to register face.');
    }
  };

  const captureAndRecognize = async () => {
    if (!webcamRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();

    if (!imageSrc) {
      setMessage('Camera image not captured.');
      return;
    }

    const base64Image = imageSrc.split(',')[1];

    try {
      const res = await axios.post(`${API}/profiles/recognize_face`, {
        image: base64Image
      });

      if (res.data.matched) {
        const matched = profiles.find((p) => p.id === parseInt(res.data.profile_id, 10));
        setActiveProfile(matched);
        setMessage(`Welcome ${matched ? matched.name : ''}!`);
        loadRecommendations(res.data.profile_id);
      } else {
        setMessage('Face not recognized. Please register first.');
      }

      setShowCamera(false);
    } catch (err) {
      console.log(err);
      setMessage('Recognition failed.');
    }
  };

  const createProfile = async () => {
    const pname = prompt('Profile name?');

    if (!pname) return;

    try {
      await axios.post(`${API}/profiles`, {
        profile: { name: pname, user_id: 1 }
      });
      loadProfiles();
    } catch (err) {
      console.log(err);
      setMessage('Could not create profile.');
    }
  };

  const displayedMovies = search.trim() === '' ? movies : searchResults;

  const getMovieImage = (movie) =>
    movie.thumbnail || movie.poster || movie.thumbnail_url;

  const getMovieTitle = (movie) =>
    movie.title || movie.name || 'Untitled';

  const getMovieType = (movie) =>
    movie.genre || movie.content_type || movie.media_type || 'movie';

  const MovieCard = ({ movie }) => (
    <div
      className="content-card"
      onClick={() => setSelectedMovie(movie)}
      style={{ cursor: 'pointer' }}
    >
      {getMovieImage(movie) ? (
        <img
          src={getMovieImage(movie)}
          alt={getMovieTitle(movie)}
          style={{
            width: '100%',
            height: '150px',
            objectFit: 'cover',
            borderRadius: '4px'
          }}
        />
      ) : (
        <div className="thumbnail"></div>
      )}

      <p>{getMovieTitle(movie)}</p>
      <span className="genre">{getMovieType(movie)}</span>
    </div>
  );

  return (
    <div className="app">
      {currentPage === 'login' && (
        <div className="auth-container">
          <h1 className="logo">SmartView</h1>

          <div className="auth-box">
            <h2>Sign In</h2>

            {error && <p style={{ color: 'red' }}>{error}</p>}

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button onClick={handleLogin}>Sign In</button>

            <p onClick={() => setCurrentPage('signup')}>
              New to SmartView? Sign up now
            </p>
          </div>
        </div>
      )}

      {currentPage === 'signup' && (
        <div className="auth-container">
          <h1 className="logo">SmartView</h1>

          <div className="auth-box">
            <h2>Sign Up</h2>

            {error && <p style={{ color: 'red' }}>{error}</p>}

            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button onClick={handleSignup}>Sign Up</button>

            <p onClick={() => setCurrentPage('login')}>
              Already have an account? Sign in
            </p>
          </div>
        </div>
      )}
            {currentPage === 'home' && (
        <div className="home-container">
          <nav className="navbar">
            <h1 className="logo">SmartView</h1>

            <div style={{ display: 'flex', flex: 1, padding: '0 20px' }}>
              <input
                type="text"
                placeholder="🔍 Search Hollywood, Bollywood, Tollywood, series..."
                value={search}
                onChange={(e) => searchMovies(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: 'none',
                  background: '#333',
                  color: 'white',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {activeProfile && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '35px',
                      height: '35px',
                      borderRadius: '50%',
                      background: '#e50914',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px'
                    }}
                  >
                    {activeProfile.name[0].toUpperCase()}
                  </div>

                  <span style={{ color: 'white' }}>{activeProfile.name}</span>
                </div>
              )}

              <button
                onClick={() => {
                  setCameraMode('recognize');
                  setShowCamera(true);
                }}
              >
                Face Login
              </button>

              <button onClick={() => setCurrentPage('login')}>Sign Out</button>
            </div>
          </nav>

          {message && (
            <p style={{ color: 'green', padding: '10px 40px' }}>{message}</p>
          )}

          {showCamera && (
            <div className="camera-container">
              <Webcam
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                width={400}
              />

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  onClick={
                    cameraMode === 'register'
                      ? captureAndRegister
                      : captureAndRecognize
                  }
                >
                  {cameraMode === 'register' ? 'Register Face' : 'Recognize Me'}
                </button>

                <button onClick={() => setShowCamera(false)}>Cancel</button>
              </div>
            </div>
          )}
                    {selectedMovie && (
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'rgba(0,0,0,0.95)',
                zIndex: 1000,
                overflow: 'auto'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '20px 40px',
                  alignItems: 'center'
                }}
              >
                <h2 style={{ color: 'white' }}>
                  {getMovieTitle(selectedMovie)}
                </h2>

                <button
                  onClick={() => setSelectedMovie(null)}
                  style={{
                    background: '#e50914',
                    color: 'white',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  ✕ Close
                </button>
              </div>

              <div style={{ padding: '20px 40px', color: 'white' }}>
                {getMovieImage(selectedMovie) && (
                  <img
                    src={getMovieImage(selectedMovie)}
                    alt={getMovieTitle(selectedMovie)}
                    style={{
                      width: '220px',
                      borderRadius: '8px',
                      marginBottom: '20px'
                    }}
                  />
                )}

                <h3>{getMovieTitle(selectedMovie)}</h3>

                <p>
                  {selectedMovie.description ||
                    selectedMovie.overview ||
                    'No description available'}
                </p>

                <p>
                  <strong>Genre:</strong> {getMovieType(selectedMovie)}
                </p>

                <p>
                  <strong>Rating:</strong>{" "}
                  {selectedMovie.rating || "N/A"}
                </p>

                <p>
                  <strong>Release:</strong>{" "}
                  {selectedMovie.release_date || "N/A"}
                </p>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginTop: "20px"
                  }}
                >
                  {selectedMovie.trailer_url && (
                    <a
                      href={selectedMovie.trailer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <button>🎬 Trailer</button>
                    </a>
                  )}

                  {selectedMovie.watch_url && (
                    <a
                      href={selectedMovie.watch_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <button>▶ Watch</button>
                    </a>
                  )}

                  {selectedMovie.imdb_id && (
                    <a
                      href={`https://www.imdb.com/title/${selectedMovie.imdb_id}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <button>⭐ IMDb</button>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          <h2 className="section-title">Profiles</h2>

          <div
            style={{
              display: "flex",
              gap: "15px",
              padding: "0 40px",
              marginBottom: "20px"
            }}
          >
            {profiles.map((profile) => (
              <div
                key={profile.id}
                style={{
                  textAlign: "center",
                  cursor: "pointer"
                }}
                onClick={() => {
                  setSelectedProfile(profile.id);
                  setCameraMode("register");
                  setShowCamera(true);
                }}
              >
                <div
                  style={{
                    width: "80px",
                    height: "80px",
                    borderRadius: "50%",
                    background:
                      activeProfile &&
                      activeProfile.id === profile.id
                        ? "#e50914"
                        : "#333",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "24px"
                  }}
                >
                  {profile.name[0]}
                </div>

                <p style={{ marginTop: "8px" }}>
                  {profile.name}
                </p>
              </div>
            ))}

            <div
              style={{
                textAlign: "center",
                cursor: "pointer"
              }}
              onClick={createProfile}
            >
              <div
                style={{
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  background: "#333",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "30px"
                }}
              >
                +
              </div>

              <p>Add Profile</p>
            </div>
          </div>
          {recommendations.length > 0 && (
            <div>
              <h2 className="section-title">Recommended For You</h2>

              <div className="content-grid">
                {recommendations.map((movie) => (
                  <MovieCard
                    key={`${movie.id}-recommendation`}
                    movie={movie}
                  />
                ))}
              </div>
            </div>
          )}

          <h2 className="section-title">
            {search ? `Search results for "${search}"` : "Popular Movies"}
          </h2>

          <div className="content-grid">
            {displayedMovies.length > 0 ? (
              displayedMovies.map((movie) => (
                <MovieCard
                  key={`${movie.id}-${movie.media_type || movie.content_type || "item"}`}
                  movie={movie}
                />
              ))
            ) : (
              <p style={{ color: "#aaa", padding: "20px" }}>
                {search
                  ? `No movies found for "${search}"`
                  : "No movies available"}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;