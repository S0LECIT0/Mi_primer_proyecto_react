import React from 'react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import WhatsAppButton from '../components/WhatsAppButton'
import MiniBlog from '../components/MiniBlog'

export default function Experiencias() {
  return (
    <div className="min-h-screen flex flex-col bg-logo-vanilla text-logo-brown">
      <Header />

      <main className="flex-1">
        <section className="bg-gradient-to-br from-logo-brown via-[#7a3528] to-logo-brown text-white py-12 px-4 sm:px-6 text-center">
          <div className="max-w-2xl mx-auto space-y-2">
            <span className="inline-block px-4 py-1 rounded-full bg-logo-pink/20 border border-logo-pink/30 text-logo-pink text-xs font-bold tracking-widest uppercase">
              Comunidad Dulce Delicia
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              Miniblog de <span className="text-logo-pink">Experiencias</span>
            </h1>
            <p className="text-sm text-white/75 max-w-lg mx-auto font-light">
              Lee opiniones reales de quienes ya disfrutaron nuestros postres y comparte tu propia reseña en hasta 250 caracteres.
            </p>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <MiniBlog />
        </section>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  )
}
