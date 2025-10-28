"use client";

export function AnimatedBackground() {
  return (
    <div
      className="absolute top-0 left-0 w-full h-full overflow-hidden z-0"
      style={{
        backgroundColor: '#050510',
      }}
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_500px_at_50%_200px,#3e3e3e,transparent)] animate-gradient-move"></div>
    </div>
  );
}
