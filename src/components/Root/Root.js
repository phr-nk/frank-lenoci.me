import React from "react";
import Bust3D from "../header/Bust3D";
import Github3DSkyline from "../header/Github3DSkyline";
import "./Root.css";
import Fade from "react-reveal/Fade";
import About from "../About/About";
import Art3D from "../Art3D/Art3D";
import Project from "../Project/Project";
import Certification from "../Certification/Certification";
import JobHistory from "../JobHistory/JobHistory";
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
      isDesktopProjects: window.matchMedia("(min-width: 701px)").matches,
      draggedProjectId: null,
      hideNavigationDuringWelcome: window.scrollY > 0,
    };
    this.projectDrag = null;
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
    this.finishProjectDrag(false);
  }

  handleScroll = () => {
    const showBackToTop = window.scrollY > window.innerHeight * 0.5;
    const isDesktopNavSticky =
      window.innerWidth > 700 &&
      window.scrollY >= window.innerHeight * 0.22;
    const isDesktopProjects = window.innerWidth > 700;
    const hideNavigationDuringWelcome =
      this.state.firstLoad && window.scrollY > 0;

    if (
      showBackToTop !== this.state.showBackToTop ||
      isDesktopNavSticky !== this.state.isDesktopNavSticky ||
      isDesktopProjects !== this.state.isDesktopProjects ||
      hideNavigationDuringWelcome !== this.state.hideNavigationDuringWelcome
    ) {
      this.setState({
        showBackToTop,
        isDesktopNavSticky,
        isDesktopProjects,
        hideNavigationDuringWelcome,
      });
    }
  };

  scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  handleSongPanelToggle = (isSongPanelOpen) => {
    this.setState({ isSongPanelOpen });
  };

  handleProjectPointerDown = (event, projectId) => {
    if (!this.state.isDesktopProjects) {
      return;
    }

    if (
      event.button !== 0 ||
      event.target.closest("a, button, input, textarea, select")
    ) {
      return;
    }

    this.finishProjectDrag();
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    this.projectDrag = {
      card,
      projectId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      bounds,
      ghost: null,
      snapTimer: null,
    };
    window.addEventListener("pointermove", this.handleProjectPointerMove);
    window.addEventListener("pointerup", this.handleProjectPointerUp);
    window.addEventListener("pointercancel", this.finishProjectDrag);
  };

  handleProjectPointerMove = (event) => {
    const drag = this.projectDrag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.ghost && Math.hypot(deltaX, deltaY) > 5) {
      drag.ghost = drag.card.cloneNode(true);
      drag.ghost.classList.remove("project-card-dragging");
      drag.ghost.classList.add("project-card-drag-ghost");
      drag.ghost.draggable = false;
      drag.ghost.style.setProperty("top", `${drag.bounds.top}px`);
      drag.ghost.style.setProperty("left", `${drag.bounds.left}px`);
      drag.ghost.style.setProperty("width", `${drag.bounds.width}px`, "important");
      drag.ghost.style.setProperty("height", `${drag.bounds.height}px`, "important");
      document.body.appendChild(drag.ghost);
      document.body.classList.add("project-drag-active");
      this.setState({ draggedProjectId: drag.projectId });
    }

    if (drag.ghost) {
      event.preventDefault();
      drag.ghost.style.transform = `translate(${deltaX}px, ${
        deltaY - 10
      }px) scale(1.035)`;
    }
  };

  handleProjectPointerUp = (event) => {
    const drag = this.projectDrag;
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }

    if (drag.ghost) {
      const target = Array.from(
        document.querySelectorAll("#projectcontainer .project-card[data-project-id]")
      ).find((card) => {
        if (card === drag.card) {
          return false;
        }
        const bounds = card.getBoundingClientRect();
        return (
          event.clientX >= bounds.left &&
          event.clientX <= bounds.right &&
          event.clientY >= bounds.top &&
          event.clientY <= bounds.bottom
        );
      });
      const targetId =
        target && target !== drag.card ? target.dataset.projectId : null;
      if (targetId !== null) {
        this.handleProjectDrop(drag.projectId, targetId, () => {
          const movedCard = Array.from(
            document.querySelectorAll(".project-card[data-project-id]")
          ).find((card) => card.dataset.projectId === String(drag.projectId));
          if (!movedCard) {
            this.finishProjectDrag();
            return;
          }

          const destination = movedCard.getBoundingClientRect();
          window.removeEventListener("pointermove", this.handleProjectPointerMove);
          window.removeEventListener("pointerup", this.handleProjectPointerUp);
          window.removeEventListener("pointercancel", this.finishProjectDrag);
          drag.ghost.style.transition =
            "transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)";
          drag.ghost.getBoundingClientRect();
          drag.ghost.style.transform = `translate(${
            destination.left - drag.bounds.left
          }px, ${destination.top - drag.bounds.top}px) scale(1)`;
          drag.snapTimer = window.setTimeout(
            () => this.finishProjectDrag(),
            280
          );
        });
        return;
      }
    }
    this.finishProjectDrag();
  };

  finishProjectDrag = (updateState = true) => {
    const drag = this.projectDrag;
    if (!drag) {
      return;
    }

    window.removeEventListener("pointermove", this.handleProjectPointerMove);
    window.removeEventListener("pointerup", this.handleProjectPointerUp);
    window.removeEventListener("pointercancel", this.finishProjectDrag);
    document.body.classList.remove("project-drag-active");
    if (drag.ghost) {
      drag.ghost.remove();
      if (updateState) {
        this.setState({ draggedProjectId: null });
      }
    }
    if (drag.snapTimer) {
      window.clearTimeout(drag.snapTimer);
    }
    this.projectDrag = null;
  };

  handleProjectDrop = (draggedProjectId, targetProjectId, onComplete) => {
    if (draggedProjectId === targetProjectId) {
      if (onComplete) {
        onComplete();
      }
      return;
    }

    const sourceIndex = this.state.fullProjectList.findIndex(
      (project) => project.id === draggedProjectId
    );
    const targetIndex = this.state.fullProjectList.findIndex(
      (project) => project.id === targetProjectId
    );
    if (sourceIndex < 0 || targetIndex < 0) {
      if (onComplete) {
        onComplete();
      }
      return;
    }

    const fullProjectList = [...this.state.fullProjectList];
    const [draggedProject] = fullProjectList.splice(sourceIndex, 1);
    const insertionIndex =
      sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
    fullProjectList.splice(insertionIndex, 0, draggedProject);
    const projectOrder = new Map(
      fullProjectList.map((project, index) => [project.id, index])
    );

    this.setState(
      {
        fullProjectList,
        projects: [...this.state.projects].sort(
          (first, second) =>
            projectOrder.get(first.id) - projectOrder.get(second.id)
        ),
      },
      onComplete
    );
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
            }${this.state.firstLoad ? " hero-terminal-shell-welcome-hidden" : ""}`}
          >
          <div className="hero-bottom-row">
            <h1 id="title" className="hero-title">
              Hi, I'm Frank Lenoci
            </h1>
          </div>
          <nav
            className={`hero-terminal-nav${
              this.state.hideNavigationDuringWelcome && this.state.firstLoad
                ? " hero-terminal-nav-hidden"
                : ""
            }`}
            aria-label="Main navigation"
          >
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
                scrollToComponent(this.artRef, {
                  offset: 0,
                  align: "top",
                  duration: 1500,
                })
              }
              className="artStyle"
            >
              3D Art
            </button>
            <button
              type="button"
              onClick={() =>
                scrollToComponent(this.jobRef, {
                  offset: -80,
                  align: "top",
                  duration: 1500,
                })
              }
              className="jobStyle"
            >
              Job History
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
            <div
              className="introSlide"
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) {
                  this.setState({
                    firstLoad: false,
                    hideNavigationDuringWelcome: false,
                  });
                }
              }}
            >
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
                    isDragging={this.state.draggedProjectId === value.id}
                    onPointerDown={(event) =>
                      this.handleProjectPointerDown(event, value.id)
                    }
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
                    isDragging={this.state.draggedProjectId === value.id}
                    onPointerDown={(event) =>
                      this.handleProjectPointerDown(event, value.id)
                    }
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
          <Fade bottom>
            <div
              ref={(section) => {
                this.artRef = section;
              }}
              id="art3dsection"
            >
              <Art3D />
            </div>
          </Fade>
          <div
            ref={(section) => {
              this.jobRef = section;
            }}
            id="jobhistorysection"
          >
            <JobHistory />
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

              <footer className="site-footer">
                <div className="site-footer-bar">
                  <span>SYSTEM.CREDITS</span>
                  <span aria-hidden="true">[ END OF FILE ]</span>
                </div>
                <p className="footerText">
                  <span className="site-footer-prompt" aria-hidden="true">
                    C:\&gt;
                  </span>
                  Designed and developed by Frank Lenoci
                </p>
              </footer>
            </div>
          </Fade>
        </div>
      );
    }
  }
}
export default Root;
