import React from "react";
import { Link } from "react-router-dom";
import "./Project.css";
class Project extends React.Component {
  constructor(props) {
    super(props);
    this.state = { open: false, symbol: "+", hasEnteredView: false };
    this.cardRef = React.createRef();
    this.observer = null;
    this.handleClick = this.handleClick.bind(this);
  }

  componentDidMount() {
    if (!("IntersectionObserver" in window)) {
      this.setState({ hasEnteredView: true });
      return;
    }

    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          this.setState({ hasEnteredView: true });
          this.observer.disconnect();
          this.observer = null;
        }
      },
      { threshold: 0.15 }
    );
    this.observer.observe(this.cardRef.current);
  }

  componentWillUnmount() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  handleClick = (event) => {
    this.setState({ open: !this.state.open });
    this.state.symbol === "+"
      ? this.setState({ symbol: "-" })
      : this.setState({ symbol: "+" });
  };
  handleLinkClick() {}
  render() {
    const projectFileName = `${this.props.name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")}.PRJ`;

    return (
      <div
        ref={this.cardRef}
        className={`project-card${
          this.state.hasEnteredView ? " project-card-loaded" : ""
        }${this.props.isDragging ? " project-card-dragging" : ""}`}
        data-project-id={this.props.id}
        onPointerDown={this.props.onPointerDown}
      >
        {this.state.hasEnteredView && (
          <div className="project-card-loader" aria-hidden="true">
            <span>LOADING FILE...</span>
            <div className="project-card-load-track">
              <div className="project-card-load-progress" />
            </div>
          </div>
        )}
        <Link to={`/projects/${this.props.id}`} onClick={this.handleLinkClick}>
          <img
            className="project-image"
            alt={`${this.props.name} preview`}
            src={this.props.img}
          />
          <div className="project-file-bar">
            <span className="project-file-name" title={projectFileName}>
              {projectFileName}
            </span>
            <span className="project-file-tag" aria-hidden="true">
              [ FILE ]
            </span>
          </div>
        </Link>
        <div className="project-text">
          <div className="project-title">{this.props.name}</div>
          <div className="tagContainer">
            {this.props.tags.map((el) => {
              const color = el.color;
              return <div className={color}>{el.name} </div>;
            })}
          </div>
          <div onClick={this.handleClick} className="collapsible">
            {this.state.symbol}
          </div>

          {this.state.open ? (
            <div className="project-content">
              <div className="project-subtitle">
                <br></br>
                {this.props.subtitle}
              </div>
              <div className="project-links">
                Links:{" "}
                <a
                  href={this.props.github}
                  className="link-url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Repo
                </a>
                ,
                <a
                  className="link-url"
                  href={this.props.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live Url
                </a>
              </div>
              <br></br>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}

export default Project;
