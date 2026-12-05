export function isInputShortcut(event: KeyboardEvent) {
  if (
    event.key.toLowerCase() !== 'i' ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing
  ) {
    return false
  }

  return !(
    event.target instanceof Element &&
    event.target.closest(
      'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
    )
  )
}
