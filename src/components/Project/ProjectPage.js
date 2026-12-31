import React from "react";
import "./Project.css";
import fetchProjects from "../../api/apiProjects";
import { withRouter } from "react-router-dom";

class ProjectPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      project: null,
      loading: true,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    localStorage.setItem("loadState", false);
    this.fetchData(this.props.match.params.id);
  }

  returnToHomepage = () => {
    this.props.history.push("/");
  };

  fetchData = (id) => {
    fetchProjects().then((data) => {
      const project = data.find((item) => item.id === id);
      this.setState({ project: project || null, loading: false });
    });
  };

  render() {
    const { project } = this.state;
    const projectLinks = project && project.links ? project.links[0] || {} : {};
    const galleryImages = projectLinks
      ? [
          projectLinks.extra_image1,
          projectLinks.extra_image2,
          projectLinks.extra_image3,
        ].filter(Boolean)
      : [];

    return (
      <main className="project-detail">
        <button
          className="back-button"
          type="button"
          onClick={this.returnToHomepage}
        >
          &lt; Return to projects
        </button>

        {this.state.loading ? (
          <p className="project-detail-status">Loading project...</p>
        ) : !project ? (
          <p className="project-detail-status">Project not found.</p>
        ) : (
          <article>
            <header className="project-detail-header">
              <p className="project-detail-kicker">PROJECT FILE</p>
              <h1 className="project-detail-title">{project.name}</h1>
              {project.subtitle && (
                <p className="project-detail-subtitle">{project.subtitle}</p>
              )}
              {project.tags && project.tags.length > 0 && (
                <div className="project-detail-tags" aria-label="Technologies">
                  {project.tags.map((tag) => (
                    <span className="project-detail-tag" key={tag.name}>
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </header>

            {project.img && (
              <img
                alt={`${project.name} preview`}
                className="project-detail-cover"
                src={project.img}
              />
            )}

            <section className="project-detail-section">
              <h2 className="project-detail-section-title">ABOUT THIS PROJECT</h2>
              <div className="project-detail-description">
                {project.description}
              </div>
            </section>

            {(projectLinks.githubUrl || projectLinks.url) && (
              <nav className="project-detail-links" aria-label="Project links">
                {projectLinks.githubUrl && (
                  <a
                    className="project-detail-link"
                    href={projectLinks.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    [ SOURCE CODE ]
                  </a>
                )}
                {projectLinks.url && (
                  <a
                    className="project-detail-link"
                    href={projectLinks.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    [ OPEN LIVE PROJECT ]
                  </a>
                )}
              </nav>
            )}

            {galleryImages.length > 0 && (
              <section className="project-detail-section project-detail-gallery-section">
                <h2 className="project-detail-section-title">SCREENSHOTS</h2>
                <div className="project-detail-gallery">
                  {galleryImages.map((image, index) => (
                    <figure className="project-detail-figure" key={image}>
                      <img
                        alt={`${project.name} screenshot ${index + 1}`}
                        className="project-detail-gallery-image"
                        src={image}
                        loading="lazy"
                      />
                      <figcaption>
                        SCREEN_{String(index + 1).padStart(2, "0")}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </article>
        )}
      </main>
    );
  }
}

export default withRouter(ProjectPage);
