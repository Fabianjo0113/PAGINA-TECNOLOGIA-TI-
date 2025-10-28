
"use client";

export function AnimatedBackground() {
  return (
    <div 
      className="absolute top-0 left-0 w-full h-full overflow-hidden z-0"
      style={{
        backgroundImage: `
          linear-gradient(rgba(5, 5, 16, 1) 1px, transparent 1px),
          linear-gradient(to right, rgba(5, 5, 16, 1) 1px, transparent 1px),
          radial-gradient(ellipse at center, rgba(14, 239, 255, 0.2) 0%, rgba(14, 239, 255, 0) 70%)
        `,
        backgroundSize: '20px 20px, 20px 20px, 100% 100%',
        animation: 'move-grid 20s linear infinite',
      }}
    >
      <style jsx>{`
        @keyframes move-grid {
          0% {
            background-position: 0 0, 0 0, center center;
          }
          100% {
            background-position: -20px -20px, -20px -20px, center center;
          }
        }
      `}</style>
    </div>
  );
}
