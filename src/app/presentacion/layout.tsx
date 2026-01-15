
"use client";

export default function PresentationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <div className="w-full">
        {children}
      </div>
  );
}
