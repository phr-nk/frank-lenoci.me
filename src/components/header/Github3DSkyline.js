import React from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass";
import { OutlinePass } from "three/examples/jsm/postprocessing/OutlinePass";
import { LuminosityShader } from "three/examples/jsm/shaders/LuminosityShader.js";
import { SobelOperatorShader } from "three/examples/jsm/shaders/SobelOperatorShader.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { AfterimagePass } from "three/examples/jsm/postprocessing/AfterimagePass";

import RippleShader from "../../shaders/Ripple";

import { AsciiEffect } from "../../shaders/AsciiEffect";

class ThreeDScene extends React.Component {
  // Create Scene + Camera
  componentDidMount() {
    const mainScene = new THREE.Scene();
    const OCCLUSION_LAYER = 1;
    const getRenderSize = () => {
      const bounds = this.mount.getBoundingClientRect();
      return {
        width: Math.max(1, Math.round(bounds.width)),
        height: Math.max(1, Math.round(bounds.height)),
      };
    };
    const initialSize = getRenderSize();
    let isRendering = false;
    let animationFrame = null;
    let isMounted = true;
    let outlinePass = null;
    let sobelPass = null;

    const mainCamera = new THREE.PerspectiveCamera(
      3,
      initialSize.width / initialSize.height,
      1,
      50
    );
    mainCamera.position.z = 15;
    mainCamera.position.y = 0.04;
    mainCamera.position.x = -0.03;

    const occlusionCamera = mainCamera.clone();
    occlusionCamera.layers.set(OCCLUSION_LAYER);

    // Add Point Lights

    const backLight = new THREE.PointLight(0x0f995d, 3, 25);
    backLight.layers.enable(OCCLUSION_LAYER);
    backLight.position.set(1, 5, 1);
    mainScene.add(backLight);

    const fillLight = new THREE.PointLight(0xcce0fa, 1.5, 20);
    fillLight.layers.enable(OCCLUSION_LAYER);
    fillLight.position.set(0, -0.9, 0);
    mainScene.add(fillLight);

    const keyLight = new THREE.PointLight(0xccf1fa, 2, 2);
    keyLight.layers.enable(OCCLUSION_LAYER);
    keyLight.position.set(0, 4, 0);
    mainScene.add(keyLight);

    // Create Renderer

    const renderer = new THREE.WebGLRenderer();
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

    // controls
    /*
    const controls = new OrbitControls(mainCamera, renderer.domElement);
    controls.minDistance = 20;
    controls.maxDistance = 50;
    controls.maxPolarAngle = Math.PI / 1;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enabled = false;
*/
    // Load 3D Model

    const loader = new GLTFLoader();

    const modelContainer = new THREE.Group();
    modelContainer.layers.enable(OCCLUSION_LAYER);
    mainScene.add(modelContainer);

    loader.load(
      "./" + this.props.object,
      (gltf) => {
        if (!isMounted) {
          return;
        }
        // Add default mesh
        modelContainer.add(gltf.scene);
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
    modelContainer.rotation.y = -2;
    modelContainer.position.x = -0.05;
    modelContainer.rotation.x = -0.08;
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
      const bounds = this.mount.getBoundingClientRect();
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
    const handleRippleClick = (event) => addRipple.call(this, event);
    this.mount.addEventListener("click", handleRippleClick);

    // ASCII Effect

    const fontLoader = new THREE.TextureLoader();
    const fontFile = require("../../assets/font.png");
    const tFont = fontLoader.load(fontFile);
    tFont.minFilter = THREE.NearestFilter;
    tFont.magFilter = THREE.NearestFilter;

    //Animations:

    // Mouse Move

    function mousemove(e) {
      const bounds = this.mount.getBoundingClientRect();
      modelContainer.rotation.y =
        2 * (((e.clientX - bounds.left) / bounds.width) * 0.7 - 0.4);
    }
    const handleMouseMove = (event) => mousemove.call(this, event);
    if (this.props.animation === "follow") {
      this.mount.addEventListener("mousemove", handleMouseMove);
    }

    //Rotate

    //effect composer
    var composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(mainScene, mainCamera));

    const effectGrayScale = new ShaderPass(LuminosityShader);
    composer.addPass(effectGrayScale);

    sobelPass = new ShaderPass(SobelOperatorShader);
    sobelPass.uniforms["resolution"].value.x =
      initialSize.width * window.devicePixelRatio;
    sobelPass.uniforms["resolution"].value.y =
      initialSize.height * window.devicePixelRatio;
    composer.addPass(sobelPass);
    if (this.props.shaders === true) {
      const afterimagePass = new AfterimagePass();
      afterimagePass.uniforms["damp"].value = 0.85;
      composer.addPass(afterimagePass);

      outlinePass = new OutlinePass(
        new THREE.Vector2(initialSize.width, initialSize.height),
        mainScene,
        mainCamera
      );
      outlinePass.edgeStrength = 4.0;
      outlinePass.edgeThickness = 1.0;
      outlinePass.visibleEdgeColor.set("#ffffff");
      outlinePass.hiddenEdgeColor.set("#190a05");
      composer.addPass(outlinePass);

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

      const ripplePass = new ShaderPass(RippleShader());
      ripplePass.uniforms.tRipple.value = rippleTexture;
      ripplePass.needsSwap = false;
      composer.addPass(ripplePass);
    }
    // Handle Window Resize

    function resizeRenderer() {
      const renderSize = getRenderSize();
      rippleCanvas.width = rippleCanvas.style.width = renderSize.width;
      rippleCanvas.height = rippleCanvas.style.height = renderSize.height;
      renderTarget.setSize(renderSize.width, renderSize.height);
      renderer.setSize(renderSize.width, renderSize.height);
      composer.setSize(renderSize.width, renderSize.height);
      sobelPass.uniforms.resolution.value.set(
        renderSize.width * window.devicePixelRatio,
        renderSize.height * window.devicePixelRatio
      );
      mainCamera.aspect = renderSize.width / renderSize.height;
      mainCamera.updateProjectionMatrix();
    }
    let resizeObserver = null;
    if ("ResizeObserver" in window) {
      resizeObserver = new window.ResizeObserver(resizeRenderer);
      resizeObserver.observe(this.mount);
    } else {
      window.addEventListener("resize", resizeRenderer);
    }

    // Render Scene
    resizeRenderer();
    const clock = new THREE.Clock();

    const stopRendering = () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
      isRendering = false;
    };

    function render() {
      if (!isRendering || !isMounted) {
        return;
      }
      const delta = clock.getDelta();

      // Render with composer effects (un comment code below)
      //=============================
      renderRipples(delta);

      renderer.setRenderTarget(renderTarget);
      renderer.render(mainScene, mainCamera);

      renderer.setRenderTarget(null);
      composer.render();
      //==============================
      // modelContainer.rotation.y += 0.0025;
      modelContainer.rotation.y = Math.sin(Date.now() * 0.0005) * Math.PI * 0.2;
      animationFrame = requestAnimationFrame(render);
      //Render with ascii effect (un comment code below)
      //==============================
      //effect.render(mainScene, mainCamera);
      //==============================
    }
    const startRendering = () => {
      if (isRendering || !isMounted) {
        return;
      }
      isRendering = true;
      animationFrame = requestAnimationFrame(render);
    };
    let intersectionObserver = null;
    if ("IntersectionObserver" in window) {
      intersectionObserver = new window.IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          startRendering();
        } else {
          stopRendering();
        }
      });
      intersectionObserver.observe(this.mount);
    } else {
      startRendering();
    }
    resizeRenderer();
    this.cleanup = () => {
      isMounted = false;
      stopRendering();
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", resizeRenderer);
      }
      if (intersectionObserver) {
        intersectionObserver.disconnect();
      }
      this.mount.removeEventListener("click", handleRippleClick);
      this.mount.removeEventListener("mousemove", handleMouseMove);
      renderer.dispose();
      composer.dispose();
      renderTarget.dispose();
      rippleTexture.dispose();
      tFont.dispose();
    };
  }
  componentWillUnmount() {
    if (this.cleanup) {
      this.cleanup();
    }
  }
  // === THREE.JS EXAMPLE CODE END ===
  render() {
    return (
      <div
        className="github-skyline-canvas"
        ref={(ref) => (this.mount = ref)}
      />
    );
  }
}

export default ThreeDScene;
