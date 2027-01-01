import React from "react";
import Bust3D from "../header/Bust3D";
import Github3DSkyline from "../header/Github3DSkyline";
import "./Root.css";
import Fade from "react-reveal/Fade";
import About from "../About/About";
import Project from "../Project/Project";
import Certification from "../Certification/Certification";
import Contact from "../Contact/Contact";
import fetchProjects from "../../api/apiProjects";
import fetchCerts from "../../api/apiCerts";
import scrollToComponent from "react-scroll-to-component";
import CurrentSong from "../CurrentSongPlaying/CurrentSong";
var codeIcon = require("../../assets/icons/code-64.png");

var default_picture = require("../../assets/binary.jpg");

class Root extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      projects: null,
      fullProjectList: null,
      showBackToTop: false,
      certs: null,
      firstLoad: true,
      isDesktopNavSticky: false,
      isSongPanelOpen: true,
      tags: null,
      selectedTag: "all",
      matches: window.matchMedia("(min-width: 480px)").matches,
    };
  }
  componentDidMount() {
    this.setState({ loaded: true });
    this.fetchData();
    document.addEventListener("scroll", this.handleScroll);
    window.addEventListener("resize", this.handleScroll);
    this.handleScroll();
    const loadState = localStorage.getItem("loadState") === "true";
    this.setState({ firstLoad: loadState });
    const handler = (e) => this.setState({ matches: e.matches });
    window.matchMedia("(min-width: 480px)").addEventListener("change", handler);
  }

  componentWillUnmount() {
    document.removeEventListener("scroll", this.handleScroll);
    window.removeEventListener("resize", this.handleScroll);
  }

  handleScroll = () => {
    const showBackToTop = window.scrollY > window.innerHeight * 0.5;
    const isDesktopNavSticky =
      window.innerWidth > 700 &&
      window.scrollY >= window.innerHeight * 0.22;

    if (
      showBackToTop !== this.state.showBackToTop ||
      isDesktopNavSticky !== this.state.isDesktopNavSticky
    ) {
      this.setState({ showBackToTop, isDesktopNavSticky });
    }
  };

  scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  handleSongPanelToggle = (isSongPanelOpen) => {
    this.setState({ isSongPanelOpen });
  };

  fetchData = () => {
    fetchCerts().then((data) => {
      this.setState({ certs: data });
    });
    fetchProjects()
      .then((data) => {
        this.setState({ projects: data });
        this.setState({ fullProjectList: data });
        return data;
      })
      .then((res) => {
        var projects = res;
        var tagsWhole = [];
        tagsWhole.push({ name: "All", color: "red", selected: "selected" });
        for (var i = 0; i < projects.length; i++) {
          var tags = projects[i].tags;
          for (var j = 0; j < tags.length; j++) {
            tagsWhole.push({
              name: tags[j].name,
              color: tags[j].color,
              selected: "notSelected",
            });
          }
        }
        var jsonObject = tagsWhole.map(JSON.stringify);

        var uniqueSet = new Set(jsonObject);
        var uniqueArray = Array.from(uniqueSet).map(JSON.parse);

        this.setState({ tags: uniqueArray });
      });
  };
  setLoadState() {
    this.setState({ firstLoad: false });
  }
  handleClick = (event, message) => {
    this.setState({ selectedTag: message });

    //Set selected tag background
    var tags = this.state.tags;
    var objIndex = tags.findIndex((obj) => obj.name === message);
    tags[objIndex].selected = "selected";

    //Loop through tag array to deselect previous tags
    for (var x = 0; x < tags.length; x++) {
      if (tags[x].name !== message) {
        tags[x].selected = "notSelected";
      }
    }

    if (message === "All") {
      this.setState({ projects: this.state.fullProjectList });
    } else {
      var filteredArr = [];

      for (var i in this.state.fullProjectList) {
        for (var j in this.state.fullProjectList[i].tags) {
          if (message === this.state.fullProjectList[i].tags[j].name) {
            filteredArr.push(this.state.fullProjectList[i]);
          }
        }
      }

      this.setState({ projects: filteredArr });
    }
  };

  render() {
    if (this.state.projects === null || this.state.tags === null) {
      return (
        <div id="rootmain">
          <h1>LOADING</h1>
        </div>
      );
    } else {
      return (
        <div id="rootmain">
          <div
            className={`hero-stage${
              this.state.isSongPanelOpen ? "" : " hero-song-panel-collapsed"
            }`}
          >
          <div
            className={`hero-terminal-shell${
              this.state.isDesktopNavSticky ? " hero-terminal-shell-fixed" : ""
            }`}
          >
          <div className="hero-bottom-row">
            <h1 id="title" className="hero-title">
              Hi, I'm Frank Lenoci
            </h1>
          </div>
          <nav className="hero-terminal-nav" aria-label="Main navigation">
            <button
              type="button"
              onClick={() =>
                scrollToComponent(this.aboutRef, {
                  offset: 0,
                  align: "top",
                  duration: 1500,
                })
              }
              className="aboutStyle"
            >
              About Me
            </button>
            <button
              type="button"
              onClick={() =>
                scrollToComponent(this.projectRef, {
                  offset: 0,
                  align: "top",
                  duration: 1500,
                })
              }
              id="projects"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() =>
                scrollToComponent(this.certRef, {
                  offset: 0,
                  align: "top",
                  duration: 1500,
                })
              }
              className="resume"
            >
              Certifications
            </button>
            <button
              type="button"
              onClick={() =>
                scrollToComponent(this.contactRef, {
                  offset: 0,
                  align: "top",
                  duration: 1500,
                })
              }
              className="contactStyle"
            >
              Contact
            </button>
          </nav>
          </div>
          <section className="threescene hero-bust-section">
            {" "}
            <Bust3D
              object="reduced.glb"
              shaders={true}
              animation="follow"
              onScrollDown={() =>
                scrollToComponent(this.aboutRef, {
                  offset: 0,
                  align: "top",
                  duration: 1000,
                })
              }
            />{" "}
          </section>
          {this.state.firstLoad === true ? (
            <div className="introSlide">
              <h1 className="introText">
                <span className="loadingDots">Welcome</span>
                <span className="introStatus">
                  Loading user &quot;Frank Lenoci&quot;...
                </span>
              </h1>
            </div>
          ) : (
            <div></div>
          )}
          <CurrentSong onExpandedChange={this.handleSongPanelToggle} />
          </div>
          {this.state.showBackToTop && (
            <button
              type="button"
              className="back-to-top"
              onClick={this.scrollTop}
              aria-label="Scroll back to top"
            >
              ↑ TOP
            </button>
          )}
          <Fade bottom>
            <div
              ref={(section) => {
                this.aboutRef = section;
              }}
              id="aboutsection"
            >
              <About />
            </div>
          </Fade>
          <Fade bottom>
            <section className="threescene">
              <h1
                id="Skyline"
                className="retro-section-title retro-title-skyline"
              >
                3D SKYLINE / GITHUB CONTRIBUTIONS 2020
              </h1>
              <a
                className="code"
                href="https://github.com/phr-nk?tab=overview&from=2020-12-01&to=2020-12-31"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img alt="code" src={codeIcon}></img>
              </a>
              <Github3DSkyline
                object="phr-nk_2020.glb"
                shaders={true}
                animation="rotate"
              />
            </section>
          </Fade>
          <div
            ref={(section) => {
              this.projectRef = section;
            }}
            id="projectsection"
          ></div>
          <Fade bottom>
            <h1 id="project-title" className="retro-section-title retro-title-projects">
              PROJECTS
            </h1>
          </Fade>
          <Fade bottom>
            <div id="tagcontainer">
              {this.state.tags.map((value, index) => {
                return (
                  <div
                    onClick={(event) => this.handleClick(event, value.name)}
                    id="tag"
                    className={
                      value.selected === "selected"
                        ? value.color + " " + value.selected
                        : value.color
                    }
                  >
                    {value.name}
                  </div>
                );
              })}
            </div>
          </Fade>
          <div>
            {this.state.matches ? (
              <div id="projectcontainer">
                {this.state.projects.map((value) => (
                  <Project
                    key={value.id}
                    name={value.name}
                    img={value.img !== null ? value.img : default_picture}
                    subtitle={value.subtitle}
                    url={value.links[0].url}
                    github={value.links[0].githubUrl}
                    id={value.id}
                    tags={value.tags}
                  />
                ))}
              </div>
            ) : (
              <div>
                {this.state.projects.map((value) => (
                  <Project
                    key={value.id}
                    name={value.name}
                    img={value.img !== null ? value.img : default_picture}
                    subtitle={value.subtitle}
                    url={value.links[0].url}
                    github={value.links[0].githubUrl}
                    id={value.id}
                    tags={value.tags}
                  />
                ))}
              </div>
            )}
          </div>
          <Fade left>
            <div
              ref={(section) => {
                this.certRef = section;
              }}
              id="certssection"
            >
              <h1
                id="cert-title"
                className="retro-section-title retro-title-certifications"
              >
                CERTIFICATIONS
              </h1>
              <div className="cert-grid">
                {this.state.certs.map((cert) => (
                  <Certification
                    key={cert.id}
                    name={cert.name}
                    picture={cert.picture}
                    org={cert.org}
                    issue_date={cert.issue_date}
                  />
                ))}
              </div>
            </div>
          </Fade>
          <Fade bottom>
            <div
              ref={(section) => {
                this.contactRef = section;
              }}
              id="contact"
            >
              <Contact></Contact>

              <footer>
                {" "}
                <h2 className="footerText">
                  {" "}
                  <hr></hr>Designed and Developed by Frank Lenoci
                </h2>
              </footer>
            </div>
          </Fade>
        </div>
      );
    }
  }
}
export default Root;
