import React from "react";
import "./About.css";

function About() {
  return (
      <div id="aboutcontainer">
        <h1 id="about" className="retro-section-title retro-title-about">
          ABOUT ME
        </h1>
        <section className="about-terminal-panel" aria-label="About Frank">
          <div className="about-terminal-bar">
            <span>FRANK_LENOCI.TXT</span>
            <span aria-hidden="true">[ FILE ]</span>
          </div>
          <p className="about-copy-panel">
            Hi, I'm Frank. I graduated from DePaul University with a Bachelor
            of Science in Computer Science. I currently work at{" "}
            <a
              className="highmetric_link"
              href="https://www.servicenow.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              ServiceNow
            </a>
            , where I specialize in ServiceNow development. Over the past five
            years, I've worked on a range of software projects using different
            technologies. I enjoy creating things, whether that's through
            software or creative pursuits like music and drawing. This site
            showcases some of my work. If you'd like to get in touch, you'll
            find my contact information at the bottom of the page.
          </p>
        </section>
      </div>
  );
}
export default About;
