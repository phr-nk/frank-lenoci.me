import React from "react";
import "./Contact.css";
const github = require("../../assets/icons/github_icon.png");
const gmail = require("../../assets/icons/gmail_icon.png");
const linkedin = require("../../assets/icons/linkedin_icon.png");
function Contact() {
  return (
    <div>
      <h1
        id="contact-title"
        className="retro-section-title retro-title-contact"
      >
        CONTACT
      </h1>
      <div className="contact-panel">
        <div className="contact-panel-bar">
          <span>CONTACT_LINKS.DAT</span>
          <span aria-hidden="true">[ 3 CHANNELS ]</span>
        </div>
        <div id="icon_container">
          <a
            className="contact-link"
            href="https://github.com/phr-nk"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img className="icon" alt="GitHub" src={github}></img>
            <span>GITHUB</span>
          </a>
          <a
            className="contact-link"
            href="mailto:frank.c.lenoci@gmail.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img alt="Email" className="icon" src={gmail}></img>
            <span>EMAIL</span>
          </a>
          <a
            className="contact-link"
            href="https://www.linkedin.com/in/frank-lenoci/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img alt="LinkedIn" className="icon" src={linkedin}></img>
            <span>LINKEDIN</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default Contact;
