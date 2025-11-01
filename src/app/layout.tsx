import './globals.css'

export const metadata = {
  title: 'Firebase Studio',
  description: 'Reconstruido por App Prototyper',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
