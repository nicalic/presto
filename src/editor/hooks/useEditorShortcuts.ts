import { useEffect } from 'react'

type Props = {
  onUndo: () => void
  onRedo: () => void
  onPrevious: () => void
  onNext: () => void
}

/**
 * Handles editor shortcuts while leaving typing, menus, and open dialogs to their own
 * keyboard controls.
 */
export function useEditorShortcuts({ onUndo, onRedo, onPrevious, onNext }: Props) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector('[role="dialog"]')) return
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, [contenteditable="true"], [role="menu"]')
      )
        return

      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) onRedo()
        else onUndo()
        return
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        onPrevious()
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        onNext()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
}
