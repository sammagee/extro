import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ArrowUpRight,
  ArrowRight,
  MessageCircleMore,
  Images,
  Folder,
  FolderOpen,
  HardDrive,
  Download,
  StickyNote,
  Voicemail,
  LockKeyhole,
  ChevronRight,
  FileImage,
  FileText,
  CircleCheck,
  Circle,
} from 'lucide-react'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Render Lucide at build time so the static homepage needs no client bundle.
const icons = {
  ArrowUpRight,
  ArrowRight,
  MessageCircleMore,
  Images,
  Folder,
  FolderOpen,
  HardDrive,
  Download,
  StickyNote,
  Voicemail,
  LockKeyhole,
  ChevronRight,
  FileImage,
  FileText,
  CircleCheck,
  Circle,
}

export default defineConfig({
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'landing-icons',
      transformIndexHtml(html) {
        return html.replace(/{{(\w+)}}/g, (_, name: keyof typeof icons) =>
          renderToStaticMarkup(
            createElement(icons[name], { 'aria-hidden': true })
          )
        )
      },
    },
  ],
  build: { rolldownOptions: { input: ['index.html', 'app/index.html'] } },
})
