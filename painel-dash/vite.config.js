import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      // Duas páginas: o DASH (/) e o app Robôs SB do celular (/robos/), cada uma com o seu código.
      // O DASH continua "index": a atualização automática procura /assets/index-*.js (sistema/atualizacaoAutomatica.js).
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        robos: fileURLToPath(new URL('./robos/index.html', import.meta.url)),
      },
      output: {
        // Bibliotecas (React, gráficos, ícones) num arquivo próprio: mudam raramente, então o
        // navegador as mantém em cache entre publicações e só o código do DASH é baixado de novo.
        codeSplitting: {
          // O React à parte: o app Robôs SB usa só ele e não baixa os gráficos e ícones do DASH.
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 2 },
            { name: 'bibliotecas', test: /node_modules/, priority: 1 },
          ],
        },
      },
    },
  },
})
