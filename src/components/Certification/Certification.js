import React from "react";
import "./Certification.css";

class Certification extends React.Component {
  constructor(props) {
    super(props);
    this.state = { open: false };
  }
  handleClick = () => {
    this.setState((state) => ({ open: !state.open }));
  };
  render() {
    return (
      <article className="cert-card">
        <div className="cert-text">
          <h2 className="cert-title">{this.props.name}</h2>
          <div className="cert-subtitle">
            <div>
              <strong>ISSUER:</strong> {this.props.org}
            </div>
            <div>
              <strong>ISSUED:</strong> {this.props.issue_date}
            </div>
            <button
              type="button"
              onClick={this.handleClick}
              className="cert-toggle"
              aria-expanded={this.state.open}
            >
              {this.state.open
                ? "[ HIDE CREDENTIAL - ]"
                : "[ VIEW CREDENTIAL + ]"}
            </button>
          </div>
        </div>
        {this.state.open && this.props.picture ? (
          <img
            alt={`${this.props.name} credential`}
            className="cert-image"
            src={this.props.picture}
            loading="lazy"
          />
        ) : null}
      </article>
    );
  }
}
export default Certification;
