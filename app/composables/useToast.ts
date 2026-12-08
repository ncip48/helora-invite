let timer: ReturnType<typeof setTimeout> | undefined

export function useToast() {
  const message = useState('toast:message', () => '')
  const visible = useState('toast:visible', () => false)

  function show(text: string, duration = 2600) {
    message.value = text
    visible.value = true
    clearTimeout(timer)
    timer = setTimeout(() => (visible.value = false), duration)
  }
  return { message, visible, show }
}
