import React from "react";
import "./About.css";

function About() {
  return (
      <div id="aboutcontainer">
        <h1 id="about" className="retro-section-title retro-title-about">
          ABOUT ME
        </h1>
        <p id="text">
          Hello! I'm Frank, and I'm a graduate of DePaul University with a
          Bachelor's of Science degree in Computer Science. Currently, I am
          working at{" "}
          <a
            className="highmetric_link"
            href="https://www.servicenow.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            ServiceNow
          </a>{" "}
          as a software engineer specializing in ServiceNow. I have five years of
          experience working on different software projects using various tech
          stacks. I am passionate about developing and creating things, whether
          that be software related or something more artistic like music or
          drawing. This page showcases some of that work. If you would like to
          contact me, my information is located at the bottom of
          the page.{" "}
        </p>
      </div>
  );
}
export default About;
