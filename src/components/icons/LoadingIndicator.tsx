import { LoaderCircle } from 'lucide-react'
import clsx from 'clsx'
import React from 'react'

interface LoadingIndicatorProps {
  color?: string
  size?: string
}

const LoadingIndicator = ({
  color = 'text-gray-500',
  size = 'w-5 h-5',
}: LoadingIndicatorProps) => {
  return (
    <LoaderCircle className={clsx('flex-shrink-0 animate-spin', color, size)} />
  )
}

LoadingIndicator.displayName = 'LoadingIndicator'

export default LoadingIndicator
