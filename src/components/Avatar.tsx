import { UserRound } from 'lucide-react'
import clsx from 'clsx'
import React, { useContext, useEffect, useState } from 'react'
import { PhotoContext } from './ContactPhotos'
import PreferencesContext, {
  VisibilityMode,
} from '../contexts/PreferencesContext'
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
  const read = useContext(PhotoContext)
  const hidden =
    useContext(PreferencesContext).visibilityMode === VisibilityMode.Hidden
  const person = !hidden && contact instanceof Contact ? contact : undefined
  const [photo, setPhoto] = useState<string>()
  useEffect(
    () => setPhoto(person?.recordId ? read?.(person.recordId) : undefined),
    [read, person]
  )
  const avatar = (
    <div
      className={clsx(
        'flex items-center justify-center flex-shrink-0 bg-linear-to-b from-[#a9c2e0] to-[#727eb6] overflow-hidden rounded-full select-none text-white',
        className,
        border,
        size
      )}
    >
      {photo && person ? (
        <img
          alt=""
          src={photo}
          className="size-full object-cover"
          onError={() => setPhoto(undefined)}
        />
      ) : person?.getInitials() ? (
        <span className="text-base font-semibold">{person.getInitials()}</span>
      ) : (
        <span className="inline-flex size-full items-center justify-center overflow-hidden rounded-full">
          <UserRound className="size-3/4 fill-current" />
        </span>
      )}
    </div>
  )
  if (disableTooltip || hidden) return avatar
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
