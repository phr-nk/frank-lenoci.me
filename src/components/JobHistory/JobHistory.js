import React from "react";
import Fade from "react-reveal/Fade";
import "./JobHistory.css";

const jobs = [
  {
    company: "ServiceNow",
    title: "Software Engineer",
    date: "July 2024 - Present",
    summary: "Platform Services - Digital Technology Organization",
    highlights: [
      "Maintain and enhance multiple internal ServiceNow instances, ensuring optimal performance and scalability.",
      "Debug code, document processes, and automate solutions to improve efficiency and streamline workflows.",
      "Developed custom workspace components and AI agents through participation in internal hackathons, fostering innovation within the organization.",
      "Built production-ready integrations between multiple enterprise applications.",
      "Worked directly with leadership to design and implement production-ready features.",
    ],
  },
  {
    company: "Deloitte",
    title: "Solution Specialist | ServiceNow Developer",
    date: "March 2023 - July 2024",
    summary:
      "In my role as a Solution Specialist at Deloitte, I worked on the GPS team to deliver ServiceNow implementations. I developed custom applications using UI Builder and the Service Portal, resulting in a significant improvement in user enrollment process time. Additionally, my team won best asset for market expansion in an internal challenge.",
  },
  {
    company: "NewRocket",
    title: "ServiceNow Software Engineer",
    date: "November 2020 - March 2023",
    highlights: [
      "Led full lifecycle of projects at NewRocket, from client workshops to technical documentation.",
      "Specialized in CSM, ITSM, Portal Development, and UI Builder/Workspace.",
      "Successfully fixed defects and provided demos to customers, ensuring project success.",
    ],
  },
];

function JobHistory() {
  return (
    <section className="job-history-section">
      <h1 className="retro-section-title retro-title-jobs">JOB HISTORY</h1>
      <div className="job-history-timeline">
        {jobs.map((job, index) => (
          <div
            className={`job-history-entry${
              index % 2 === 0 ? " job-history-entry-left" : " job-history-entry-right"
            }`}
            key={job.company}
          >
            <span className="job-history-marker" aria-hidden="true" />
            <div className="job-history-card-wrap">
              <Fade bottom>
                <article className="job-history-card">
                  <time className="job-history-date">{job.date}</time>
                  <h2 className="job-history-company">{job.company}</h2>
                  <h3 className="job-history-title">{job.title}</h3>
                  {job.summary && (
                    <p className="job-history-summary">{job.summary}</p>
                  )}
                  {job.highlights && (
                    <ul className="job-history-highlights">
                      {job.highlights.map((highlight) => (
                        <li key={highlight}>{highlight}</li>
                      ))}
                    </ul>
                  )}
                </article>
              </Fade>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default JobHistory;
