
"use client";

export function AnimatedBackground() {
  return (
    <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-[-1] bg-[#050510]">
      <div className="absolute inset-[-200%] w-[400%] h-[400%] bg-[radial-gradient(circle_500px_at_50%_50%,rgba(14,239,255,0.1),transparent_40%),radial-gradient(circle_300px_at_20%_30%,rgba(14,239,255,0.1),transparent_30%),radial-gradient(circle_400px_at_80%_70%,rgba(14,239,255,0.1),transparent_35%)] animate-[spin_20s_linear_infinite]"></div>
    </div>
  );
}
