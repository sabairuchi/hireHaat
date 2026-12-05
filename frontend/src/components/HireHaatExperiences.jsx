import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  X,
  Film,
} from "lucide-react";
import { hirehaatExperiences } from "../data/experiencesData";
import "./HireHaatExperiences.css";

export default function HireHaatExperiences({
  experiences = hirehaatExperiences,
  autoplayIntervalMs = 5000,
}) {
  const trackRef = useRef(null);
  const videoRef = useRef(null);

  const [isPaused, setIsPaused] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);

  const [activeExperience, setActiveExperience] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanScrollLeft(track.scrollLeft > 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [updateScrollButtons, experiences.length]);

  const scrollTrack = useCallback((direction) => {
    const track = trackRef.current;
    if (!track) return;

    const step = Math.max(track.clientWidth * 0.42, 240);
    if (direction === "next") {
      const atEnd =
        track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      if (atEnd) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        track.scrollBy({ left: step, behavior: "smooth" });
      }
    } else {
      track.scrollBy({ left: -step, behavior: "smooth" });
    }
  }, []);

  // Optional gentle autoplay for carousel, paused on hover or while modal is open
  useEffect(() => {
    if (isPaused || activeExperience) return;

    const timer = setInterval(() => {
      scrollTrack("next");
    }, autoplayIntervalMs);

    return () => clearInterval(timer);
  }, [isPaused, activeExperience, autoplayIntervalMs, scrollTrack]);

  // Stop playback and clean up on modal close or Escape key
  const closeModal = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActiveExperience(null);
  }, []);

  useEffect(() => {
    if (!activeExperience) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Play automatically only when a real video URL is supplied
    if (activeExperience.videoUrl && videoRef.current) {
      videoRef.current.muted = isMuted;
      const playPromise = videoRef.current.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeExperience, isMuted, closeModal]);

  const openExperienceModal = (item) => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActiveExperience(item);
  };

  const togglePlayPause = () => {
    if (!activeExperience?.videoUrl || !videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!activeExperience?.videoUrl || !videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <section
      className="experiences-section"
      id="hirehaat-experiences"
      aria-label="HireHaat Experiences"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="exp-container">
        {/* Section Header */}
        <div className="exp-header">
          <div className="exp-header-left">
            <span className="exp-kicker">
              <span className="exp-kicker-dot" />
              HIREHAAT EXPERIENCES
            </span>
            <h2 className="exp-heading">Discover the Experience</h2>
            <p className="exp-subtitle">
              Real services. Skilled professionals. Better living.
            </p>
          </div>

          <div className="exp-carousel-controls" aria-label="Scroll experience videos">
            <button
              type="button"
              className="exp-nav-btn"
              onClick={() => scrollTrack("prev")}
              disabled={!canScrollLeft}
              aria-label="Previous experience clips"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              className="exp-nav-btn"
              onClick={() => scrollTrack("next")}
              disabled={experiences.length === 0}
              aria-label="Next experience clips"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>

        {/* 9:16 Vertical Video Cards Track */}
        <div
          ref={trackRef}
          className="exp-cards-track"
          onScroll={updateScrollButtons}
        >
          {experiences.map((item) => {
            const isSelected = activeExperience?.id === item.id;

            return (
              <button
                key={item.id}
                type="button"
                className={`exp-video-card ${isSelected ? "is-selected" : ""}`}
                onClick={() => openExperienceModal(item)}
                aria-label={`Watch ${item.title} experience`}
              >
                <img
                  src={item.thumbnailUrl}
                  alt={item.alt || item.title}
                  className="exp-card-thumbnail"
                  loading="lazy"
                />

                {/* Bottom Dark Gradient Overlay */}
                <div className="exp-card-gradient" />

                {/* Centered Translucent Play Button */}
                <span className="exp-play-circle" aria-hidden="true">
                  <Play size={22} fill="#FFFFFF" color="#FFFFFF" className="exp-play-icon" />
                </span>

                {/* Bottom Category Title */}
                <div className="exp-card-caption">
                  <span className="exp-caption-accent" />
                  <h3 className="exp-card-title">{item.title}</h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Video Lightbox Modal */}
      {activeExperience && (
        <div
          className="exp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeExperience.title} video player`}
          onClick={closeModal}
        >
          <div
            className="exp-modal-frame"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Modal Bar */}
            <div className="exp-modal-top">
              <div className="exp-modal-title-wrap">
                <span className="exp-modal-badge">HireHaat Experience</span>
                <h3 className="exp-modal-title">{activeExperience.title}</h3>
              </div>
              <button
                type="button"
                className="exp-modal-close"
                onClick={closeModal}
                aria-label="Close video player"
              >
                <X size={18} />
              </button>
            </div>

            {/* 9:16 Player Area */}
            <div className="exp-player-viewport">
              {activeExperience.videoUrl ? (
                <video
                  ref={videoRef}
                  src={activeExperience.videoUrl}
                  poster={activeExperience.thumbnailUrl}
                  className="exp-video-element"
                  playsInline
                  loop
                  onClick={togglePlayPause}
                />
              ) : (
                <div className="exp-video-placeholder">
                  <img
                    src={activeExperience.thumbnailUrl}
                    alt={activeExperience.alt || activeExperience.title}
                    className="exp-placeholder-thumb"
                  />
                  <div className="exp-placeholder-overlay">
                    <span className="exp-placeholder-icon">
                      <Film size={24} />
                    </span>
                    <p className="exp-placeholder-heading">
                      Video Clip Not Yet Supplied
                    </p>
                    <p className="exp-placeholder-text">
                      Add a real <code>.mp4</code> or <code>.webm</code> URL to{" "}
                      <code>videoUrl</code> in <code>experiencesData.js</code> to
                      stream this vertical story.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Player Controls Footer */}
            <div className="exp-modal-controls">
              <button
                type="button"
                className="exp-control-btn primary"
                onClick={togglePlayPause}
                disabled={!activeExperience.videoUrl}
                aria-label={isPlaying ? "Pause video" : "Play video"}
                title={
                  activeExperience.videoUrl
                    ? isPlaying
                      ? "Pause"
                      : "Play"
                    : "Supply a videoUrl to enable playback"
                }
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>

              <button
                type="button"
                className="exp-control-btn"
                onClick={toggleMute}
                disabled={!activeExperience.videoUrl}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                title={
                  activeExperience.videoUrl
                    ? isMuted
                      ? "Unmute"
                      : "Mute"
                    : "Supply a videoUrl to toggle audio"
                }
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>{isMuted ? "Unmute" : "Mute"}</span>
              </button>

              <button
                type="button"
                className="exp-control-btn close-text"
                onClick={closeModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
