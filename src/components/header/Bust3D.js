import React from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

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
      visualEffect: "default",
      isModePanelOpen: true,
      isRotationPaused: false,
      modelLoadStatus: "loading",
      modelLoadProgress: null,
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

  handleVisualEffectChange = (visualEffect) => {
    if (this.state.visualEffect !== visualEffect) {
      this.setState({ visualEffect });
      if (this.setGalleryVisualEffect) {
        this.setGalleryVisualEffect(visualEffect);
      }
    }
  };

  // Create Scene + Camera
  componentDidMount() {
    const mainScene = new THREE.Scene();
    const OCCLUSION_LAYER = 1;
    const isGallery = this.props.presentation === "gallery";
    const getRenderSize = () => {
      if (!isGallery) {
        return { width: window.innerWidth, height: window.innerHeight };
      }

      const bounds = this.mount.getBoundingClientRect();
      return {
        width: Math.max(1, Math.round(bounds.width)),
        height: Math.max(1, Math.round(bounds.height)),
      };
    };
    const initialSize = getRenderSize();
    const isGithubSkyline = this.props.object === "phr-nk_2020.glb";
    const initialCameraDistance = isGallery ? 7.5 : 15;
    const galleryCameraFov = isGithubSkyline ? 20 : 34;
    const isThaliaHall = this.props.object === "thalia_hall_no_bg_reduced.glb";
    const isSchubasTavern = this.props.object === "schubas_tavern_v5.glb";
    const isBrightenedGalleryModel =
      isThaliaHall || isSchubasTavern || isGithubSkyline;
    const needsGalleryNeutralFill =
      isGallery &&
      [
        "frankface2.glb",
        "vic_theater.glb",
        "empty_bottle_building_no_bg_reduced.glb",
        "thalia_hall_no_bg_reduced.glb",
      ].includes(this.props.object);

    var isRendering;
    var animationFrame;
    let crackInterval;
    let resetTimer;
    let rotationTime = 0;

    const mainCamera = new THREE.PerspectiveCamera(
      isGallery ? galleryCameraFov : 3,
      initialSize.width / initialSize.height,
      1,
      50
    );
    mainCamera.position.z = initialCameraDistance;
    mainCamera.position.y = isGallery ? 0.1 : 0.3;
    mainCamera.position.x = -0.03;
    const occlusionCamera = mainCamera.clone();
    occlusionCamera.layers.set(OCCLUSION_LAYER);

    // The gallery adds broad neutral light so varied model materials remain visible.
    const ambientLight = new THREE.AmbientLight(
      0xffffff,
      isGallery
        ? isBrightenedGalleryModel
          ? 1.0
          : needsGalleryNeutralFill
            ? 0.4
            : 0.2
        : 0
    );
    ambientLight.layers.enable(OCCLUSION_LAYER);
    mainScene.add(ambientLight);

    const hemisphereLight = new THREE.HemisphereLight(
      0xe8f5ff,
      0x263b38,
      isGallery
        ? isBrightenedGalleryModel
          ? 0.55
          : needsGalleryNeutralFill
            ? 0.2
            : 0.15
        : 0
    );
    hemisphereLight.layers.enable(OCCLUSION_LAYER);
    mainScene.add(hemisphereLight);

    const galleryKeyLight = new THREE.DirectionalLight(
      0xffffff,
      isGallery ? 0.9 : 0
    );
    galleryKeyLight.layers.enable(OCCLUSION_LAYER);
    galleryKeyLight.position.set(-3, 5, 6);
    if (isGallery) {
      galleryKeyLight.castShadow = true;
      galleryKeyLight.shadow.mapSize.set(1024, 1024);
      galleryKeyLight.shadow.camera.left = -3;
      galleryKeyLight.shadow.camera.right = 3;
      galleryKeyLight.shadow.camera.top = 3;
      galleryKeyLight.shadow.camera.bottom = -3;
      galleryKeyLight.shadow.camera.near = 0.1;
      galleryKeyLight.shadow.camera.far = 20;
      galleryKeyLight.shadow.bias = -0.0005;
      galleryKeyLight.shadow.normalBias = 0.02;
    }
    mainScene.add(galleryKeyLight);

    const galleryFillLight = new THREE.DirectionalLight(
      isBrightenedGalleryModel ? 0xffffff : 0xc5f5ff,
      isGallery ? (isBrightenedGalleryModel ? 0.75 : 0.12) : 0
    );
    galleryFillLight.layers.enable(OCCLUSION_LAYER);
    galleryFillLight.position.set(4, 1, 3);
    mainScene.add(galleryFillLight);

    const backLight = new THREE.PointLight(0x1b03a3, isGallery ? 0 : 3, 25);
    backLight.layers.enable(OCCLUSION_LAYER);
    backLight.position.set(0, 4, 1);
    mainScene.add(backLight);

    const fillLight = new THREE.PointLight(0x0ee3ff, isGallery ? 0 : 0.5, 20);
    fillLight.layers.enable(OCCLUSION_LAYER);
    fillLight.position.set(0, 0.55, 1.5);
    mainScene.add(fillLight);

    const keyLight = new THREE.PointLight(0x00a698, isGallery ? 0 : 2, 2);
    keyLight.layers.enable(OCCLUSION_LAYER);
    keyLight.position.set(0, 4, 0);
    mainScene.add(keyLight);

    // Create Renderer

    const renderer = new THREE.WebGLRenderer();
    if (isGallery) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.setSize(initialSize.width, initialSize.height);

    //asccii effect
    const effect = new AsciiEffect(renderer, " .:-=+*10 ", {
      invert: false,
    });
    effect.setSize(initialSize.width, initialSize.height);
    effect.domElement.style.color = "green";
    effect.domElement.style.backgroundColor = "black";

    //mount for ascii effect
    //this.mount.appendChild(effect.domElement);

    //mount for composer effects
    this.mount.appendChild(renderer.domElement);

    // Load 3D Model

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(`${process.env.PUBLIC_URL}/draco/`);
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    const modelContainer = new THREE.Group();
    modelContainer.layers.enable(OCCLUSION_LAYER);
    mainScene.add(modelContainer);
    const meshSnapshots = new Map();
    const crackEffects = [];
    let modelLoadActive = true;
    let meltAge = null;
    const meltTravelDuration = 4.5;
    const meltDurationPerVertex = 2.8;
    const meltResetDelay = 3000;

    loader.load(
      "./" + this.props.object,
      (gltf) => {
        if (!modelLoadActive) {
          return;
        }

        // Add default mesh
        if (isGallery) {
          gltf.scene.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(gltf.scene);
          const center = bounds.getCenter(new THREE.Vector3());
          const size = bounds.getSize(new THREE.Vector3());
          const maxDimension = Math.max(size.x, size.y, size.z);
          if (maxDimension > 0) {
            gltf.scene.position.sub(center);
            modelContainer.scale.setScalar(3 / maxDimension);
          }
        }
        modelContainer.add(gltf.scene);
        gltf.scene.traverse((node) => {
          if (!node.isMesh) {
            return;
          }

          if (isGallery) {
            node.castShadow = true;
            node.receiveShadow = true;
          }

          if (isBrightenedGalleryModel) {
            const materials = Array.isArray(node.material)
              ? node.material
              : [node.material];
            materials.forEach((material) => {
              if (material.isMeshStandardMaterial) {
                material.emissive.setHex(
                  isGithubSkyline ? 0xffffff : 0x808080
                );
                material.emissiveIntensity = isGithubSkyline ? 0.45 : 0.8;
              }
            });
          }

          if (
            this.props.object === "vic_theater.glb" ||
            this.props.object === "empty_bottle_building_no_bg_reduced.glb"
          ) {
            node.geometry.computeVertexNormals();
            node.material = new THREE.MeshLambertMaterial({
              color: 0x888888,
              side: THREE.DoubleSide,
            });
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
        this.setState({
          modelLoadStatus: "loaded",
          modelLoadProgress: 100,
        });
      },
      (event) => {
        if (modelLoadActive && event.lengthComputable && event.total > 0) {
          this.setState({
            modelLoadProgress: Math.min(
              100,
              Math.round((event.loaded / event.total) * 100)
            ),
          });
        }
      },
      (error) => {
        console.error(`Failed to load 3D model "${this.props.object}".`, error);
        if (modelLoadActive) {
          this.setState({
            modelLoadStatus: "error",
            modelLoadProgress: null,
          });
        }
      }
    );
    modelContainer.rotation.y = 0;
    modelContainer.position.x = mainCamera.position.x;

    const renderTarget = new THREE.WebGLRenderTarget(
      initialSize.width,
      initialSize.height
    );

    const depthTexture = new THREE.DepthTexture();
    depthTexture.type = THREE.UnsignedShortType;
    renderTarget.depthTexture = depthTexture;

    // Ripple Effect

    const RIPPLE_SPEED = 0.3;
    const RIPPLE_PEAK = 0.2;

    const ripples = [];
    const rippleCanvas = document.createElement("canvas");
    rippleCanvas.width = rippleCanvas.style.width = initialSize.width;
    rippleCanvas.height = rippleCanvas.style.height = initialSize.height;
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
      if (thisScene.state.mode !== "click" || suppressRippleClick) {
        suppressRippleClick = false;
        window.clearTimeout(suppressRippleTimer);
        return;
      }

      const bounds = canvas.getBoundingClientRect();
      ripples.push({
        age: 0,
        position: new THREE.Vector2(
          event.clientX - bounds.left,
          event.clientY - bounds.top
        ),
        color: new THREE.Vector2(
          ((event.clientX - bounds.left) / bounds.width) * 255,
          ((event.clientY - bounds.top) / bounds.height) * 255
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
    const galleryPointers = new Map();
    let galleryRotatePointer = null;
    let galleryPinchDistance = null;
    let galleryDragStart = null;
    let galleryDragMoved = false;
    let suppressRippleClick = false;
    let suppressRippleTimer;

    function setGalleryZoom(distance) {
      const zoomedDistance = THREE.MathUtils.clamp(distance, 3.5, 14);
      mainCamera.position.z = zoomedDistance;
      occlusionCamera.position.z = zoomedDistance;
    }

    function getGalleryPointerDistance() {
      const pointers = Array.from(galleryPointers.values());
      if (pointers.length < 2) {
        return null;
      }

      return Math.hypot(
        pointers[0].x - pointers[1].x,
        pointers[0].y - pointers[1].y
      );
    }

    function onGalleryWheel(event) {
      if (!isGallery) {
        return;
      }

      event.preventDefault();
      setGalleryZoom(mainCamera.position.z * Math.exp(event.deltaY * 0.001));
    }

    function onGalleryContextMenu(event) {
      if (isGallery) {
        event.preventDefault();
      }
    }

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
      window.clearTimeout(suppressRippleTimer);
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
      if (isGallery) {
        galleryPointers.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });

        if (galleryPointers.size >= 2) {
          galleryRotatePointer = null;
          galleryDragStart = null;
          galleryPinchDistance = getGalleryPointerDistance();
          event.preventDefault();
          canvas.setPointerCapture(event.pointerId);
          return;
        }

        const isGalleryRotateGesture =
          event.button === 2 ||
          event.shiftKey ||
          (thisScene.state.mode === "click" && event.button === 0);
        if (isGalleryRotateGesture) {
          galleryRotatePointer = event.pointerId;
          galleryDragStart = {
            x: event.clientX,
            y: event.clientY,
          };
          galleryDragMoved = false;
          canvas.setPointerCapture(event.pointerId);
          if (event.button === 2 || event.shiftKey) {
            event.preventDefault();
          }
          return;
        }
      }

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
      if (isGallery && galleryPointers.has(event.pointerId)) {
        galleryPointers.set(event.pointerId, {
          x: event.clientX,
          y: event.clientY,
        });

        if (galleryPointers.size >= 2) {
          const distance = getGalleryPointerDistance();
          if (distance && galleryPinchDistance) {
            setGalleryZoom(
              mainCamera.position.z * (galleryPinchDistance / distance)
            );
            galleryPinchDistance = distance;
          }
          event.preventDefault();
          return;
        }

        if (galleryRotatePointer === event.pointerId && galleryDragStart) {
          const deltaX = event.clientX - galleryDragStart.x;
          const deltaY = event.clientY - galleryDragStart.y;
          if (Math.abs(deltaX) + Math.abs(deltaY) > 3) {
            galleryDragMoved = true;
            thisScene.rotationPaused = true;
            if (!thisScene.state.isRotationPaused) {
              thisScene.setState({ isRotationPaused: true });
            }
          }

          if (galleryDragMoved) {
            modelContainer.rotation.y += deltaX * 0.008;
            modelContainer.rotation.x = THREE.MathUtils.clamp(
              modelContainer.rotation.x + deltaY * 0.006,
              -0.7,
              0.7
            );
            galleryDragStart = {
              x: event.clientX,
              y: event.clientY,
            };
            event.preventDefault();
          }
          return;
        }
      }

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
      if (isGallery && galleryPointers.has(event.pointerId)) {
        galleryPointers.delete(event.pointerId);
        if (galleryRotatePointer === event.pointerId) {
          if (galleryDragMoved) {
            suppressRippleClick = true;
            window.clearTimeout(suppressRippleTimer);
            suppressRippleTimer = window.setTimeout(() => {
              suppressRippleClick = false;
            }, 0);
          }
          galleryRotatePointer = null;
          galleryDragStart = null;
          galleryDragMoved = false;
        }
        galleryPinchDistance =
          galleryPointers.size >= 2 ? getGalleryPointerDistance() : null;
      }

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
    canvas.addEventListener("wheel", onGalleryWheel, { passive: false });
    canvas.addEventListener("contextmenu", onGalleryContextMenu);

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
    let galleryVisualPass = null;
    composer.addPass(new RenderPass(mainScene, mainCamera));

    const sobelPass = new ShaderPass(SobelOperatorShader);
    sobelPass.uniforms["resolution"].value.x =
      initialSize.width * window.devicePixelRatio;
    sobelPass.uniforms["resolution"].value.y =
      initialSize.height * window.devicePixelRatio;
    //composer.addPass(sobelPass);
    if (this.props.shaders === true) {
      if (isGallery) {
        galleryVisualPass = new ShaderPass({
          uniforms: {
            tDiffuse: { value: null },
            effect: { value: 0 },
            time: { value: 0 },
            resolution: {
              value: new THREE.Vector2(initialSize.width, initialSize.height),
            },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform sampler2D tDiffuse;
            uniform float effect;
            uniform float time;
            uniform vec2 resolution;
            varying vec2 vUv;

            float random(vec2 st) {
              return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453);
            }

            void main() {
              vec2 uv = vUv;
              vec3 source = texture2D(tDiffuse, uv).rgb;

              if (effect < 0.5) {
                gl_FragColor = vec4(source, 1.0);
              } else if (effect < 1.5) {
                vec2 cells = max(resolution / 9.0, vec2(1.0));
                vec2 cellUv = fract(uv * cells) - 0.5;
                vec2 sampleUv = (floor(uv * cells) + 0.5) / cells;
                vec3 sampled = texture2D(tDiffuse, sampleUv).rgb;
                float brightness = dot(sampled, vec3(0.299, 0.587, 0.114));
                float glyph = floor(brightness * 5.0);
                float dotGlyph = 1.0 - step(0.13, length(cellUv));
                float colonGlyph = max(
                  1.0 - step(0.11, length(cellUv - vec2(0.0, 0.2))),
                  1.0 - step(0.11, length(cellUv - vec2(0.0, -0.2)))
                );
                float plusGlyph = max(
                  1.0 - step(0.065, abs(cellUv.x)),
                  1.0 - step(0.065, abs(cellUv.y))
                );
                float hashGlyph = max(
                  max(
                    1.0 - step(0.055, abs(cellUv.x - 0.2)),
                    1.0 - step(0.055, abs(cellUv.x + 0.2))
                  ),
                  max(
                    1.0 - step(0.055, abs(cellUv.y - 0.2)),
                    1.0 - step(0.055, abs(cellUv.y + 0.2))
                  )
                );
                float ringGlyph = 1.0 - smoothstep(
                  0.035,
                  0.075,
                  abs(length(cellUv) - 0.24)
                );
                float glyphMask = dotGlyph;
                glyphMask = mix(glyphMask, colonGlyph, step(1.0, glyph));
                glyphMask = mix(glyphMask, plusGlyph, step(2.0, glyph));
                glyphMask = mix(glyphMask, hashGlyph, step(3.0, glyph));
                glyphMask = mix(glyphMask, max(hashGlyph, ringGlyph), step(4.0, glyph));
                glyphMask *= step(0.06, brightness);
                vec3 ink = vec3(0.68, 1.0, 0.84);
                gl_FragColor = vec4(ink * glyphMask, 1.0);
              } else if (effect < 2.5) {
                vec3 graded = texture2D(tDiffuse, uv).rgb;
                float luminance = dot(graded, vec3(0.299, 0.587, 0.114));
                graded = mix(vec3(luminance), graded, 0.72);
                graded = (graded - 0.5) * 1.12 + 0.5;

                float shadowWeight = 1.0 - smoothstep(0.08, 0.62, luminance);
                float highlightWeight = smoothstep(0.28, 0.88, luminance);
                float midtoneWeight =
                  smoothstep(0.12, 0.42, luminance) *
                  (1.0 - smoothstep(0.56, 0.86, luminance));
                vec3 shadowTint = vec3(0.12, 0.72, 1.35);
                vec3 neonTint = vec3(1.45, 0.38, 1.2);
                vec3 highlightTint = vec3(1.45, 0.72, 1.3);
                graded = mix(graded, graded * shadowTint * 1.45, shadowWeight * 0.58);
                graded = mix(graded, graded * neonTint, midtoneWeight * 0.38);
                graded = mix(graded, graded * highlightTint, highlightWeight * 0.42);

                vec2 glowStep = 2.5 / resolution;
                float neighboringLight = max(
                  max(
                    dot(texture2D(tDiffuse, uv + vec2(glowStep.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114)),
                    dot(texture2D(tDiffuse, uv - vec2(glowStep.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114))
                  ),
                  max(
                    dot(texture2D(tDiffuse, uv + vec2(0.0, glowStep.y)).rgb, vec3(0.299, 0.587, 0.114)),
                    dot(texture2D(tDiffuse, uv - vec2(0.0, glowStep.y)).rgb, vec3(0.299, 0.587, 0.114))
                  )
                );
                float neonEdge = smoothstep(0.04, 0.32, neighboringLight - luminance) *
                  smoothstep(0.2, 0.58, neighboringLight);
                vec3 neonGlow = mix(
                  vec3(0.08, 0.82, 1.0),
                  vec3(1.0, 0.08, 0.62),
                  smoothstep(0.18, 0.82, uv.x)
                );
                graded += neonGlow * neonEdge * 0.75;

                float grain = random(floor(uv * resolution * 0.45) + floor(time * 12.0));
                graded += (grain - 0.5) * 0.025;
                float vignette = 1.0 - smoothstep(0.28, 0.82, length((uv - 0.5) * vec2(1.0, 0.82)));
                graded *= mix(0.72, 1.0, vignette);
                gl_FragColor = vec4(clamp(graded, 0.0, 1.0), 1.0);
              } else {
                float band = step(0.985, fract(uv.y * 16.0 + time * 0.32));
                float glitch = step(
                  0.994,
                  random(vec2(floor(uv.y * 90.0), floor(time * 8.0)))
                );
                vec2 shiftedUv = uv;
                shiftedUv.x += (band + glitch) * 0.012;
                vec3 hologram = texture2D(tDiffuse, shiftedUv).rgb;
                float luminance = dot(hologram, vec3(0.299, 0.587, 0.114));
                float scanline = 0.82 + 0.18 * sin(uv.y * resolution.y * 0.9 + time * 2.0);
                float vignette = 1.0 - smoothstep(0.2, 0.95, length(uv - 0.5));
                vec3 cyan = vec3(0.3, 0.95, 1.0) * luminance;
                cyan += vec3(0.05, 0.3, 0.38) * band;
                cyan *= scanline * mix(0.72, 1.0, vignette);
                gl_FragColor = vec4(cyan, 1.0);
              }
            }
          `,
        });
        composer.addPass(galleryVisualPass);
        const hologramAfterimagePass = new AfterimagePass();
        hologramAfterimagePass.uniforms.damp.value = 0.94;
        hologramAfterimagePass.enabled = false;
        composer.addPass(hologramAfterimagePass);

        const hologramDotPass = new DotScreenPass();
        hologramDotPass.enabled = false;
        composer.addPass(hologramDotPass);

        const hologramBloomPass = new UnrealBloomPass(
          new THREE.Vector2(initialSize.width, initialSize.height),
          0.85,
          0.2,
          0.25
        );
        hologramBloomPass.threshold = 0.25;
        hologramBloomPass.strength = 0.85;
        hologramBloomPass.radius = 0.2;
        hologramBloomPass.enabled = false;
        composer.addPass(hologramBloomPass);

        const visualEffectIds = {
          default: 0,
          ascii: 1,
          cyberpunk: 2,
          hologram: 3,
        };
        this.setGalleryVisualEffect = (visualEffect) => {
          galleryVisualPass.uniforms.effect.value =
            visualEffectIds[visualEffect];
          const isHologram = visualEffect === "hologram";
          hologramAfterimagePass.enabled = isHologram;
          hologramDotPass.enabled = isHologram;
          hologramBloomPass.enabled = isHologram;
        };
        this.setGalleryVisualEffect(this.state.visualEffect);
      }

      if (!isGallery) {
        const afterimagePass = new AfterimagePass();
        afterimagePass.uniforms["damp"].value = 0.98;
        composer.addPass(afterimagePass);

        const dotPass = new DotScreenPass();
        composer.addPass(dotPass);

        const bloomPass = new UnrealBloomPass(
          new THREE.Vector2(initialSize.width, initialSize.height),
          1.5,
          0.4,
          0.85
        );
        bloomPass.threshold = 0.25;
        bloomPass.strength = 2;
        bloomPass.radius = 0.2;

        composer.addPass(bloomPass);
      }

      const ripplePass = new ShaderPass(RippleShader());
      ripplePass.uniforms.tRipple.value = rippleTexture;
      ripplePass.needsSwap = false;
      composer.addPass(ripplePass);
    }
    // Handle Window Resize

    let rendererInitialized = false;
    let lastRendererWidth = isGallery ? initialSize.width : window.innerWidth;
    let lastRendererHeight = isGallery ? initialSize.height : window.innerHeight;

    function resizeRenderer() {
      const renderSize = getRenderSize();
      const isMobileViewport = window.innerWidth <= 700;
      if (
        rendererInitialized &&
        !isGallery &&
        isMobileViewport &&
        window.innerWidth === lastRendererWidth
      ) {
        return;
      }

      if (
        rendererInitialized &&
        isGallery &&
        renderSize.width === lastRendererWidth &&
        renderSize.height === lastRendererHeight
      ) {
        return;
      }

      lastRendererWidth = isGallery ? renderSize.width : window.innerWidth;
      lastRendererHeight = isGallery ? renderSize.height : window.innerHeight;
      rendererInitialized = true;
      const viewportWidth = renderSize.width;
      const viewportHeight = renderSize.height;
      rippleCanvas.width = rippleCanvas.style.width = viewportWidth;
      rippleCanvas.height = rippleCanvas.style.height = viewportHeight;
      renderTarget.setSize(viewportWidth, viewportHeight);
      composer.setSize(viewportWidth, viewportHeight);
      if (galleryVisualPass) {
        galleryVisualPass.uniforms.resolution.value.set(
          viewportWidth,
          viewportHeight
        );
      }
      sobelPass.uniforms["resolution"].value.set(
        viewportWidth * window.devicePixelRatio,
        viewportHeight * window.devicePixelRatio
      );

      if (!isGallery && window.innerWidth <= 400) {
        modelContainer.position.x = mainCamera.position.x;
        modelContainer.position.y = -0.16;
        mainCamera.position.z = 15;
        mainCamera.position.y = 0.2;
        renderer.setSize(viewportWidth, viewportHeight);
        mainCamera.aspect = viewportWidth / viewportHeight;
        mainCamera.updateProjectionMatrix();
      } else {
        modelContainer.position.x = isGallery ? 0 : mainCamera.position.x;
        modelContainer.position.y = isGallery
          ? 0
          : window.innerWidth <= 700
            ? -0.06
            : 0;
        renderer.setSize(viewportWidth, viewportHeight);
        mainCamera.aspect = viewportWidth / viewportHeight;
        mainCamera.updateProjectionMatrix();
      }
    }
    window.addEventListener("resize", resizeRenderer);
    let resizeObserver;
    if (isGallery && "ResizeObserver" in window) {
      resizeObserver = new window.ResizeObserver(resizeRenderer);
      resizeObserver.observe(this.mount);
    }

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
      if (isGallery && composer.passes.length > 1) {
        const visualPass = composer.passes[1];
        if (visualPass.uniforms.time) {
          visualPass.uniforms.time.value += delta;
        }
      }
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
    const onScroll = () => {
      if (isGallery) {
        const bounds = this.mount.getBoundingClientRect();
        const isInView =
          bounds.bottom > 0 && bounds.top < window.innerHeight;
        if (isInView && !isRendering) {
          render();
        } else if (!isInView && isRendering && animationFrame) {
          stopRendering(animationFrame);
        }
        return;
      }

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
    if (isGallery) {
      onScroll();
    } else {
      render();
    }

    this.cleanup = () => {
      modelLoadActive = false;
      window.clearTimeout(resetTimer);
      window.clearInterval(crackInterval);
      dracoLoader.dispose();
      restoreModel();
      this.resetModel = null;
      this.setGalleryVisualEffect = null;
      galleryVisualPass = null;
      window.removeEventListener("resize", resizeRenderer);
      window.removeEventListener("scroll", onScroll);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      canvas.removeEventListener("click", addRipple);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onGalleryWheel);
      canvas.removeEventListener("contextmenu", onGalleryContextMenu);
      galleryPointers.clear();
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
    const isGallery = this.props.presentation === "gallery";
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
    const visualEffects = [
      { id: "default", label: "Default" },
      { id: "ascii", label: "ASCII" },
      { id: "cyberpunk", label: "TECHNICOLOR" },
      { id: "hologram", label: "CRT" },
    ];

    return (
      <div
        className={`bust3d-widget${
          this.props.presentation === "gallery" ? " bust3d-widget-gallery" : ""
        }`}
      >
        <div className="bust3d-canvas" ref={(ref) => (this.mount = ref)} />
        {this.props.presentation === "gallery" &&
          this.state.modelLoadStatus !== "loaded" && (
            <div
              className={`bust3d-model-loading${
                this.state.modelLoadStatus === "error"
                  ? " bust3d-model-loading-error"
                  : ""
              }`}
              role={this.state.modelLoadStatus === "error" ? "alert" : "status"}
              aria-live="polite"
            >
              <div className="bust3d-model-loading-card">
                {this.state.modelLoadStatus === "error" ? (
                  <>
                    <span className="bust3d-model-loading-title">
                      MODEL FAILED TO LOAD
                    </span>
                    <span>Check the model file and try again.</span>
                  </>
                ) : (
                  <>
                    <span className="bust3d-model-loading-spinner" />
                    <span className="bust3d-model-loading-title">
                      LOADING MODEL...
                    </span>
                    {this.state.modelLoadProgress !== null && (
                      <span>{this.state.modelLoadProgress}%</span>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        <div className="bust3d-mobile-controls">
          {this.props.presentation !== "gallery" && (
            <button
              type="button"
              className="bust3d-scroll-down"
              onClick={this.props.onScrollDown}
            >
              SCROLL DOWN ↓
            </button>
          )}
          <div className="bust3d-mode-panel">
            <div className="bust3d-panel-header">
              <span>{this.props.title || "FRANK_LENOCI.OBJ"}</span>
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
                  aria-label={
                    isGallery ? "3D model visual effect" : "3D model interaction mode"
                  }
                >
                  {(isGallery ? visualEffects : modes).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={
                        (isGallery
                          ? this.state.visualEffect
                          : this.state.mode) === option.id
                          ? "bust3d-mode-active"
                          : ""
                      }
                      aria-pressed={
                        (isGallery
                          ? this.state.visualEffect
                          : this.state.mode) === option.id
                      }
                      onClick={() =>
                        isGallery
                          ? this.handleVisualEffectChange(option.id)
                          : this.handleModeChange(option.id)
                      }
                    >
                      {option.label}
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
                  {isGallery
                    ? `Visual effect: ${
                        visualEffects.find(
                          (effect) => effect.id === this.state.visualEffect
                        ).label
                      }. Drag to rotate; scroll or pinch to zoom.`
                    : `${descriptions[this.state.mode]} ${
                        this.state.mode !== "click" &&
                        this.state.mode !== "melt"
                          ? "Changes reset after 3 seconds of inactivity."
                          : ""
                      }`}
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
