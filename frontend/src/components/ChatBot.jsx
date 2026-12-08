import React, { useState, useRef, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { chatbotService } from '../services/api'

const INITIAL_SUGGESTIONS = [
  'Ver productos disponibles',
  'Servicios para eventos',
  'Horarios y ubicación',
  'Métodos de pago',
  '¿Cómo comprar?',
  'Estado de mi pedido'
]

function buildWelcomeMessage() {
  return {
    id: 'welcome',
    sender: 'bot',
    text: '¡Hola! 🧁 Soy el Asistente Virtual de Dulce Delicia. Puedo ayudarte con información de nuestros postres, precios, servicios, horarios, formas de pago o el estado de tu pedido. ¿En qué te ayudo hoy?',
    suggestions: INITIAL_SUGGESTIONS,
    timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
  }
}

export default function ChatBot() {
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([buildWelcomeMessage])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isTyping, isOpen])

  // No mostrar en el panel administrativo interno
  if (pathname.startsWith('/admin')) {
    return null
  }

  const sendQuery = async (text) => {
    const trimmed = (text || '').trim()
    if (!trimmed || isTyping) return

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    const res = await chatbotService.sendMessage(trimmed)

    // Breve pausa para que el indicador de escritura sea perceptible y natural
    setTimeout(() => {
      setIsTyping(false)
      if (res.ok && res.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: 'bot',
            text: res.data.reply,
            suggestions: Array.isArray(res.data.suggestions) ? res.data.suggestions : INITIAL_SUGGESTIONS,
            understood: res.data.understood,
            timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
          }
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            sender: 'bot',
            text: 'En este momento no pude conectarme con el servidor de atención. Por favor verifica que el backend esté activo o escríbenos por WhatsApp.',
            suggestions: INITIAL_SUGGESTIONS,
            timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
          }
        ])
      }
    }, 350)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuery(input)
  }

  const handleReset = () => {
    setMessages([buildWelcomeMessage()])
    setInput('')
    setIsTyping(false)
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Ventana de conversación */}
      {isOpen && (
        <section
          aria-label="Asistente Virtual Dulce Delicia"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-3xl shadow-2xl border border-logo-pink/30 overflow-hidden flex flex-col max-h-[75vh] animate-fadeIn"
        >
          {/* Cabecera */}
          <div className="bg-gradient-to-r from-logo-brown to-[#7a3528] text-white px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-logo-pink text-white flex items-center justify-center text-lg shadow-sm">
                🤖
              </div>
              <div>
                <h3 className="font-display font-bold text-sm leading-tight">
                  Asistente Dulce Delicia
                </h3>
                <span className="text-[10px] text-logo-pinkLight flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  En línea · Atención al cliente
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-medium transition-colors cursor-pointer"
                title="Limpiar y reiniciar conversación"
              >
                🔄 Reiniciar
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-xs cursor-pointer"
                aria-label="Cerrar asistente"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Área de mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-logo-vanilla/60 min-h-[260px]">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user'
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-sm ${
                      isUser
                        ? 'bg-logo-pink text-white rounded-br-sm'
                        : 'bg-white text-logo-brown border border-logo-pink/20 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-logo-brownLight/70 mt-1 px-1">
                    {isUser ? 'Tú' : 'Asistente'} · {msg.timestamp}
                  </span>

                  {/* Opciones rápidas después de mensajes del bot */}
                  {!isUser && Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {msg.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => sendQuery(sug)}
                          className="px-2.5 py-1 rounded-full bg-logo-cream hover:bg-logo-pinkLight border border-logo-pink/30 text-[11px] font-medium text-logo-brown transition-colors cursor-pointer"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Indicador de escritura */}
            {isTyping && (
              <div className="flex items-start">
                <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white border border-logo-pink/20 text-xs text-logo-brownLight flex items-center gap-1.5 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-logo-pink animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-logo-pink animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-logo-pink animate-bounce [animation-delay:300ms]" />
                  <span className="ml-1 text-[11px]">Escribiendo...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Entrada de texto */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-logo-pink/20 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu pregunta aquí..."
              className="flex-1 px-3.5 py-2 rounded-full border border-logo-pink/30 bg-logo-cream/50 text-xs text-logo-brown outline-none focus:border-logo-pink"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="px-4 py-2 rounded-full bg-logo-brown hover:bg-logo-pinkHover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              Enviar
            </button>
          </form>
        </section>
      )}

      {/* Botón flotante para abrir/cerrar */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 bg-logo-brown hover:bg-logo-pinkHover text-white font-semibold px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer"
        aria-label={isOpen ? 'Cerrar asistente virtual' : 'Abrir asistente virtual'}
      >
        <span className="text-lg">{isOpen ? '✕' : '🤖'}</span>
        <span className="text-xs sm:text-sm">
          {isOpen ? 'Cerrar Chat' : 'Asistente Virtual'}
        </span>
      </button>
    </div>
  )
}
