import React, { useState } from "react";
import Bust3D from "../header/Bust3D";
import artModels from "./artModels";
import "./Art3D.css";

function Art3D() {
  const [selectedModelId, setSelectedModelId] = useState(artModels[0].id);
  const selectedModel = artModels.find((model) => model.id === selectedModelId);

  return (
    <section className="art3d-section">
      <h1 className="retro-section-title retro-title-art">3D ART</h1>
      <div className="art3d-panel">
        <div className="art3d-panel-bar">
          <span>MODEL_LIBRARY.DIR</span>
          <span aria-hidden="true">[ {artModels.length} OBJECTS ]</span>
        </div>
        <div className="art3d-panel-content">
          <p className="art3d-instructions">
            Some 3D art models available for you to explore.
          </p>
          {selectedModel.link && (
            <p className="art3d-model-source">
              <a
                href={selectedModel.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                [ VIEW CONTRIBUTIONS ON GITHUB ]
              </a>
            </p>
          )}
          <div className="art3d-model-list" aria-label="3D art models">
            {artModels.map((model) => (
              <button
                key={model.id}
                type="button"
                className={
                  selectedModelId === model.id
                    ? "art3d-model-button art3d-model-selected"
                    : "art3d-model-button"
                }
                aria-pressed={selectedModelId === model.id}
                onClick={() => setSelectedModelId(model.id)}
              >
                {model.name}
              </button>
            ))}
          </div>
          <div className="art3d-viewer">
            <Bust3D
              key={selectedModel.id}
              object={selectedModel.file}
              title={selectedModel.name}
              shaders={true}
              animation="follow"
              presentation="gallery"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Art3D;
