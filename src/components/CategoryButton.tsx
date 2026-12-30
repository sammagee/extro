import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { Ref } from 'react'
import LoadingIndicator from './icons/LoadingIndicator'

interface CategoryButtonProps {
  ref?: Ref<HTMLButtonElement>
  label: string
  icon: LucideIcon
  loading?: boolean
  onClick: () => void
}

export default function CategoryButton({
  ref,
  label,
  icon: Icon,
  loading,
  onClick,
}: CategoryButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={loading}
      aria-busy={loading}
      onClick={onClick}
      className="list-row before:left-12 group flex first-of-type:rounded-t-xl last-of-type:rounded-b-xl w-full items-center gap-3 px-4 py-3.5 text-base font-medium text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400 disabled:opacity-60"
    >
      <Icon size={20} className="text-brand-400" />
      <span className="flex-1 text-left">{label}</span>
      {loading ? (
        <LoadingIndicator />
      ) : (
        <ChevronRight
          size={17}
          className="text-gray-500 group-hover:text-gray-300"
        />
      )}
    </button>
  )
}
