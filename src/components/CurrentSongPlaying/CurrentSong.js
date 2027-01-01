import React, { useState, useEffect } from "react";
import "./CurrentSong.css";

const client_id = process.env.REACT_APP_CLIENT_ID;
const client_secret = process.env.REACT_APP_CLIENT_SECRET;
const refresh_token = process.env.REACT_APP_REFRESH_TOKEN;

const basic = btoa(`${client_id}:${client_secret}`);
const NOW_PLAYING_ENDPOINT = `https://api.spotify.com/v1/me/player/currently-playing`;
const RECENT_PLAYED_ENDPOINT = `https://api.spotify.com/v1/me/player/recently-played`;
const TRACK_ENDPOINT = `https://api.spotify.com/v1/tracks/`;
const TOKEN_ENDPOINT = `https://accounts.spotify.com/api/token`;

var play_button = require("../../assets/play_button.png");

const getAccessToken = async () => {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    mode: "cors",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token,
    }).toString(),
  });

  return response.json();
};

export const getNowPlaying = async () => {
  const { access_token } = await getAccessToken();

  return fetch(NOW_PLAYING_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  });
};
export const getRecentlyPlayed = async () => {
  const { access_token } = await getAccessToken();

  return fetch(RECENT_PLAYED_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  });
};

export const getArtistGenre = async (id) => {
  const { access_token } = await getAccessToken();
  var fetch_endpoint = TRACK_ENDPOINT + id;
  return fetch(fetch_endpoint, {
    headers: {
      Authorization: `Bearer ${access_token}`,
    },
  });
};

function CurrentSong(props) {
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const [image, setImage] = useState("");
  const [link, setLink] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);
  const togglePanel = () => {
    const expanded = !isExpanded;
    setIsExpanded(expanded);
    if (props.onExpandedChange) {
      props.onExpandedChange(expanded);
    }
  };
  // Similar to componen tDidMount and componentDidUpdate:
  useEffect(() => {
    // Update the document title using the browser API

    const fetchRecent = async () => {
      const response = await getRecentlyPlayed();
      // convert data to json

      return response;
    };

    fetchRecent()
      .then((res) => {
        return res.json();
      })
      .then((data) => {
        setSong(data.items[0].track.name);
        setArtist(data.items[0].track.artists[0].name);
        setLink(data.items[0].track.external_urls.spotify);
        setImage(data.items[0].track.album.images[0].url);
      })
      .catch((err) => {
        console.log(err);
      });
  }, []);

  return (
    <div className="song-box">
      <div className="song-terminal-bar">
        <span>NOW_PLAYING.DAT</span>
        <div className="song-terminal-controls">
          <span aria-hidden="true">[ SPOTIFY ]</span>
          <button
            type="button"
            className="song-panel-toggle"
            aria-expanded={isExpanded}
            aria-controls="song-panel-content"
            aria-label={`${isExpanded ? "Collapse" : "Expand"} current song panel`}
            onClick={togglePanel}
          >
            {isExpanded ? "[ − ]" : "[ + ]"}
          </button>
        </div>
      </div>
      {song ? (
        <div
          id="song-panel-content"
          className="song-content"
          hidden={!isExpanded}
        >
          <div className="song-intro-text">CURRENT TRACK</div>
          <div className="song-track">
            <img
              className="song-image"
              src={image}
              alt={`${song} by ${artist}`}
            />
            <div className="song-text">
              <b>{song}</b>
              <span className="song-name-text">{artist}</span>
            </div>
            <a
              className="song-open-link"
              target="_blank"
              rel="noreferrer"
              href={link}
              aria-label={`Open ${song} by ${artist} on Spotify`}
            >
              <img
                className="song-play-button"
                src={play_button}
                alt=""
              />
            </a>
          </div>
        </div>
      ) : (
        <div
          id="song-panel-content"
          className="song-content"
          hidden={!isExpanded}
        >
          <div className="song-intro-text">CURRENT TRACK</div>
          <p className="song-empty">No recently played track available.</p>
        </div>
      )}
    </div>
  );
}
export default CurrentSong;
