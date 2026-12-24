import { Heart } from 'lucide-react'
import clsx from 'clsx'
import React from 'react'
import { isSupported } from '../utils/support'
import Preferences from './Preferences'

const Footer = () => {
  return (
    <footer
      className={clsx(
        'flex items-center mt-12 space-x-6',
        isSupported() ? 'justify-between' : 'justify-center'
      )}
    >
      <p className="flex items-center text-gray-500">
        Made with&nbsp;
        <Heart className="flex-shrink-0 w-4 h-4 text-brand-500 animate-beat" />
        &nbsp;by&nbsp;
        <a
          className="font-medium hover:underline focus:ring-2 focus:outline-none focus:ring-brand-500"
          href="https://krafted.dev"
          target="_blank"
          rel="noopener noreferrer"
        >
          Krafted
        </a>
      </p>

      {isSupported() && <Preferences />}
    </footer>
  )
}

Footer.displayName = 'Footer'

export default Footer
