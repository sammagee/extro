import { UserRound } from 'lucide-react'
import clsx from 'clsx'
import React from 'react'
import { Placement } from 'tippy.js'
import Contact from '../models/Contact'
import Tooltip from './Tooltip'

interface AvatarProps {
  border?: string
  className?: string
  contact?: Contact | string
  disableTooltip?: boolean
  size?: string
  tooltipPlacement?: Placement
}

const Avatar = ({
  border,
  className,
  contact,
  disableTooltip,
  size = 'w-12 h-12',
  tooltipPlacement = 'right',
}: AvatarProps) => {
  return (
    <Tooltip
      content={
        <>{contact instanceof Contact ? contact.getFullName() : contact}</>
      }
      disabled={disableTooltip}
      placement={tooltipPlacement}
    >
      <div
        className={clsx(
          'flex items-center justify-center flex-shrink-0 bg-gray-700 rounded-full select-none text-gray-400',
          className,
          border,
          size
        )}
      >
        {contact instanceof Contact && contact.getInitials() ? (
          <span className="text-base font-semibold">
            {contact.getInitials()}
          </span>
        ) : (
          <span className="inline-flex items-center justify-center overflow-hidden rounded-full">
            <UserRound className="w-6 h-6" />
          </span>
        )}
      </div>
    </Tooltip>
  )
}

export default Avatar
