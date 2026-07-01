import { useEffect, useState } from 'react'

export function useLocalStorageState(key, initialValue) {
  // Lee la configuración persistida solo una vez al iniciar el componente.
  const [value, setValue] = useState(() => {
    const storedValue = window.localStorage.getItem(key)
    return storedValue !== null ? JSON.parse(storedValue) : initialValue
  })

  // Mantiene sincronizado el estado React con localStorage.
  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}
