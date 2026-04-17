import React, { useEffect, useRef, useState } from "react";

const avatarOptions = [
  { id: "support", label: "Support Bot" },
  { id: "cat", label: "Cat" },
  { id: "dog", label: "Dog" },
  { id: "object", label: "Inanimate Object" },
];

function randomSeed() {
  return Math.random().toString(36).slice(2, 9);
}

function hashFromSeed(seed) {
  return seed.split("").reduce((acc, char) => acc * 31 + char.charCodeAt(0), 7);
}

function supportAvatarUrl(seed, mood) {
  const moodTag = mood || "calm";
  const avatarSeed = encodeURIComponent(`${seed}-${moodTag}`);
  return `https://api.dicebear.com/8.x/bottts-neutral/svg?seed=${avatarSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
}

function catAvatarUrl(seed) {
  const avatarSeed = encodeURIComponent(`cat-${seed}`);
  return `https://robohash.org/${avatarSeed}?set=set4&size=320x240`;
}

function dogAvatarUrl(seed) {
  const id = (Math.abs(hashFromSeed(seed)) % 900) + 100;
  return `https://placedog.net/320/240?id=${id}`;
}

function objectAvatarUrl(seed) {
  const avatarSeed = encodeURIComponent(`object-${seed}`);
  return `https://api.dicebear.com/8.x/icons/svg?seed=${avatarSeed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
}

function buildAvatarSource(type, seed, mood) {
  if (type === "cat") return catAvatarUrl(seed);
  if (type === "dog") return dogAvatarUrl(seed);
  if (type === "object") return objectAvatarUrl(seed);
  return supportAvatarUrl(seed, mood);
}

function fallbackAvatarDataUrl(mood, type) {
  const safeMood = (mood || "calm").replace(/</g, "&lt;");
  const safeType = (type || "support").replace(/</g, "&lt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <rect width="100%" height="100%" fill="#d9f8e5"/>
    <circle cx="160" cy="95" r="40" fill="#9bd3c7"/>
    <rect x="95" y="145" width="130" height="60" rx="28" fill="#9bd3c7"/>
    <text x="160" y="205" font-size="14" text-anchor="middle" fill="#2f4858">${safeType}</text>
    <text x="160" y="225" font-size="14" text-anchor="middle" fill="#2f4858">[${safeMood}]</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function labelForType(type) {
  return avatarOptions.find((option) => option.id === type)?.label || "Support Bot";
}

export default function AvatarSection({ avatarMood, onLog }) {
  const [seed, setSeed] = useState("support-buddy");
  const [avatarType, setAvatarType] = useState("support");
  const [avatarSrc, setAvatarSrc] = useState(buildAvatarSource("support", "support-buddy", "calm"));
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const nextSeed = randomSeed();
    setSeed(nextSeed);
    setAvatarSrc(buildAvatarSource(avatarType, nextSeed, avatarMood));

    if (initializedRef.current) {
      onLog(`Avatar type switched to ${labelForType(avatarType)}`);
    } else {
      initializedRef.current = true;
    }
  }, [avatarType]);

  useEffect(() => {
    if (avatarType !== "support") return;

    setAvatarSrc((prev) => {
      if (prev.startsWith("data:")) return prev;
      return buildAvatarSource("support", seed, avatarMood);
    });
  }, [avatarMood, seed, avatarType]);

  const handleUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarSrc(reader.result);
      onLog("Avatar updated from uploaded image");
    };
    reader.readAsDataURL(file);
  };

  const generateAvatar = () => {
    const newSeed = randomSeed();
    setSeed(newSeed);
    setAvatarSrc(buildAvatarSource(avatarType, newSeed, avatarMood));
    onLog(`${labelForType(avatarType)} avatar generated (seed: ${newSeed})`);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraOn(true);
      onLog("Webcam activated for avatar capture");
    } catch {
      onLog("Webcam permission denied or unavailable");
    }
  };

  useEffect(() => {
    if (!cameraOn || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    videoRef.current.play().catch(() => {});
  }, [cameraOn]);

  const captureCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const context = canvas.getContext("2d");
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/png");
    setAvatarSrc(data);
    onLog("Avatar captured from webcam frame");
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraOn(false);
      onLog("Webcam stopped");
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  return (
    <section className="panel p-4 md:p-5 h-full" aria-label="Avatar section">
      <h2 className="text-xl md:text-2xl font-bold text-slate-700 mb-3">AI Avatar</h2>

      <div className="grid grid-cols-2 gap-2 mb-3">
        {avatarOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setAvatarType(option.id)}
            className={`focus-ring text-sm md:text-base px-3 py-2 rounded-xl border-2 font-semibold ${
              avatarType === option.id
                ? "bg-accent text-white border-blue-300"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 p-4">
        <img
          src={avatarSrc}
          alt={`${labelForType(avatarType)} avatar`}
          onError={() => {
            setAvatarSrc(fallbackAvatarDataUrl(avatarMood, avatarType));
            onLog(`${labelForType(avatarType)} image failed, fallback avatar applied`);
          }}
          className="w-full h-[230px] object-contain rounded-2xl bg-gradient-to-br from-baseBlue to-baseGreen"
        />
        <p className="mt-2 text-sm text-slate-600">Current emotion reaction: [{avatarMood}]</p>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="focus-ring big-btn cursor-pointer text-center bg-baseGreen border-2 border-emerald-200 text-emerald-800">
          Upload Image
          <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </label>

        <button
          type="button"
          onClick={generateAvatar}
          className="focus-ring big-btn bg-baseBlue border-2 border-blue-200 text-blue-800"
        >
          Generate {labelForType(avatarType)}
        </button>

        {!cameraOn ? (
          <button
            type="button"
            onClick={startCamera}
            className="focus-ring big-btn bg-white border-2 border-slate-200 text-slate-700"
          >
            Start Webcam
          </button>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-[180px] object-cover rounded-2xl border border-slate-200 bg-slate-100"
            />
            <button
              type="button"
              onClick={captureCamera}
              className="focus-ring big-btn bg-white border-2 border-slate-200 text-slate-700"
            >
              Capture from Webcam
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="focus-ring big-btn bg-white border-2 border-rose-200 text-rose-700"
            >
              Stop Webcam
            </button>
          </>
        )}
      </div>
    </section>
  );
}
