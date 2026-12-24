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
  const avatar = (
    <div
      className={clsx(
        'flex items-center justify-center flex-shrink-0 bg-linear-to-b from-[#555267] to-[#302949] rounded-full select-none text-white',
        className,
        border,
        size
      )}
    >
      {contact instanceof Contact && contact.getInitials() ? (
        <span className="text-base font-semibold">{contact.getInitials()}</span>
      ) : (
        <span className="inline-flex items-center justify-center overflow-hidden rounded-full">
          <UserRound className="w-6 h-6" />
        </span>
      )}
    </div>
  )
  if (disableTooltip) return avatar
  return (
    <Tooltip
      content={
        <>{contact instanceof Contact ? contact.getFullName() : contact}</>
      }
      placement={tooltipPlacement}
    >
      {avatar}
    </Tooltip>
  )
}

export default Avatar
