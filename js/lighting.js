/**
 * CPU DETECTIVE X — Reference Studio Lighting (IMG_2016.mp4 Daylight Pastel Studio Match)
 * Crisp high-key sky hemisphere + soft warm key light so off-white retro plastics stay clean and luminous.
 */

function setupRoomLighting(scene, quality = 'high') {
  const lights = {
    ambient: null,
    key: null,
    fill: null,
    bounce: null
  };

  // Bright cool periwinkle sky + soft lavender-slate ground bounce
  lights.ambient = new THREE.HemisphereLight(0xf8faff, 0x7682a4, 0.88);
  scene.add(lights.ambient);

  // Soft overhead front-right directional sunlight casting crisp ground contact shadows
  lights.key = new THREE.DirectionalLight(0xfffaf2, 0.94);
  lights.key.position.set(4.2, 8.6, 5.4);
  const enableShadows = quality !== 'low';
  lights.key.castShadow = enableShadows;
  lights.key.shadow.mapSize.width = quality === 'high' ? 2048 : 1024;
  lights.key.shadow.mapSize.height = quality === 'high' ? 2048 : 1024;
  lights.key.shadow.camera.near = 1.0;
  lights.key.shadow.camera.far = 24;
  lights.key.shadow.camera.left = -4.2;
  lights.key.shadow.camera.right = 4.2;
  lights.key.shadow.camera.top = 4.2;
  lights.key.shadow.camera.bottom = -4.2;
  lights.key.shadow.bias = -0.00035;
  scene.add(lights.key);

  // Clean pastel rim fill to eliminate harsh dark shadows on CRT bevel & chair
  lights.fill = new THREE.DirectionalLight(0xd8e2fb, 0.40);
  lights.fill.position.set(-5.2, 4.4, -3.4);
  scene.add(lights.fill);

  // Subtle teal bounce from powered-on CRT monitor onto keyboard
  lights.bounce = new THREE.PointLight(0x7cd6d6, 0.14, 2.2, 2);
  lights.bounce.position.set(0, 1.05, 0.62);
  scene.add(lights.bounce);

  return {
    lights,
    setLampEnabled() {},
    setMonitorPowered(powered) {
      lights.bounce.intensity = powered ? 0.14 : 0;
    },
    applyQuality(newQuality) {
      const cast = newQuality !== 'low';
      lights.key.castShadow = cast;
      const size = newQuality === 'high' ? 2048 : 1024;
      if (lights.key.shadow.mapSize.width !== size) {
        lights.key.shadow.mapSize.width = size;
        lights.key.shadow.mapSize.height = size;
        if (lights.key.shadow.map) {
          lights.key.shadow.map.dispose();
          lights.key.shadow.map = null;
        }
      }
    }
  };
}

window.setupRoomLighting = setupRoomLighting;
