
"use client";

export function AnimatedBackground() {
  return (
    <div 
      className="h-full w-full absolute top-0 z-[-2] bg-cover bg-center"
      style={{backgroundImage: "url('https://i.ibb.co/tM18ZMd/FONDO-DE-SOPORTE-TECNICO.png')"}}
    >
      <div className="absolute inset-0 bg-blue-900/40 backdrop-blur-sm" />
    </div>
  );
}
