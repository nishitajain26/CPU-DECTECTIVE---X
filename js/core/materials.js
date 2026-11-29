/**
 * CPU DETECTIVE X — Crystal Architecture PBR Materials, Studio Softbox EnvMap & GLSL Shaders
 * Aesthetic: Snow White, Pearl Quartz, Ice Grey, Brushed Silver, Frosted Glass & Cool Charcoal.
 */

const CSAMaterials = {
  _envMap: null,
  _pcbTexture: null,
  _library: null,

  /**
   * Bright atmospheric crystalline studio equirectangular environment texture
   * Gives frosted glass, silver alloy, and crystal facets soft reflections without heavy compute.
   */
  getStudioEnvMap(renderer) {
    if (this._envMap) return this._envMap;
    if (!window.THREE || !renderer) return null;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      // Bright zenith snow -> ice grey horizon -> soft silver nadir
      const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
      bgGrad.addColorStop(0.0, '#FFFFFF');
      bgGrad.addColorStop(0.38, '#EEF2F7');
      bgGrad.addColorStop(0.55, '#D7DFEA');
      bgGrad.addColorStop(1.0, '#BAC4D4');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 512, 256);

      // Soft zenith studio light panel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillRect(70, 18, 220, 44);

      // Cool specular horizon strip for glass facet catches
      const rimGrad = ctx.createLinearGradient(0, 110, 512, 130);
      rimGrad.addColorStop(0, 'rgba(255,255,255,0.2)');
      rimGrad.addColorStop(0.5, 'rgba(255,255,255,0.88)');
      rimGrad.addColorStop(1, 'rgba(255,255,255,0.2)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 112, 512, 24);

      const equirectTex = new THREE.CanvasTexture(canvas);
      equirectTex.mapping = THREE.EquirectangularReflectionMapping;

      if (THREE.PMREMGenerator) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        const rt = pmrem.fromEquirectangular(equirectTex);
        this._envMap = rt.texture;
        equirectTex.dispose();
        pmrem.dispose();
      } else {
        this._envMap = equirectTex;
      }
      return this._envMap;
    } catch (e) {
      return null;
    }
  },

  /**
   * Procedurally etched Pearl-White / Ice-Silver optical silicon substrate texture
   */
  getPCBTexture() {
    if (this._pcbTexture) return this._pcbTexture;
    if (!window.THREE) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#E4EAF2';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle frosted micro-grid
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 512);
      ctx.moveTo(0, i); ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Crisp etched silver architectural traces & vias
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.16)';
    ctx.lineWidth = 2;
    for (let t = 32; t < 512; t += 64) {
      ctx.beginPath();
      ctx.moveTo(0, t);
      ctx.lineTo(140, t);
      ctx.lineTo(172, t + 24);
      ctx.lineTo(360, t + 24);
      ctx.lineTo(392, t);
      ctx.lineTo(512, t);
      ctx.stroke();

      ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
      ctx.beginPath();
      ctx.arc(140, t, 3.2, 0, Math.PI * 2);
      ctx.arc(392, t, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    this._pcbTexture = tex;
    return tex;
  },

  /**
   * Custom lightweight GLSL Fresnel Crystal Rim + Subtle Iridescent Refraction Shader
   */
  createCrystalShaderMaterial(opts = {}) {
    if (!window.THREE || typeof THREE.ShaderMaterial !== 'function') {
      return this.getPalette().crystalGlass;
    }
    const {
      tint = 0xEEF3F8,
      rimColor = 0xFFFFFF,
      opacity = 0.42,
      fresnelPower = 2.4
    } = opts;

    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTint: { value: new THREE.Color(tint) },
        uRimColor: { value: new THREE.Color(rimColor) },
        uOpacity: { value: opacity },
        uPower: { value: fresnelPower },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uTint;
        uniform vec3 uRimColor;
        uniform float uOpacity;
        uniform float uPower;
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec2 vUv;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - abs(dot(N, V)), uPower);
          float shimmer = 0.04 * sin(vUv.y * 18.0 - uTime * 1.4);
          vec3 col = mix(uTint, uRimColor, clamp(fresnel + shimmer, 0.0, 1.0));
          float alpha = clamp(uOpacity * (0.45 + 0.85 * fresnel), 0.14, 0.92);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
  },

  /**
   * Shared base crystal material library (shared materials marked userData.shared = true)
   */
  getPalette() {
    if (this._library) return this._library;
    if (!window.THREE) return {};

    const makePhysical = typeof THREE.MeshPhysicalMaterial === 'function';
    const crystalGlass = makePhysical
      ? new THREE.MeshPhysicalMaterial({
          color: 0xF1F5F9,
          roughness: 0.12,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          reflectivity: 0.92,
          transparent: true,
          opacity: 0.38,
          depthWrite: false
        })
      : new THREE.MeshStandardMaterial({
          color: 0xE8EEF5,
          roughness: 0.14,
          metalness: 0.2,
          transparent: true,
          opacity: 0.4
        });

    const frostedQuartz = makePhysical
      ? new THREE.MeshPhysicalMaterial({
          color: 0xE2E8F0,
          roughness: 0.28,
          metalness: 0.08,
          clearcoat: 0.75,
          clearcoatRoughness: 0.22,
          transparent: true,
          opacity: 0.68
        })
      : new THREE.MeshStandardMaterial({
          color: 0xDDE5EE,
          roughness: 0.28,
          metalness: 0.18,
          transparent: true,
          opacity: 0.72
        });

    this._library = {
      // Pure Crystal Architecture Tokens
      crystalGlass,
      frostedQuartz,
      alabasterStone: new THREE.MeshStandardMaterial({ color: 0xF1F5F9, roughness: 0.55, metalness: 0.08 }),
      pearlCeramic: new THREE.MeshStandardMaterial({ color: 0xE5EBF3, roughness: 0.42, metalness: 0.16 }),
      iceSlate: new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.32, metalness: 0.48 }),
      silverMirror: new THREE.MeshStandardMaterial({ color: 0xD8E0EB, roughness: 0.16, metalness: 0.92 }),
      charcoalCore: new THREE.MeshStandardMaterial({ color: 0x1E2532, roughness: 0.34, metalness: 0.62 }),
      pureWhiteGlow: new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        emissive: 0xE2E8F0,
        emissiveIntensity: 0.55,
        roughness: 0.15,
        metalness: 0.1
      }),

      // Clean backward-compatible keys remapped seamlessly to Crystal palette
      ceramicDark: new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.36, metalness: 0.35 }),
      epoxyBody: new THREE.MeshStandardMaterial({ color: 0xDCE3EC, roughness: 0.45, metalness: 0.22 }),
      brushedSilver: new THREE.MeshStandardMaterial({ color: 0xC4CEDB, roughness: 0.22, metalness: 0.88 }),
      titaniumDark: new THREE.MeshStandardMaterial({ color: 0x64748B, roughness: 0.30, metalness: 0.75 }),
      goldContact: new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.18, metalness: 0.92 }),
      copperTrace: new THREE.MeshStandardMaterial({ color: 0x94A3B8, roughness: 0.24, metalness: 0.86 }),
      siliconDie: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.14, metalness: 0.85 }),
      crimsonCore: new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: 0x64748B,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.68
      }),
      amberSignal: new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        emissive: 0xCBD5E1,
        emissiveIntensity: 0.75,
        roughness: 0.18,
        metalness: 0.3
      }),
      smokedGlass: crystalGlass,
      boardMat: new THREE.MeshStandardMaterial({
        color: 0xE8EEF5,
        map: this.getPCBTexture(),
        roughness: 0.58,
        metalness: 0.18
      })
    };

    Object.values(this._library).forEach(m => {
      if (m && m.userData) m.userData.shared = true;
    });

    return this._library;
  },

  /**
   * Create crisp high-DPI Silkscreen Texture (Charcoal typography on Pearl/Transparent surfaces)
   */
  createLabelTexture(lines, opts = {}) {
    const {
      width = 512,
      height = 256,
      bg = 'transparent',
      border = null,
      titleColor = '#1E2532',
      subColor = '#475569',
      accentColor = '#334155',
      titleSize = 54,
      subSize = 26,
      align = 'center'
    } = opts;

    // Auto-normalize legacy dark-theme bright text when rendered over bright crystal boards
    const safeTitle = (bg === 'transparent' && ['#F4F6F9', '#F8FAFC', '#FFFFFF', '#E5E7EB', '#CBD2DC'].includes(String(titleColor).toUpperCase()))
      ? '#1E2532'
      : titleColor;
    const safeSub = (bg === 'transparent' && ['#F59E0B', '#FBBF24', '#DC2638', '#C81E2B', '#A6AEBB'].includes(String(subColor).toUpperCase()))
      ? '#475569'
      : subColor;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }

    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, width - 8, height - 8);
    }

    const textArr = Array.isArray(lines) ? lines : [lines];
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    const xPos = align === 'center' ? width / 2 : (align === 'left' ? 24 : width - 24);

    if (textArr.length === 1) {
      ctx.font = `700 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace`;
      ctx.fillStyle = safeTitle;
      ctx.fillText(textArr[0], xPos, height / 2);
    } else {
      ctx.font = `800 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = safeTitle;
      ctx.fillText(textArr[0], xPos, height * 0.38);

      ctx.font = `600 ${subSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = safeSub;
      ctx.fillText(textArr[1], xPos, height * 0.68);

      if (textArr[2]) {
        ctx.font = `700 ${Math.max(18, subSize - 4)}px ui-monospace, monospace`;
        ctx.fillStyle = accentColor;
        ctx.fillText(textArr[2], xPos, height * 0.86);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  },

  createSilkscreenPlate(lines, worldW, worldH, opts = {}) {
    const tex = this.createLabelTexture(lines, opts);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const geo = new THREE.PlaneGeometry(worldW, worldH);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }
};

window.CSAMaterials = CSAMaterials;
