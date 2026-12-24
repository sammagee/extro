const waveform = [
  5, 9, 14, 7, 16, 27, 21, 12, 5, 10, 16, 24, 32, 21, 11, 15, 8, 5, 9, 13, 17,
  8, 14, 26, 34, 22, 12, 8, 5, 11, 20, 16, 9, 18, 25, 15, 10, 6, 11, 5,
]

export default function BackupPreview() {
  return (
    <div
      aria-hidden="true"
      className="isolate mx-auto w-full max-w-[460px] pb-16 text-sm sm:text-base"
    >
      <div className="absolute inset-6 -z-10 rounded-full bg-brand-500/15 blur-3xl" />
      <div className="mr-[7%] rounded-3xl border border-white/10 bg-[#1c2122] px-5 pt-5 pb-20 shadow-2xl sm:px-7">
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-amber-100 to-orange-300 text-sm font-semibold text-orange-950">
            MC
          </span>
          <span className="font-semibold">Maya Chen</span>
          <span className="ml-auto text-xs text-gray-400">Messages</span>
        </div>
        <div className="flex flex-col gap-3 pt-6">
          <p className="max-w-[90%] self-start rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2.5">
            Found the perfect cabin for Friday.
          </p>
          <p className="max-w-[90%] self-end rounded-2xl rounded-br-sm bg-brand-300 px-4 py-2.5 text-gray-950">
            Does it have a fireplace?
          </p>
          <p className="max-w-[90%] self-start rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2.5">
            Yes! And a view of the lake.
          </p>
        </div>
      </div>
      <div className="absolute right-0 bottom-0 w-[86%] rounded-2xl border border-white/15 bg-[#272b2e] p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="font-medium">Voicemail</span>
          <span className="text-xs text-gray-400">Maya Chen</span>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex h-9 flex-1 items-center justify-between">
            {waveform.map((height, i) => (
              <span
                key={i}
                className="w-[1.4%] rounded-full bg-brand-300"
                style={{ height }}
              />
            ))}
          </div>
          <span className="font-mono text-xs text-gray-300">0:09</span>
        </div>
      </div>
    </div>
  )
}
