'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreePathwayCanvasProps {
  onError?: () => void;
}

export default function ThreePathwayCanvas({ onError }: ThreePathwayCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onError?.();
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 300;
    let height = container.clientHeight || 300;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 4.2;

    // WebGL Renderer with fail-safe error handling
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);
    } catch (err) {
      onError?.();
      return;
    }

    // Outer Constellation: Wireframe Icosahedron in Forest Green
    const outerGeo = new THREE.IcosahedronGeometry(1.2, 1);
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0x123c35,
      roughness: 0.25,
      metalness: 0.8,
      wireframe: true,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    scene.add(outerMesh);

    // Inner Glowing Core: Octahedron Core in Electric Lime
    const coreGeo = new THREE.OctahedronGeometry(0.7, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xd9f36d,
      wireframe: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);

    // Orbital Ring: Fine admissions milestone trajectory
    const ringGeo = new THREE.RingGeometry(1.5, 1.52, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x123c35,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 3;
    scene.add(ringMesh);

    // Subtle Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xd9f36d, 1.6);
    dirLight.position.set(2, 3, 2);
    scene.add(dirLight);

    // High-performance pointer tracking: container-scoped, cached bounding box
    let targetRotationX = 0;
    let targetRotationY = 0;
    let cachedRect: DOMRect | null = null;

    const updateCachedRect = () => {
      if (container) cachedRect = container.getBoundingClientRect();
    };
    updateCachedRect();

    const handlePointerMove = (e: PointerEvent) => {
      if (!cachedRect) updateCachedRect();
      if (!cachedRect || cachedRect.width === 0 || cachedRect.height === 0) return;

      const x = (e.clientX - cachedRect.left) / cachedRect.width - 0.5;
      const y = (e.clientY - cachedRect.top) / cachedRect.height - 0.5;
      targetRotationY = x * 0.7;
      targetRotationX = y * 0.7;
    };
    container.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Controlled Animation Loop: Only schedule RAF when visible and tab active
    let animId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;

    const renderFrame = () => {
      if (!isVisible || !isTabActive || !renderer) {
        animId = null;
        return; // Stop RAF loop when off-screen or tab hidden
      }

      outerMesh.rotation.x += 0.003 + (targetRotationX - outerMesh.rotation.x) * 0.05;
      outerMesh.rotation.y += 0.005 + (targetRotationY - outerMesh.rotation.y) * 0.05;
      coreMesh.rotation.y -= 0.004;
      coreMesh.rotation.z += 0.002;
      ringMesh.rotation.z += 0.002;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderFrame);
    };

    const startAnimation = () => {
      if (animId === null && isVisible && isTabActive) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    const stopAnimation = () => {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    // IntersectionObserver to pause rendering when scrolled out of viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          updateCachedRect();
          startAnimation();
        } else {
          stopAnimation();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(container);

    // Inactive tab visibilitychange listener
    const handleVisibilityChange = () => {
      isTabActive = !document.hidden;
      if (isTabActive) {
        startAnimation();
      } else {
        stopAnimation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Start initial loop
    startAnimation();

    // ResizeObserver for canvas dimensions
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0 && renderer) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
          updateCachedRect();
        }
      }
    });
    resizeObserver.observe(container);

    // WebGL Context Loss Recovery
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      stopAnimation();
      onError?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Cleanup resources on unmount
    return () => {
      stopAnimation();
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.removeEventListener('pointermove', handlePointerMove);

      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      }

      outerGeo.dispose();
      outerMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();

      if (renderer) {
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [onError]);

  return <div ref={mountRef} className="w-full h-full min-h-[220px]" />;
}
