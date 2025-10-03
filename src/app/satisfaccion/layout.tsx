import React from 'react';
import './styles.css';

export default function SatisfaccionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <header>
          <img src="/LOGO-INSTITUCIONAL.png" alt="Logo Institucional" />
          <h1>Encuesta de Satisfacción</h1>
        </header>
        <div className="container">
          <nav>
            <ul>
              <li>📋 Encuesta</li>
              <li>📊 Resultados</li>
              <li>📁 Informes</li>
              <li>📝 Retroalimentación</li>
            </ul>
          </nav>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}