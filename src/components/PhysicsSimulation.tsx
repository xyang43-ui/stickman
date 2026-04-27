'use client';

import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';

export default function PhysicsSimulation() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const mouseConstraintRef = useRef<Matter.MouseConstraint | null>(null);
  const ragdollBodiesRef = useRef<Matter.Body[]>([]);
  const groundRef = useRef<Matter.Body | null>(null);
  const dropletRef = useRef<Matter.Body | null>(null);
  const gasRef = useRef<Matter.Body | null>(null);
  const shootBodiesRef = useRef<Matter.Body[]>([]);
  const shootTimersRef = useRef<number[]>([]);
  const shootLayerRef = useRef<HTMLDivElement | null>(null);
  // WebAudio: create simple impact sound on ground contact
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastSoundAtRef = useRef<number>(0);
  const audioPoolRef = useRef<HTMLAudioElement[] | null>(null);
  const splashPoolRef = useRef<HTMLAudioElement[] | null>(null);
  const gasPoolRef = useRef<HTMLAudioElement[] | null>(null);
  const shootPoolRef = useRef<HTMLAudioElement[] | null>(null);
  const shootOkSrcsRef = useRef<string[]>([]);
  const audioReadyRef = useRef<boolean>(false);
  const [isGrabbing, setIsGrabbing] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Create engine
    const engine = Matter.Engine.create();
    engineRef.current = engine;
    const world = engine.world;
    world.gravity.y = 1;

    // Create renderer
    const render = Matter.Render.create({
      element: canvasRef.current,
      engine: engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: '#000000'
      }
    });

    // Initial position for ragdoll (center of screen) and responsive scale
    const computeScale = () => Math.min(window.innerWidth, window.innerHeight) / 900;
    let initialX = window.innerWidth / 2;
    let initialY = window.innerHeight / 2;

    // Create ragdoll character with Human Fall Flat style - round and plump
    const createRagdoll = (x: number, y: number) => {
      const s = computeScale();
      const headRadius = 35 * s;
      const head = Matter.Bodies.circle(x, y, headRadius, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const torsoWidth = 60 * s;
      const torsoHeight = 80 * s;
      const torso = Matter.Bodies.rectangle(x, y + 65 * s, torsoWidth, torsoHeight, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 25 },
        density: 0.002,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const limbWidth = 22 * s;
      const armLength = 36 * s; // shortened arms
      const legLength = 44 * s; // shortened legs

      const leftUpperArm = Matter.Bodies.rectangle(x - 40 * s, y + 45 * s, limbWidth, armLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const leftLowerArm = Matter.Bodies.rectangle(x - 40 * s, y + 85 * s, limbWidth, armLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const rightUpperArm = Matter.Bodies.rectangle(x + 40 * s, y + 45 * s, limbWidth, armLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const rightLowerArm = Matter.Bodies.rectangle(x + 40 * s, y + 85 * s, limbWidth, armLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const leftUpperLeg = Matter.Bodies.rectangle(x - 18 * s, y + 120 * s, limbWidth, legLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const leftLowerLeg = Matter.Bodies.rectangle(x - 18 * s, y + 165 * s, limbWidth, legLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const rightUpperLeg = Matter.Bodies.rectangle(x + 18 * s, y + 120 * s, limbWidth, legLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      const rightLowerLeg = Matter.Bodies.rectangle(x + 18 * s, y + 165 * s, limbWidth, legLength, {
        render: {
          fillStyle: '#FFFFFF',
          strokeStyle: '#FFFFFF',
          lineWidth: 3
        },
        chamfer: { radius: 11 },
        density: 0.001,
        frictionAir: 0.01,
        collisionFilter: { group: -1 }
      });

      // Create constraints (joints)
      const headToTorso = Matter.Constraint.create({
        bodyA: head,
        bodyB: torso,
        pointA: { x: 0, y: headRadius },
        pointB: { x: 0, y: -torsoHeight / 2 },
        stiffness: 0.6,
        length: 5 * computeScale(),
        render: { visible: false }
      });

      const torsoToLeftUpperArm = Matter.Constraint.create({
        bodyA: torso,
        bodyB: leftUpperArm,
        pointA: { x: -torsoWidth / 2, y: -torsoHeight / 3 },
        pointB: { x: 0, y: -armLength / 2 },
        stiffness: 0.6,
        length: 5 * computeScale(),
        render: { visible: false }
      });

      const leftUpperArmToLowerArm = Matter.Constraint.create({
        bodyA: leftUpperArm,
        bodyB: leftLowerArm,
        pointA: { x: 0, y: armLength / 2 },
        pointB: { x: 0, y: -armLength / 2 },
        stiffness: 0.7,
        length: 2 * computeScale(),
        render: { visible: false }
      });

      const torsoToRightUpperArm = Matter.Constraint.create({
        bodyA: torso,
        bodyB: rightUpperArm,
        pointA: { x: torsoWidth / 2, y: -torsoHeight / 3 },
        pointB: { x: 0, y: -armLength / 2 },
        stiffness: 0.6,
        length: 5 * computeScale(),
        render: { visible: false }
      });

      const rightUpperArmToLowerArm = Matter.Constraint.create({
        bodyA: rightUpperArm,
        bodyB: rightLowerArm,
        pointA: { x: 0, y: armLength / 2 },
        pointB: { x: 0, y: -armLength / 2 },
        stiffness: 0.7,
        length: 2 * computeScale(),
        render: { visible: false }
      });

      const torsoToLeftUpperLeg = Matter.Constraint.create({
        bodyA: torso,
        bodyB: leftUpperLeg,
        pointA: { x: -10, y: torsoHeight / 2 },
        pointB: { x: 0, y: -legLength / 2 },
        stiffness: 0.6,
        length: 5 * computeScale(),
        render: { visible: false }
      });

      const leftUpperLegToLowerLeg = Matter.Constraint.create({
        bodyA: leftUpperLeg,
        bodyB: leftLowerLeg,
        pointA: { x: 0, y: legLength / 2 },
        pointB: { x: 0, y: -legLength / 2 },
        stiffness: 0.7,
        length: 2 * computeScale(),
        render: { visible: false }
      });

      const torsoToRightUpperLeg = Matter.Constraint.create({
        bodyA: torso,
        bodyB: rightUpperLeg,
        pointA: { x: 10, y: torsoHeight / 2 },
        pointB: { x: 0, y: -legLength / 2 },
        stiffness: 0.6,
        length: 5 * computeScale(),
        render: { visible: false }
      });

      const rightUpperLegToLowerLeg = Matter.Constraint.create({
        bodyA: rightUpperLeg,
        bodyB: rightLowerLeg,
        pointA: { x: 0, y: legLength / 2 },
        pointB: { x: 0, y: -legLength / 2 },
        stiffness: 0.7,
        length: 2 * computeScale(),
        render: { visible: false }
      });

      return {
        bodies: [
        head,
        torso,
        leftUpperArm,
        leftLowerArm,
        rightUpperArm,
        rightLowerArm,
        leftUpperLeg,
        leftLowerLeg,
        rightUpperLeg,
        rightLowerLeg],

        constraints: [
        headToTorso,
        torsoToLeftUpperArm,
        leftUpperArmToLowerArm,
        torsoToRightUpperArm,
        rightUpperArmToLowerArm,
        torsoToLeftUpperLeg,
        leftUpperLegToLowerLeg,
        torsoToRightUpperLeg,
        rightUpperLegToLowerLeg]

      };
    };

    // Reset ragdoll to initial position
    const resetRagdoll = () => {
      const s = computeScale();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const offsets = [
        { x: 0, y: 0 }, // head
        { x: 0, y: 65 * s }, // torso
        { x: -40 * s, y: 45 * s }, // left upper arm
        { x: -40 * s, y: 85 * s }, // left lower arm
        { x: 40 * s, y: 45 * s }, // right upper arm
        { x: 40 * s, y: 85 * s }, // right lower arm
        { x: -18 * s, y: 120 * s }, // left upper leg
        { x: -18 * s, y: 165 * s }, // left lower leg
        { x: 18 * s, y: 120 * s }, // right upper leg
        { x: 18 * s, y: 165 * s } // right lower leg
      ];

      ragdollBodiesRef.current.forEach((body, index) => {
        Matter.Body.setPosition(body, { x: cx + offsets[index].x, y: cy + offsets[index].y });
        Matter.Body.setVelocity(body, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(body, 0);
        Matter.Body.setAngle(body, 0);
      });
    };

    // Check if ragdoll is out of bounds
    const checkBounds = () => {
      const margin = 100;
      const bounds = {
        left: -margin,
        right: window.innerWidth + margin,
        top: -margin,
        bottom: window.innerHeight + margin
      };

      for (const body of ragdollBodiesRef.current) {
        const pos = body.position;
        if (
        pos.x < bounds.left ||
        pos.x > bounds.right ||
        pos.y < bounds.top ||
        pos.y > bounds.bottom)
        {
          resetRagdoll();
          break;
        }
      }
    };

    // Create ragdoll
    const ragdoll = createRagdoll(initialX, initialY);
    ragdollBodiesRef.current = ragdoll.bodies;
    Matter.World.add(world, [...ragdoll.bodies, ...ragdoll.constraints]);

    // Create ground
    const ground = Matter.Bodies.rectangle(
      window.innerWidth / 2,
      window.innerHeight - 30,
      window.innerWidth,
      60,
      {
        isStatic: true,
        render: { visible: false }
      }
    );

    // add an invisible ground so the ragdoll can rest
    Matter.World.add(world, ground);
    groundRef.current = ground;

    // --- Audio helpers ---
    const IMPACT_SRC = '/sfx/impact.mp3';
    const SPLASH_SRC = '/sfx/splash.mp3';
    const GAS_AUDIO_SRC = '/sfx/gas.mp3'; // 可选，若不存在将退回合成音
    const SHOOT_AUDIO_SRCS = [
      '/sfx/shoot%20sfx/shoot.01.mp3',
      '/sfx/shoot%20sfx/shoot.02.mp3',
      '/sfx/shoot%20sfx/shoot.03.mp3',
      '/sfx/shoot%20sfx/shoot.04.mp3',
    ];
    const SHOOT_IMAGES = [
      '/sfx/shoot%20image/shoot.01.png',
      '/sfx/shoot%20image/shoot.02.png',
      '/sfx/shoot%20image/shoot.03.png',
      '/sfx/shoot%20image/shoot.04.png',
      '/sfx/shoot%20image/shoot.05.png',
      '/sfx/shoot%20image/shoot.06.png',
      '/sfx/shoot%20image/shoot.png',
    ];

    const createAudioPool = (size = 6) => {
      if (audioPoolRef.current && audioPoolRef.current.length) return;
      const arr: HTMLAudioElement[] = [];
      for (let i = 0; i < size; i++) {
        const el = new Audio(IMPACT_SRC);
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.volume = 0.35;
        arr.push(el);
      }
      audioPoolRef.current = arr;
    };

    const createSplashPool = (size = 6) => {
      if (splashPoolRef.current && splashPoolRef.current.length) return;
      const arr: HTMLAudioElement[] = [];
      for (let i = 0; i < size; i++) {
        const el = new Audio(SPLASH_SRC);
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.volume = 0.4;
        arr.push(el);
      }
      splashPoolRef.current = arr;
    };

    const createGasPool = (size = 4) => {
      if (gasPoolRef.current && gasPoolRef.current.length) return;
      const arr: HTMLAudioElement[] = [];
      for (let i = 0; i < size; i++) {
        const el = new Audio(GAS_AUDIO_SRC);
        el.preload = 'auto';
        el.crossOrigin = 'anonymous';
        el.volume = 0.5;
        arr.push(el);
      }
      gasPoolRef.current = arr;
    };

    const discoverShootSources = async () => {
      // Prefer server-side directory listing (robust to arbitrary filenames)
      try {
        const res = await fetch('/api/shoot-sfx', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { files?: string[] };
          if (Array.isArray(data.files) && data.files.length) return data.files;
        }
      } catch {}
      // Fallback: probe known patterns with HEAD
      const ok: string[] = [];
      for (const src of SHOOT_AUDIO_SRCS) {
        try {
          const r = await fetch(src, { method: 'HEAD' });
          if (r.ok) ok.push(src);
        } catch {}
      }
      return ok;
    };

    const createShootPool = async (size = 2) => {
      if (shootPoolRef.current && shootPoolRef.current.length) return;
      let ok = [] as string[];
      try {
        ok = await discoverShootSources();
      } catch {
        ok = [];
      }
      // fallback: if HEAD discovery is blocked (some dev servers), default to the listed folder sources
      if (!ok.length) ok = SHOOT_AUDIO_SRCS;
      shootOkSrcsRef.current = ok;
      const arr: HTMLAudioElement[] = [];
      for (const src of ok) {
        for (let i = 0; i < size; i++) {
          const el = new Audio(src);
          el.preload = 'auto';
          el.crossOrigin = 'anonymous';
          el.volume = 0.5;
          arr.push(el);
        }
      }
      shootPoolRef.current = arr;
    };

    const primeAudioPool = async () => {
      if (audioReadyRef.current) return;
      createAudioPool();
      createSplashPool();
      createGasPool();
      await createShootPool();
      const pool = audioPoolRef.current ?? [];
      const pool2 = splashPoolRef.current ?? [];
      const pool3 = gasPoolRef.current ?? [];
      const pool4 = shootPoolRef.current ?? [];
      try {
        // try play/pause each element to unlock
        await Promise.all(
          [...pool, ...pool2, ...pool3, ...pool4].map(async (a) => {
            try {
              a.volume = 0.0001;
              a.currentTime = 0;
              await a.play();
              a.pause();
              a.currentTime = 0;
            } catch {}
          })
        );
        audioReadyRef.current = true;
      } catch {}
    };

    const playImpactFromPool = async (intensity: number) => {
      const now = Date.now();
      if (now - lastSoundAtRef.current < 80) return; // throttle bursts
      lastSoundAtRef.current = now;
      const pool = audioPoolRef.current;
      if (!pool || pool.length === 0) return;
      const idx = now % pool.length;
      const a = pool[idx];
      try {
        a.pause();
        a.currentTime = 0;
        a.playbackRate = 0.9 + Math.min(0.3, intensity * 0.3);
        a.volume = Math.max(0.05, Math.min(1, 0.18 + intensity * 0.6));
        await a.play();
      } catch {}
    };

    const playSplashFromPool = async (intensity: number) => {
      const now = Date.now();
      if (now - lastSoundAtRef.current < 60) return; // slightly shorter gate
      lastSoundAtRef.current = now;
      const pool = splashPoolRef.current;
      if (!pool || pool.length === 0) return;
      const idx = (now >> 1) % pool.length;
      const a = pool[idx];
      try {
        a.pause();
        a.currentTime = 0;
        a.playbackRate = 1.0 + Math.min(0.4, intensity * 0.5);
        a.volume = Math.max(0.05, Math.min(1, 0.22 + intensity * 0.6));
        await a.play();
      } catch {}
    };

    const playGasFromPool = async () => {
      const pool = gasPoolRef.current;
      if (!pool || pool.length === 0) {
        // fallback: 150ms hiss via WebAudio
        try {
          const ctx = await ensureAudio();
          const t0 = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(180, t0);
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.exponentialRampToValueAtTime(0.2, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
          osc.connect(gain); gain.connect(ctx.destination); osc.start(t0); osc.stop(t0 + 0.2);
        } catch {}
        return;
      }
      const idx = Math.floor(Math.random() * pool.length);
      const a = pool[idx];
      try { a.currentTime = 0; await a.play(); } catch {}
    };

    const playShootFromPool = async () => {
      if (!shootPoolRef.current || shootPoolRef.current.length === 0) {
        await createShootPool(2);
      }
      const pool = shootPoolRef.current;
      if (pool && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        const a = pool[idx];
        try { a.currentTime = 0; await a.play(); } catch {}
        return;
      }
      // fallback: strictly pick from discovered ok list inside folder
      const ok = shootOkSrcsRef.current;
      if (ok.length) {
        const src = ok[Math.floor(Math.random() * ok.length)];
        try { new Audio(src).play().catch(() => {}); } catch {}
      } else {
        console.warn('[shoot] No audio files found under /sfx/shoot sfx');
      }
    };

    const spawnShootAt = (x: number, y: number) => {
      const tex = SHOOT_IMAGES[Math.floor(Math.random() * SHOOT_IMAGES.length)];
      const opacity = 0.3 + Math.random() * 0.7; // 0.3~1.0
      // size reduced to at most 50% (0.1x ~ 0.5x)
      const scale = 0.1 + Math.random() * 0.4;
      const rot = (Math.random() * 60 - 30) * (Math.PI / 180);
      const radius = 140 * scale; // repulsion radius proportional to visual size

      // DOM sprite under the physics canvas (shoot layer)
      const layer = shootLayerRef.current;
      if (layer) {
        const img = new Image();
        img.src = tex;
        img.alt = 'shoot';
        img.style.position = 'absolute';
        img.style.left = `${x}px`;
        img.style.top = `${y}px`;
        img.style.transform = `translate(-50%, -50%) rotate(${rot}rad) scale(${scale})`;
        img.style.opacity = `${opacity}`;
        img.style.pointerEvents = 'none';
        layer.appendChild(img);
      }

      // invisible physics repeller kept forever
      const repeller = Matter.Bodies.circle(x, y, radius, { isSensor: true, isStatic: true, render: { visible: false } });
      Matter.World.add(world, repeller);
      shootBodiesRef.current.push(repeller);
    };

    const ensureAudio = async () => {
      if (!audioCtxRef.current) {
        // @ts-ignore - webkit prefix for some browsers
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new Ctx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    };

    const onFirstInteract = async () => {
      try { await primeAudioPool(); } catch {}
      try { await ensureAudio(); } catch { /* ignore */ }
      window.removeEventListener('pointerdown', onFirstInteract);
      window.removeEventListener('touchstart', onFirstInteract);
      window.removeEventListener('keydown', onFirstInteract);
    };
    window.addEventListener('pointerdown', onFirstInteract);
    window.addEventListener('touchstart', onFirstInteract, { passive: true });
    window.addEventListener('keydown', onFirstInteract);

    const playImpact = async (intensity: number) => {
      const now = Date.now();
      if (now - lastSoundAtRef.current < 80) return; // throttle bursts
      lastSoundAtRef.current = now;

      const ctx = await ensureAudio().catch(() => null);
      if (!ctx) return;

      const duration = 0.08 + Math.min(0.12, intensity * 0.12);
      const t0 = ctx.currentTime;

      // Noise burst -> lowpass -> gain envelope for a soft thump
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.8;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(700 + 1200 * intensity, t0);
      lp.Q.setValueAtTime(0.0001, t0);

      const gain = ctx.createGain();
      const startGain = 0.12 + 0.28 * Math.min(1, intensity);
      gain.gain.setValueAtTime(startGain, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + duration + 0.01);
    };

    // Play sound when ragdoll collides with ground / droplet / gas
    const onCollisionStart = (evt: Matter.IEventCollision<Matter.Engine>) => {
      const groundBody = groundRef.current;
      const dropBody = dropletRef.current;
      const gasBody = gasRef.current;
      if (!groundBody && !dropBody && !gasBody) return;

      const isPartOf = (body: Matter.Body, root: Matter.Body | null) => {
        if (!root) return false;
        return (
          body === root ||
          (body as any).parent === root ||
          !!(root.parts && root.parts.indexOf(body) !== -1)
        );
      };

      for (const pair of evt.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        const aIsGround = groundBody ? a === groundBody : false;
        const bIsGround = groundBody ? b === groundBody : false;
        const aIsDrop = isPartOf(a, dropBody);
        const bIsDrop = isPartOf(b, dropBody);
        const aIsGas = isPartOf(a, gasBody);
        const bIsGas = isPartOf(b, gasBody);
        const involvesSensor = a.isSensor || b.isSensor || (pair as any).isSensor;

        if (aIsGround || bIsGround) {
          const other = aIsGround ? b : a;
          if (!ragdollBodiesRef.current.includes(other)) continue;
          const speed = Math.hypot(other.velocity.x, other.velocity.y);
          const intensity = Math.max(0, Math.min(1, speed / 12));
          // always try pool first; if blocked, fallback to synth
          void playImpactFromPool(intensity);
          void playImpact(intensity);
        } else if ((aIsDrop || bIsDrop) && !involvesSensor) {
          const other = aIsDrop ? b : a;
          if (!ragdollBodiesRef.current.includes(other)) continue;
          const relVx = other.velocity.x - ((dropBody as any)?.velocity?.x || 0);
          const relVy = other.velocity.y - ((dropBody as any)?.velocity?.y || 0);
          const speed = Math.hypot(relVx, relVy);
          const intensity = Math.max(0, Math.min(1, speed / 10));
          // always try pool; also attempt a one-off element; both are cheap
          void playSplashFromPool(intensity);
          try { new Audio('/sfx/splash.mp3').play().catch(() => {}); } catch {}
        } else if ((aIsGas || bIsGas) && !involvesSensor) {
          const other = aIsGas ? b : a;
          if (!ragdollBodiesRef.current.includes(other)) continue;
          // gas 碰触播放 gas 音效，若缺失则静默容错
          void playGasFromPool();
          try { new Audio('/sfx/gas.mp3').play().catch(() => {}); } catch {}
        }
      }
    };
    Matter.Events.on(engine, 'collisionStart', onCollisionStart);

    // Water droplet (static, sprite). Uses public/sfx/splash.png for visuals.
    const dropX = Math.min(window.innerWidth - 140, initialX + 260);
    const dropY = 160;
    // Build as compound: tiny collision core + larger invisible sensor halo to improve grab-ability
    const coreRadius = 34 * 0.05;
    const dropletCore = Matter.Bodies.circle(dropX, dropY, coreRadius, {
      restitution: 0.9,
      friction: 0,
      frictionAir: 0.08,
      render: {
        sprite: {
          texture: '/sfx/splash.png',
          xScale: 0.6 * 0.05,
          yScale: 0.6 * 0.05,
        },
      },
    });
    const grabHalo = Matter.Bodies.circle(dropX, dropY, Math.max(14, coreRadius * 6), {
      isSensor: true,
      render: { visible: false },
    });
    const droplet = Matter.Body.create({ parts: [dropletCore, grabHalo] });
    Matter.World.add(world, droplet);
    dropletRef.current = droplet;

    // --- Gas item (draggable, static position unless dragged, repels ragdoll nearby) ---
    const gasX = Math.min(window.innerWidth - 180, initialX + 120);
    const gasY = 220;
    const gasRadius = 26; // visual radius before scale
    const gasCore = Matter.Bodies.circle(gasX, gasY, gasRadius * 0.6, {
      restitution: 0.6,
      frictionAir: 0.05,
      render: {
        sprite: { texture: '/sfx/gas.png', xScale: 0.5, yScale: 0.5 },
      },
    });
    const gasHalo = Matter.Bodies.circle(gasX, gasY, 120, { isSensor: true, render: { visible: false } });
    const gas = Matter.Body.create({ parts: [gasCore, gasHalo] });
    Matter.World.add(world, gas);
    gasRef.current = gas;

    // Neutralize gravity for droplet so it doesn't fall, while keeping it draggable
    const neutralizeDropletGravity = () => {
      const d = dropletRef.current;
      if (!d) return;
      const g = engine.world.gravity;
      const s = (g as any).scale ?? 0.001;
      const fx = -d.mass * (g.x || 0) * s;
      const fy = -d.mass * (g.y || 0) * s;
      Matter.Body.applyForce(d, d.position, { x: fx, y: fy });
    };
    Matter.Events.on(engine, 'beforeUpdate', neutralizeDropletGravity);

    const neutralizeGasGravity = () => {
      const d = gasRef.current;
      if (!d) return;
      const g = engine.world.gravity;
      const s = (g as any).scale ?? 0.001;
      Matter.Body.applyForce(d, d.position, {
        x: -d.mass * (g.x || 0) * s,
        y: -d.mass * (g.y || 0) * s,
      });
    };
    Matter.Events.on(engine, 'beforeUpdate', neutralizeGasGravity);

    // radial repulsion when ragdoll near gas
    const repelFromGas = () => {
      const gasB = gasRef.current as Matter.Body | null;
      if (!gasB) return;
      const center = gasB.position;
      const radius = 110; // influence radius
      const k = 0.0006; // force scale
      for (const b of ragdollBodiesRef.current) {
        const dx = b.position.x - center.x;
        const dy = b.position.y - center.y;
        const dist = Math.hypot(dx, dy);
        if (dist > radius || dist < 0.001) continue;
        const t = 1 - dist / radius;
        const nx = dx / dist;
        const ny = dy / dist;
        Matter.Body.applyForce(b, b.position, { x: nx * k * t, y: ny * k * t });
      }
    };
    Matter.Events.on(engine, 'beforeUpdate', repelFromGas);

    // transient repulsion from spawned shoot markers
    const repelFromShoots = () => {
      if (!shootBodiesRef.current.length) return;
      const k = 0.001; // force scale
      for (const s of shootBodiesRef.current) {
        const c = s.position;
        const radius = (s as any).circleRadius ?? 140;
        for (const b of ragdollBodiesRef.current) {
          const dx = b.position.x - c.x;
          const dy = b.position.y - c.y;
          const dist = Math.hypot(dx, dy);
          if (dist > radius || dist < 0.001) continue;
          const t = 1 - dist / radius;
          const nx = dx / dist;
          const ny = dy / dist;
          Matter.Body.applyForce(b, b.position, { x: nx * k * t, y: ny * k * t });
        }
      }
    };
    Matter.Events.on(engine, 'beforeUpdate', repelFromShoots);

    // Keep droplet within the viewport so it cannot be dragged out of screen
    const clampDropletWithinScreen = () => {
      const d = dropletRef.current;
      if (!d) return;
      const margin = 16; // safe visual padding
      const minX = margin;
      const maxX = window.innerWidth - margin;
      const minY = margin;
      const maxY = window.innerHeight - margin;
      let { x, y } = d.position;
      let clamped = false;
      if (x < minX) { x = minX; clamped = true; }
      else if (x > maxX) { x = maxX; clamped = true; }
      if (y < minY) { y = minY; clamped = true; }
      else if (y > maxY) { y = maxY; clamped = true; }
      if (clamped) {
        Matter.Body.setPosition(d, { x, y });
        Matter.Body.setVelocity(d, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(d, 0);
      }
    };
    Matter.Events.on(engine, 'beforeUpdate', clampDropletWithinScreen);

    // Keep gas within the viewport so it cannot be dragged out of screen
    const clampGasWithinScreen = () => {
      const d = gasRef.current;
      if (!d) return;
      const margin = 16;
      const minX = margin;
      const maxX = window.innerWidth - margin;
      const minY = margin;
      const maxY = window.innerHeight - margin;
      let { x, y } = d.position;
      let clamped = false;
      if (x < minX) { x = minX; clamped = true; }
      else if (x > maxX) { x = maxX; clamped = true; }
      if (y < minY) { y = minY; clamped = true; }
      else if (y > maxY) { y = maxY; clamped = true; }
      if (clamped) {
        Matter.Body.setPosition(d, { x, y });
        Matter.Body.setVelocity(d, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(d, 0);
      }
    };
    Matter.Events.on(engine, 'beforeUpdate', clampGasWithinScreen);

    // Create platforms
    const platform1 = Matter.Bodies.rectangle(300, window.innerHeight - 150, 200, 20, {
      isStatic: true,
      render: {
        fillStyle: '#E0E0E0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      chamfer: { radius: 10 }
    });

    const platform2 = Matter.Bodies.rectangle(700, window.innerHeight - 250, 180, 20, {
      isStatic: true,
      render: {
        fillStyle: '#E0E0E0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      chamfer: { radius: 10 }
    });

    const platform3 = Matter.Bodies.rectangle(500, window.innerHeight - 350, 150, 20, {
      isStatic: true,
      render: {
        fillStyle: '#E0E0E0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      chamfer: { radius: 10 }
    });

    // Create some obstacles
    const box1 = Matter.Bodies.rectangle(200, window.innerHeight - 100, 50, 50, {
      render: {
        fillStyle: '#D0D0D0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      chamfer: { radius: 5 },
      density: 0.001,
      frictionAir: 0.01
    });

    const box2 = Matter.Bodies.rectangle(800, window.innerHeight - 100, 60, 60, {
      render: {
        fillStyle: '#D0D0D0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      chamfer: { radius: 5 },
      density: 0.001,
      frictionAir: 0.01
    });

    const ball = Matter.Bodies.circle(600, 100, 30, {
      render: {
        fillStyle: '#C0C0C0',
        strokeStyle: '#000000',
        lineWidth: 2
      },
      density: 0.0005,
      restitution: 0.8,
      frictionAir: 0.01
    });

    // No extra geometry: only ragdoll remains (ground/platforms/boxes not added)

    // Add mouse control with improved settings
    const mouse = Matter.Mouse.create(render.canvas);
    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: {
        stiffness: 0.8,
        render: {
          visible: false
        }
      }
    });

    mouseConstraintRef.current = mouseConstraint;
    Matter.World.add(world, mouseConstraint);

    // Mouse events for cursor change
    Matter.Events.on(mouseConstraint, 'mousedown', () => {
      setIsGrabbing(true);
      // detect click on gas to play sound
      try {
        const pos = mouse.position;
        const g = gasRef.current;
        if (g) {
          const hits = Matter.Query.point([g], pos);
          if (hits.length) void playGasFromPool();
        }
        // spawn shoot image and play sound at click position
        spawnShootAt(pos.x, pos.y);
        void playShootFromPool();
      } catch {}
    });

    Matter.Events.on(mouseConstraint, 'mouseup', () => {
      setIsGrabbing(false);
    });

    Matter.Events.on(mouseConstraint, 'startdrag', () => {
      setIsGrabbing(true);
    });

    Matter.Events.on(mouseConstraint, 'enddrag', () => {
      setIsGrabbing(false);
    });

    // Keep the mouse in sync with rendering
    render.mouse = mouse;

    // Run the engine and renderer
    const runner = Matter.Runner.create();
    Matter.Runner.run(runner, engine);
    Matter.Render.run(render);

    // Check bounds on every update
    Matter.Events.on(engine, 'afterUpdate', checkBounds);

    // Handle window resize
    const handleResize = () => {
      render.canvas.width = window.innerWidth;
      render.canvas.height = window.innerHeight;
      render.options.width = window.innerWidth;
      render.options.height = window.innerHeight;

      // Update ground position
      Matter.Body.setPosition(ground, {
        x: window.innerWidth / 2,
        y: window.innerHeight - 30
      });

      // Rebuild ragdoll centered with updated scale to keep proportions
      try {
        // remove old bodies/constraints
        try {
          for (const b of ragdollBodiesRef.current) Matter.World.remove(world, b, true as any);
        } catch {}
        const rebuilt = createRagdoll(window.innerWidth / 2, window.innerHeight / 2);
        ragdollBodiesRef.current = rebuilt.bodies;
        Matter.World.add(world, [...rebuilt.bodies, ...rebuilt.constraints]);
      } catch {}
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', onFirstInteract);
      Matter.Events.off(engine, 'collisionStart', onCollisionStart);
      // remove droplet gravity neutralizer if present
      try {
        // Types may not match in all versions; safe to attempt off by reference
        Matter.Events.off(engine, 'beforeUpdate', neutralizeDropletGravity as any);
      } catch {}
      try {
        Matter.Events.off(engine, 'beforeUpdate', clampDropletWithinScreen as any);
      } catch {}
      try {
        Matter.Events.off(engine, 'beforeUpdate', clampGasWithinScreen as any);
      } catch {}
      try {
        Matter.Events.off(engine, 'beforeUpdate', neutralizeGasGravity as any);
      } catch {}
      try {
        Matter.Events.off(engine, 'beforeUpdate', repelFromGas as any);
      } catch {}
      try {
        Matter.Events.off(engine, 'beforeUpdate', repelFromShoots as any);
      } catch {}
      Matter.Events.off(engine, 'afterUpdate', checkBounds);
      Matter.Render.stop(render);
      Matter.Runner.stop(runner);
      Matter.World.clear(world, false);
      Matter.Engine.clear(engine);
      render.canvas.remove();
      // cleanup transient timers
      try { shootTimersRef.current.forEach((id) => clearTimeout(id)); } catch {}
      shootBodiesRef.current = [];
    };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <div ref={canvasRef} className="!bg-black relative">
        {/* Shoot images layer (below physics canvas) */}
        <div ref={shootLayerRef} className="absolute inset-0 z-0 pointer-events-none" />
      </div>

      
      {/* Instructions overlay */}
      <div className="hidden">
        <h1 className="text-2xl font-bold mb-2 text-center">Physics Ragdoll Simulator</h1>
        <p className="text-sm text-center">🖱️ Click and drag the character or objects with your mouse</p>
      </div>

      {/* Controls info */}
      <div className="hidden">
        <div className="text-sm space-y-1 text-black">
          <div className="font-semibold mb-2">Controls:</div>
          <div>• Drag any body part to move the ragdoll</div>
          <div>• Drag boxes and balls around</div>
          <div>• Watch the character tumble and fall!</div>
        </div>
      </div>
    </div>);

}
