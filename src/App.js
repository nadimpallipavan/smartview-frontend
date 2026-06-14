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

  useEffect(() => {
    if (currentPage === 'home') {
      axios.get(`${API}/contents`)
        .then(res => setMovies(res.data))
        .catch(err => console.log(err));
      loadProfiles();
    }
  }, [currentPage]);

  const loadProfiles = async () => {
    try {
      const res = await axios.get(`${API}/profiles?user_id=1`);
      setProfiles(res.data);
    } catch (err) {
      console.log(err);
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

  const handleLogin = () => setCurrentPage('home');

  const handleSignup = async () => {
    try {
      await axios.post(`${API}/users`, {
        user: { name, email, password, password_confirmation: password }
      });
      setCurrentPage('home');
    } catch (err) {
      setError('Signup failed. Try again.');
    }
  };

  const captureAndRegister = async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    const base64Image = imageSrc.split(',')[1];
    try {
      await axios.post(`${API}/profiles/${selectedProfile}/register_face`, {
        image: base64Image
      });
      setMessage('Face registered successfully!');
      setShowCamera(false);
    } catch (err) {
      setMessage('Failed to register face.');
    }
  };

  const captureAndRecognize = async () => {
    const imageSrc = webcamRef.current.getScreenshot();
    const base64Image = imageSrc.split(',')[1];
    try {
      const res = await axios.post(`${API}/profiles/recognize_face`, {
        image: base64Image
      });
      if (res.data.matched) {
        const matched = profiles.find(p => p.id === parseInt(res.data.profile_id));
        setActiveProfile(matched);
        setMessage(`Welcome ${matched ? matched.name : ''}!`);
        loadRecommendations(res.data.profile_id);
      } else {
        setMessage('Face not recognized. Please register first.');
      }
      setShowCamera(false);
    } catch (err) {
      setMessage('Recognition failed.');
    }
  };

  const filteredMovies = movies.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase()) ||
    m.genre.toLowerCase().includes(search.toLowerCase())
  );

  const MovieCard = ({ movie }) => (
    <div className="content-card" onClick={() => setSelectedMovie(movie)} style={{cursor: 'pointer'}}>
      {movie.thumbnail ? (
        <img src={movie.thumbnail} alt={movie.title} style={{width: '100%', height: '150px', objectFit: 'cover', borderRadius: '4px'}} />
      ) : (
        <div className="thumbnail"></div>
      )}
      <p>{movie.title}</p>
      <span className="genre">{movie.genre}</span>
    </div>
  );

  return (
    <div className="app">
      {currentPage === 'login' && (
        <div className="auth-container">
          <h1 className="logo">SmartView</h1>
          <div className="auth-box">
            <h2>Sign In</h2>
            {error && <p style={{color: 'red'}}>{error}</p>}
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button onClick={handleLogin}>Sign In</button>
            <p onClick={() => setCurrentPage('signup')}>New to SmartView? Sign up now</p>
          </div>
        </div>
      )}

      {currentPage === 'signup' && (
        <div className="auth-container">
          <h1 className="logo">SmartView</h1>
          <div className="auth-box">
            <h2>Sign Up</h2>
            {error && <p style={{color: 'red'}}>{error}</p>}
            <input type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button onClick={handleSignup}>Sign Up</button>
            <p onClick={() => setCurrentPage('login')}>Already have an account? Sign in</p>
          </div>
        </div>
      )}

      {currentPage === 'home' && (
        <div className="home-container">
          <nav className="navbar">
            <h1 className="logo">SmartView</h1>
            <div style={{display: 'flex', flex: 1, padding: '0 20px'}}>
              <input
                type="text"
                placeholder="🔍 Search movies, genres..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{width: '100%', padding: '8px 16px', borderRadius: '20px', border: 'none', background: '#333', color: 'white', fontSize: '14px', outline: 'none'}}
              />
            </div>
            <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
              {activeProfile && (
                <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <div style={{width: '35px', height: '35px', borderRadius: '50%', background: '#e50914', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px'}}>
                    {activeProfile.name[0].toUpperCase()}
                  </div>
                  <span style={{color: 'white'}}>{activeProfile.name}</span>
                </div>
              )}
              <button onClick={() => { setCameraMode('recognize'); setShowCamera(true); }}>Face Login</button>
              <button onClick={() => setCurrentPage('login')}>Sign Out</button>
            </div>
          </nav>

          {message && <p style={{color: 'green', padding: '10px 40px'}}>{message}</p>}

          {showCamera && (
            <div className="camera-container">
              <Webcam ref={webcamRef} screenshotFormat="image/jpeg" width={400} />
              <div style={{display: 'flex', gap: '10px', marginTop: '10px'}}>
                <button onClick={cameraMode === 'register' ? captureAndRegister : captureAndRecognize}>
                  {cameraMode === 'register' ? 'Register Face' : 'Recognize Me'}
                </button>
                <button onClick={() => setShowCamera(false)}>Cancel</button>
              </div>
            </div>
          )}

          {selectedMovie && (
            <div style={{position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.95)', zIndex: 1000, display: 'flex', flexDirection: 'column'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', padding: '20px 40px', alignItems: 'center'}}>
                <h2 style={{color: 'white'}}>{selectedMovie.title}</h2>
                <button onClick={() => setSelectedMovie(null)} style={{background: '#e50914', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontSize: '16px'}}>✕ Close</button>
              </div>
              <iframe
                src={`https://www.playimdb.com/title/${selectedMovie.imdb_id}/`}
                style={{width: '100%', height: '100%', border: 'none'}}
                allowFullScreen
                title={selectedMovie.title}
              />
            </div>
          )}

          <h2 className="section-title">Profiles</h2>
          <div style={{display: 'flex', gap: '15px', padding: '0 40px', marginBottom: '20px'}}>
            {profiles.map(profile => (
              <div key={profile.id} style={{textAlign: 'center', cursor: 'pointer'}}
                onClick={() => { setSelectedProfile(profile.id); setCameraMode('register'); setShowCamera(true); }}>
                <div style={{width: '80px', height: '80px', borderRadius: '50%', background: activeProfile && activeProfile.id === profile.id ? '#e50914' : '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px'}}>
                  {profile.name[0]}
                </div>
                <p style={{marginTop: '8px', color: activeProfile && activeProfile.id === profile.id ? '#e50914' : 'white'}}>{profile.name}</p>
              </div>
            ))}
            <div style={{textAlign: 'center', cursor: 'pointer'}}
              onClick={async () => {
                const pname = prompt('Profile name?');
                if (pname) {
                  await axios.post(`${API}/profiles`, { profile: { name: pname, user_id: 1 }});
                  loadProfiles();
                }
              }}>
              <div style={{width: '80px', height: '80px', borderRadius: '50%', background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px'}}>+</div>
              <p style={{marginTop: '8px'}}>Add Profile</p>
            </div>
          </div>

          {recommendations.length > 0 && (
            <div>
              <h2 className="section-title">Recommended For You</h2>
              <div className="content-grid">
                {recommendations.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </div>
          )}

          <h2 className="section-title">
            {search ? `Search results for "${search}"` : 'Popular Movies'}
          </h2>
          <div className="content-grid">
            {filteredMovies.length > 0 ? filteredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            )) : (
              <p style={{color: '#aaa', padding: '20px'}}>No movies found for "{search}"</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;