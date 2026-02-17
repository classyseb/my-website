import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";

/* ─── 3D Brain Component ─── */
function Brain3D() {
  const mountRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetRotation = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth;
    const h = container.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    /* ── Lighting ── */
    const ambientLight = new THREE.AmbientLight(0x334455, 0.6);
    scene.add(ambientLight);

    const mainLight = new THREE.PointLight(0xc9a84c, 2.5, 20);
    mainLight.position.set(3, 3, 5);
    scene.add(mainLight);

    const rimLight = new THREE.PointLight(0x4a7c8a, 1.5, 15);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const topLight = new THREE.PointLight(0xd4af37, 1.0, 15);
    topLight.position.set(0, 5, 2);
    scene.add(topLight);

    /* ── Brain group ── */
    const brainGroup = new THREE.Group();
    scene.add(brainGroup);

    /* ── Generate brain point cloud ── */
    const brainPoints = [];
    const nodeCount = 220;

    // Left hemisphere
    for (let i = 0; i < nodeCount / 2; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const baseR = 1.15 + Math.random() * 0.25;
      const r = baseR * (0.85 + 0.15 * Math.sin(phi * 3));

      let x = r * Math.sin(phi) * Math.cos(theta) - 0.25;
      let y = r * Math.cos(phi) * 0.8 + 0.1;
      let z = r * Math.sin(phi) * Math.sin(theta) * 0.9;

      // Flatten towards center (brain fissure)
      if (Math.abs(x + 0.25) < 0.15) x -= 0.1;
      // Wrinkle distortion
      x += Math.sin(y * 6) * 0.04;
      z += Math.cos(y * 5 + x * 3) * 0.05;

      brainPoints.push(new THREE.Vector3(x, y, z));
    }

    // Right hemisphere
    for (let i = 0; i < nodeCount / 2; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const baseR = 1.15 + Math.random() * 0.25;
      const r = baseR * (0.85 + 0.15 * Math.sin(phi * 3));

      let x = r * Math.sin(phi) * Math.cos(theta) + 0.25;
      let y = r * Math.cos(phi) * 0.8 + 0.1;
      let z = r * Math.sin(phi) * Math.sin(theta) * 0.9;

      if (Math.abs(x - 0.25) < 0.15) x += 0.1;
      x += Math.sin(y * 6) * 0.04;
      z += Math.cos(y * 5 + x * 3) * 0.05;

      brainPoints.push(new THREE.Vector3(x, y, z));
    }

    /* ── Neural nodes (small spheres) ── */
    const nodeGeom = new THREE.SphereGeometry(0.022, 6, 6);
    const nodeMat = new THREE.MeshPhongMaterial({
      color: 0xd4af37,
      emissive: 0x8b7530,
      emissiveIntensity: 0.4,
      shininess: 80,
    });

    brainPoints.forEach((p) => {
      const mesh = new THREE.Mesh(nodeGeom, nodeMat);
      mesh.position.copy(p);
      brainGroup.add(mesh);
    });

    /* ── Synaptic connections ── */
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xc9a84c,
      transparent: true,
      opacity: 0.12,
    });

    const connectionThreshold = 0.55;
    for (let i = 0; i < brainPoints.length; i++) {
      for (let j = i + 1; j < brainPoints.length; j++) {
        const dist = brainPoints[i].distanceTo(brainPoints[j]);
        if (dist < connectionThreshold && Math.random() > 0.55) {
          const geom = new THREE.BufferGeometry().setFromPoints([
            brainPoints[i],
            brainPoints[j],
          ]);
          const line = new THREE.Line(geom, lineMaterial);
          brainGroup.add(line);
        }
      }
    }

    /* ── Outer glow shell ── */
    const shellGeom = new THREE.SphereGeometry(1.55, 32, 32);
    const shellMat = new THREE.MeshPhongMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
    });
    const shell = new THREE.Mesh(shellGeom, shellMat);
    shell.position.y = 0.1;
    brainGroup.add(shell);

    /* ── Floating particles ── */
    const particleCount = 60;
    const particleGeom = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = [];

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 5;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 3;
      particleSpeeds.push({
        x: (Math.random() - 0.5) * 0.003,
        y: (Math.random() - 0.5) * 0.003,
        z: (Math.random() - 0.5) * 0.002,
      });
    }

    particleGeom.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );

    const particleMat = new THREE.PointsMaterial({
      color: 0xd4af37,
      size: 0.02,
      transparent: true,
      opacity: 0.5,
    });

    const particles = new THREE.Points(particleGeom, particleMat);
    scene.add(particles);

    /* ── Mouse tracking ── */
    const onMouseMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", onMouseMove);

    /* ── Animation loop ── */
    let frame;
    const clock = new THREE.Clock();

    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Smooth cursor following
      targetRotation.current.y = mouseRef.current.x * 0.6;
      targetRotation.current.x = -mouseRef.current.y * 0.4;

      brainGroup.rotation.y +=
        (targetRotation.current.y - brainGroup.rotation.y) * 0.04;
      brainGroup.rotation.x +=
        (targetRotation.current.x - brainGroup.rotation.x) * 0.04;

      // Gentle idle float
      brainGroup.position.y = Math.sin(t * 0.5) * 0.08;
      brainGroup.position.x = Math.cos(t * 0.3) * 0.03;

      // Subtle idle rotation
      brainGroup.rotation.z = Math.sin(t * 0.2) * 0.03;

      // Pulse shell
      shell.scale.setScalar(1 + Math.sin(t * 1.2) * 0.02);
      shellMat.opacity = 0.025 + Math.sin(t * 1.5) * 0.015;

      // Animate particles
      const pos = particles.geometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        pos[i * 3] += particleSpeeds[i].x;
        pos[i * 3 + 1] += particleSpeeds[i].y;
        pos[i * 3 + 2] += particleSpeeds[i].z;
        if (Math.abs(pos[i * 3]) > 3) particleSpeeds[i].x *= -1;
        if (Math.abs(pos[i * 3 + 1]) > 3) particleSpeeds[i].y *= -1;
        if (Math.abs(pos[i * 3 + 2]) > 2) particleSpeeds[i].z *= -1;
      }
      particles.geometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    /* ── Resize ── */
    const onResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: "100%", height: "100%" }} />;
}

/* ─── Animated Counter ─── */
function AnimatedStat({ value, suffix = "", label }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const duration = 2000;
          const start = Date.now();
          const tick = () => {
            const progress = Math.min((Date.now() - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * value));
            if (progress < 1) requestAnimationFrame(tick);
          };
          tick();
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={ref} style={{ textAlign: "center" }}>
      <div
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: "clamp(2rem, 4vw, 3.5rem)",
          fontWeight: 300,
          color: "#d4af37",
          letterSpacing: "-0.02em",
          lineHeight: 1,
        }}
      >
        {count}
        {suffix}
      </div>
      <div
        style={{
          fontFamily: "'DM Sans', Helvetica, sans-serif",
          fontSize: "0.7rem",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.4)",
          marginTop: "0.75rem",
        }}
      >
        {label}
      </div>
    </div>
  );
}

/* ─── Section Fade-in ─── */
function FadeSection({ children, delay = 0, style = {} }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(40px)",
        transition: `opacity 0.9s ease ${delay}s, transform 0.9s ease ${delay}s`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ─── Main Landing Page ─── */
export default function TwoBrainCapital() {
  const [scrollY, setScrollY] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = useCallback((id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  }, []);

  const colors = {
    bg: "#0a0a0a",
    surface: "#111111",
    gold: "#d4af37",
    goldMuted: "rgba(212,175,55,0.15)",
    text: "rgba(255,255,255,0.85)",
    textMuted: "rgba(255,255,255,0.45)",
    border: "rgba(255,255,255,0.06)",
  };

  const fonts = {
    display: "'Playfair Display', Georgia, serif",
    body: "'DM Sans', Helvetica, sans-serif",
    mono: "'JetBrains Mono', 'Fira Code', monospace",
  };

  return (
    <div
      style={{
        background: colors.bg,
        color: colors.text,
        fontFamily: fonts.body,
        minHeight: "100vh",
        overflowX: "hidden",
      }}
    >
      {/* Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@300;400;500;600;700&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@300;400&display=swap"
        rel="stylesheet"
      />

      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        ::selection { background: rgba(212,175,55,0.3); color: #fff; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes lineGrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      `}</style>

      {/* ─── NAV ─── */}
      <nav
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          padding: "1.25rem 2rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background:
            scrollY > 80
              ? "rgba(10,10,10,0.92)"
              : "transparent",
          backdropFilter: scrollY > 80 ? "blur(20px)" : "none",
          borderBottom:
            scrollY > 80 ? `1px solid ${colors.border}` : "1px solid transparent",
          transition: "all 0.4s ease",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            cursor: "pointer",
          }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          {/* Logo mark - two brain halves */}
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path
              d="M14 6C10 6 7 9 7 13C7 15 8 17 8 19C8 21 7 23 9 25C11 27 14 26 15 25C15.5 24.5 16 23 16 21"
              stroke={colors.gold}
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />
            <path
              d="M18 6C22 6 25 9 25 13C25 15 24 17 24 19C24 21 25 23 23 25C21 27 18 26 17 25C16.5 24.5 16 23 16 21"
              stroke={colors.gold}
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />
            <circle cx="11" cy="12" r="1" fill={colors.gold} opacity="0.5" />
            <circle cx="21" cy="12" r="1" fill={colors.gold} opacity="0.5" />
            <circle cx="16" cy="16" r="1.2" fill={colors.gold} opacity="0.7" />
          </svg>
          <div>
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: "1.05rem",
                fontWeight: 500,
                letterSpacing: "0.06em",
                color: "#fff",
              }}
            >
              TWO BRAIN
            </span>
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.25em",
                color: colors.gold,
                display: "block",
                marginTop: "-2px",
              }}
            >
              CAPITAL
            </span>
          </div>
        </div>

        {/* Desktop nav */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "2.5rem",
          }}
        >
          {["thesis", "approach", "impact", "contact"].map((item) => (
            <span
              key={item}
              onClick={() => scrollTo(item)}
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.65rem",
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: colors.textMuted,
                cursor: "pointer",
                transition: "color 0.3s",
              }}
              onMouseEnter={(e) => (e.target.style.color = colors.gold)}
              onMouseLeave={(e) => (e.target.style.color = colors.textMuted)}
            >
              {item}
            </span>
          ))}
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <section
        style={{
          position: "relative",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          overflow: "hidden",
        }}
      >
        {/* Brain canvas - right side */}
        <div
          style={{
            position: "absolute",
            right: "-5%",
            top: "5%",
            width: "60%",
            height: "90%",
            opacity: 0.85,
            zIndex: 1,
          }}
        >
          <Brain3D />
        </div>

        {/* Gradient overlay for readability */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to right, rgba(10,10,10,1) 25%, rgba(10,10,10,0.7) 50%, rgba(10,10,10,0.1) 100%)",
            zIndex: 2,
          }}
        />

        {/* Top line accent */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "1px",
            background: `linear-gradient(to right, transparent, ${colors.gold}, transparent)`,
            opacity: 0.3,
          }}
        />

        {/* Hero text */}
        <div
          style={{
            position: "relative",
            zIndex: 3,
            padding: "0 4rem",
            maxWidth: "700px",
            animation: "fadeInUp 1.2s ease forwards",
          }}
        >
          <div
            style={{
              fontFamily: fonts.mono,
              fontSize: "0.65rem",
              letterSpacing: "0.3em",
              color: colors.gold,
              marginBottom: "1.5rem",
              textTransform: "uppercase",
            }}
          >
            Real Estate Investment · Athens, Greece
          </div>

          <h1
            style={{
              fontFamily: fonts.display,
              fontSize: "clamp(2.5rem, 5.5vw, 4.5rem)",
              fontWeight: 300,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              color: "#fff",
            }}
          >
            Where{" "}
            <span style={{ color: colors.gold, fontWeight: 500 }}>
              investment logic
            </span>{" "}
            meets{" "}
            <span style={{ fontStyle: "italic", opacity: 0.9 }}>
              technical precision
            </span>
          </h1>

          <div
            style={{
              width: "60px",
              height: "1px",
              background: colors.gold,
              margin: "2rem 0",
              animation: "lineGrow 1s ease 0.6s both",
              transformOrigin: "left",
            }}
          />

          <p
            style={{
              fontFamily: fonts.body,
              fontSize: "1.05rem",
              lineHeight: 1.7,
              color: colors.textMuted,
              maxWidth: "480px",
              fontWeight: 300,
            }}
          >
            Two Brain Capital deploys structured capital into Greek residential
            real estate—combining deep market intelligence with rigorous
            technical due diligence to generate risk-adjusted returns while
            addressing the country's housing supply deficit.
          </p>

          <div style={{ marginTop: "2.5rem", display: "flex", gap: "1rem" }}>
            <button
              onClick={() => scrollTo("thesis")}
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.7rem",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                padding: "0.9rem 2rem",
                background: colors.gold,
                color: "#0a0a0a",
                border: "none",
                cursor: "pointer",
                transition: "all 0.3s",
              }}
              onMouseEnter={(e) => {
                e.target.style.background = "#e6c44a";
                e.target.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.target.style.background = colors.gold;
                e.target.style.transform = "translateY(0)";
              }}
            >
              Our Thesis
            </button>
            <button
              onClick={() => scrollTo("contact")}
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.7rem",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                padding: "0.9rem 2rem",
                background: "transparent",
                color: colors.textMuted,
                border: `1px solid ${colors.border}`,
                cursor: "pointer",
                transition: "all 0.3s",
              }}
              onMouseEnter={(e) => {
                e.target.style.borderColor = colors.gold;
                e.target.style.color = colors.gold;
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = colors.border;
                e.target.style.color = colors.textMuted;
              }}
            >
              Get In Touch
            </button>
          </div>
        </div>

        {/* Scroll indicator */}
        <div
          style={{
            position: "absolute",
            bottom: "2rem",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <span
            style={{
              fontFamily: fonts.mono,
              fontSize: "0.55rem",
              letterSpacing: "0.2em",
              color: colors.textMuted,
              textTransform: "uppercase",
            }}
          >
            Scroll
          </span>
          <div
            style={{
              width: "1px",
              height: "40px",
              background: `linear-gradient(to bottom, ${colors.gold}, transparent)`,
              animation: "pulse 2s ease infinite",
            }}
          />
        </div>
      </section>

      {/* ─── THESIS ─── */}
      <section
        id="thesis"
        style={{
          padding: "8rem 4rem",
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "1rem",
              }}
            >
              01 — Investment Thesis
            </div>
            <h2
              style={{
                fontFamily: fonts.display,
                fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)",
                fontWeight: 300,
                lineHeight: 1.2,
                maxWidth: "700px",
                color: "#fff",
              }}
            >
              Greece's housing market is{" "}
              <span style={{ color: colors.gold }}>structurally undersupplied</span>
            </h2>
          </FadeSection>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "3rem",
              marginTop: "4rem",
            }}
          >
            {[
              {
                num: "01",
                title: "Supply Deficit",
                text: "Years of underbuilding post-GFC have created a severe housing shortage in Athens and key Greek cities. New permits remain well below formation rates, creating persistent demand-supply imbalance.",
              },
              {
                num: "02",
                title: "Demographic Tailwinds",
                text: "Rising urbanization, return migration of skilled diaspora, and growing demand from digital nomads and Golden Visa holders compound the structural need for quality residential stock.",
              },
              {
                num: "03",
                title: "Value Dislocation",
                text: "Greek residential assets remain materially undervalued relative to Western European comparables, offering significant upside as the market normalizes and institutional capital flows accelerate.",
              },
            ].map((item, i) => (
              <FadeSection key={item.num} delay={i * 0.15}>
                <div
                  style={{
                    padding: "2rem",
                    border: `1px solid ${colors.border}`,
                    background: colors.surface,
                    height: "100%",
                    transition: "border-color 0.3s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.borderColor = "rgba(212,175,55,0.3)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.borderColor = colors.border)
                  }
                >
                  <span
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: "0.6rem",
                      color: colors.gold,
                      letterSpacing: "0.1em",
                    }}
                  >
                    {item.num}
                  </span>
                  <h3
                    style={{
                      fontFamily: fonts.display,
                      fontSize: "1.3rem",
                      fontWeight: 400,
                      marginTop: "0.75rem",
                      marginBottom: "1rem",
                      color: "#fff",
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontSize: "0.9rem",
                      lineHeight: 1.7,
                      color: colors.textMuted,
                      fontWeight: 300,
                    }}
                  >
                    {item.text}
                  </p>
                </div>
              </FadeSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── APPROACH ─── */}
      <section
        id="approach"
        style={{
          padding: "8rem 4rem",
          borderTop: `1px solid ${colors.border}`,
          background: `linear-gradient(180deg, ${colors.surface} 0%, ${colors.bg} 100%)`,
        }}
      >
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "1rem",
              }}
            >
              02 — Our Approach
            </div>
            <h2
              style={{
                fontFamily: fonts.display,
                fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)",
                fontWeight: 300,
                lineHeight: 1.2,
                maxWidth: "700px",
                color: "#fff",
                marginBottom: "1.5rem",
              }}
            >
              Two brains.{" "}
              <span style={{ color: colors.gold }}>One platform.</span>
            </h2>
            <p
              style={{
                fontSize: "1rem",
                lineHeight: 1.8,
                color: colors.textMuted,
                maxWidth: "600px",
                fontWeight: 300,
              }}
            >
              We merge investment analysis with construction and development
              expertise—a dual-lens framework that eliminates blind spots and
              unlocks returns others miss.
            </p>
          </FadeSection>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1px",
              marginTop: "4rem",
              background: colors.border,
            }}
          >
            {/* Left brain */}
            <FadeSection delay={0.1}>
              <div style={{ background: colors.bg, padding: "3rem" }}>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: "0.6rem",
                    letterSpacing: "0.2em",
                    color: colors.gold,
                    textTransform: "uppercase",
                    marginBottom: "1.5rem",
                  }}
                >
                  Left Brain — Investment
                </div>
                {[
                  "Financial modeling & cash flow forecasting",
                  "Market microanalysis by submarket & asset class",
                  "Capital structure optimization",
                  "Risk-adjusted return targeting",
                  "Portfolio diversification strategy",
                  "Exit scenario planning",
                ].map((item) => (
                  <div
                    key={item}
                    style={{
                      padding: "0.6rem 0",
                      borderBottom: `1px solid ${colors.border}`,
                      fontSize: "0.85rem",
                      color: colors.textMuted,
                      fontWeight: 300,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        background: colors.gold,
                        borderRadius: "50%",
                        flexShrink: 0,
                      }}
                    />
                    {item}
                  </div>
                ))}
              </div>
            </FadeSection>

            {/* Right brain */}
            <FadeSection delay={0.2}>
              <div style={{ background: colors.bg, padding: "3rem" }}>
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: "0.6rem",
                    letterSpacing: "0.2em",
                    color: colors.gold,
                    textTransform: "uppercase",
                    marginBottom: "1.5rem",
                  }}
                >
                  Right Brain — Technical
                </div>
                {[
                  "Construction cost benchmarking & validation",
                  "Design management & value engineering",
                  "Permitting & zoning due diligence",
                  "Construction risk assessment",
                  "Development timeline governance",
                  "Quality assurance & defect mitigation",
                ].map((item) => (
                  <div
                    key={item}
                    style={{
                      padding: "0.6rem 0",
                      borderBottom: `1px solid ${colors.border}`,
                      fontSize: "0.85rem",
                      color: colors.textMuted,
                      fontWeight: 300,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <span
                      style={{
                        width: "4px",
                        height: "4px",
                        background: colors.gold,
                        borderRadius: "50%",
                        flexShrink: 0,
                      }}
                    />
                    {item}
                  </div>
                ))}
              </div>
            </FadeSection>
          </div>
        </div>
      </section>

      {/* ─── STATS ─── */}
      <section
        id="impact"
        style={{
          padding: "6rem 4rem",
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "1rem",
                textAlign: "center",
              }}
            >
              03 — By The Numbers
            </div>
          </FadeSection>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "2rem",
              marginTop: "3rem",
            }}
          >
            <FadeSection delay={0}>
              <AnimatedStat
                value={150}
                suffix="M+"
                label="Target AUM (EUR)"
              />
            </FadeSection>
            <FadeSection delay={0.1}>
              <AnimatedStat
                value={500}
                suffix="+"
                label="Residential Units Planned"
              />
            </FadeSection>
            <FadeSection delay={0.2}>
              <AnimatedStat
                value={15}
                suffix="%"
                label="Target Net IRR"
              />
            </FadeSection>
            <FadeSection delay={0.3}>
              <AnimatedStat
                value={3}
                suffix=""
                label="Greek Submarkets"
              />
            </FadeSection>
          </div>
        </div>
      </section>

      {/* ─── PHILOSOPHY ─── */}
      <section
        style={{
          padding: "8rem 4rem",
          borderTop: `1px solid ${colors.border}`,
          background: colors.surface,
        }}
      >
        <div style={{ maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "2rem",
              }}
            >
              Our Philosophy
            </div>
            <blockquote
              style={{
                fontFamily: fonts.display,
                fontSize: "clamp(1.5rem, 3vw, 2.2rem)",
                fontWeight: 300,
                lineHeight: 1.4,
                color: "#fff",
                fontStyle: "italic",
              }}
            >
              "Profitable investment should not come at the cost of community.
              We believe that generating returns and solving Greece's housing
              crisis are not opposing goals—they are{" "}
              <span style={{ color: colors.gold }}>the same goal</span>."
            </blockquote>
            <div
              style={{
                width: "40px",
                height: "1px",
                background: colors.gold,
                margin: "2rem auto 0",
              }}
            />
          </FadeSection>
        </div>
      </section>

      {/* ─── FOCUS AREAS ─── */}
      <section
        style={{
          padding: "8rem 4rem",
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "1rem",
              }}
            >
              04 — Focus Areas
            </div>
            <h2
              style={{
                fontFamily: fonts.display,
                fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)",
                fontWeight: 300,
                lineHeight: 1.2,
                color: "#fff",
              }}
            >
              Targeted <span style={{ color: colors.gold }}>submarkets</span>
            </h2>
          </FadeSection>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "1px",
              marginTop: "3rem",
              background: colors.border,
            }}
          >
            {[
              {
                city: "Athens",
                desc: "Core urban redevelopment and new-build residential targeting young professionals and returning diaspora across emerging neighborhoods.",
                focus: "Urban Core & Suburban Growth",
              },
              {
                city: "Thessaloniki",
                desc: "Greece's second city offers strong university-driven rental demand and significant price recovery upside compared to pre-crisis levels.",
                focus: "Student & Rental Housing",
              },
              {
                city: "Regional Hubs",
                desc: "Select coastal and island markets where tourism-driven demand intersects with permanent residential need—hybrid assets with dual yield drivers.",
                focus: "Hybrid Tourism-Residential",
              },
            ].map((area, i) => (
              <FadeSection key={area.city} delay={i * 0.15}>
                <div
                  style={{
                    background: colors.bg,
                    padding: "3rem 2rem",
                    height: "100%",
                  }}
                >
                  <h3
                    style={{
                      fontFamily: fonts.display,
                      fontSize: "1.8rem",
                      fontWeight: 400,
                      color: "#fff",
                    }}
                  >
                    {area.city}
                  </h3>
                  <div
                    style={{
                      fontFamily: fonts.mono,
                      fontSize: "0.6rem",
                      letterSpacing: "0.15em",
                      color: colors.gold,
                      textTransform: "uppercase",
                      margin: "0.75rem 0 1.25rem",
                    }}
                  >
                    {area.focus}
                  </div>
                  <p
                    style={{
                      fontSize: "0.9rem",
                      lineHeight: 1.7,
                      color: colors.textMuted,
                      fontWeight: 300,
                    }}
                  >
                    {area.desc}
                  </p>
                </div>
              </FadeSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CONTACT ─── */}
      <section
        id="contact"
        style={{
          padding: "8rem 4rem",
          borderTop: `1px solid ${colors.border}`,
          background: colors.surface,
        }}
      >
        <div
          style={{
            maxWidth: "700px",
            margin: "0 auto",
            textAlign: "center",
          }}
        >
          <FadeSection>
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.6rem",
                letterSpacing: "0.3em",
                color: colors.gold,
                textTransform: "uppercase",
                marginBottom: "1.5rem",
              }}
            >
              Contact
            </div>
            <h2
              style={{
                fontFamily: fonts.display,
                fontSize: "clamp(1.8rem, 3vw, 2.5rem)",
                fontWeight: 300,
                color: "#fff",
                marginBottom: "1.5rem",
              }}
            >
              Let's talk
            </h2>
            <p
              style={{
                fontSize: "0.95rem",
                lineHeight: 1.7,
                color: colors.textMuted,
                fontWeight: 300,
                marginBottom: "2.5rem",
              }}
            >
              Whether you're an institutional allocator, family office, or
              strategic partner—we welcome conversations about Greek residential
              real estate and the opportunity ahead.
            </p>

            <a
              href="mailto:twobraincapital@gmail.com"
              style={{
                fontFamily: fonts.mono,
                fontSize: "0.8rem",
                letterSpacing: "0.1em",
                color: colors.gold,
                textDecoration: "none",
                borderBottom: `1px solid ${colors.gold}`,
                paddingBottom: "4px",
                transition: "opacity 0.3s",
              }}
              onMouseEnter={(e) => (e.target.style.opacity = 0.7)}
              onMouseLeave={(e) => (e.target.style.opacity = 1)}
            >
              info@twobraincapital.com
            </a>

            <div
              style={{
                marginTop: "1.5rem",
                fontFamily: fonts.body,
                fontSize: "0.85rem",
                color: colors.textMuted,
                fontWeight: 300,
              }}
            >
              Athens, Greece
            </div>
          </FadeSection>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer
        style={{
          padding: "2rem 4rem",
          borderTop: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: "0.6rem",
            letterSpacing: "0.1em",
            color: colors.textMuted,
          }}
        >
          &copy; 2025 Two Brain Capital. All rights reserved.
        </span>
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: "0.55rem",
            letterSpacing: "0.1em",
            color: "rgba(255,255,255,0.2)",
          }}
        >
          Investment involves risk. Past performance is not indicative of future
          results.
        </span>
      </footer>
    </div>
  );
}
