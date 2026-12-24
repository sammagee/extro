import { TriangleAlert, ExternalLink } from 'lucide-react'
import React from 'react'
import ChromeIcon from './icons/ChromeIcon'
import EdgeIcon from './icons/EdgeIcon'

const NotSupported = () => {
  return (
    <div className="p-6 mt-6 text-gray-400 bg-gray-800 border border-gray-700 rounded-xl">
      <h2 className="flex items-center space-x-4 text-xl font-bold">
        <div className="flex items-center justify-center flex-shrink-0 w-10 h-10 bg-gray-700 rounded-full">
          <TriangleAlert className="w-6 h-6 text-gray-400" />
        </div>

        <span className="inline-block">
          This browser is currently unsupported
        </span>
      </h2>

      <p className="mt-3 text-lg ml-14">
        We use features that are currently only supported in the most modern
        browsers. You can find links to download supported browsers below:
      </p>

      <ul className="mt-3 ml-9">
        <li>
          <a
            href="//www.google.com/chrome/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-5 py-4 space-x-3 text-sm font-semibold transition-colors ease-in-out rounded-full group sm:text-lg hover:bg-gray-700 focus:bg-gray-700 focus:outline-none duration-250"
          >
            <div className="flex items-center space-x-3">
              <ChromeIcon className="flex-shrink-0 opacity-75 w-7 h-7 filter grayscale" />

              <span>Google Chrome</span>
              <span className="inline-block px-2 py-1 text-xs font-normal transition-colors ease-in-out bg-gray-700 rounded-full group-hover:bg-gray-600 duration-250 group-focus:bg-gray-600 top-px">
                v86+
              </span>
            </div>

            <ExternalLink className="inline-block w-4 h-4 ml-auto text-gray-500" />
          </a>
        </li>
        <li>
          <a
            href="//www.microsoft.com/edge"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-5 py-4 space-x-3 text-sm font-semibold transition-colors ease-in-out rounded-full group sm:text-lg hover:bg-gray-700 focus:bg-gray-700 focus:outline-none duration-250"
          >
            <div className="flex items-center space-x-3">
              <EdgeIcon className="flex-shrink-0 opacity-75 w-7 h-7 filter grayscale" />

              <span>Microsoft Edge</span>
              <span className="inline-block px-2 py-1 text-xs font-normal transition-colors ease-in-out bg-gray-700 rounded-full group-hover:bg-gray-600 duration-250 group-focus:bg-gray-600 top-px">
                v86+
              </span>
            </div>

            <ExternalLink className="inline-block w-4 h-4 ml-auto text-gray-500" />
          </a>
        </li>
      </ul>
    </div>
  )
}

NotSupported.displayName = 'NotSupported'

export default NotSupported
