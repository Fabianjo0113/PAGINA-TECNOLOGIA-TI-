"use client";

export function AnimatedBackground() {
  return (
    <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 bg-[#050510]">
      <div className="absolute inset-0 bg-transparent">
        {/* Removed grid background for a cleaner look */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_500px_at_50%_50%,#0c4a6e,transparent)] animate-pulse-circle"></div>
      </div>
    </div>
  );
}
