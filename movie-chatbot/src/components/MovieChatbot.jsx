// src/components/MovieChatbot.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './MovieChatbot.css';

export default function MovieChatbot() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('cinebot_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [speakingImdbId, setSpeakingImdbId] = useState(null);
  const [copiedImdbId, setCopiedImdbId] = useState(null);

  // Sync favorites with localStorage
  useEffect(() => {
    localStorage.setItem('cinebot_favorites', JSON.stringify(favorites));
  }, [favorites]);

  // Sync messages with localStorage
  useEffect(() => {
    localStorage.setItem('cinebot_messages', JSON.stringify(messages));
  }, [messages]);

  const quickChips = [
    { label: "🍿 Latest Punjabi", query: "latest punjabi movies" },
    { label: "🎬 Latest Blockbusters", query: "latest movies" },
    { label: "📅 Upcoming Movies", query: "upcoming movies" },
    { label: "🦁 Action Hits", query: "Gladiator 2" },
    { label: "👻 Horror Classics", query: "The Conjuring" },
    { label: "❤️ Romantic Hits", query: "Dilwale Dulhania Le Jayenge" }
  ];

  const clearChat = () => {
    setMessages([]);
  };

  const getYouTubeTrailerUrl = (title) => {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(title + " official trailer")}`;
  };

  const toggleFavorite = (movieData) => {
    const exists = favorites.some(fav => fav.imdbID === movieData.imdbID);
    if (exists) {
      setFavorites(prev => prev.filter(fav => fav.imdbID !== movieData.imdbID));
    } else {
      setFavorites(prev => [...prev, movieData]);
    }
  };

  const speakMovie = (movieData) => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (speakingImdbId === movieData.imdbID) {
        setSpeakingImdbId(null);
        return;
      }
    }

    const text = `${movieData.title} is a ${movieData.year || movieData.released || ''} movie. Plot: ${movieData.plot}. Directed by ${movieData.director}.`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setSpeakingImdbId(null);
    utterance.onerror = () => setSpeakingImdbId(null);

    setSpeakingImdbId(movieData.imdbID);
    window.speechSynthesis.speak(utterance);
  };

  const copyMovieDetails = (movieData) => {
    const text = `🎬 *${movieData.title} (${movieData.year || movieData.released})*\n\n📝 *Plot:* ${movieData.plot}\n\n👤 *Director:* ${movieData.director}\n👥 *Cast:* ${movieData.cast}\n⭐ *IMDb:* ${movieData.imdbRating || 'N/A'}/10\n🔗 *More info:* ${movieData.imdb}`;
    
    navigator.clipboard.writeText(text).then(() => {
      setCopiedImdbId(movieData.imdbID);
      setTimeout(() => setCopiedImdbId(null), 2000);
    });
  };

  const renderRatingBadge = (rating) => {
    let icon = "⭐";
    let color = "#ffd700";
    if (rating.Source === "Rotten Tomatoes") {
      icon = "🍅";
      color = "#ff5252";
    } else if (rating.Source === "Metacritic") {
      icon = "🎮";
      color = "#81c784";
    }
    return (
      <span key={rating.Source} className="rating-badge" style={{ color }}>
        {icon} {rating.Value}
      </span>
    );
  };

  const renderInfoPills = (movie) => {
    return (
      <div className="info-pills-container">
        {movie.genre && movie.genre !== "N/A" && <span className="info-pill">🎭 {movie.genre}</span>}
        {movie.runtime && movie.runtime !== "N/A" && <span className="info-pill">⏱️ {movie.runtime}</span>}
        {movie.released && movie.released !== "N/A" && <span className="info-pill">📅 {movie.released}</span>}
        {movie.boxOffice && movie.boxOffice !== "N/A" && <span className="info-pill">💰 {movie.boxOffice}</span>}
      </div>
    );
  };

  async function searchMovie(movie) {
    try {
      const apiKey = 'dcf99e2a'; // Get from http://www.omdbapi.com/apikey.aspx
      let searchQuery = movie;

      // 0. Intercept "latest movies" and "upcoming movies" requests
      const isPunjabiRequest = /punjabi/i.test(movie) && /(latest|new|recent|list|show)/i.test(movie);
      const isLatestGenericRequest = /(latest|new|recent|list|show)\s+movies?/i.test(movie);
      const isUpcomingRequest = /(upcoming|unreleased|future|coming\s+soon)/i.test(movie);

      if (isPunjabiRequest || isLatestGenericRequest || isUpcomingRequest) {
        let titles = [];
        let listTitle = "";

        if (isPunjabiRequest) {
          titles = ["Jatt & Juliet 3", "Jatt Nuu Chudail Takri", "Carry on Jatta 3", "Warning 2", "Shayar"];
          listTitle = "Here are some of the latest Punjabi movies:";
        } else if (isUpcomingRequest) {
          titles = ["Avengers: Doomsday", "Michael", "The Batman Part II", "Minecraft Movie", "Apex"];
          listTitle = "Here are some of the most anticipated upcoming movies (2026/2027):";
        } else {
          titles = ["Deadpool & Wolverine", "Inside Out 2", "Dune: Part Two", "Oppenheimer", "Barbie"];
          listTitle = "Here are some of the latest blockbuster movies:";
        }

        const requests = titles.map(t =>
          axios.get('https://www.omdbapi.com/', {
            params: { t, apikey: apiKey }
          })
        );
        const results = await Promise.all(requests);
        const moviesList = results
          .filter(r => r.data && r.data.Response !== "False")
          .map(r => ({
            title: r.data.Title,
            year: r.data.Year,
            plot: r.data.Plot,
            director: r.data.Director,
            cast: r.data.Actors,
            poster: r.data.Poster,
            imdb: `https://www.imdb.com/title/${r.data.imdbID}`,
            imdbID: r.data.imdbID,
            genre: r.data.Genre,
            runtime: r.data.Runtime,
            imdbRating: r.data.imdbRating
          }));

        if (moviesList.length > 0) {
          setMessages(prev => [...prev, {
            user: movie,
            bot: {
              isLatestList: true,
              listTitle: listTitle,
              movies: moviesList
            }
          }]);
          return;
        }
      }

      // 1. Detect Hindi/Devanagari characters and translate them to English
      const hasDevanagari = /[\u0900-\u097F]/.test(movie);
      if (hasDevanagari) {
        try {
          const transRes = await axios.get('https://api.mymemory.translated.net/get', {
            params: {
              q: movie,
              langpair: 'hi|en'
            }
          });
          if (transRes.data && transRes.data.responseData && transRes.data.responseData.translatedText) {
            searchQuery = transRes.data.responseData.translatedText;
          }
        } catch (transErr) {
          console.error("Translation failed, proceeding with original query:", transErr);
        }
      }

      // 2. Try exact movie query by Title (t=)
      let res = await axios.get('https://www.omdbapi.com/', {
        params: {
          t: searchQuery,
          apikey: apiKey
        }
      });

      // 3. Try Wikipedia OpenSearch Suggestion Correction if exact query fails
      let wikiSuggestions = [];
      if (!res.data || res.data.Response === "False") {
        try {
          const wikiRes = await axios.get('https://en.wikipedia.org/w/api.php', {
            params: {
              action: 'opensearch',
              search: searchQuery,
              limit: 3,
              format: 'json',
              origin: '*'
            }
          });
          if (wikiRes.data && wikiRes.data[1] && wikiRes.data[1].length > 0) {
            wikiSuggestions = wikiRes.data[1];
            for (let suggestion of wikiSuggestions) {
              // Try exact query with suggestion
              let suggestRes = await axios.get('https://www.omdbapi.com/', {
                params: {
                  t: suggestion,
                  apikey: apiKey
                }
              });

              // If exact fails, try cleaning the suggestion (e.g. "Devdas (2002 film)" -> "Devdas")
              if (!suggestRes.data || suggestRes.data.Response === "False") {
                const cleanedSuggestion = suggestion.replace(/\s*\(.*\)/g, '').trim();
                if (cleanedSuggestion !== suggestion) {
                  suggestRes = await axios.get('https://www.omdbapi.com/', {
                    params: {
                      t: cleanedSuggestion,
                      apikey: apiKey
                    }
                  });
                }
              }

              // If either succeeded, use it and break
              if (suggestRes.data && suggestRes.data.Response !== "False") {
                res = suggestRes;
                break;
              }
            }
          }
        } catch (wikiErr) {
          console.error("Wikipedia search correction failed:", wikiErr);
        }
      }

      // 4. Fallback to Search endpoint (s=) using searchQuery if still fails
      if (!res.data || res.data.Response === "False") {
        const searchRes = await axios.get('https://www.omdbapi.com/', {
          params: {
            s: searchQuery,
            apikey: apiKey
          }
        });

        if (searchRes.data && searchRes.data.Response !== "False" && searchRes.data.Search && searchRes.data.Search.length > 0) {
          const firstMatch = searchRes.data.Search[0];
          res = await axios.get('https://www.omdbapi.com/', {
            params: {
              i: firstMatch.imdbID,
              apikey: apiKey
            }
          });
        }
      }

      // 5. If still fails, try Fallback to Search endpoint (s=) using the first Wikipedia suggestion
      if ((!res.data || res.data.Response === "False") && wikiSuggestions.length > 0) {
        const firstSuggestionCleaned = wikiSuggestions[0].replace(/\s*\(.*\)/g, '').trim();
        const searchRes = await axios.get('https://www.omdbapi.com/', {
          params: {
            s: firstSuggestionCleaned,
            apikey: apiKey
          }
        });

        if (searchRes.data && searchRes.data.Response !== "False" && searchRes.data.Search && searchRes.data.Search.length > 0) {
          const firstMatch = searchRes.data.Search[0];
          res = await axios.get('https://www.omdbapi.com/', {
            params: {
              i: firstMatch.imdbID,
              apikey: apiKey
            }
          });
        }
      }

      // 6. Fetch similar recommendations based on first genre keyword
      let recommendations = [];
      if (res.data && res.data.Response !== "False" && !isPunjabiRequest && !isLatestGenericRequest && !isUpcomingRequest) {
        try {
          const firstGenre = res.data.Genre ? res.data.Genre.split(',')[0].trim() : '';
          if (firstGenre && firstGenre !== "N/A") {
            const recsRes = await axios.get('https://www.omdbapi.com/', {
              params: {
                s: firstGenre,
                apikey: apiKey
              }
            });
            if (recsRes.data && recsRes.data.Response !== "False" && recsRes.data.Search) {
              // Filter out current movie and take up to 5 recommendations
              recommendations = recsRes.data.Search
                .filter(item => item.imdbID !== res.data.imdbID && item.Poster && item.Poster !== "N/A")
                .slice(0, 5)
                .map(item => ({
                  title: item.Title,
                  year: item.Year,
                  imdbID: item.imdbID,
                  poster: item.Poster
                }));
            }
          }
        } catch (recErr) {
          console.error("Failed to fetch recommendations:", recErr);
        }
      }

      // 7. Update state with the final result
      if (res.data && res.data.Response !== "False") {
        const newMovieMessage = {
          user: movie, // Keep the original input name in the chat
          bot: {
            title: res.data.Title,
            plot: res.data.Plot,
            director: res.data.Director,
            cast: res.data.Actors,
            poster: res.data.Poster,
            imdb: `https://www.imdb.com/title/${res.data.imdbID}`,
            imdbID: res.data.imdbID,
            genre: res.data.Genre,
            runtime: res.data.Runtime,
            released: res.data.Released,
            boxOffice: res.data.BoxOffice,
            awards: res.data.Awards,
            ratings: res.data.Ratings || [],
            imdbRating: res.data.imdbRating,
            recommendations: recommendations
          }
        };
        setMessages(prev => [...prev, newMovieMessage]);
      } else {
        const errorMsg = res.data && res.data.Error ? res.data.Error : "Movie not found.";
        setMessages(prev => [...prev, { user: movie, bot: { error: errorMsg } }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { user: movie, bot: { error: "Failed to connect to movie database." } }]);
    }
  }

  const handleSend = () => {
    if (query.trim()) searchMovie(query.trim());
    setQuery('');
  };

  return (
    <div className="chatbot-container">
      <div className="stars" aria-hidden="true"></div>
      
      <div className="heading-container">
        <div className="movie-elements" aria-hidden="true">
          <span className="movie-icon">🎬</span>
          <span className="movie-icon">🎥</span>
          <span className="movie-icon">🍿</span>
          <span className="movie-icon">🎪</span>
          <span className="movie-icon">🎭</span>
          <span className="movie-icon">📽️</span>
          <span className="movie-icon">🎦</span>
        </div>
        <h1 className="heading">CineBot 🍿</h1>
        <p className="subheading">Your ultimate companion for movies and details</p>
      </div>

      <div className="chatbot">
        {/* Tab Selection */}
        <div className="tab-container" style={{ display: 'flex', gap: '15px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '12px', marginBottom: '15px' }}>
          <button 
            className={`tab-btn ${!showFavorites ? 'active-tab' : ''}`}
            onClick={() => setShowFavorites(false)}
            style={{
              background: !showFavorites ? 'rgba(0, 229, 255, 0.12)' : 'transparent',
              border: 'none',
              color: !showFavorites ? '#00e5ff' : 'rgba(255,255,255,0.5)',
              padding: '8px 16px',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.2s',
              fontSize: '0.9em'
            }}
          >
            💬 Chat Assistant
          </button>
          <button 
            className={`tab-btn ${showFavorites ? 'active-tab' : ''}`}
            onClick={() => setShowFavorites(true)}
            style={{
              background: showFavorites ? 'rgba(255, 64, 129, 0.12)' : 'transparent',
              border: 'none',
              color: showFavorites ? '#ff4081' : 'rgba(255,255,255,0.5)',
              padding: '8px 16px',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.9em'
            }}
          >
            ⭐ Watchlist ({favorites.length})
          </button>
        </div>

        <div className="messages-wrapper">
          {showFavorites ? (
            <div className="favorites-list" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#ff4081', fontSize: '1.25em' }}>My Saved Watchlist 🍿</h3>
              {favorites.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.5)' }}>
                  <div style={{ fontSize: '3em', marginBottom: '10px' }}>🌟</div>
                  <p>Your watchlist is empty. Tap the star icon on any movie to save it here!</p>
                </div>
              ) : (
                favorites.map((fav, i) => (
                  <div key={i} className="list-movie-card">
                    {fav.poster && fav.poster !== "N/A" ? (
                      <img src={fav.poster} alt={fav.title} className="card-poster" />
                    ) : (
                      <div className="no-poster-card">🎬</div>
                    )}
                    <div className="card-info">
                      <div>
                        <h4 className="card-title">{fav.title} <span className="card-year">({fav.year || fav.released})</span></h4>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', margin: '4px 0' }}>
                          {fav.genre && fav.genre !== "N/A" && <span style={{ fontSize: '0.72em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px', color: '#80deea' }}>{fav.genre}</span>}
                          {fav.runtime && fav.runtime !== "N/A" && <span style={{ fontSize: '0.72em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px' }}>⏱️ {fav.runtime}</span>}
                          {fav.imdbRating && fav.imdbRating !== "N/A" && <span style={{ fontSize: '0.72em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px', color: '#ffd700' }}>⭐ {fav.imdbRating}</span>}
                        </div>
                        <p className="card-plot">{fav.plot}</p>
                        <div className="card-meta" style={{ marginTop: '8px' }}>
                          <span>
                            <b>Dir:</b>{" "}
                            {fav.director && fav.director !== "N/A" ? (
                              fav.director.split(',').map((dir, dIdx) => (
                                <span 
                                  key={dIdx} 
                                  onClick={() => {
                                    const cleanDir = dir.trim();
                                    setQuery(cleanDir);
                                    searchMovie(cleanDir);
                                    setShowFavorites(false);
                                  }}
                                  style={{ color: '#00e5ff', cursor: 'pointer', textDecoration: 'underline', marginRight: '5px' }}
                                >
                                  {dir.trim()}
                                </span>
                              ))
                            ) : "N/A"}
                          </span>
                          <span>
                            <b>Cast:</b>{" "}
                            {fav.cast && fav.cast !== "N/A" ? (
                              fav.cast.split(',').map((act, aIdx) => (
                                <span 
                                  key={aIdx} 
                                  onClick={() => {
                                    const cleanAct = act.trim();
                                    setQuery(cleanAct);
                                    searchMovie(cleanAct);
                                    setShowFavorites(false);
                                  }}
                                  style={{ color: '#80deea', cursor: 'pointer', textDecoration: 'underline', marginRight: '5px' }}
                                >
                                  {act.trim()}
                                </span>
                              ))
                            ) : "N/A"}
                          </span>
                        </div>
                      </div>
                      
                      {/* Watch & Action Links inside Watchlist Card */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                        {fav.imdbRating && fav.imdbRating !== "N/A" && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.8em', color: 'rgba(255,255,255,0.5)' }}>Watch Link:</span>
                            <a href={`https://vidsrc.to/embed/movie/${fav.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline">
                              Server 1 🎬
                            </a>
                            <a href={`https://vidsrc.me/embed/movie?imdb=${fav.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline" style={{ color: '#00e5ff' }}>
                              Server 2 🎥
                            </a>
                            <a href={`https://www.google.com/search?q=${encodeURIComponent(fav.title + " watch free online")}&tbm=vid`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline" style={{ color: '#ffd700' }}>
                              Google Video 🔍
                            </a>
                            <a href={`https://www.justwatch.com/in/search?q=${encodeURIComponent(fav.title)}`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline" style={{ color: '#ffb6c1' }}>
                              JustWatch 🎬
                            </a>
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
                          <a href={fav.imdb} target="_blank" rel="noopener noreferrer" className="imdb-btn">
                            IMDb Page ↗
                          </a>
                          <a href={getYouTubeTrailerUrl(fav.title)} target="_blank" rel="noopener noreferrer" className="trailer-btn">
                            Trailer 🍿
                          </a>
                          <button 
                            onClick={() => speakMovie(fav)} 
                            className="trailer-btn" 
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                          >
                            {speakingImdbId === fav.imdbID ? "🔇 Stop Voice" : "🔊 Listen"}
                          </button>
                          <button 
                            onClick={() => copyMovieDetails(fav)} 
                            className="imdb-btn" 
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                          >
                            {copiedImdbId === fav.imdbID ? "✅ Copied" : "📋 Copy"}
                          </button>
                          <button 
                            onClick={() => toggleFavorite(fav)} 
                            className="imdb-btn" 
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#ff8a80' }}
                          >
                            ❌ Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : messages.length === 0 ? (
            <div className="welcome-message">
              <div className="welcome-icon">👋🍿</div>
              <h3>Hello! I am CineBot.</h3>
              <p>Ask me about any movie (in Hindi, English, or Punjabi) or tap one of the quick suggestions below to start exploring!</p>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div className="chat-turn" key={idx}>
                {/* User Message */}
                <div className="message-row user-row">
                  <div className="message-bubble user-bubble">
                    <span className="sender-tag">You</span>
                    <p className="message-text">{m.user}</p>
                  </div>
                </div>

                {/* Bot Message */}
                <div className="message-row bot-row">
                  <div className="message-bubble bot-bubble">
                    <span className="sender-tag">CineBot</span>
                    {m.bot.error ? (
                      <div className="error-message">⚠️ {m.bot.error}</div>
                    ) : m.bot.isLatestList ? (
                      <div className="latest-list-container">
                        <h3 className="list-heading">{m.bot.listTitle}</h3>
                        <div className="movies-grid">
                          {m.bot.movies.map((item, i) => (
                            <div key={i} className="list-movie-card">
                              {item.poster && item.poster !== "N/A" ? (
                                <img src={item.poster} alt={item.title} className="card-poster" />
                              ) : (
                                <div className="no-poster-card">🎬</div>
                              )}
                              <div className="card-info">
                                <div>
                                  <h4 className="card-title">{item.title} <span className="card-year">({item.year})</span></h4>
                                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', margin: '4px 0' }}>
                                    {item.genre && item.genre !== "N/A" && <span style={{ fontSize: '0.75em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px', color: '#80deea' }}>{item.genre}</span>}
                                    {item.runtime && item.runtime !== "N/A" && <span style={{ fontSize: '0.75em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px' }}>⏱️ {item.runtime}</span>}
                                    {item.imdbRating && item.imdbRating !== "N/A" && <span style={{ fontSize: '0.75em', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '10px', color: '#ffd700' }}>⭐ {item.imdbRating}</span>}
                                  </div>
                                  <p className="card-plot">{item.plot}</p>
                                  <div className="card-meta">
                                    <span>
                                      <b>Dir:</b>{" "}
                                      {item.director && item.director !== "N/A" ? (
                                        item.director.split(',').map((dir, dIdx) => (
                                          <span 
                                            key={dIdx} 
                                            onClick={() => {
                                              const cleanDir = dir.trim();
                                              setQuery(cleanDir);
                                              searchMovie(cleanDir);
                                            }}
                                            style={{ color: '#00e5ff', cursor: 'pointer', textDecoration: 'underline', marginRight: '5px' }}
                                          >
                                            {dir.trim()}
                                          </span>
                                        ))
                                      ) : "N/A"}
                                    </span>
                                    <span>
                                      <b>Cast:</b>{" "}
                                      {item.cast && item.cast !== "N/A" ? (
                                        item.cast.split(',').map((act, aIdx) => (
                                          <span 
                                            key={aIdx} 
                                            onClick={() => {
                                              const cleanAct = act.trim();
                                              setQuery(cleanAct);
                                              searchMovie(cleanAct);
                                            }}
                                            style={{ color: '#80deea', cursor: 'pointer', textDecoration: 'underline', marginRight: '5px' }}
                                          >
                                            {act.trim()}
                                          </span>
                                        ))
                                      ) : "N/A"}
                                    </span>
                                  </div>
                                </div>
                                
                                {/* Stream & Action Links inside Lists */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                                  {item.imdbRating && item.imdbRating !== "N/A" && (
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                      <span style={{ fontSize: '0.78em', color: 'rgba(255,255,255,0.5)' }}>Watch:</span>
                                      <a href={`https://vidsrc.to/embed/movie/${item.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline">
                                        Server 1 🎬
                                      </a>
                                      <a href={`https://vidsrc.me/embed/movie?imdb=${item.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline" style={{ color: '#00e5ff' }}>
                                        Server 2 🎥
                                      </a>
                                      <a href={`https://www.google.com/search?q=${encodeURIComponent(item.title + " watch free online")}&tbm=vid`} target="_blank" rel="noopener noreferrer" className="watch-btn-inline" style={{ color: '#ffd700' }}>
                                        Google Video 🔍
                                      </a>
                                    </div>
                                  )}
                                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
                                    <a href={item.imdb} target="_blank" rel="noopener noreferrer" className="imdb-btn">
                                      IMDb Page ↗
                                    </a>
                                    <a href={getYouTubeTrailerUrl(item.title)} target="_blank" rel="noopener noreferrer" className="trailer-btn">
                                      Trailer 🍿
                                    </a>
                                    <button 
                                      onClick={() => toggleFavorite(item)} 
                                      className="imdb-btn" 
                                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: favorites.some(f => f.imdbID === item.imdbID) ? '#ff4081' : '#fff' }}
                                    >
                                      {favorites.some(f => f.imdbID === item.imdbID) ? "⭐ Saved" : "➕ Watchlist"}
                                    </button>
                                    <button 
                                      onClick={() => speakMovie(item)} 
                                      className="trailer-btn" 
                                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                                    >
                                      {speakingImdbId === item.imdbID ? "🔇 Stop" : "🔊 Listen"}
                                    </button>
                                    <button 
                                      onClick={() => copyMovieDetails(item)} 
                                      className="imdb-btn" 
                                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                                    >
                                      {copiedImdbId === item.imdbID ? "✅" : "📋"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="single-movie-container">
                        <div className="single-movie-header">
                          {m.bot.poster && m.bot.poster !== "N/A" ? (
                            <img src={m.bot.poster} alt={m.bot.title} className="movie-detail-poster" />
                          ) : (
                            <div className="no-poster">🎬</div>
                          )}
                          <div className="movie-header-details">
                            <h2 className="movie-title">{m.bot.title}</h2>
                            {renderInfoPills(m.bot)}
                            {m.bot.ratings && m.bot.ratings.length > 0 && (
                              <div className="ratings-container">
                                {m.bot.ratings.map(rating => renderRatingBadge(rating))}
                              </div>
                            )}
                            {m.bot.awards && m.bot.awards !== "N/A" && (
                              <div className="awards-badge">
                                🏆 {m.bot.awards}
                              </div>
                            )}
                            <p className="movie-meta" style={{ marginTop: '8px' }}>
                              <b>Director:</b>{" "}
                              {m.bot.director && m.bot.director !== "N/A" ? (
                                m.bot.director.split(',').map((dir, dIdx) => (
                                  <span 
                                    key={dIdx} 
                                    onClick={() => {
                                      const cleanDir = dir.trim();
                                      setQuery(cleanDir);
                                      searchMovie(cleanDir);
                                    }}
                                    style={{ color: '#00e5ff', cursor: 'pointer', textDecoration: 'underline', marginRight: '8px' }}
                                  >
                                    {dir.trim()}
                                    {dIdx < m.bot.director.split(',').length - 1 ? ',' : ''}
                                  </span>
                                ))
                              ) : "N/A"}
                            </p>
                            <p className="movie-meta">
                              <b>Cast:</b>{" "}
                              {m.bot.cast && m.bot.cast !== "N/A" ? (
                                m.bot.cast.split(',').map((actor, aIdx) => (
                                  <span 
                                    key={aIdx} 
                                    onClick={() => {
                                      const cleanActor = actor.trim();
                                      setQuery(cleanActor);
                                      searchMovie(cleanActor);
                                    }}
                                    style={{ color: '#00e5ff', cursor: 'pointer', textDecoration: 'underline', marginRight: '8px' }}
                                  >
                                    {actor.trim()}
                                    {aIdx < m.bot.cast.split(',').length - 1 ? ',' : ''}
                                  </span>
                                ))
                              ) : "N/A"}
                            </p>
                          </div>
                        </div>
                        <p className="movie-plot"><b>Plot:</b> {m.bot.plot}</p>
                        
                        {/* Stream Links Row inside Single Movie details */}
                        {m.bot.imdbRating && m.bot.imdbRating !== "N/A" && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', marginTop: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <span style={{ fontSize: '0.85em', color: 'rgba(255,255,255,0.6)', fontWeight: '600' }}>🍿 Watch Online Links (अगर Server ब्लॉक हो, तो Google / JustWatch चुनें):</span>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <a href={`https://vidsrc.to/embed/movie/${m.bot.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-large" style={{ fontSize: '0.8em', padding: '6px 12px' }}>
                                Server 1 🎬
                              </a>
                              <a href={`https://vidsrc.me/embed/movie?imdb=${m.bot.imdbID}`} target="_blank" rel="noopener noreferrer" className="watch-btn-large" style={{ fontSize: '0.8em', padding: '6px 12px', color: '#00e5ff', background: 'rgba(0, 229, 255, 0.06)', borderColor: 'rgba(0, 229, 255, 0.15)' }}>
                                Server 2 🎥
                              </a>
                              <a href={`https://www.google.com/search?q=${encodeURIComponent(m.bot.title + " watch free online")}&tbm=vid`} target="_blank" rel="noopener noreferrer" className="watch-btn-large" style={{ fontSize: '0.8em', padding: '6px 12px', color: '#ffd700', background: 'rgba(255, 215, 0, 0.06)', borderColor: 'rgba(255, 215, 0, 0.15)' }}>
                                Google Video 🔍
                              </a>
                              <a href={`https://www.justwatch.com/in/search?q=${encodeURIComponent(m.bot.title)}`} target="_blank" rel="noopener noreferrer" className="watch-btn-large" style={{ fontSize: '0.8em', padding: '6px 12px', color: '#ffb6c1', background: 'rgba(255, 182, 193, 0.06)', borderColor: 'rgba(255, 182, 193, 0.15)' }}>
                                JustWatch 🎬
                              </a>
                            </div>
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                          <a href={m.bot.imdb} target="_blank" rel="noopener noreferrer" className="imdb-btn-large">
                            IMDb Page ↗
                          </a>
                          <a href={getYouTubeTrailerUrl(m.bot.title)} target="_blank" rel="noopener noreferrer" className="trailer-btn-large">
                            Trailer 🍿
                          </a>
                          <button 
                            onClick={() => toggleFavorite(m.bot)} 
                            className="trailer-btn-large" 
                            style={{ 
                              background: favorites.some(f => f.imdbID === m.bot.imdbID) ? 'rgba(255, 64, 129, 0.12)' : 'rgba(255,255,255,0.06)',
                              borderColor: favorites.some(f => f.imdbID === m.bot.imdbID) ? 'rgba(255, 64, 129, 0.35)' : 'rgba(255,255,255,0.15)',
                              color: favorites.some(f => f.imdbID === m.bot.imdbID) ? '#ff4081' : '#fff'
                            }}
                          >
                            {favorites.some(f => f.imdbID === m.bot.imdbID) ? "⭐ Saved" : "➕ Add Watchlist"}
                          </button>
                          <button 
                            onClick={() => speakMovie(m.bot)} 
                            className="trailer-btn-large"
                          >
                            {speakingImdbId === m.bot.imdbID ? "🔇 Stop Voice" : "🔊 Listen"}
                          </button>
                          <button 
                            onClick={() => copyMovieDetails(m.bot)} 
                            className="imdb-btn-large"
                          >
                            {copiedImdbId === m.bot.imdbID ? "✅ Copied!" : "📋 Copy Info"}
                          </button>
                        </div>

                        {/* Similar Recommendations Section */}
                        {m.bot.recommendations && m.bot.recommendations.length > 0 && (
                          <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '15px' }}>
                            <h4 style={{ margin: '0 0 10px 0', color: '#80deea', fontSize: '0.95em', fontWeight: '600' }}>🍿 More Like This (Similar Movies):</h4>
                            <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
                              {m.bot.recommendations.map((rec, rIdx) => (
                                <div 
                                  key={rIdx} 
                                  onClick={() => {
                                    setQuery(rec.title);
                                    searchMovie(rec.title);
                                  }}
                                  style={{ 
                                    minWidth: '80px', 
                                    cursor: 'pointer', 
                                    textAlign: 'center'
                                  }}
                                  className="rec-card"
                                >
                                  {rec.poster && rec.poster !== "N/A" ? (
                                    <img src={rec.poster} alt={rec.title} style={{ width: '80px', height: '120px', borderRadius: '8px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.1)' }} />
                                  ) : (
                                    <div style={{ width: '80px', height: '120px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2em' }}>🎬</div>
                                  )}
                                  <div style={{ fontSize: '0.72em', color: 'rgba(255,255,255,0.7)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '80px' }}>
                                    {rec.title}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quick Suggestion Chips Row */}
        <div className="quick-chips-container">
          {quickChips.map((chip, i) => (
            <button
              key={i}
              className="quick-chip"
              onClick={() => {
                setQuery(chip.query);
                searchMovie(chip.query);
              }}
            >
              {chip.label}
            </button>
          ))}
          {messages.length > 0 && (
            <button className="quick-chip clear-chip" onClick={clearChat}>
              🗑️ Clear Chat
            </button>
          )}
        </div>

        <div className="input-area">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            placeholder="Search movie (e.g., Sholay, 3 Idiots, Jatt & Juliet)..."
          />
          <button onClick={handleSend} className="send-btn">
            Search 🔍
          </button>
        </div>
      </div>
    </div>
  );
}
