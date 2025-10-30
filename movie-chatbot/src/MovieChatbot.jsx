// src/components/MovieChatbot.jsx
import React, { useState } from 'react';
import axios from 'axios';
import './MovieChatbot.css';

export default function MovieChatbot() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);

  async function searchMovie(movie) {
    const apiKey = 'dcf99e2a'; // Get from http://www.omdbapi.com/apikey.aspx
    const res = await axios.get(`https://www.omdbapi.com/?t=${movie}&apikey=${apiKey}`);

    if (res.data && res.data.Response !== "False") {
      setMessages([...messages, {
        user: movie,
        bot: {
          title: res.data.Title,
          plot: res.data.Plot,
          director: res.data.Director,
          cast: res.data.Actors,
          poster: res.data.Poster,
          imdb: `https://www.imdb.com/title/${res.data.imdbID}`,
        }
      }]);
    } else {
      setMessages([...messages, { user: movie, bot: { error: "Movie not found." } }]);
    }
  }

  const handleSend = () => {
    if (query.trim()) searchMovie(query.trim());
    setQuery('');
  };

  return (
    <div className="chatbot">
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
        <h1 className="heading">Movie Chatbot</h1>
      </div>

      <div className="messages">
        {messages.map((m, idx) => (
          <div className="message" key={idx}>
            <b>You:</b> {m.user}
            <br/>
            <b>Bot:</b> {m.bot.error ? m.bot.error : (
              <div>
                <b>{m.bot.title}</b> <br />
                {m.bot.plot} <br />
                Director: {m.bot.director} <br />
                Cast: {m.bot.cast} <br />
                {m.bot.poster && <img src={m.bot.poster} alt="poster" width={70} />} <br />
                <a href={m.bot.imdb} target="_blank" rel="noopener noreferrer">View on IMDb</a>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="input-area">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Enter movie name..."
        />
        <button onClick={handleSend}>Search</button>
      </div>
    </div>
  );
}
