import React from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass";
import { DotScreenPass } from "three/examples/jsm/postprocessing/DotScreenPass";
import { SobelOperatorShader } from "three/examples/jsm/shaders/SobelOperatorShader.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { AfterimagePass } from "three/examples/jsm/postprocessing/AfterimagePass";

import RippleShader from "../../shaders/Ripple";

import { AsciiEffect } from "../../shaders/AsciiEffect";
import "./Bust3D.css";

class ThreeDScene extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      mode: "click",
      isModePanelOpen: true,
      isRotationPaused: false,
    };
    this.rotationPaused = false;
  }

  toggleRotation = () => {
    this.rotationPaused = !this.rotationPaused;
    this.setState({ isRotationPaused: this.rotationPaused });
  };

  toggleModePanel = () => {
    const isModePanelOpen = !this.state.isModePanelOpen;
    this.setState({ isModePanelOpen });
  };

  handleModeChange = (mode) => {
    if (this.state.mode !== mode) {
      if (this.resetModel) {
        this.resetModel();
      }
      this.setState({ mode });
    }
  };

  // Create Scene + Camera
  componentDidMount() {
    const mainScene = new THREE.Scene();
    const OCCLUSION_LAYER = 1;

    var isRendering;
    var animationFrame;
    let crackInterval;
    let resetTimer;
    let rotationTime = 0;

    const mainCamera = new THREE.PerspectiveCamera(
      3,
      window.innerWidth / window.innerHeight,
      1,
      50
    );
    mainCamera.position.z = 15;
    mainCamera.position.y = 0.3;
    mainCamera.position.x = -0.03;
    const occlusionCamera = mainCamera.clone();
    occlusionCamera.layers.set(OCCLUSION_LAYER);

    // Add Point Lights

    const backLight = new THREE.PointLight(0x1b03a3, 3, 25);
    backLight.layers.enable(OCCLUSION_LAYER);
    backLight.position.set(0, 4, 1);
    mainScene.add(backLight);

    const fillLight = new THREE.PointLight(0x0ee3ff, 0.5, 20);
    fillLight.layers.enable(OCCLUSION_LAYER);
    fillLight.position.set(0, 0.55, 1.5);
    mainScene.add(fillLight);

    const keyLight = new THREE.PointLight(0x00a698, 2, 2);
    keyLight.layers.enable(OCCLUSION_LAYER);
    keyLight.position.set(0, 4, 0);
    mainScene.add(keyLight);

    // Create Renderer

    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);

    //asccii effect
    const effect = new AsciiEffect(renderer, " .:-=+*10 ", {
      invert: false,
    });
    effect.setSize(window.innerWidth, window.innerHeight);
    effect.domElement.style.color = "green";
    effect.domElement.style.backgroundColor = "black";

    //mount for ascii effect
    //this.mount.appendChild(effect.domElement);

    //mount for composer effects
    this.mount.appendChild(renderer.domElement);

    // Load 3D Model

    const loader = new GLTFLoader();

    const modelContainer = new THREE.Group();
    modelContainer.layers.enable(OCCLUSION_LAYER);
    mainScene.add(modelContainer);
    const meshSnapshots = new Map();
    const crackEffects = [];
    let meltAge = null;
    const meltTravelDuration = 4.5;
    const meltDurationPerVertex = 2.8;
    const meltResetDelay = 3000;

    loader.load(
      "./" + this.props.object,
      (gltf) => {
        // Add default mesh
        modelContainer.add(gltf.scene);
        gltf.scene.traverse((node) => {
          if (!node.isMesh) {
            return;
          }

          if (meshSnapshots.has(node.geometry)) {
            meshSnapshots.get(node.geometry).meshes.push(node);
            return;
          }

          const position = node.geometry.attributes.position;
          node.geometry.computeBoundingBox();
          meshSnapshots.set(node.geometry, {
            geometry: node.geometry,
            meshes: [node],
            bounds: node.geometry.boundingBox.clone(),
            positions: new Float32Array(position.array),
            offsets: new Float32Array(position.array.length),
            chippedFaces: new Set(),
            indices: node.geometry.index
              ? new node.geometry.index.array.constructor(
                  node.geometry.index.array
                )
              : null,
          });
        });
        // Add black mesh set to occlusion Layer
        const occlusionScene = gltf.scene.clone();
        const blackMaterial = new THREE.MeshBasicMaterial({
          color: new THREE.Color(0x000000),
        });
        occlusionScene.traverse((node) => {
          if (node.material) {
            node.material = blackMaterial;
          }
          if (node.layers) {
            node.layers.set(OCCLUSION_LAYER);
          }
        });
        modelContainer.add(occlusionScene);
      },
      undefined,
      console.error
    );
    modelContainer.rotation.y = 0;
    modelContainer.position.x = mainCamera.position.x;

    const renderTarget = new THREE.WebGLRenderTarget(
      window.innerWidth,
      window.innerHeight
    );

    const depthTexture = new THREE.DepthTexture();
    depthTexture.type = THREE.UnsignedShortType;
    renderTarget.depthTexture = depthTexture;

    // Ripple Effect

    const RIPPLE_SPEED = 0.3;
    const RIPPLE_PEAK = 0.2;

    const ripples = [];
    const rippleCanvas = document.createElement("canvas");
    rippleCanvas.width = rippleCanvas.style.width = window.innerWidth;
    rippleCanvas.height = rippleCanvas.style.height = window.innerHeight;
    const rippleContext = rippleCanvas.getContext("2d");
    const rippleTexture = new THREE.Texture(rippleCanvas);
    rippleTexture.minFilter = THREE.NearestFilter;
    rippleTexture.magFilter = THREE.NearestFilter;

    let rippleWasRendering = false;

    const linear = (t) => t;
    const easeOutQuart = (t) => 1 - --t * t * t * t;

    function renderRipples(delta) {
      if (ripples.length) {
        rippleWasRendering = true;

        rippleContext.fillStyle = "rgb(128, 128, 0)";
        rippleContext.fillRect(0, 0, rippleCanvas.width, rippleCanvas.height);

        ripples.forEach((ripple, i) => {
          ripple.age += delta * RIPPLE_SPEED;

          if (ripple.age > 1) {
            ripples.splice(i, 1);
            return;
          }

          const size = rippleCanvas.height * easeOutQuart(ripple.age);

          const alpha =
            ripple.age < RIPPLE_PEAK
              ? easeOutQuart(ripple.age / RIPPLE_PEAK)
              : 1 - linear((ripple.age - RIPPLE_PEAK) / (1 - RIPPLE_PEAK));

          let grd = rippleContext.createRadialGradient(
            ripple.position.x,
            ripple.position.y,
            size * 0.25,
            ripple.position.x,
            ripple.position.y,
            size
          );

          grd.addColorStop(1, `rgba(128, 128, 0, 0.5)`);
          grd.addColorStop(
            0.8,
            `rgba(${ripple.color.x}, ${ripple.color.y}, ${
              16 * alpha
            }, ${alpha})`
          );
          grd.addColorStop(0, `rgba(0, 0, 0, 0)`);

          rippleContext.beginPath();
          rippleContext.fillStyle = grd;
          rippleContext.arc(
            ripple.position.x,
            ripple.position.y,
            size,
            0,
            Math.PI * 2
          );
          rippleContext.fill();
        });

        rippleTexture.needsUpdate = true;
      } else if (rippleWasRendering) {
        rippleContext.fillStyle = "rgb(128, 128, 0)";
        rippleContext.fillRect(0, 0, rippleCanvas.width, rippleCanvas.height);

        rippleWasRendering = false;
        rippleTexture.needsUpdate = true;
      }
    }

    function addRipple(event) {
      if (thisScene.state.mode !== "click") {
        return;
      }

      ripples.push({
        age: 0,
        position: new THREE.Vector2(event.clientX, event.clientY),
        color: new THREE.Vector2(
          (event.clientX / window.innerWidth) * 255,
          (event.clientY / window.innerHeight) * 255
        ),
      });
    }
    const thisScene = this;
    const canvas = renderer.domElement;
    canvas.addEventListener("click", addRipple);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let activePointer = null;
    let previousPointer = null;

    function getIntersection(event) {
      const bounds = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      raycaster.setFromCamera(pointer, mainCamera);
      const intersections = raycaster.intersectObject(modelContainer, true);
      return intersections[0] || null;
    }

    function updateGeometry(snapshot) {
      const position = snapshot.geometry.attributes.position;
      const array = position.array;
      for (let i = 0; i < array.length; i++) {
        array[i] = snapshot.positions[i] + snapshot.offsets[i];
      }
      position.needsUpdate = true;
      snapshot.geometry.computeVertexNormals();
      snapshot.geometry.computeBoundingSphere();
    }

    function scheduleRestore(delay = 3000) {
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(restoreModel, delay);
    }

    function restoreModel() {
      window.clearTimeout(resetTimer);
      window.clearInterval(crackInterval);
      activePointer = null;
      previousPointer = null;
      meltAge = null;
      crackEffects.forEach((effect) => {
        effect.mesh.parent.remove(effect.mesh);
        effect.geometries.forEach((geometry) => geometry.dispose());
        effect.materials.forEach((material) => material.dispose());
      });
      crackEffects.length = 0;
      meshSnapshots.forEach((snapshot) => {
        const position = snapshot.geometry.attributes.position;
        position.array.set(snapshot.positions);
        position.needsUpdate = true;
        snapshot.offsets.fill(0);
        snapshot.chippedFaces.clear();

        if (snapshot.indices && snapshot.geometry.index) {
          snapshot.geometry.index.array.set(snapshot.indices);
          snapshot.geometry.index.needsUpdate = true;
        }

        snapshot.geometry.computeVertexNormals();
        snapshot.geometry.computeBoundingSphere();
      });
    }
    this.resetModel = restoreModel;

    function applyGrab(intersection, deltaX, deltaY) {
      const snapshot = meshSnapshots.get(intersection.object.geometry);
      if (!snapshot) {
        return;
      }

      const center = intersection.object.worldToLocal(intersection.point.clone());
      const radius = 0.3;
      const influence = new THREE.Vector3(deltaX * 0.0015, -deltaY * 0.0015, 0);
      for (let i = 0; i < snapshot.positions.length; i += 3) {
        const dx = snapshot.positions[i] - center.x;
        const dy = snapshot.positions[i + 1] - center.y;
        const dz = snapshot.positions[i + 2] - center.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance < radius) {
          const weight = Math.pow(1 - distance / radius, 2);
          snapshot.offsets[i] += influence.x * weight;
          snapshot.offsets[i + 1] += influence.y * weight;
          snapshot.offsets[i + 2] += influence.z * weight;
        }
      }
      updateGeometry(snapshot);
      scheduleRestore();
    }

    function applyChip(intersection) {
      const snapshot = meshSnapshots.get(intersection.object.geometry);
      if (!snapshot) {
        return;
      }

      const hitPoint = intersection.point.clone();
      const position = snapshot.geometry.attributes.position;
      const indices = snapshot.geometry.index;
      const faceCount = indices
        ? indices.array.length / 3
        : position.count / 3;
      const faceAt = (faceIndex) => {
        if (snapshot.chippedFaces.has(faceIndex)) {
          return null;
        }

        const vertexIndices = indices
          ? [
              indices.array[faceIndex * 3],
              indices.array[faceIndex * 3 + 1],
              indices.array[faceIndex * 3 + 2],
            ]
          : [faceIndex * 3, faceIndex * 3 + 1, faceIndex * 3 + 2];
        if (
          vertexIndices[0] === vertexIndices[1] &&
          vertexIndices[1] === vertexIndices[2]
        ) {
          return null;
        }
        const vertices = vertexIndices.map((vertexIndex) =>
          intersection.object.localToWorld(
            new THREE.Vector3().fromBufferAttribute(position, vertexIndex)
          )
        );
        const centroid = vertices[0]
          .clone()
          .add(vertices[1])
          .add(vertices[2])
          .multiplyScalar(1 / 3);
        return { faceIndex, vertexIndices, vertices, centroid };
      };

      let selectedFace =
        intersection.faceIndex >= 0 && intersection.faceIndex < faceCount
          ? faceAt(intersection.faceIndex)
          : null;
      if (!selectedFace) {
        let nearestDistance = Infinity;
        for (let faceIndex = 0; faceIndex < faceCount; faceIndex += 1) {
          const candidate = faceAt(faceIndex);
          if (!candidate) {
            continue;
          }
          const distance = candidate.centroid.distanceToSquared(hitPoint);
          if (distance < nearestDistance) {
            selectedFace = candidate;
            nearestDistance = distance;
          }
        }
      }

      if (!selectedFace) {
        return;
      }

      const { faceIndex, vertexIndices, vertices } = selectedFace;
      snapshot.chippedFaces.add(faceIndex);
      const localHitPoint = intersection.object.worldToLocal(hitPoint.clone());
      if (!snapshot.geometry.boundingSphere) {
        snapshot.geometry.computeBoundingSphere();
      }
      const dentRadius = Math.max(
        0.12,
        Math.min(0.32, snapshot.geometry.boundingSphere.radius * 0.18)
      );
      for (let i = 0; i < snapshot.positions.length; i += 3) {
        const dx = snapshot.positions[i] - localHitPoint.x;
        const dy = snapshot.positions[i + 1] - localHitPoint.y;
        const dz = snapshot.positions[i + 2] - localHitPoint.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance > 0 && distance < dentRadius) {
          const depth = Math.pow(1 - distance / dentRadius, 2) * 0.12;
          snapshot.offsets[i] -= (dx / distance) * depth;
          snapshot.offsets[i + 1] -= (dy / distance) * depth;
          snapshot.offsets[i + 2] -= (dz / distance) * depth;
        }
      }
      const fragmentCenter = vertices[0]
        .clone()
        .add(vertices[1])
        .add(vertices[2])
        .multiplyScalar(1 / 3);
      const fragmentGeometry = new THREE.BufferGeometry();
      fragmentGeometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          vertices.flatMap((vertex) => [
            vertex.x - fragmentCenter.x,
            vertex.y - fragmentCenter.y,
            vertex.z - fragmentCenter.z,
          ]),
          3
        )
      );
      fragmentGeometry.computeVertexNormals();
      const sourceMaterial = Array.isArray(intersection.object.material)
        ? intersection.object.material[
            intersection.face.materialIndex || 0
          ]
        : intersection.object.material;
      const fragmentMaterial = sourceMaterial.clone();
      const fragment = new THREE.Mesh(fragmentGeometry, fragmentMaterial);
      fragment.position.copy(fragmentCenter);
      mainScene.add(fragment);

      const normal = vertices[1]
        .clone()
        .sub(vertices[0])
        .cross(vertices[2].clone().sub(vertices[0]))
        .normalize();
      const towardCamera = mainCamera.position.clone().sub(hitPoint).normalize();
      if (normal.dot(towardCamera) < 0) {
        normal.negate();
      }
      const impactGroup = new THREE.Group();
      impactGroup.position.copy(hitPoint).addScaledVector(normal, 0.012);
      impactGroup.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        normal
      );
      const impactMaterial = new THREE.MeshBasicMaterial({
        color: 0x100d13,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const impactRingMaterial = new THREE.MeshBasicMaterial({
        color: 0x8c34ff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const impactSpot = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 16),
        impactMaterial
      );
      const impactRing = new THREE.Mesh(
        new THREE.RingGeometry(0.078, 0.105, 16),
        impactRingMaterial
      );
      impactGroup.add(impactSpot, impactRing);
      mainScene.add(impactGroup);

      if (indices) {
        const firstVertex = vertexIndices[0];
        indices.array[faceIndex * 3 + 1] = firstVertex;
        indices.array[faceIndex * 3 + 2] = firstVertex;
        indices.needsUpdate = true;
      } else {
        for (let vertexNumber = 1; vertexNumber < 3; vertexNumber += 1) {
          const offset = vertexIndices[vertexNumber] * 3;
          const firstOffset = vertexIndices[0] * 3;
          snapshot.offsets[offset] =
            position.array[firstOffset] - snapshot.positions[offset];
          snapshot.offsets[offset + 1] =
            position.array[firstOffset + 1] -
            snapshot.positions[offset + 1];
          snapshot.offsets[offset + 2] =
            position.array[firstOffset + 2] -
            snapshot.positions[offset + 2];
        }
      }
      updateGeometry(snapshot);
      crackEffects.push({
        mesh: fragment,
        velocity: normal.multiplyScalar(2.2).add(new THREE.Vector3(0, 0.9, 0)),
        angularVelocity: new THREE.Vector3(4, 5, 3),
        age: 0,
        lifetime: 2.5,
        geometries: [fragmentGeometry],
        materials: [fragmentMaterial],
      });
      crackEffects.push({
        mesh: impactGroup,
        velocity: null,
        age: 0,
        lifetime: 1.2,
        geometries: [impactSpot.geometry, impactRing.geometry],
        materials: [impactMaterial, impactRingMaterial],
      });
      scheduleRestore();
    }

    function updateCrackEffects(delta) {
      for (let i = crackEffects.length - 1; i >= 0; i -= 1) {
        const effect = crackEffects[i];
        effect.age += delta;
        const progress = effect.age / effect.lifetime;
        if (progress >= 1) {
          effect.mesh.parent.remove(effect.mesh);
          effect.geometries.forEach((geometry) => geometry.dispose());
          effect.materials.forEach((material) => material.dispose());
          crackEffects.splice(i, 1);
          continue;
        }

        if (effect.velocity) {
          effect.velocity.y -= 2.4 * delta;
          effect.mesh.position.addScaledVector(effect.velocity, delta);
          effect.mesh.rotation.x += effect.angularVelocity.x * delta;
          effect.mesh.rotation.y += effect.angularVelocity.y * delta;
          effect.mesh.rotation.z += effect.angularVelocity.z * delta;
        } else {
          effect.mesh.scale.setScalar(1 + progress * 0.65);
          effect.mesh.children.forEach((child) => {
            child.material.opacity = 0.95 * (1 - progress);
          });
        }
      }
    }

    function startMelt(intersection) {
      if (meltAge !== null || !intersection || !intersection.point) {
        return;
      }
      const meltOrigins = [];
      meshSnapshots.forEach((snapshot) => {
        const mesh = snapshot.meshes[0];
        if (!mesh) {
          return;
        }
        const worldQuaternion = new THREE.Quaternion();
        mesh.getWorldQuaternion(worldQuaternion);
        const localUp = new THREE.Vector3(0, 1, 0).applyQuaternion(
          worldQuaternion.clone().inverse()
        );
        const localPoint = mesh.worldToLocal(intersection.point.clone());
        const startHeight =
          localPoint.x * localUp.x +
          localPoint.y * localUp.y +
          localPoint.z * localUp.z;
        let minHeight = Infinity;
        let maxHeight = -Infinity;
        for (let i = 0; i < snapshot.positions.length; i += 3) {
          const vertexHeight =
            snapshot.positions[i] * localUp.x +
            snapshot.positions[i + 1] * localUp.y +
            snapshot.positions[i + 2] * localUp.z;
          minHeight = Math.min(minHeight, vertexHeight);
          maxHeight = Math.max(maxHeight, vertexHeight);
        }
        meltOrigins.push({
          snapshot,
          localUp,
          localPoint,
          startHeight,
          minHeight,
          maxHeight,
        });
      });

      if (!meltOrigins.length) {
        return;
      }

      let meltAnimationDuration = 0;
      meltOrigins.forEach(
        ({
          snapshot,
          localUp,
          localPoint,
          startHeight,
          minHeight,
          maxHeight,
        }) => {
          snapshot.meltAxis = localUp;
          snapshot.meltStartPoint = localPoint;
          snapshot.meltStartHeight = startHeight;
          snapshot.meltMinHeight = minHeight;
          snapshot.meltMaxHeight = maxHeight;

          const height = Math.max(maxHeight - minHeight, 0.001);
          for (let i = 0; i < snapshot.positions.length; i += 3) {
            const x = snapshot.positions[i];
            const y = snapshot.positions[i + 1];
            const z = snapshot.positions[i + 2];
            const vertexHeight =
              x * localUp.x + y * localUp.y + z * localUp.z;
            const vertexMeltStart = Math.max(
              0,
              ((startHeight - vertexHeight) / height) * meltTravelDuration
            );
            const deltaX = x - localPoint.x;
            const deltaY = y - localPoint.y;
            const deltaZ = z - localPoint.z;
            const verticalOffset =
              deltaX * localUp.x +
              deltaY * localUp.y +
              deltaZ * localUp.z;
            const horizontalDistance = Math.sqrt(
              Math.max(
                0,
                deltaX * deltaX +
                  deltaY * deltaY +
                  deltaZ * deltaZ -
                  verticalOffset * verticalOffset
              )
            );
            const radialDelay = (horizontalDistance / height) * 1.2;
            meltAnimationDuration = Math.max(
              meltAnimationDuration,
              vertexMeltStart + radialDelay + meltDurationPerVertex
            );
          }
        }
      );
      meltAge = 0;
      scheduleRestore(meltAnimationDuration * 1000 + meltResetDelay);
    }

    function updateMeltEffect(delta) {
      if (meltAge === null) {
        return;
      }

      meltAge += delta;
      meshSnapshots.forEach((snapshot) => {
        if (
          !snapshot.meltAxis ||
          !snapshot.meltStartPoint ||
          !Number.isFinite(snapshot.meltMinHeight) ||
          !Number.isFinite(snapshot.meltMaxHeight)
        ) {
          return;
        }
        const position = snapshot.geometry.attributes.position;
        const localUp = snapshot.meltAxis;
        const localDown = localUp.clone().negate();
        const bounds = snapshot.bounds;
        const localCenter = bounds.getCenter(new THREE.Vector3());
        const height = Math.max(
          snapshot.meltMaxHeight - snapshot.meltMinHeight,
          0.001
        );

        for (let i = 0; i < snapshot.positions.length; i += 3) {
          const x = snapshot.positions[i];
          const y = snapshot.positions[i + 1];
          const z = snapshot.positions[i + 2];
          const vertexHeight =
            x * localUp.x + y * localUp.y + z * localUp.z;
          const vertexMeltStart = Math.max(
            0,
            ((snapshot.meltStartHeight - vertexHeight) / height) *
              meltTravelDuration
          );
          const fromMeltStart = new THREE.Vector3(
            x - snapshot.meltStartPoint.x,
            y - snapshot.meltStartPoint.y,
            z - snapshot.meltStartPoint.z
          );
          const horizontalFromStart = fromMeltStart.addScaledVector(
            localUp,
            -fromMeltStart.dot(localUp)
          );
          const radialDelay =
            (horizontalFromStart.length() / height) * 1.2;
          const vertexProgress = Math.max(
            0,
            Math.min(
              1,
              (meltAge - vertexMeltStart - radialDelay) /
                meltDurationPerVertex
            )
          );
          const meltAmount =
            vertexProgress * vertexProgress * (3 - 2 * vertexProgress);
          const wobble =
            Math.sin(meltAge * 5 + x * 5 + z * 4) *
            height *
            0.01 *
            meltAmount *
            (1 - meltAmount);
          const spread = 0.08 * meltAmount;
          const fromCenter = new THREE.Vector3(
            x - localCenter.x,
            y - localCenter.y,
            z - localCenter.z
          );
          const horizontal = fromCenter.addScaledVector(
            localUp,
            -fromCenter.dot(localUp)
          );
          const downwardAmount = Math.max(
            0,
            Math.min(
              vertexHeight - snapshot.meltMinHeight,
              height * 0.72 * meltAmount + wobble
            )
          );
          const displacement = horizontal
            .multiplyScalar(spread)
            .addScaledVector(localDown, downwardAmount);
          snapshot.offsets[i] = displacement.x;
          snapshot.offsets[i + 1] = displacement.y;
          snapshot.offsets[i + 2] = displacement.z;
        }

        updateGeometry(snapshot);
        position.needsUpdate = true;
      });
    }

    function onPointerDown(event) {
      if (thisScene.state.mode === "click") {
        return;
      }

      activePointer = event.pointerId;
      previousPointer = {
        x: event.clientX,
        y: event.clientY,
      };
      canvas.setPointerCapture(event.pointerId);
      if (thisScene.state.mode === "melt") {
        const intersection = getIntersection(event);
        startMelt(intersection);
      } else if (thisScene.state.mode === "crack") {
        const intersection = getIntersection(event);
        if (intersection) {
          applyChip(intersection);
        }
        crackInterval = window.setInterval(() => {
          const currentIntersection = getIntersection(previousPointer);
          if (currentIntersection) {
            applyChip(currentIntersection);
          }
        }, 250);
      }
    }

    function onPointerMove(event) {
      if (thisScene.state.mode === "click") {
        return;
      }

      if (activePointer === event.pointerId) {
        const intersection = getIntersection(event);
        if (
          thisScene.state.mode === "grab" &&
          intersection &&
          previousPointer
        ) {
          applyGrab(
            intersection,
            event.clientX - previousPointer.x,
            event.clientY - previousPointer.y
          );
        }
        previousPointer = {
          x: event.clientX,
          y: event.clientY,
        };
      }
    }

    function onPointerUp(event) {
      if (activePointer !== event.pointerId) {
        return;
      }
      activePointer = null;
      previousPointer = null;
      window.clearInterval(crackInterval);
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    // ASCII Effect

    const fontLoader = new THREE.TextureLoader();
    const fontFile = require("../../assets/font.png");
    const tFont = fontLoader.load(fontFile);
    tFont.minFilter = THREE.NearestFilter;
    tFont.magFilter = THREE.NearestFilter;

    //Animations:

    //Rotate

    //effect composer
    var composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(mainScene, mainCamera));

    const sobelPass = new ShaderPass(SobelOperatorShader);
    sobelPass.uniforms["resolution"].value.x =
      window.innerWidth * window.devicePixelRatio;
    sobelPass.uniforms["resolution"].value.y =
      window.innerHeight * window.devicePixelRatio;
    //composer.addPass(sobelPass);
    if (this.props.shaders === true) {
      const afterimagePass = new AfterimagePass();
      afterimagePass.uniforms["damp"].value = 0.98;
      composer.addPass(afterimagePass);

      const dotPass = new DotScreenPass();
      composer.addPass(dotPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        1.5,
        0.4,
        0.85
      );
      bloomPass.threshold = 0.25;
      bloomPass.strength = 2;
      bloomPass.radius = 0.2;

      composer.addPass(bloomPass);

      const ripplePass = new ShaderPass(RippleShader());
      ripplePass.uniforms.tRipple.value = rippleTexture;
      ripplePass.needsSwap = false;
      composer.addPass(ripplePass);
    }
    // Handle Window Resize

    let rendererInitialized = false;
    let lastRendererWidth = window.innerWidth;

    function resizeRenderer() {
      const isMobileViewport = window.innerWidth <= 700;
      if (
        rendererInitialized &&
        isMobileViewport &&
        window.innerWidth === lastRendererWidth
      ) {
        return;
      }

      lastRendererWidth = window.innerWidth;
      rendererInitialized = true;
      const viewportHeight = window.innerHeight;
      rippleCanvas.width = rippleCanvas.style.width = window.innerWidth;
      rippleCanvas.height = rippleCanvas.style.height = viewportHeight;

      if (window.innerWidth <= 400) {
        modelContainer.position.x = mainCamera.position.x;
        modelContainer.position.y = -0.16;
        mainCamera.position.z = 15;
        mainCamera.position.y = 0.2;
        renderer.setSize(window.innerWidth, window.innerHeight);
        mainCamera.aspect = window.innerWidth / viewportHeight;
        mainCamera.updateProjectionMatrix();
      } else {
        modelContainer.position.x = mainCamera.position.x;
        modelContainer.position.y =
          window.innerWidth <= 700 ? -0.06 : 0;
        renderer.setSize(window.innerWidth, window.innerHeight);
        mainCamera.aspect = window.innerWidth / viewportHeight;
        mainCamera.updateProjectionMatrix();
      }
    }
    window.addEventListener("resize", resizeRenderer);

    // Render Scene
    resizeRenderer();
    const clock = new THREE.Clock();

    var stopRendering = (af) => {
      cancelAnimationFrame(af);
      isRendering = false;
    };

    function render() {
      const delta = clock.getDelta();

      // Render with composer effects (un comment code below)
      //=============================
      renderRipples(delta);
      updateMeltEffect(delta);
      updateCrackEffects(delta);
      if (!thisScene.rotationPaused && meltAge === null) {
        rotationTime += delta;
        const leftLimit = -0.55;
        const rightLimit = 0.25;
        const rotationRange = rightLimit - leftLimit;
        const rotationTravel =
          (rotationTime * 0.08 + rotationRange + rightLimit) %
          (rotationRange * 2);
        modelContainer.rotation.y =
          rotationTravel <= rotationRange
            ? leftLimit + rotationTravel
            : rightLimit - (rotationTravel - rotationRange);
      }

      renderer.setRenderTarget(renderTarget);
      renderer.render(mainScene, mainCamera);

      renderer.setRenderTarget(null);
      composer.render();
      //==============================
      animationFrame = requestAnimationFrame(render);

      isRendering = true;
      //Render with ascii effect (un comment code below)
      //==============================
      //effect.render(mainScene, mainCamera);
      //==============================
    }
    render();

    const onScroll = () => {
      var scrollPosition = window.scrollY;

      //element is almost about to be visible, time to start rendering
      if (scrollPosition < window.innerHeight - 150) {
        if (!isRendering) {
          render();
        } else {
          //wait until everythingIsLoaded is true
        }
        //element is not visible, stop rendering
      } else {
        //need to stop rendering here!
        //this doesn't work, dunno how to do this
        if (animationFrame) {
          stopRendering(animationFrame);
        }
      }
    };
    window.addEventListener("scroll", onScroll);

    this.cleanup = () => {
      window.clearTimeout(resetTimer);
      window.clearInterval(crackInterval);
      restoreModel();
      this.resetModel = null;
      window.removeEventListener("resize", resizeRenderer);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("click", addRipple);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      window.cancelAnimationFrame(animationFrame);
      renderer.dispose();
      composer.renderTarget1.dispose();
      composer.renderTarget2.dispose();
      composer.copyPass.material.dispose();
      composer.passes.forEach((pass) => {
        if (typeof pass.dispose === "function") {
          pass.dispose();
        }
        if (pass.material) {
          pass.material.dispose();
        }
        if (pass.shaderMaterial) {
          pass.shaderMaterial.dispose();
        }
        if (pass.copyFsQuad) {
          pass.copyFsQuad.material.dispose();
        }
        if (pass.textureComp) {
          pass.textureComp.dispose();
        }
        if (pass.textureOld) {
          pass.textureOld.dispose();
        }
        if (pass.materialHighPassFilter) {
          pass.materialHighPassFilter.dispose();
        }
        if (pass.separableBlurMaterials) {
          pass.separableBlurMaterials.forEach((material) => material.dispose());
        }
        if (pass.compositeMaterial) {
          pass.compositeMaterial.dispose();
        }
        if (pass.blendMaterial) {
          pass.blendMaterial.dispose();
        }
      });
      renderTarget.dispose();
      depthTexture.dispose();
      rippleTexture.dispose();
    };
  }

  componentWillUnmount() {
    if (this.cleanup) {
      this.cleanup();
    }
  }
  // === THREE.JS EXAMPLE CODE END ===
  render() {
    const modes = [
      { id: "click", label: "Click" },
      { id: "grab", label: "Grab" },
      { id: "crack", label: "Impact" },
      { id: "melt", label: "Melt" },
    ];
    const descriptions = {
      click: "Click the model to create ripples.",
      grab: "Drag the model to pull and deform it.",
      crack: "Press or drag to chip the model with impact.",
      melt: "Click the model to melt it. It resets 3 seconds after melting.",
    };

    return (
      <div className="bust3d-widget">
        <div className="bust3d-canvas" ref={(ref) => (this.mount = ref)} />
        <div className="bust3d-mobile-controls">
          <button
            type="button"
            className="bust3d-scroll-down"
            onClick={this.props.onScrollDown}
          >
            SCROLL DOWN ↓
          </button>
          <div className="bust3d-mode-panel">
            <div className="bust3d-panel-header">
              <span>FRANK_LENOCI.OBJ</span>
              <span className="bust3d-panel-tag" aria-hidden="true">
                [ INPUT ]
              </span>
              <button
                type="button"
                className="bust3d-panel-toggle"
                aria-expanded={this.state.isModePanelOpen}
                onClick={this.toggleModePanel}
              >
                {this.state.isModePanelOpen ? "[ − ]" : "[ + ]"}
              </button>
            </div>
            {this.state.isModePanelOpen && (
              <div className="bust3d-mode-options">
                <div
                  className="bust3d-mode-buttons"
                  role="group"
                  aria-label="3D model interaction mode"
                >
                  {modes.map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      className={
                        this.state.mode === mode.id ? "bust3d-mode-active" : ""
                      }
                      aria-pressed={this.state.mode === mode.id}
                      onClick={() => this.handleModeChange(mode.id)}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="bust3d-rotation-toggle"
                  aria-pressed={this.state.isRotationPaused}
                  onClick={this.toggleRotation}
                >
                  {this.state.isRotationPaused
                    ? "Resume rotation"
                    : "Pause rotation"}
                </button>
                <p aria-live="polite">
                  {descriptions[this.state.mode]}{" "}
                  {this.state.mode !== "click" &&
                    this.state.mode !== "melt" &&
                    "Changes reset after 3 seconds of inactivity."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ThreeDScene;
