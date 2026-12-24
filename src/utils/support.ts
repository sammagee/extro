export const hasNativePicker = () =>
  typeof window.showDirectoryPicker === 'function'

export const isSupported = () =>
  typeof File !== 'undefined' &&
  (hasNativePicker() ||
    ('webkitdirectory' in HTMLInputElement.prototype &&
      'webkitRelativePath' in File.prototype))
